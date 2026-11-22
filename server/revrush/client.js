import { LeaderboardClient } from '../leaderboard/client.js';
/** Uses the existing bounded transport, with the RevRush-specific private configuration only. */
export class RevRushClient {
  constructor({ env = process.env, fetchImpl = fetch, clientOptions = {}, logger = { info() {}, warn() {}, error() {} } } = {}) {
    this.available = Boolean(env.API_URL_REVRUSH && env.API_GCLOUD_TOKEN_REVRUSH);
    if (this.available)
      this.transport = new LeaderboardClient({
        baseUrl: env.API_URL_REVRUSH.replace(/\/+$/, ''),
        token: env.API_GCLOUD_TOKEN_REVRUSH,
        env,
        fetchImpl,
        logger,
        maxConcurrency: 1,
        requestsPerSecond: 2,
        ...clientOptions
      });
  }
  async events(version) {
    if (!this.available || !/^\d+(?:\.\d+){1,2}$/.test(version)) throw new Error('RevRush unavailable');
    return this.transport.get(`/${encodeURIComponent(version)}/event`, { operation: 'revrush-events' });
  }
}
