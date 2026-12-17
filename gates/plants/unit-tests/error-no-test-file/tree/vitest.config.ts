// The plant's config replaces the repository's with one whose include matches nothing: no project finds a test
// file, so the gate could not run with "no test file found" (FR-004), which is what this plant checks.
import { defineConfig } from "vitest/config";

export default defineConfig({ test: { include: [] } });