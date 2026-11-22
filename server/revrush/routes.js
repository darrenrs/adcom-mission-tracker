import { RevRushClient } from './client.js';
import { parseRevRushEvents } from './parse.js';
const TTL = 600_000;
// The asset status (each title's data version) is shared by both titles and reused for a minute, so a page load
// does not always reach the asset service. A data update shows up within that minute.
const STATUS_TTL = 60_000;
export function registerRevRushRoutes(app, { env = process.env, fetchImpl = fetch, now = Date.now, clientOptions = {} } = {}) {
  const client = new RevRushClient({ env, fetchImpl, clientOptions });
  const cache = new Map(),
    pending = new Map();
  let status = null,
    statusRequest = null;
  const assetStatus = async () => {
    if (status && status.until > now()) return status.value;
    statusRequest ??= (async () => {
      const response = await fetchImpl(env.ASSET_SERVER.replace(/\/+$/, ''), { signal: AbortSignal.timeout(10_000) });
      if (!response.ok) throw new Error('status');
      const value = await response.json();
      status = { value, until: now() + STATUS_TTL };
      return value;
    })().finally(() => {
      statusRequest = null;
    });
    return statusRequest;
  };
  app.get('/api/revrush/:title', async (req, res) => {
    const titleId =
      req.params.title === 'adcom' ? env.PLAYFAB_TITLE_ID_ADCOM : req.params.title === 'ages' ? env.PLAYFAB_TITLE_ID_AGES : null;
    res.set('Cache-Control', 'no-store');
    if (!['adcom', 'ages'].includes(req.params.title)) return res.status(400).json({ error: 'invalid-title' });
    if (!client.available || !env.ASSET_SERVER || !titleId) return res.json({ events: [], unavailable: true });
    try {
      const version = (await assetStatus()).titles?.[titleId]?.dataVersion;
      if (typeof version !== 'string' || !/^\d+(?:\.\d+){1,2}$/.test(version)) throw new Error('version');
      const key = `${req.params.title}:${version}`;
      let value = cache.get(key);
      if (!value || value.until <= now()) {
        let request = pending.get(key);
        if (!request) {
          request = (async () => {
            const raw = await client.events(version);
            if (!Array.isArray(raw)) throw new Error('shape');
            const events = parseRevRushEvents(raw);
            const next = { events, until: now() + TTL };
            // Expired versions are disposable; no event history database is needed.
            for (const [old, stored] of cache) if (stored.until <= now()) cache.delete(old);
            cache.set(key, next);
            return next;
          })().finally(() => pending.delete(key));
          pending.set(key, request);
        }
        value = await request;
      }
      res.json({ events: value.events, unavailable: false, version });
    } catch {
      res.json({ events: [], unavailable: true });
    }
  });
}
