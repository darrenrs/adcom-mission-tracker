import { useEffect, useState, type FormEvent } from 'react';
import { inputClass } from '../ui/inputStyles';
import { formatAmount } from '../domain/inputSteps';
import { TITLES } from '../domain/titles';

type Auth = { authenticated: boolean; configured?: boolean; csrf?: string };
type TitleStatus = { key: 'adcom' | 'ages'; id: string; dataVersion: string; jobCompleteAt: string | null };
const button = 'min-h-control rounded-lg bg-accent px-4 py-2 font-semibold text-white disabled:opacity-50';

export function AdminApp() {
  const [auth, setAuth] = useState<Auth | null>(null);
  const [titles, setTitles] = useState<TitleStatus[]>([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [version, setVersion] = useState('');
  const [password, setPassword] = useState('');
  const [downgrade, setDowngrade] = useState(false);
  async function refreshStatus() {
    setRefreshing(true);
    try {
      const response = await fetch('api/admin/status');
      if (response.status === 401) {
        setAuth({ authenticated: false });
        setTitles([]);
        return;
      }
      if (!response.ok) throw new Error('Could not refresh asset status.');
      const data = (await response.json()) as { titles: TitleStatus[] };
      setTitles(data.titles);
      setTitle((current) => current || data.titles[0]?.id || '');
    } catch {
      setMessage('Could not refresh asset status. Try again.');
    } finally {
      setRefreshing(false);
    }
  }
  useEffect(() => {
    let active = true;
    void fetch('api/admin/session')
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((data: Auth) => {
        if (active) setAuth(data);
      })
      .catch(() => {
        if (active) setMessage('Could not check sign-in. Reload to try again.');
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (auth?.authenticated) void refreshStatus();
  }, [auth?.authenticated]);
  async function update(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('Updating data…');
    try {
      const response = await fetch('api/admin/data-file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-CSRF': auth?.csrf || '' },
        body: JSON.stringify({ title, version, password, allowDowngrade: downgrade }),
        signal: AbortSignal.timeout(125_000)
      });
      if (response.status === 401) {
        setAuth({ authenticated: false });
        setTitles([]);
        setMessage('Your session expired. Sign in again.');
        return;
      }
      if ([408, 504, 524].includes(response.status))
        setMessage('Timed out; the update may still be running in the background. Refresh status to check.');
      else setMessage(response.ok ? 'Update finished.' : 'The asset update failed. Check the version and asset password, then try again.');
    } catch (error) {
      setMessage(
        error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name)
          ? 'Timed out; the update may still be running in the background. Refresh status to check.'
          : 'Could not contact the server. Refresh status before trying again.'
      );
    } finally {
      setPassword('');
      setBusy(false);
      await refreshStatus();
    }
  }
  async function logout() {
    try {
      const response = await fetch('api/admin/logout', { method: 'POST', headers: { 'X-Admin-CSRF': auth?.csrf || '' } });
      if (response.ok || response.status === 401) {
        setAuth({ authenticated: false, configured: true });
        setTitles([]);
        setPassword('');
        setMessage('');
      } else setMessage('Could not sign out. Try again.');
    } catch {
      setMessage('Could not sign out. Try again.');
    }
  }
  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl space-y-6 p-4 sm:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
        <div>
          <p className="text-sm text-muted">AdVenture Mission Tracker</p>
          <h1 className="font-display text-3xl">Data administration</h1>
        </div>
        {auth?.authenticated && (
          <button className="min-h-control rounded-lg border border-line px-3" onClick={() => void logout()}>
            Sign out
          </button>
        )}
      </header>
      {!auth && <p>Checking sign-in…</p>}
      {auth && !auth.authenticated && (
        <section className="space-y-4 rounded-xl border border-line bg-surface p-5">
          <h2 className="text-lg font-semibold">Admin sign-in</h2>
          {auth.configured === false ? (
            <p className="text-muted">Discord admin sign-in has not been configured.</p>
          ) : (
            <a className={`${button} inline-flex items-center`} href="api/admin/auth/start">
              Sign in with Discord
            </a>
          )}
        </section>
      )}
      {auth?.authenticated && (
        <>
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">Game data</h2>
              <button
                disabled={refreshing}
                onClick={() => void refreshStatus()}
                className="min-h-control rounded-lg border border-line px-3"
              >
                {refreshing ? 'Refreshing…' : 'Refresh status'}
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {titles.map((item) => (
                <article key={item.key} className="space-y-1 rounded-xl border border-line bg-surface p-4">
                  <h3 className="font-semibold">{item.key === 'adcom' ? 'AdVenture Communist' : 'AdVenture Ages'}</h3>
                  <p>
                    Version{' '}
                    {item.dataVersion
                      .split('.')
                      .map((n) => (/^\d+$/.test(n) ? formatAmount(Number(n), TITLES.adcom.powers) : n))
                      .join('.')}
                  </p>
                  <p className="text-sm text-muted">
                    Last update:{' '}
                    {item.jobCompleteAt && Number.isFinite(Date.parse(item.jobCompleteAt))
                      ? new Date(item.jobCompleteAt).toLocaleString()
                      : 'Unknown'}
                  </p>
                </article>
              ))}
            </div>
          </section>
          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="mb-4 text-lg font-semibold">Update game data</h2>
            <form onSubmit={(event) => void update(event)} className="grid gap-4">
              <label className="grid gap-1">
                Game
                <select className={inputClass} value={title} onChange={(event) => setTitle(event.target.value)} required disabled={busy}>
                  {titles.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.key === 'adcom' ? 'AdVenture Communist' : 'AdVenture Ages'}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1">
                Data version
                <input
                  className={inputClass}
                  placeholder="6.59"
                  pattern="[0-9]+(\.[0-9]+){1,3}"
                  value={version}
                  onChange={(event) => setVersion(event.target.value)}
                  required
                  disabled={busy}
                />
              </label>
              <label className="grid gap-1">
                Asset server password
                <input
                  className={inputClass}
                  type="password"
                  autoComplete="off"
                  maxLength={1024}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  disabled={busy}
                />
              </label>
              <label className="flex min-h-control items-center gap-2">
                <input type="checkbox" checked={downgrade} onChange={(event) => setDowngrade(event.target.checked)} disabled={busy} />
                Allow downgrade
              </label>
              <button className={button} disabled={busy || !titles.length}>
                {busy ? 'Updating…' : 'Update data'}
              </button>
            </form>
          </section>
        </>
      )}
      <p role="status" className="min-h-6 text-sm text-muted">
        {message}
      </p>
    </main>
  );
}
