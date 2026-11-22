import { bestSplit, runPlan, type BestSplitInput, type BestSplitResult, type PlannerInput, type PlanResult } from './planner';
export type PlannerRequest = { id: number; kind: 'run'; input: PlannerInput } | { id: number; kind: 'best'; input: BestSplitInput };
export type PlannerResponse = { id: number; result: PlanResult | BestSplitResult } | { id: number; error: string };
self.onmessage = ({ data }: MessageEvent<PlannerRequest>) => {
  try {
    self.postMessage({ id: data.id, result: data.kind === 'best' ? bestSplit(data.input) : runPlan(data.input) } satisfies PlannerResponse);
  } catch (error) {
    self.postMessage({ id: data.id, error: error instanceof Error ? error.message : 'Plan failed.' } satisfies PlannerResponse);
  }
};
