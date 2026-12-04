export interface ComparisonPins {
  readonly repository: string;
  readonly workflow: string;
  readonly runId: string;
  readonly attempt: number;
  readonly prHead: string;
  readonly prBase: string;
  readonly merge: string;
  readonly sourceHead: string;
  readonly sourceBase: string;
  readonly sourceTree: string;
  readonly runtime: string;
}

export interface Arm {
  readonly name: string;
  readonly selectors: readonly string[];
  readonly ranges: readonly string[];
  readonly verdict: 0 | 1;
}

export interface CoverageWitness {
  readonly mutantPath: string;
  readonly static?: true;
  readonly testFile?: string;
  readonly testName?: string;
}

export interface CompactComparisonPlan {
  readonly pins: ComparisonPins;
  readonly arms: readonly Arm[];
  readonly witnesses: readonly CoverageWitness[];
}

export interface HostedJob {
  readonly id: number;
  readonly name: string;
  readonly attempt: number;
  readonly status: string;
  readonly conclusion: string | null;
  readonly elapsedMs: number | null;
}

export interface HostedArtifact {
  readonly id: number;
  readonly name: string;
  readonly runId: string;
  readonly expired: boolean;
}

export interface FirstUseMeasurement {
  readonly previousEvidence: boolean;
  readonly completePlan: boolean;
  readonly expectedEligibilityJobs: readonly string[];
  readonly observedEligibilityJobs: readonly string[];
}

interface ComparisonResult {
  readonly matched: boolean;
  readonly reason?: string;
  readonly verdict?: number;
  readonly baselineMs?: { readonly controls: number; readonly candidate: number };
}

export function compareMutationCompactShadow(
  _expected: CompactComparisonPlan,
  _receipts: readonly unknown[],
  _jobs: readonly HostedJob[],
  _artifacts: readonly HostedArtifact[],
): ComparisonResult {
  return { matched: false };
}

export function provesFirstUseMeasurement(_measurement: FirstUseMeasurement): boolean {
  return false;
}
