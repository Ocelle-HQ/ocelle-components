/** The two input files after the CLI has verified their identity and kind. */
export interface ManifestChange {
  readonly base: string;
  readonly current: string;
}

type Impact = "formatting" | "description" | "elements-exports" | "full";
type Fields = Record<string, unknown>;

export const elementsManifest = "packages/elements/package.json";

function commonFields(): string[] {
  return ["name", "private", "type", "description", "scripts"];
}

function publishedFields(): string[] {
  return [...commonFields(), "version", "exports", "files", "license", "repository", "publishConfig"];
}

function manifestShape(path: string): { name: string; fields: string[] } | undefined {
  switch (path) {
    case "package.json":
      return { name: "ocelle-components", fields: [...commonFields(), "packageManager", "engines", "devDependencies"] };
    case elementsManifest:
      return { name: "@ocelle/elements", fields: [...publishedFields(), "customElements", "dependencies", "peerDependencies", "devDependencies"] };
    case "packages/tokens/package.json":
      return { name: "@ocelle/tokens", fields: publishedFields() };
    case "packages/styles/package.json":
      return { name: "@ocelle/styles", fields: [...publishedFields(), "peerDependencies"] };
    case "storybook/package.json":
      return { name: "@ocelle/storybook", fields: [...commonFields(), "version", "devDependencies"] };
  }
  return undefined;
}

export function isAffectedManifest(path: string): boolean {
  return manifestShape(path) !== undefined;
}

function object(value: unknown): value is Fields {
  // Only parsed JSON values reach this guard. Object preserves their identity only for objects and arrays.
  return Object(value) === value && !Array.isArray(value);
}

const string = (value: unknown): boolean => typeof value === "string";
const strings = (value: unknown): value is Fields => object(value) && Object.values(value).every(string);
function validField(key: string, value: unknown): boolean {
  switch (key) {
    case "name":
    case "type":
    case "description":
    case "version":
    case "packageManager":
    case "customElements":
    case "license":
      return string(value);
    case "scripts":
    case "engines":
    case "dependencies":
    case "devDependencies":
    case "peerDependencies":
    case "exports":
      return strings(value);
    case "private":
      return typeof value === "boolean";
    case "files":
      return Array.isArray(value) && value.every(string);
    case "repository":
      return strings(value) && Object.keys(value).every((subkey) => subkey === "type" || subkey === "url" || subkey === "directory");
    case "publishConfig":
      return strings(value) && Object.keys(value).every((subkey) => subkey === "access" || subkey === "registry");
    default:
      // Stryker disable next-line BooleanLiteral: equivalent, the sole call checks a private allowlist whose union is exactly the switch cases.
      return false;
  }
}

/** Round-trip the token text to reject duplicate keys or any representation that would otherwise lose information. */
function manifest(path: string, text: string): Fields | undefined {
  const shape = manifestShape(path);
  if (shape === undefined) return undefined;
  try {
    const data: unknown = JSON.parse(text);
    if (!object(data) || data.name !== shape.name || data.type !== "module" || (path !== "package.json" && typeof data.version !== "string")) return undefined;
    // A valid JSON escape never has a line terminator immediately after the backslash.
    const tokenText = text.replace(/"(?:[^"\\]|\\.)*"|[ \t\r\n]/g, (token) => token.trim());
    if (JSON.stringify(data) !== tokenText) return undefined;
    return Object.entries(data).every(([key, value]) => shape.fields.includes(key) && validField(key, value)) ? data : undefined;
  } catch {
    // An unreadable manifest requires full selection.
  }
  return undefined;
}

function without(data: Fields, field: string): string {
  return JSON.stringify(Object.entries(data).filter(([key]) => key !== field));
}

function literalExports(value: unknown): value is Record<string, string> {
  if (!object(value) || value["."] !== "./dist/index.js") return false;
  const relative = /^\.\/(?:[a-zA-Z\d_-]+\/)*[a-zA-Z\d_-]+(?:\.[a-zA-Z\d_-]+)+$/;
  return Object.entries(value).every(([key, target]) => (key === "." || relative.test(key)) && typeof target === "string" && relative.test(target));
}

function additionalElementExports(base: unknown, current: unknown): boolean {
  if (!literalExports(base) || !literalExports(current)) return false;
  const original = Object.entries(base);
  let matched = 0;
  let added = 0;
  for (const [key, target] of Object.entries(current)) {
    if (Object.hasOwn(base, key)) {
      if (original[matched]?.[0] !== key || base[key] !== target) return false;
      matched += 1;
      continue;
    }
    const name = key.slice(2);
    if (!/^ocelle-[a-z\d]+(?:-[a-z\d]+)*\.js$/.test(name) || target !== `./dist/${name}`) return false;
    added += 1;
  }
  return matched === original.length && added > 0;
}

export function manifestImpact(path: string, change: ManifestChange | undefined): Impact {
  if (change === undefined) return "full";
  const base = manifest(path, change.base);
  const current = manifest(path, change.current);
  if (base === undefined || current === undefined) return "full";
  if (JSON.stringify(base) === JSON.stringify(current)) return "formatting";
  if (base.description !== current.description && without(base, "description") === without(current, "description")) return "description";
  if (path === elementsManifest && without(base, "exports") === without(current, "exports") && additionalElementExports(base.exports, current.exports)) {
    return "elements-exports";
  }
  return "full";
}
