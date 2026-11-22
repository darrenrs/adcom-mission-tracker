/**
 * Express's `trust proxy` setting, from TRUST_PROXY. It decides which X-Forwarded-For entries count, so req.ip is the
 * visitor's address behind a reverse proxy but cannot be forged by a visitor who connects directly.
 * The default trusts only proxies on loopback and private networks, such as a host proxy reaching the Docker container.
 * TRUST_PROXY accepts what Express accepts: a hop count ("2"), "true"/"false", or a comma-separated list of addresses or ranges.
 */
export function trustProxySetting(env = process.env) {
  const value = (env.TRUST_PROXY || '').trim();
  if (!value) return 'loopback, linklocal, uniquelocal';
  if (/^\d+$/.test(value)) return Number(value);
  if (value === 'true' || value === 'false') return value === 'true';
  return value;
}
