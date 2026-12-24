// @ts-nocheck -- plain ESM server handlers are tested over real HTTP with fake upstreams.
import express from 'express';
import { afterEach, expect, it, vi } from 'vitest';
import { registerAdminRoutes } from '../../server/admin/routes.js';
import { trustProxySetting } from '../../server/proxy.js';
const env = {
  DISCORD_CLIENT_ID: 'test-id',
  DISCORD_CLIENT_SECRET: 'test-secret',
  DISCORD_REDIRECT_URI: 'http://localhost/api/admin/auth/callback',
  ADMIN_DISCORD_IDS: '123456789',
  ADMIN_SESSION_SECRET: 's'.repeat(48),
  PLAYFAB_TITLE_ID_ADCOM: '6bf5',
  PLAYFAB_TITLE_ID_AGES: 'dc4bb',
  ASSET_SERVER: 'https://assets.invalid'
};
const servers = [];
afterEach(() => {
  while (servers.length) servers.pop().close();
});
const response = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
async function setup({ overrides = {}, user = '123456789', clock = () => 1000, upstream, trustProxy, logger = { warn: vi.fn() } } = {}) {
  const fetchImpl = vi.fn(
    upstream ||
      (async (url) =>
        url.includes('/token')
          ? response({ access_token: 'access-test' })
          : url.includes('/@me')
            ? response({ id: user })
            : url.endsWith('/update')
              ? response({ ok: true })
              : response({ titles: { '6bf5': { dataVersion: '6.59', jobCompleteAt: '2026-11-21T12:00:00Z' } } }))
  );
  const app = express();
  if (trustProxy !== undefined) app.set('trust proxy', trustProxy);
  app.use(express.json());
  registerAdminRoutes(app, { env: { ...env, ...overrides }, fetchImpl, now: clock, logger });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  servers.push(server);
  const get = (path, options = {}) =>
    fetch(`http://127.0.0.1:${server.address().port}/api/admin${path}`, { redirect: 'manual', ...options });
  const begin = async () => {
    const r = await get('/auth/start');
    return { cookie: r.headers.getSetCookie()[0].split(';')[0], state: new URL(r.headers.get('location')).searchParams.get('state'), r };
  };
  const login = async () => {
    const b = await begin();
    const r = await get(`/auth/callback?code=code&state=${b.state}`, { headers: { Cookie: b.cookie } });
    const cookie = r.headers
      .getSetCookie()
      .find((c) => c.startsWith('adcom_admin='))
      .split(';')[0];
    const s = await get('/session', { headers: { Cookie: cookie } });
    return { cookie, csrf: (await s.json()).csrf, r };
  };
  return { get, begin, login, fetchImpl, logger };
}
it('protects both routes and exposes no controls when signed out', async () => {
  const { get, fetchImpl } = await setup();
  expect(await (await get('/session')).json()).toEqual({ authenticated: false, configured: true });
  expect((await get('/status')).status).toBe(401);
  expect((await get('/data-file', { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' } })).status).toBe(401);
  expect(fetchImpl).not.toHaveBeenCalled();
});
it('fails closed without complete credentials or a strong signing secret', async () => {
  for (const overrides of [{ DISCORD_CLIENT_SECRET: '' }, { ADMIN_SESSION_SECRET: 'short' }, { ADMIN_DISCORD_IDS: '' }]) {
    const { get } = await setup({ overrides });
    expect((await get('/auth/start')).status).toBe(503);
    expect((await get('/status')).status).toBe(401);
  }
});
it('requests identify only and sets a signed httpOnly, short-lived state cookie', async () => {
  const { begin } = await setup();
  const { r } = await begin();
  const u = new URL(r.headers.get('location'));
  expect(u.searchParams.get('scope')).toBe('identify');
  expect(u.searchParams.get('response_type')).toBe('code');
  expect(r.headers.get('set-cookie')).toMatch(/HttpOnly; SameSite=Lax; Max-Age=600/);
});
it('rejects state mismatch, missing cookie and reused state without contacting Discord', async () => {
  const { begin, get, fetchImpl } = await setup();
  const b = await begin();
  expect((await get(`/auth/callback?code=c&state=wrong`, { headers: { Cookie: b.cookie } })).status).toBe(400);
  expect((await get(`/auth/callback?code=c&state=${b.state}`)).status).toBe(400);
  expect((await get(`/auth/callback?code=c&state=${b.state}`, { headers: { Cookie: b.cookie } })).status).toBe(400);
  expect(fetchImpl).not.toHaveBeenCalled();
});
it('checks the Discord allowlist', async () => {
  const { begin, get } = await setup({ user: '999999999' });
  const b = await begin();
  expect((await get(`/auth/callback?code=c&state=${b.state}`, { headers: { Cookie: b.cookie } })).status).toBe(403);
});
it('creates a one-hour session, checks CSRF, and forwards the update payload', async () => {
  const { get, login, fetchImpl } = await setup();
  const { cookie, csrf, r } = await login();
  expect(r.headers.get('set-cookie')).toContain('Max-Age=3600');
  expect(r.status).toBe(302);
  expect((await get('/status', { headers: { Cookie: cookie } })).status).toBe(200);
  const body = JSON.stringify({ title: '6bf5', version: '6.59', password: 'asset-test', allowDowngrade: false });
  expect((await get('/data-file', { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body })).status).toBe(
    403
  );
  expect(
    (
      await get('/data-file', {
        method: 'POST',
        headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-Admin-CSRF': csrf },
        body
      })
    ).status
  ).toBe(200);
  const call = fetchImpl.mock.calls.find(([url]) => url.endsWith('/update'));
  expect(JSON.parse(call[1].body)).toEqual({ titleId: '6bf5', dataVersion: '6.59', password: 'asset-test', allowDowngrade: false });
  expect(fetchImpl.mock.calls[0][1].body.get('grant_type')).toBe('authorization_code');
});
it('rejects tampered and expired session cookies', async () => {
  let now = 1000;
  const { get, login } = await setup({ clock: () => now });
  const { cookie } = await login();
  expect((await get('/status', { headers: { Cookie: cookie + 'X' } })).status).toBe(401);
  now += 3600001;
  expect((await get('/status', { headers: { Cookie: cookie } })).status).toBe(401);
});
it('uses Secure cookies on HTTPS and preserves a deployment mount path', async () => {
  const { login } = await setup({ overrides: { DISCORD_REDIRECT_URI: 'https://tracker.invalid/tracker/api/admin/auth/callback' } });
  const { r } = await login();
  expect(r.headers.get('set-cookie')).toContain('; Secure');
  expect(r.headers.get('set-cookie')).toContain('Path=/tracker/');
  expect(r.headers.get('location')).toBe('/tracker/admin');
});
it('rate limits sign-in', async () => {
  const { get } = await setup();
  for (let n = 0; n < 10; n++) expect((await get('/auth/start')).status).toBe(302);
  expect((await get('/auth/start')).status).toBe(429);
});
it('rate limits each visitor behind a trusted proxy separately, so one visitor cannot lock out the admin', async () => {
  const { get } = await setup({ trustProxy: trustProxySetting({}) });
  const from = (ip) => ({ headers: { 'X-Forwarded-For': ip } });
  for (let n = 0; n < 10; n++) expect((await get('/auth/start', from('203.0.113.7'))).status).toBe(302);
  expect((await get('/auth/start', from('203.0.113.7'))).status).toBe(429);
  expect((await get('/auth/start', from('198.51.100.20'))).status).toBe(302);
});
it('ignores forwarded addresses from a peer that is not a trusted proxy', async () => {
  const { get } = await setup({ trustProxy: trustProxySetting({ TRUST_PROXY: '192.0.2.1' }) });
  for (let n = 0; n < 10; n++) expect((await get('/auth/start', { headers: { 'X-Forwarded-For': `203.0.113.${n}` } })).status).toBe(302);
  expect((await get('/auth/start', { headers: { 'X-Forwarded-For': '198.51.100.20' } })).status).toBe(429);
});
it('reads TRUST_PROXY as Express does', () => {
  expect(trustProxySetting({})).toBe('loopback, linklocal, uniquelocal');
  expect(trustProxySetting({ TRUST_PROXY: '2' })).toBe(2);
  expect(trustProxySetting({ TRUST_PROXY: 'false' })).toBe(false);
  expect(trustProxySetting({ TRUST_PROXY: '173.245.48.0/20, loopback' })).toBe('173.245.48.0/20, loopback');
});
it.each([504, 500, 401])('handles update HTTP %s without leaking upstream text', async (status) => {
  const { get, login } = await setup({
    upstream: async (url) =>
      url.includes('/token')
        ? response({ access_token: 'access-test' })
        : url.includes('/@me')
          ? response({ id: '123456789' })
          : response({ message: 'secret upstream details' }, status)
  });
  const { cookie, csrf } = await login();
  const r = await get('/data-file', {
    method: 'POST',
    headers: { Cookie: cookie, 'X-Admin-CSRF': csrf, 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: '6bf5', version: '6.59', password: 'x', allowDowngrade: true })
  });
  expect(r.status).toBe(status === 401 ? 400 : status);
  expect(await r.text()).not.toContain('secret upstream');
});
it('bounds updates and supports sign-out', async () => {
  const { get, login } = await setup();
  const { cookie, csrf } = await login();
  const options = {
    method: 'POST',
    headers: { Cookie: cookie, 'X-Admin-CSRF': csrf, 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: '6bf5', version: '6.59', password: 'x', allowDowngrade: false })
  };
  for (let n = 0; n < 5; n++) expect((await get('/data-file', options)).status).toBe(200);
  expect((await get('/data-file', options)).status).toBe(429);
  expect((await get('/logout', options)).headers.get('set-cookie')).toContain('Max-Age=0');
});
it('does not accept unknown title IDs, malformed versions or non-boolean downgrade', async () => {
  const { get, login } = await setup();
  const { cookie, csrf } = await login();
  for (const change of [{ title: 'unknown' }, { version: 'bad' }, { allowDowngrade: 'false' }])
    expect(
      (
        await get('/data-file', {
          method: 'POST',
          headers: { Cookie: cookie, 'X-Admin-CSRF': csrf, 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: '6bf5', version: '6.59', password: 'x', allowDowngrade: false, ...change })
        })
      ).status
    ).toBe(400);
});
it('returns a safe timeout when the update request exceeds its deadline', async () => {
  const { get, login } = await setup({
    upstream: async (url) =>
      url.includes('/token')
        ? response({ access_token: 'test' })
        : url.includes('/@me')
          ? response({ id: '123456789' })
          : Promise.reject(Object.assign(new Error('private endpoint'), { name: 'TimeoutError' }))
  });
  const { cookie, csrf } = await login();
  const r = await get('/data-file', {
    method: 'POST',
    headers: { Cookie: cookie, 'X-Admin-CSRF': csrf, 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: '6bf5', version: '6.59', password: 'x', allowDowngrade: false })
  });
  expect(r.status).toBe(504);
  expect(await r.text()).not.toContain('private endpoint');
});
it('rejects an expired OAuth state and a wrong issuer', async () => {
  let now = 1000;
  const { begin, get, fetchImpl } = await setup({ clock: () => now });
  let b = await begin();
  now += 600001;
  expect((await get(`/auth/callback?code=c&state=${b.state}`, { headers: { Cookie: b.cookie } })).status).toBe(400);
  b = await begin();
  expect((await get(`/auth/callback?code=c&state=${b.state}&iss=unexpected`, { headers: { Cookie: b.cookie } })).status).toBe(400);
  expect(fetchImpl).not.toHaveBeenCalled();
});
it('does not leak Discord failure details', async () => {
  const { begin, get } = await setup({
    upstream: async () => {
      throw new Error('private token');
    }
  });
  const b = await begin();
  const r = await get(`/auth/callback?code=c&state=${b.state}`, { headers: { Cookie: b.cookie } });
  expect(r.status).toBe(500);
  expect(await r.text()).not.toContain('private token');
});
it('names the cause of a refused sign-in without echoing or logging any value', async () => {
  let now = 1000;
  const { begin, get, fetchImpl, logger } = await setup({ clock: () => now });
  const attempt = async (query: (state: string) => string, cookie: (own: string) => string = (own) => own, wait = 0) => {
    const b = await begin();
    now += wait;
    const r = await get(`/auth/callback?${query(b.state)}`, { headers: { Cookie: cookie(b.cookie) } });
    const text = await r.text();
    expect(r.status).toBe(400);
    expect(text).not.toContain(b.state);
    expect(text).not.toContain('<script');
    return text;
  };
  expect(await attempt((s) => `error=access_denied&state=${s}`)).toContain('cancelled');
  expect(await attempt((s) => `error=%3Cscript%3E&state=${s}`)).toContain('returned an error');
  expect(
    await attempt(
      (s) => `code=secret-code&state=${s}`,
      () => ''
    )
  ).toContain('did not send the sign-in cookie');
  now += 900001;
  expect(await attempt(() => 'code=secret-code&state=other')).toContain('does not match');
  expect(await attempt((s) => `state=${s}`)).toContain('did not send a sign-in code');
  expect(await attempt((s) => `code=secret-code&state=${s}`, undefined, 600001)).toContain('10 minutes');
  expect(fetchImpl).not.toHaveBeenCalled();
  expect(logger.warn).toHaveBeenCalledTimes(6);
  expect(JSON.stringify(logger.warn.mock.calls)).not.toMatch(/secret-code|script|adcom_admin/);
});
it('sends a repeated return from Discord to the admin page when already signed in', async () => {
  const { begin, get, fetchImpl } = await setup();
  const b = await begin();
  const url = `/auth/callback?code=c&state=${b.state}`;
  const first = await get(url, { headers: { Cookie: b.cookie } });
  const sessionCookie = first.headers
    .getSetCookie()
    .find((c) => c.startsWith('adcom_admin='))
    .split(';')[0];
  const calls = fetchImpl.mock.calls.length;
  const again = await get(url, { headers: { Cookie: `${b.cookie}; ${sessionCookie}` } });
  expect(again.status).toBe(302);
  expect(again.headers.get('location')).toBe('/admin');
  expect(fetchImpl.mock.calls.length).toBe(calls);
  const signedOut = await get(url, { headers: { Cookie: b.cookie } });
  expect(await signedOut.text()).toContain('already used');
});
it('says which Discord step failed, with its status only', async () => {
  const { begin, get } = await setup({ upstream: async () => response({ error: 'invalid_grant', detail: 'private' }, 400) });
  const b = await begin();
  const text = await (await get(`/auth/callback?code=c&state=${b.state}`, { headers: { Cookie: b.cookie } })).text();
  expect(text).toContain('code check, status 400');
  expect(text).not.toContain('private');
});
/** Signed in, with the asset server answering every request with this body and status. */
async function withAssets(body: unknown, status = 200) {
  const { get, login } = await setup({
    upstream: async (url) =>
      url.includes('/token')
        ? response({ access_token: 'test' })
        : url.includes('/@me')
          ? response({ id: '123456789' })
          : response(body, status)
  });
  const { cookie, csrf } = await login();
  const headers = { Cookie: cookie, 'X-Admin-CSRF': csrf, 'Content-Type': 'application/json' };
  return {
    status: async () => (await get('/status', { headers })).json(),
    update: () =>
      get('/data-file', {
        method: 'POST',
        headers,
        body: JSON.stringify({ title: '6bf5', version: '6.60', password: 'x', allowDowngrade: false })
      })
  };
}
it('says an update has started when the asset server runs it in the background', async () => {
  const r = await (await withAssets({ ok: true }, 202)).update();
  expect(r.status).toBe(202);
  expect(await r.json()).toEqual({ message: 'Update started.' });
});
it.each([
  ['INVALID_PASSWORD_ERROR', 400, 'password is wrong'],
  ['VERSION_DOWNGRADE_ERROR', 409, 'older than the live one'],
  ['JOB_IN_PROGRESS_ERROR', 409, 'already running'],
  ['constructor', 500, 'The asset update failed']
])('explains %s in its own words', async (code, status, text) => {
  const r = await (await withAssets({ code, status: 'private upstream text' }, status)).update();
  expect(r.status).toBe(status);
  const { message } = await r.json();
  expect(message).toContain(text);
  expect(message).not.toContain('private');
});
it('reports the progress of a running update and the reason one failed, without private text', async () => {
  const job = { state: 'running', dataVersion: '6.60', currentStep: 'extract_uab', progress: { done: 14, total: 36 }, code: null };
  const failed = { ...job, state: 'failed', dataVersion: '/private', currentStep: '/private', progress: null, code: '/private' };
  const assets = await withAssets({ titles: { '6bf5': { dataVersion: '6.59' } }, jobs: { '6bf5': job, dc4bb: failed } });
  const { titles } = await assets.status();
  expect(titles[0]).toMatchObject({
    dataVersion: '6.59',
    job: { state: 'running', version: '6.60', step: 'extract_uab', progress: { done: 14, total: 36 }, problem: null }
  });
  expect(titles[1].job).toMatchObject({ state: 'failed', version: null, step: null, progress: null });
  expect(titles[1].job.problem).toContain('live data was not changed');
  expect(JSON.stringify(titles)).not.toContain('/private');
});
it('reports no update for an asset server that has none', async () => {
  const { titles } = await (await withAssets({ titles: { '6bf5': { dataVersion: '6.59' } } })).status();
  expect(titles[0].job).toBeNull();
});
