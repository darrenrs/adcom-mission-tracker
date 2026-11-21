import { resourceName } from '@/domain/gameText';
import { airdropCycles, airdrops, referenceTimers, type AirdropType } from '@/domain/reference';
import { useSession, type Session } from '@/state/store';
import { box, IconLabel, scienceOf, sectionHeading, shortDuration } from './referenceShared';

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
  const { text: ctx } = session;
  const timers = referenceTimers(ctx);
  const cycles = airdropCycles(ctx);
  const list = airdrops(ctx);
  const pass = ctx.localization['supreme.pass'] ?? 'Supreme Pass';

  return (
    <div className="grid items-start gap-3 lg:grid-cols-2">
      <section aria-labelledby="timers-heading" className={`p-3 ${box}`}>
        <h2 id="timers-heading" className={sectionHeading}>
          Timers
        </h2>
        <dl className="mt-1">
          {timers.warpCooldownSeconds !== null && (
            <Row label="30m warp cooldown">
              {timers.warpViews > 1 ? `${timers.warpViews} per ${shortDuration(timers.warpCooldownSeconds)}` : shortDuration(timers.warpCooldownSeconds)}
            </Row>
          )}
          {timers.freeSeconds !== null && <Row label="Time between frees">{shortDuration(timers.freeSeconds)}</Row>}
          {timers.freeStack !== null && (
            <Row label="Frees stack">
              {timers.freeStack} capsules
              {timers.freeStackWithPass !== null && ` (${timers.freeStackWithPass} with ${pass})`}
            </Row>
          )}
        </dl>
      </section>

      <section aria-labelledby="airdrops-overview-heading" className={`p-3 ${box}`}>
        <h2 id="airdrops-overview-heading" className={sectionHeading}>
          Airdrops
        </h2>
        <ul aria-label="Airdrop types" className="mt-1">
          {list.map((airdrop, index) => {
            const { name, iconUrl } = airdropLabel(session, airdrop.type);
            return (
              <li key={index} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 border-t border-line py-2 text-sm first:border-t-0">
                <IconLabel src={iconUrl}>{name}</IconLabel>
                <span className="text-muted tabular-nums">
                  {airdrop.adsPerCycle !== null ? `${airdrop.adsPerCycle} ads per cycle` : 'No ad'} · {airdrop.weight}% weight
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* The cycles sit in their own box, apart from the airdrop types (owner, 21 November). */}
      {(cycles.claimSeconds !== null || cycles.adSeconds !== null || cycles.startRank > 1) && (
        <section aria-labelledby="airdrop-cycles-heading" className={`p-3 ${box}`}>
          <h2 id="airdrop-cycles-heading" className={sectionHeading}>
            Airdrop cycles
          </h2>
          <dl className="mt-1">
            {cycles.claimSeconds !== null && <Row label="Primary cycle">{shortDuration(cycles.claimSeconds)}</Row>}
            {cycles.adSeconds !== null && <Row label="Ad cycle">{shortDuration(cycles.adSeconds)}</Row>}
            {cycles.startRank > 1 && <Row label="First airdrops">Rank {cycles.startRank}</Row>}
          </dl>
        </section>
      )}
    </div>
  );
}
