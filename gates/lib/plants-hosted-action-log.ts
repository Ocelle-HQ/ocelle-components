export function hostedActionTimestamp(value: unknown): number {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(value)) return Number.NaN;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 19) === value.slice(0, 19) ? time : Number.NaN;
}

export interface Window {
  readonly start: number;
  readonly end: number;
}

interface Line {
  readonly time: number;
  readonly text: string;
  readonly raw: string;
}

export function originalHostedActionLogLines(log: string): Line[] {
  return log.replace(/^\uFEFF/, "").split(/\r?\n/).flatMap((line): Line[] => {
    const boundary = line.indexOf(" ");
    if (boundary < 0) return [];
    return [{ time: hostedActionTimestamp(line.slice(0, boundary)), text: line.slice(boundary + 1), raw: line }];
  });
}

export function hostedActionLogLineInStep(time: number, window: Window): boolean {
  // REST step times have whole-second precision, while runner log timestamps have fractional seconds.
  const second = Math.floor(time / 1000) * 1000;
  return window.start <= second && second <= window.end;
}

