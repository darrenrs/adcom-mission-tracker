import { resourceName } from '@/domain/gameText';
import { airdropCycles, airdrops, referenceTimers, type AirdropType } from '@/domain/reference';
import { Check } from 'lucide-react';
import { useSession, type Session } from '@/state/store';
import { bodyCell, bodyRow, box, headCell, headRow, scienceOf, sectionHeading, shortDuration, tableClass } from './referenceShared';

/** An airdrop type's name and icon, in the mode's words. */
export function airdropLabel(session: Session, type: AirdropType): { name: string; iconUrl: string | null } {
  const { text: ctx, assets } = session;
  switch (type) {
    case 'CoreResource': {
      const first = ctx.balance.Resources?.[0]?.Id;
      return { name: 'Random resource', iconUrl: first ? assets.iconUrl(`${first}.png`) : null };
    }
    case 'PrimaryCurrency':
      return { name: String(resourceName(ctx, 'comrade') ?? 'Comrades'), iconUrl: assets.iconUrl('comrade.png') };
    case 'SoftCurrency':
      return scienceOf(session);
    case 'HardCurrency':
      return { name: String(resourceName(ctx, 'gold') ?? 'Gold'), iconUrl: assets.active('shared/gold.png') };
  }
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-t border-line py-2 first:border-t-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-sm font-medium tabular-nums">{children}</dd>
    </div>
  );
}

/** Timers and airdrops, the facts the old tracker's Balance Information pop-up kept. */
export function OverviewPanel() {
  const session = useSession();
  const { text: ctx, assets } = session;
  const timers = referenceTimers(ctx);
  const cycles = airdropCycles(ctx);
  const list = airdrops(ctx);
  const pass = ctx.localization['supreme.pass'] ?? 'Supreme Pass';
  // The random resource is any industry's resource: the Nth resource belongs to the Nth industry.
  const resourceIcons = (ctx.balance.Resources ?? []).slice(0, ctx.balance.Industries?.length ?? 0).map((resource) => assets.iconUrl(`${resource.Id}.png`));

  return (
    <div className="grid items-start gap-3 lg:grid-cols-2">
      <section aria-labelledby="timers-heading" className={`p-3 ${box}`}>
        <h2 id="timers-heading" className={sectionHeading}>
          Timers
        </h2>
        <dl className="mt-1">
          {timers.warpCooldownSeconds !== null && (
            <Row label="Free warp cooldown">
              {timers.warpViews > 1 ? `${timers.warpViews} per ${shortDuration(timers.warpCooldownSeconds)}` : shortDuration(timers.warpCooldownSeconds)}
            </Row>
          )}
          {timers.freeSeconds !== null && <Row label="Time between free capsules">{shortDuration(timers.freeSeconds)}</Row>}
          {timers.freeStack !== null && <Row label="Max stacked frees">{timers.freeStack}</Row>}
          {timers.freeStackWithPass !== null && <Row label={`Max stacked frees (${pass})`}>{timers.freeStackWithPass}</Row>}
          {cycles.claimSeconds !== null && <Row label="Airdrop cycle cooldown">{shortDuration(cycles.claimSeconds)}</Row>}
          {cycles.adSeconds !== null && <Row label="Ad cycle cooldown">{shortDuration(cycles.adSeconds)}</Row>}
        </dl>
      </section>

      <section aria-labelledby="airdrops-overview-heading" className={`p-3 ${box}`}>
        <h2 id="airdrops-overview-heading" className={sectionHeading}>
          Airdrops
        </h2>
        <table aria-label="Airdrop types" className={`mt-1 ${tableClass}`}>
          <thead>
            <tr className={headRow}>
              <th className={headCell}>
                <span className="sr-only">Icon</span>
              </th>
              <th className={headCell}>Name</th>
              <th className={`${headCell} text-center`}>Ad</th>
              <th className={`${headCell} text-right`}>Weight</th>
            </tr>
          </thead>
          <tbody>
            {list.map((airdrop, index) => {
              const { name, iconUrl } = airdropLabel(session, airdrop.type);
              const icons = airdrop.type === 'CoreResource' ? resourceIcons : iconUrl ? [iconUrl] : [];
              return (
                <tr key={index} className={`${bodyRow} align-middle`}>
                  <td className={bodyCell}>
                    <span className="flex flex-wrap items-center gap-0.5">
                      {icons.map((src) => (
                        <img key={src} src={src} alt="" width={20} height={20} loading="lazy" className="size-5 shrink-0 object-contain" />
                      ))}
                    </span>
                  </td>
                  <td className={bodyCell}>{name}</td>
                  <td className={`${bodyCell} text-center`}>
                    {airdrop.isAd && <Check aria-label="Ad airdrop" size={16} className="inline text-success" />}
                  </td>
                  <td className={`${bodyCell} text-right tabular-nums`}>{airdrop.weight}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
