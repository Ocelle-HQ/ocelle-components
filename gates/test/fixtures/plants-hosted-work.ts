import { createHash } from "node:crypto";

interface FixtureTested {
  readonly checkout: unknown;
  readonly apiPrHead: string;
  readonly runId: number;
  readonly attempt: number;
}

/** Make the test fixtures' independent one-story build inventory without using either receipt. */
export function fixturePreparedWork(
  tested: FixtureTested, cases: readonly { readonly caseId: string; readonly caseInputBytesDigest: string; readonly earlyInputError: boolean }[],
) {
  const runsBrowserWork = cases.filter(({ earlyInputError }) => earlyInputError !== true);
  const jobs = runsBrowserWork.map(({ caseId }, index) => {
    const id = index + 1000;
    return {
      id, name: `prepare-${caseId}`, role: "preparation", headSha: tested.apiPrHead,
      runId: tested.runId, attempt: tested.attempt, status: "completed", conclusion: "success",
      startedAt: "2026-01-15T01:00:00Z", completedAt: "2026-01-15T01:01:00Z",
      upload: { artifactId: id + 1000, digest: createHash("sha256").update(caseId).digest("hex") },
    };
  });
  const casePlans = runsBrowserWork.map(({ caseId, caseInputBytesDigest }, index) => {
    const producer = jobs[index];
    const role = caseId.split("/")[0];
    if (producer === undefined || (role !== "visual" && role !== "axe")) throw new Error("invalid browser fixture");
    const preparationId = `prepared-${caseId}`;
    const engines = ["docker", "podman"];
    const scheduledKeys = ["light", "dark"].flatMap((theme) => role === "axe" ? [`${caseId}|sample|${theme}`]
      : engines.flatMap((engine) => ["run-1", "run-2"].map((run) => `${caseId}|sample|${theme}|${engine}|${run}`)));
    const inputDigest = createHash("sha256").update(`${caseId} post-overlay input`).digest("hex");
    const preparation = {
      id: preparationId, caseId, caseInputBytesDigest, producer: producer.name, inputDigest,
      compressedBytes: 32_768, verifiedCompressedBytes: 32_768,
      receipt: { checkout: tested.checkout, runId: tested.runId, attempt: tested.attempt,
        jobId: producer.id, artifactId: producer.upload.artifactId, digest: producer.upload.digest },
      index: { v: 5, entries: { sample: { id: "sample", type: "story" } } },
      inventoryWitness: { schema: "hosted-plants-build-inventory/v1", source: "independent-post-overlay-discovery",
        checkout: tested.checkout, inputDigest, storyIds: ["sample"], complete: true, caseId, caseInputBytesDigest },
    };
    return { caseId, role, preparationId, engines, preparation, scheduledKeys, omittedKeys: [] as string[] };
  });
  const earlyInputCases = cases.filter(({ earlyInputError }) => earlyInputError === true).map(({ caseId, caseInputBytesDigest }) => ({
    caseId, caseInputBytesDigest, checkout: tested.checkout, runId: tested.runId, attempt: tested.attempt,
  }));
  return { jobs, cases: casePlans, earlyInputCases };
}
