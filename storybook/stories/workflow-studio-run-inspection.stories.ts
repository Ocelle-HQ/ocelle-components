import type { Meta, StoryObj } from "@storybook/html-vite";
import "../../packages/elements/src/components/atoms/ocelle-button/index.ts";
import "../../packages/elements/src/ocelle-dialog.ts";
import "../../packages/elements/src/ocelle-event-timeline.ts";
import "../../packages/elements/src/ocelle-fact.ts";
import "../../packages/elements/src/ocelle-facts.ts";
import "../../packages/elements/src/ocelle-form-select.ts";
import "../../packages/elements/src/ocelle-form-textarea.ts";
import "../../packages/elements/src/ocelle-list-detail.ts";
import "../../packages/elements/src/ocelle-status-indicator.ts";
import "../../packages/elements/src/ocelle-timeline-event.ts";
import "../../packages/elements/src/ocelle-workflow-canvas.ts";
import { renderWorkflowStudioRunInspection } from "./workflow-studio-run-inspection.ts";
import "./workflow-studio.css";

const meta: Meta = { title: "Workflow Studio/Run inspection" };
export default meta;

export const Journey: StoryObj = {
  render: () => renderWorkflowStudioRunInspection().root,
};
