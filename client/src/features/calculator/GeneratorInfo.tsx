import { generatorDetails } from '@/domain/researchers';
import type { Generator } from '@/domain/types';
import { navigate } from '@/state/navigation';
import { useSession } from '@/state/store';
import { GeneratorDetailsView } from './GeneratorDetailsView';

/** Everything about one generator at the current researcher levels. Game View and Production both show this. */
export function GeneratorInfo({ generator }: { generator: Generator }) {
  const { text: ctx, assets, form, abGroups } = useSession();
  return (
    <GeneratorDetailsView details={generatorDetails(ctx, assets, generator, form, abGroups)}>
      <div className="text-center">
        <button
          type="button"
          data-testid="custom-objective-link"
          className="min-h-control text-sm font-medium text-accent underline-offset-2 hover:underline"
          onClick={() => navigate({ view: 'production', tab: 'objective', objective: generator.Id, mission: null })}
        >
          Click to set custom objective
        </button>
      </div>
    </GeneratorDetailsView>
  );
}
