import type { Plugin } from 'vite';
/** Only enabled by ADMIN_STUB=1 in Playwright. Never imported by the real Express server. */
export function adminStub(): Plugin {
  return {
    name: 'admin-stub',
    configureServer(server) {
      server.middlewares.use('/api/admin', async (request, response) => {
        const path = (request.url || '').split('?')[0];
        const loggedIn = request.headers.cookie?.includes('adcom_admin_test=1');
        const json = (code: number, data: unknown) => {
          response.statusCode = code;
          response.setHeader('Content-Type', 'application/json');
          response.end(JSON.stringify(data));
        };
        response.setHeader('Cache-Control', 'no-store');
        if (path === '/session')
          return json(200, loggedIn ? { authenticated: true, csrf: 'stub-csrf' } : { authenticated: false, configured: true });
        if (path === '/auth/start') {
          response.setHeader('Set-Cookie', 'adcom_admin_test=1; Path=/; HttpOnly; SameSite=Lax');
          response.statusCode = 302;
          response.setHeader('Location', '/admin.html');
          response.end();
          return;
        }
        if (!loggedIn) return json(401, { message: 'Sign in required.' });
        if (path === '/status')
          return json(200, {
            titles: [
              { key: 'adcom', id: '6bf5', dataVersion: '6.59', jobCompleteAt: '2026-11-21T12:00:00Z' },
              { key: 'ages', id: 'dc4bb', dataVersion: '1.27', jobCompleteAt: null }
            ]
          });
        if (request.headers['x-admin-csrf'] !== 'stub-csrf') return json(403, { message: 'Invalid request.' });
        if (path === '/logout') {
          response.setHeader('Set-Cookie', 'adcom_admin_test=; Path=/; Max-Age=0');
          return json(200, { ok: true });
        }
        if (path === '/data-file') return json(200, { message: 'Update finished.' });
        json(404, {});
      });
    }
  };
}
