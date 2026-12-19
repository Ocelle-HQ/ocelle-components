import type { Meta, StoryObj } from "@storybook/html-vite";
import "../../packages/elements/src/components/molecules/ocelle-action-row/ocelle-action-row.ts";
import "../../packages/elements/src/components/atoms/ocelle-button/ocelle-button.ts";
import "../../packages/elements/src/components/organisms/ocelle-drawer/ocelle-drawer.ts";
import "../../packages/elements/src/components/atoms/ocelle-form-select/ocelle-form-select.ts";
import "../../packages/elements/src/components/molecules/ocelle-list-detail/ocelle-list-detail.ts";
import "../../packages/elements/src/components/atoms/ocelle-notice/ocelle-notice.ts";
import "../../packages/elements/src/components/atoms/ocelle-status-indicator/ocelle-status-indicator.ts";
import "../../packages/elements/src/components/organisms/ocelle-workflow-canvas/ocelle-workflow-canvas.ts";
import { renderWorkflowStudioAuthoring } from "./workflow-studio-authoring.ts";
import "./workflow-studio.css";

const meta: Meta = { title: "Workflow Studio/Authoring" };
export default meta;

export const Journey: StoryObj = {
  render: () => renderWorkflowStudioAuthoring().root,
};
