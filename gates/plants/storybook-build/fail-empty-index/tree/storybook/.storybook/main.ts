// The plant's configuration narrows the stories glob to ../stories/, which this plant replaces with story files
// that export no story: the build succeeds and the built index holds no story (FR-001, US1 scenario 4). Without
// the narrowing, the co-located component stories (packages/elements/src/components) keep the index populated.
import { fileURLToPath } from "node:url";
import type { StorybookConfig } from "@storybook/html-vite";

// Vite's cache of the root being built, below its ignored storybook/.cache/ (specs/006-storybook-workbench research.md
// R-16): never in the storybook/node_modules a plant root shares with the repository.
const cacheDir = fileURLToPath(new URL("../.cache/vite", import.meta.url));

const config: StorybookConfig = {
  framework: { name: "@storybook/html-vite", options: {} },
  stories: ["../stories/*.stories.ts"],
  staticDirs: ["../.generated"],
  core: { disableTelemetry: true },
  features: {
    highlight: false,
    backgrounds: false,
    measure: false,
    outline: false,
    viewport: false,
    actions: false,
    controls: false,
    interactions: false,
  },
  viteFinal: (vite) => ({ ...vite, cacheDir }),
};

export default config;