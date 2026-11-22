import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const SESSION_SECONDS = 3600;
const STATE_SECONDS = 600;
const nonce = () => randomBytes(32).toString('base64url');
const safeEqual = (a, b) =>
  typeof a === 'string' &&
  typeof b === 'string' &&
  Buffer.byteLength(a) === Buffer.byteLength(b) &&
  timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Injected dependencies exist for direct handler tests; production has no stub-login switch. */
export function registerAdminRoutes(app, { env = process.env, fetchImpl = fetch, now = Date.now } = {}) {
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
  const adminPage = `${mount}admin.html`;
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
  app.get('/api/admin/auth/callback', oauthLimit, async (req, res) => {
    const payload = verify(cookies(req).adcom_admin_state);
    cookie(res, 'adcom_admin_state', '', 0);
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const expiry = pending.get(state);
    pending.delete(state);
    if (
      !configured ||
      payload?.kind !== 'state' ||
      !safeEqual(payload.state, state) ||
      !expiry ||
      expiry <= now() ||
      typeof req.query.code !== 'string' ||
      (req.query.iss && req.query.iss !== 'https://discord.com')
    )
      return res.status(400).send('Invalid or expired sign-in. Try again.');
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
      if (!tokenResponse.ok) throw new Error('oauth');
      const token = await tokenResponse.json();
      if (typeof token.access_token !== 'string') throw new Error('oauth');
      const profileResponse = await fetchImpl('https://discord.com/api/users/@me', {
        headers: { Authorization: `Bearer ${token.access_token}` },
        signal: AbortSignal.timeout(10_000)
      });
      if (!profileResponse.ok) throw new Error('oauth');
      const profile = await profileResponse.json();
      if (!ids.has(profile.id)) return res.status(403).send('This Discord account is not an admin.');
      cookie(
        res,
        'adcom_admin',
        sign({ kind: 'session', id: profile.id, csrf: nonce(), exp: now() + SESSION_SECONDS * 1000 }),
        SESSION_SECONDS
      );
      res.redirect(adminPage);
    } catch {
      res.status(502).send('Discord sign-in failed. Try again.');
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
          jobCompleteAt: data.titles?.[id]?.jobCompleteAt || null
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
      !/^\d+(?:\.\d+){1,3}$/.test(version) ||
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
      if (!response.ok)
        return res
          .status(response.status === 401 ? 400 : response.status >= 400 && response.status <= 599 ? response.status : 502)
          .json({ message: 'The asset update failed. Check the version and asset password, then refresh status.' });
      res.json({ message: 'Update finished.' });
    } catch (error) {
      if (error?.name === 'TimeoutError' || error?.name === 'AbortError')
        return res.status(504).json({ message: 'Timed out; the update may still be running in the background.' });
      res.status(502).json({ message: 'Could not contact the asset service.' });
    }
  });
  return { requireAdmin };
}
