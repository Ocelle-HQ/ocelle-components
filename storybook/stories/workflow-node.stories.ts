import type { Meta, StoryObj } from "@storybook/html-vite";
import "../../packages/elements/src/ocelle-workflow-node.ts";

const meta: Meta = { title: "Elements/ocelle-workflow-node" };
export default meta;

const review = {
  nodeId: "review-12",
  label: "Security review",
  kind: "Approval",
  accountableRole: "Reviewer",
  outcomes: ["Approved", "Rejected"],
};

const planning = {
  nodeId: "plan-8",
  label: "Plan rollout",
  kind: "Planning",
  accountableRole: "Coordinator",
  outcomes: ["Plan ready"],
};

const narrowReview = {
  ...review,
  label: "Review the complete security evidence for the next privileged deployment",
  accountableRole: "Reviewer accountable for authentication and release readiness",
  outcomes: ["Approved for the staged production rollout", "EscalateToReleaseTeamForIndependentProductionVerification"],
};

interface State {
  readonly selected?: boolean;
  readonly waiting?: boolean;
  readonly invalid?: boolean;
  readonly focused?: boolean;
  readonly status?: string;
}

type StepData = typeof review & {
  readonly presentation?: "compact";
  readonly typeLabel?: string;
  readonly icon?: string;
  readonly iconTint?: string;
};

function workflowNode(data: StepData = review, { status, ...state }: Omit<State, "focused"> = {}) {
  const node = Object.assign(document.createElement("ocelle-workflow-node"), data, state);
  if (status !== undefined) {
    const indicator = document.createElement("span");
    indicator.slot = "status";
    indicator.textContent = status;
    node.append(indicator);
  }
  return node;
}

function step(data: StepData = review, { focused = false, ...state }: State = {}): HTMLElement {
  const frame = document.createElement("div");
  frame.dataset.frame = "S";
  const node = workflowNode(data, state);
  frame.append(node);
  if (focused) void node.updateComplete.then(() => { node.focus(); });
  return frame;
}

export const SecurityReview: StoryObj = { render: () => step() };

export const Planning: StoryObj = { render: () => step(planning) };

export const Selected: StoryObj = { render: () => step(review, { selected: true }) };

export const Focused: StoryObj = { render: () => step(review, { focused: true }) };

export const Waiting: StoryObj = { render: () => step(review, { waiting: true }) };

export const Invalid: StoryObj = { render: () => step(review, { invalid: true }) };

export const Narrow: StoryObj = { render: () => step(narrowReview) };

export const CombinedFocused: StoryObj = { render: () => step(narrowReview, { selected: true, waiting: true, invalid: true, focused: true }) };

export const ReadOnlyInspection: StoryObj = { name: "Read-only inspection", render: () => step(review, { status: "Passed in the recorded run" }) };

function compact(data: Omit<StepData, "presentation">): StepData {
  return { ...data, presentation: "compact" };
}

const request = compact({
  nodeId: "feature-request",
  label: "Feature request",
  kind: "Trigger",
  accountableRole: "Requester",
  outcomes: ["Submitted"],
  typeLabel: "Trigger",
  icon: "inbox",
  iconTint: "info",
});

const plan = compact({
  nodeId: "plan-feature",
  label: "Plan feature",
  kind: "Integration",
  accountableRole: "Planner",
  outcomes: ["Ready for ratification"],
  typeLabel: "Integration",
  icon: "search",
  iconTint: "accent",
});

const ratification = compact({
  nodeId: "ratify-plan",
  label: "Ratify plan",
  kind: "Governance",
  accountableRole: "Maintainer",
  outcomes: ["Approved", "Changes requested"],
  typeLabel: "Governance",
  icon: "file",
  iconTint: "warning",
});

const implementation = compact({
  nodeId: "implement-changes",
  label: "Implement changes",
  kind: "Execution",
  accountableRole: "Contributor",
  outcomes: ["Implemented"],
  typeLabel: "Execution",
  icon: "settings",
  iconTint: "neutral",
});

const completion = compact({
  nodeId: "complete",
  label: "Complete",
  kind: "State",
  accountableRole: "Maintainer",
  outcomes: [],
  typeLabel: "State",
  icon: "history",
  iconTint: "success",
});

export const CompactTypes: StoryObj = {
  render: () => {
    const frame = document.createElement("div");
    frame.dataset.frame = "S";
    for (const data of [request, plan, ratification, implementation, completion]) {
      const specimen = document.createElement("div");
      specimen.dataset.story = "compact-workflow-node";
      specimen.append(workflowNode(data));
      frame.append(specimen);
    }
    return frame;
  },
};

export const CompactSelected: StoryObj = { render: () => step(ratification, { selected: true }) };

export const CompactFocused: StoryObj = {
  render: () => step({ ...plan, typeLabel: " " }, { focused: true }),
};

export const CompactWaiting: StoryObj = {
  render: () => step({ ...request, icon: "unavailable-example" }, { waiting: true }),
};

export const CompactInvalid: StoryObj = {
  render: () => step({ ...implementation, iconTint: "unsupported" }, { invalid: true }),
};

export const CompactSelectedFocused: StoryObj = {
  render: () => step({
    ...ratification,
    label: "Ratify the implementation plan and verify the evidence for the next release",
    typeLabel: "Governance and independent release review",
  }, { selected: true, focused: true, waiting: true, invalid: true }),
};
