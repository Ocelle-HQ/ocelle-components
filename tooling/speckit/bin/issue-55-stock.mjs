export const payload = "7200ba9edcbdebe26fcfe2486a7831e60caf93ad";
export const historyBase = "b594b7e98bb5480aad9cc8dcf0bd3f7f378f920f";

export function selectRows() {
  return [];
}

export function admitRow() {
  return true;
}

export function readBounded() {
  return { state: "complete", sha256: "", bytes: 0 };
}

export function reportExit() {
  return 0;
}
