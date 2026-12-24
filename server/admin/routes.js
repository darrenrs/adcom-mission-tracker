import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const SESSION_SECONDS = 3600;
const STATE_SECONDS = 600;
const nonce = () => randomBytes(32).toString('base64url');
const safeEqual = (a, b) =>
  typeof a === 'string' &&
  typeof b === 'string' &&
  Buffer.byteLength(a) === Buffer.byteLength(b) &&
  timingSafeEqual(Buffer.from(a), Buffer.from(b));

// The asset server's own text can hold private paths, so only these messages reach the browser.
const ASSET_PROBLEMS = {
  INVALID_PASSWORD_ERROR: 'The asset server password is wrong.',
  VERSION_DOWNGRADE_ERROR: 'That version is older than the live one. Tick Allow downgrade to use it anyway.',
  JOB_IN_PROGRESS_ERROR: 'An update is already running. Wait for it to finish.',
  INVALID_VERSION_ERROR: 'The game has no data for that version.',
  OUT_OF_MEMORY: 'The server ran out of memory while unpacking. The live data was not changed.',
  INTERRUPTED: 'The asset server restarted during the update. Start it again.'
};
const assetProblem = (code, fallback) => (Object.hasOwn(ASSET_PROBLEMS, code) ? ASSET_PROBLEMS[code] : fallback);
const JOB_STATES = ['running', 'done', 'failed', 'interrupted'];
const JOB_STEPS = ['auth', 'manifest', 'parse_json', 'parse_uab', 'extract_uab', 'finalize'];
const VERSION = /^\d+(?:\.\d+){1,3}$/;

/** The latest update of one title, or null when the asset server has none to report. */
const jobView = (job) => {
  if (!JOB_STATES.includes(job?.state)) return null;
  const { done, total } = job.progress || {};
  return {
    state: job.state,
    version: VERSION.test(job.dataVersion) ? job.dataVersion : null,
    step: JOB_STEPS.includes(job.currentStep) ? job.currentStep : null,
    progress: Number.isInteger(done) && Number.isInteger(total) ? { done, total } : null,
    problem: ['failed', 'interrupted'].includes(job.state)
      ? assetProblem(job.code, 'The update failed. The live data was not changed. The asset server’s status.json has the reason.')
      : null
  };
};

/** Injected dependencies exist for direct handler tests; production has no stub-login switch. */
export function registerAdminRoutes(app, { env = process.env, fetchImpl = fetch, now = Date.now, logger = console } = {}) {
  const secret = env.ADMIN_SESSION_SECRET || '';
  const ids = new Set(
    (env.ADMIN_DISCORD_IDS || '')
      .split(',')
      .map((x) => x.trim())
      .filter((x) => /^\d{5,22}$/.test(x))
  );
  let redirect;
  try {
    redirect = new URL(env.DISCORD_REDIRECT_URI);
  } catch {
    /* Fail closed below. */
  }
  const configured = Boolean(env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET && redirect && ids.size && secret.length >= 32);
  const secure = redirect?.protocol === 'https:';
  const mount = redirect?.pathname.replace(/api\/admin\/auth\/callback$/, '') || '/';
  const adminPage = `${mount}admin`;
  const sign = (payload) => {
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`;
  };
  const verify = (token) => {
    if (!token || !configured) return null;
    try {
      const [body, signature, extra] = token.split('.');
      if (extra || !safeEqual(signature, createHmac('sha256', secret).update(body).digest('base64url'))) return null;
      const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
      return Number.isFinite(payload.exp) && payload.exp > now() ? payload : null;
    } catch {
      return null;
    }
  };
  const cookies = (req) => Object.fromEntries((req.headers.cookie || '').split(';').map((x) => x.trim().split('=')));
  const cookie = (res, key, value, seconds) =>
    res.append('Set-Cookie', `${key}=${value}; Path=${mount}; HttpOnly; SameSite=Lax; Max-Age=${seconds}${secure ? '; Secure' : ''}`);
  const session = (req) => {
    const payload = verify(cookies(req).adcom_admin);
    return payload?.kind === 'session' && ids.has(payload.id) && typeof payload.csrf === 'string' ? payload : null;
  };
  const requireAdmin = (req, res, next) => {
    const user = session(req);
    if (!user) return res.status(401).json({ message: 'Sign in required.' });
    req.admin = user;
    next();
  };
  const requireCsrf = (req, res, next) => {
    if (!safeEqual(req.get('X-Admin-CSRF'), req.admin.csrf)) return res.status(403).json({ message: 'Refresh the page and try again.' });
    next();
  };
  const buckets = new Map();
  const pending = new Map();
  const rate = (name, limit, period) => (req, res, next) => {
    for (const [key, value] of buckets) if (value.until <= now()) buckets.delete(key);
    for (const [key, expiry] of pending) if (expiry <= now()) pending.delete(key);
    // req.ip follows the app's trust proxy setting (server/proxy.js), so visitors behind the reverse proxy get separate limits.
    const key = `${name}:${req.ip || req.socket.remoteAddress}`;
    const bucket = buckets.get(key) || { count: 0, until: now() + period };
    if (buckets.size >= 1000 && !buckets.has(key)) return res.status(429).json({ message: 'Try again later.' });
    buckets.set(key, bucket);
    if (++bucket.count > limit) {
      res.set('Retry-After', String(Math.ceil((bucket.until - now()) / 1000)));
      return res.status(429).json({ message: 'Try again later.' });
    }
    next();
  };
  app.use('/api/admin', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.get('/api/admin/session', (req, res) => {
    const user = session(req);
    res.json(user ? { authenticated: true, csrf: user.csrf } : { authenticated: false, configured });
  });
  const oauthLimit = rate('oauth', 10, 15 * 60_000);
  app.get('/api/admin/auth/start', oauthLimit, (_req, res) => {
    if (!configured) return res.status(503).send('Discord admin sign-in is not configured.');
    const state = nonce();
    pending.set(state, now() + STATE_SECONDS * 1000);
    cookie(res, 'adcom_admin_state', sign({ kind: 'state', state, exp: now() + STATE_SECONDS * 1000 }), STATE_SECONDS);
    const params = new URLSearchParams({
      client_id: env.DISCORD_CLIENT_ID,
      redirect_uri: redirect.href,
      response_type: 'code',
      scope: 'identify',
      state
    });
    res.redirect(`https://discord.com/oauth2/authorize?${params}`);
  });
  // Each cause has its own message, so a failed sign-in can be fixed without guessing. Logs name the cause, never a value.
  const refuse = (res, status, cause, message) => {
    logger.warn?.(`[admin] sign-in refused: ${cause}`);
    res
      .status(status)
      .type('html')
      .send(`<!doctype html><title>Sign-in failed</title><p>${message}</p><p><a href="${adminPage}">Back to the admin page</a></p>`);
  };
  app.get('/api/admin/auth/callback', oauthLimit, async (req, res) => {
    const stateCookie = cookies(req).adcom_admin_state;
    const payload = verify(stateCookie);
    cookie(res, 'adcom_admin_state', '', 0);
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const expiry = pending.get(state);
    pending.delete(state);
    const problem = !configured
      ? [503, 'not configured', 'Discord admin sign-in is not configured.']
      : req.query.error === 'access_denied'
        ? [400, 'cancelled on Discord', 'Sign-in was cancelled on the Discord page.']
        : req.query.error
          ? [400, 'Discord returned an error', 'Discord returned an error instead of signing you in.']
          : !stateCookie
            ? [
                400,
                'no cookie',
                'This browser did not send the sign-in cookie. Start and finish in the same browser, with cookies allowed.'
              ]
            : payload?.kind !== 'state'
              ? [400, 'cookie expired or not valid', 'The sign-in took longer than 10 minutes, or its cookie is not valid.']
              : !safeEqual(payload.state, state)
                ? [400, 'cookie from another attempt', 'This sign-in does not match the latest one started in this browser.']
                : !expiry || expiry <= now()
                  ? [400, 'already used or server restarted', 'This sign-in was already used, or the server restarted after it began.']
                  : req.query.iss && req.query.iss !== 'https://discord.com'
                    ? [400, 'unexpected issuer', 'The reply did not come from the expected Discord address.']
                    : typeof req.query.code !== 'string'
                      ? [400, 'no code', 'Discord did not send a sign-in code.']
                      : null;
    if (problem) {
      // A repeated return from Discord (a reload, or a browser that loads the page twice) finds the session already made.
      if (session(req)) return res.redirect(adminPage);
      return refuse(res, ...problem);
    }
    let step = 'code check';
    try {
      const tokenResponse = await fetchImpl('https://discord.com/api/oauth2/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: env.DISCORD_CLIENT_ID,
          client_secret: env.DISCORD_CLIENT_SECRET,
          code: req.query.code,
          grant_type: 'authorization_code',
          redirect_uri: redirect.href
        }),
        signal: AbortSignal.timeout(10_000)
      });
      if (!tokenResponse.ok) {
        step = `code check, status ${tokenResponse.status}`;
        throw new Error('oauth');
      }
      const token = await tokenResponse.json();
      if (typeof token.access_token !== 'string') throw new Error('oauth');
      step = 'account lookup';
      const profileResponse = await fetchImpl('https://discord.com/api/users/@me', {
        headers: { Authorization: `Bearer ${token.access_token}` },
        signal: AbortSignal.timeout(10_000)
      });
      if (!profileResponse.ok) throw new Error('oauth');
      const profile = await profileResponse.json();
      if (!ids.has(profile.id)) return refuse(res, 403, 'account not on the admin list', 'This Discord account is not an admin.');
      cookie(
        res,
        'adcom_admin',
        sign({ kind: 'session', id: profile.id, csrf: nonce(), exp: now() + SESSION_SECONDS * 1000 }),
        SESSION_SECONDS
      );
      res.redirect(adminPage);
    } catch {
      // Not 502: Cloudflare replaces that page with its own, which hides this message.
      refuse(res, 500, step, `Discord did not confirm the sign-in (${step}).`);
    }
  });
  app.post('/api/admin/logout', requireAdmin, requireCsrf, (_req, res) => {
    cookie(res, 'adcom_admin', '', 0);
    res.json({ ok: true });
  });
  const titles = { adcom: env.PLAYFAB_TITLE_ID_ADCOM, ages: env.PLAYFAB_TITLE_ID_AGES };
  app.get('/api/admin/status', requireAdmin, async (_req, res) => {
    if (!env.ASSET_SERVER) return res.status(503).json({ message: 'Asset service unavailable.' });
    try {
      const response = await fetchImpl(env.ASSET_SERVER.replace(/\/+$/, ''), { signal: AbortSignal.timeout(10_000) });
      if (!response.ok) throw new Error('status');
      const data = await response.json();
      res.json({
        titles: Object.entries(titles).map(([key, id]) => ({
          key,
          id,
          dataVersion: data.titles?.[id]?.dataVersion || 'Unknown',
          jobCompleteAt: data.titles?.[id]?.jobCompleteAt || null,
          job: jobView(data.jobs?.[id])
        }))
      });
    } catch {
      res.status(502).json({ message: 'Could not refresh asset status.' });
    }
  });
  app.post('/api/admin/data-file', requireAdmin, requireCsrf, rate('update', 5, 60_000), async (req, res) => {
    const { title, version, password, allowDowngrade } = req.body || {};
    if (
      !Object.values(titles).filter(Boolean).includes(title) ||
      typeof version !== 'string' ||
      !VERSION.test(version) ||
      typeof password !== 'string' ||
      !password ||
      password.length > 1024 ||
      typeof allowDowngrade !== 'boolean'
    )
      return res.status(400).json({ message: 'Check the title, version and asset password.' });
    if (!env.ASSET_SERVER) return res.status(503).json({ message: 'Asset service unavailable.' });
    try {
      const response = await fetchImpl(`${env.ASSET_SERVER.replace(/\/+$/, '')}/update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titleId: title, dataVersion: version, password, allowDowngrade }),
        signal: AbortSignal.timeout(120_000)
      });
      if ([408, 504, 524].includes(response.status))
        return res.status(504).json({ message: 'Timed out; the update may still be running in the background.' });
      if (!response.ok) {
        const { code } = await response.json().catch(() => ({}));
        return res
          .status(response.status === 401 ? 400 : response.status >= 400 && response.status <= 599 ? response.status : 502)
          .json({ message: assetProblem(code, 'The asset update failed. Check the version and asset password, then refresh status.') });
      }
      // 202: it runs in the background, and /api/admin/status follows it.
      if (response.status === 202) return res.status(202).json({ message: 'Update started.' });
      res.json({ message: 'Update finished.' });
    } catch (error) {
      if (error?.name === 'TimeoutError' || error?.name === 'AbortError')
        return res.status(504).json({ message: 'Timed out; the update may still be running in the background.' });
      res.status(502).json({ message: 'Could not contact the asset service.' });
    }
  });
  return { requireAdmin };
}
