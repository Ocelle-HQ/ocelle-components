export interface HostedPlantsVerdict {
  readonly exit: 0 | 1 | 2;
  readonly findings: readonly string[];
  readonly unresolved: readonly string[];
}

/** Verify the live repository contract and the completed control and staged evidence. */
export async function verifyHostedPlants(_root: string, _evidence: unknown): Promise<HostedPlantsVerdict> {
  return { exit: 2, findings: [], unresolved: ["Not implemented"] };
}
