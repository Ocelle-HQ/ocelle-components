import type { Meta, StoryObj } from "@storybook/html-vite";
import "../../packages/elements/src/components/molecules/ocelle-action-row/ocelle-action-row.ts";
import "../../packages/elements/src/components/atoms/ocelle-button/ocelle-button.ts";
import "../../packages/elements/src/components/atoms/ocelle-code-block/ocelle-code-block.ts";
import "../../packages/elements/src/components/organisms/ocelle-dialog/ocelle-dialog.ts";
import "../../packages/elements/src/components/atoms/ocelle-fact/ocelle-fact.ts";
import "../../packages/elements/src/components/molecules/ocelle-facts/ocelle-facts.ts";
import "../../packages/elements/src/components/atoms/ocelle-form-select/ocelle-form-select.ts";
import "../../packages/elements/src/components/molecules/ocelle-list-detail/ocelle-list-detail.ts";
import "../../packages/elements/src/components/atoms/ocelle-notice/ocelle-notice.ts";
import { renderWorkflowStudioCatalogUpgrades } from "./workflow-studio-catalog-upgrades.ts";
import "./workflow-studio.css";

const meta: Meta = { title: "Workflow Studio/Catalog upgrades" };
export default meta;

export const Journey: StoryObj = {
  render: () => renderWorkflowStudioCatalogUpgrades().root,
};
