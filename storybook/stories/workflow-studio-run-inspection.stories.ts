import type { Meta, StoryObj } from "@storybook/html-vite";
import "../../packages/elements/src/components/atoms/ocelle-button/ocelle-button.ts";
import "../../packages/elements/src/components/organisms/ocelle-dialog/ocelle-dialog.ts";
import "../../packages/elements/src/components/molecules/ocelle-event-timeline/ocelle-event-timeline.ts";
import "../../packages/elements/src/components/atoms/ocelle-fact/ocelle-fact.ts";
import "../../packages/elements/src/components/molecules/ocelle-facts/ocelle-facts.ts";
import "../../packages/elements/src/components/atoms/ocelle-form-select/ocelle-form-select.ts";
import "../../packages/elements/src/components/atoms/ocelle-form-textarea/ocelle-form-textarea.ts";
import "../../packages/elements/src/components/molecules/ocelle-list-detail/ocelle-list-detail.ts";
import "../../packages/elements/src/components/atoms/ocelle-status-indicator/ocelle-status-indicator.ts";
import "../../packages/elements/src/components/atoms/ocelle-timeline-event/ocelle-timeline-event.ts";
import "../../packages/elements/src/components/organisms/ocelle-workflow-canvas/ocelle-workflow-canvas.ts";
import { renderWorkflowStudioRunInspection } from "./workflow-studio-run-inspection.ts";
import "./workflow-studio.css";

const meta: Meta = { title: "Workflow Studio/Run inspection" };
export default meta;

export const Journey: StoryObj = {
  render: () => renderWorkflowStudioRunInspection().root,
};
