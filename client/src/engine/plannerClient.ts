import type { BestSplitInput, BestSplitResult, PlannerInput, PlanResult } from './planner';
import type { PlannerRequest, PlannerResponse } from './plannerWorker';
let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, { resolve(value: PlanResult | BestSplitResult): void; reject(reason: Error): void }>();
function request(kind: 'run' | 'best', input: PlannerInput | BestSplitInput): Promise<PlanResult | BestSplitResult> {
  if (!worker) {
    worker = new Worker(new URL('./plannerWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<PlannerResponse>) => {
      const task = pending.get(data.id);
      pending.delete(data.id);
      if ('error' in data) task?.reject(new Error(data.error));
      else task?.resolve(data.result);
    };
    worker.onerror = () => {
      for (const task of pending.values()) task.reject(new Error('Planner worker failed.'));
      pending.clear();
      worker?.terminate();
      worker = null;
    };
  }
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker!.postMessage({ id, kind, input } as PlannerRequest);
  });
}
export const requestPlan = (input: PlannerInput) => request('run', input) as Promise<PlanResult>;
export const requestBestSplit = (input: BestSplitInput) => request('best', input) as Promise<BestSplitResult>;
