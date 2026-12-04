export interface HostedPlantsAssignment {
  readonly lane: string;
  readonly keys: readonly string[];
}

export interface HostedPlantsPlan {
  readonly assignments: readonly HostedPlantsAssignment[];
  readonly outputs: Readonly<Record<string, string>>;
  readonly unresolved: readonly string[];
}

/** Plan browser assignments and the bounded serialized dispatch from independently verified inputs. */
export function planHostedPlants(_evidence: unknown): HostedPlantsPlan {
  return { assignments: [], outputs: {}, unresolved: ["Not implemented"] };
}
