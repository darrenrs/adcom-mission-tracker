// @ts-nocheck -- plain ESM server modules are exercised through injected providers and real HTTP handlers.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'dotenv';
import express from 'express';
import { afterEach, expect, it, vi } from 'vitest';
import { registerRevRushRoutes } from '../../server/revrush/routes.js';
import { parseRevRushEvents } from '../../server/revrush/parse.js';
const source = readFileSync(path.join(import.meta.dirname, '../fixtures/revrush/events.json'), 'utf8');
const fixture = JSON.parse(source);
const CONFIG = {
  API_URL_REVRUSH: 'https://feed.invalid/tags',
  API_GCLOUD_TOKEN_REVRUSH: 'fake-revrush-token',
  PLAYFAB_TITLE_ID_ADCOM: '6bf5',
  PLAYFAB_TITLE_ID_AGES: 'dc4bb',
  ASSET_SERVER: 'https://assets.invalid'
};
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const servers = [];
afterEach(() => {
  while (servers.length) servers.pop().close();
});
async function setup({ env = CONFIG, fetchImpl, now = Date.now } = {}) {
  const upstream =
    fetchImpl ||
    vi.fn(async (url) =>
      url === CONFIG.ASSET_SERVER ? json({ titles: { '6bf5': { dataVersion: '6.59' }, dc4bb: { dataVersion: '1.27' } } }) : json(fixture)
    );
  const app = express();
  registerRevRushRoutes(app, { env, fetchImpl: upstream, now, clientOptions: { requestsPerSecond: 10000, maxRetries: 0 } });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  servers.push(server);
  return { get: (title) => fetch(`http://127.0.0.1:${server.address().port}/api/revrush/${title}`), upstream };
}
it('contains no URL-like strings or real environment token in the committed fixture', () => {
  let token = process.env.API_GCLOUD_TOKEN_REVRUSH;
  try {
    token ||= parse(readFileSync(path.join(import.meta.dirname, '../../.env'))).API_GCLOUD_TOKEN_REVRUSH;
  } catch {
    /* CI need not have a private environment. */
  }
  if (/http|www\.|\/\//i.test(source)) throw new Error('RevRush fixture contains a forbidden URL-like value.');
  if (token && source.includes(token)) throw new Error('RevRush fixture contains a forbidden secret.');
});
it('whitelists the response and rejects malformed/disabled windows', () => {
  const list = parseRevRushEvents([
    ...fixture,
    { ...fixture[0], id: 'disabled', isActive: false },
    { ...fixture[0], id: 'bad-date', startTime: 'nope' },
    null
  ]);
  expect(list).toHaveLength(21);
  const raw = structuredClone(fixture[0]);
  raw.privateURL = 'https://private.invalid';
  raw.data.Modal.IconKey = 'https://private.invalid/image';
  raw.data.ModificationPairs.push(null, {
    Original: { ModificationType: 'Variables', EnableConditions: 'bad', Overrides: [{ Key: 123, Value: 1 }] }
  });
  const text = JSON.stringify(parseRevRushEvents([raw]));
  expect(text.includes('https:')).toBe(false);
  expect(text.includes('Unsupported')).toBe(true);
});
it('refuses unknown titles and returns unavailable without configuration', async () => {
  const { get, upstream } = await setup({ env: {} });
  expect((await get('bad')).status).toBe(400);
  expect(await (await get('adcom')).json()).toEqual({ events: [], unavailable: true });
  expect(upstream).not.toHaveBeenCalled();
});
it('uses the exact current asset version and the RevRush-only token header', async () => {
  const { get, upstream } = await setup();
  const response = await get('adcom');
  expect(response.status).toBe(200);
  const data = await response.json();
  expect(data.version).toBe('6.59');
  expect(data.events).toHaveLength(21);
  expect(upstream.mock.calls[1][0]).toBe('https://feed.invalid/tags/6.59/event');
  expect(upstream.mock.calls[1][1].headers._token).toBe('fake-revrush-token');
});
it('caches per version for ten minutes and refreshes after expiry or a version change', async () => {
  let clock = 1000,
    version = '6.59';
  const fetchImpl = vi.fn(async (url) =>
    url === CONFIG.ASSET_SERVER ? json({ titles: { '6bf5': { dataVersion: version } } }) : json(fixture)
  );
  const { get } = await setup({ fetchImpl, now: () => clock });
  await get('adcom');
  await get('adcom');
  expect(fetchImpl.mock.calls.filter(([url]) => url.endsWith('/event'))).toHaveLength(1);
  clock += 600001;
  await get('adcom');
  expect(fetchImpl.mock.calls.filter(([url]) => url.endsWith('/event'))).toHaveLength(2);
  version = '6.60';
  // The asset status is reused for a minute, so the new version is used once that minute has passed.
  await get('adcom');
  expect(fetchImpl.mock.calls.at(-1)[0]).toBe('https://feed.invalid/tags/6.59/event');
  clock += 60001;
  await get('adcom');
  expect(fetchImpl.mock.calls.at(-1)[0]).toBe('https://feed.invalid/tags/6.60/event');
});
it('asks the asset service for its status at most once a minute, for both titles', async () => {
  let clock = 1000;
  const fetchImpl = vi.fn(async (url) =>
    url === CONFIG.ASSET_SERVER ? json({ titles: { '6bf5': { dataVersion: '6.59' }, dc4bb: { dataVersion: '1.27' } } }) : json(fixture)
  );
  const { get } = await setup({ fetchImpl, now: () => clock });
  await Promise.all([get('adcom'), get('ages'), get('adcom')]);
  await get('ages');
  const statusCalls = () => fetchImpl.mock.calls.filter(([url]) => url === CONFIG.ASSET_SERVER).length;
  expect(statusCalls()).toBe(1);
  clock += 60001;
  await get('adcom');
  expect(statusCalls()).toBe(2);
});
it('coalesces concurrent requests for one version', async () => {
  let release;
  const pending = new Promise((resolve) => {
    release = () => resolve(json(fixture));
  });
  const fetchImpl = vi.fn(async (url) => (url === CONFIG.ASSET_SERVER ? json({ titles: { '6bf5': { dataVersion: '6.59' } } }) : pending));
  const { get } = await setup({ fetchImpl });
  const requests = [get('adcom'), get('adcom')];
  await vi.waitFor(() => expect(fetchImpl.mock.calls.filter(([url]) => url.endsWith('/event'))).toHaveLength(1));
  release();
  const responses = await Promise.all(requests);
  for (const response of responses) expect((await response.json()).events).toHaveLength(21);
});
it.each(['network', 'bad-status', 'bad-version', 'bad-shape'])(
  'fails cleanly on %s without exposing private configuration',
  async (kind) => {
    const fetchImpl = vi.fn(async (url) => {
      if (url === CONFIG.ASSET_SERVER)
        return kind === 'bad-status'
          ? json({}, 502)
          : json({ titles: { '6bf5': { dataVersion: kind === 'bad-version' ? '../../secret' : '6.59' } } });
      if (kind === 'network') throw new Error(CONFIG.API_URL_REVRUSH + ' ' + CONFIG.API_GCLOUD_TOKEN_REVRUSH);
      return json(kind === 'bad-shape' ? {} : fixture);
    });
    const { get } = await setup({ fetchImpl });
    const response = await get('adcom');
    expect(await response.json()).toEqual({ events: [], unavailable: true });
  }
);
