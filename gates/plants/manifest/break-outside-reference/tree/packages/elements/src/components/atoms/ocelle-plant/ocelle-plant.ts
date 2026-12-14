import { LitElement } from "lit";

/**
 * A plant element whose every public member has a description (specs/045-manifest-dist-paths research.md R-06).
 *
 * @tagname ocelle-plant
 */
export class OcellePlant extends LitElement {
  static override properties = { tone: { attribute: false } };

  /** The tone of the plant. */
  declare tone: string | undefined;
}
export type { Outside } from "../../../../outside.ts";
