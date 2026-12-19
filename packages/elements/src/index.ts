// The package root (005 FR-002, research.md R-02; 011 FR-001; specs/010-feedback-forms research.md R-11; 013
// contracts/elements.md § Modules and exports; 014 research.md R-16): importing it defines every element of the
// package, `ocelle-icon`, `ocelle-brand-mark`, since 009 `ocelle-scroller`, `ocelle-workflow-board`,
// `ocelle-workflow-lane` and `ocelle-list-detail`, since 011 `ocelle-card`, `ocelle-section-header`,
// `ocelle-page-header`, `ocelle-context-sidebar` and `ocelle-personal-rail`, since 008 `ocelle-dialog`, `ocelle-drawer`
// and `ocelle-tooltip`, since 010 `ocelle-notice`, `ocelle-form-input` and `ocelle-form-select`, since 012
// `ocelle-button` and `ocelle-action-row`, since 013 `ocelle-facts`, `ocelle-fact`, `ocelle-empty-state` and
// `ocelle-progress`, since 014 `ocelle-listbox`, `ocelle-option`, `ocelle-tabs`, `ocelle-tab`, `ocelle-tab-panel`,
// `ocelle-segmented-choice`, `ocelle-segment`, `ocelle-copy-field` and `ocelle-link`, and since 020
// `ocelle-disclosure` and `ocelle-code-block`, since 019 the table, timeline and evidence chain and their items, and since 018
// `ocelle-status-indicator`, `ocelle-metric` and `ocelle-pill-tag`; since 076 the atoms, molecules, organisms and templates are
// exported from their component barrels (`src/components/<layer>/<tag>/index.ts`, 076 R-05), and exports their classes, in code-point order of name. The
// overflow-region, lane-count, tier and list-detail measurement modules, the overlays' internal base, the form
// controls' base class (src/shared/form-control.ts) and the icon drawing (src/shared/icon-svg.ts) are not exported.
export { OcelleActionRow } from "./components/molecules/ocelle-action-row/index.ts";
export { OcelleAnchoredPopover } from "./components/organisms/ocelle-anchored-popover/index.ts";
export { OcelleAppShell } from "./components/templates/ocelle-app-shell/index.ts";
export type { AppShellTier } from "./components/templates/ocelle-app-shell/index.ts";
export { OcelleBrandMark } from "./components/organisms/ocelle-brand-mark/index.ts";
export { OcelleBreadcrumbs } from "./components/atoms/ocelle-breadcrumbs/index.ts";
export type { BreadcrumbItem } from "./components/atoms/ocelle-breadcrumbs/index.ts";
export { OcelleButton } from "./components/atoms/ocelle-button/index.ts";
export { OcelleCard } from "./components/molecules/ocelle-card/index.ts";
export { OcelleCodeBlock } from "./components/atoms/ocelle-code-block/index.ts";
export { OcelleContextSidebar } from "./components/organisms/ocelle-context-sidebar/index.ts";
export { OcelleCopyField } from "./components/atoms/ocelle-copy-field/index.ts";
export { OcelleDataTable } from "./components/molecules/ocelle-data-table/index.ts";
export { OcelleDialog } from "./components/organisms/ocelle-dialog/index.ts";
export { OcelleDisclosure } from "./components/atoms/ocelle-disclosure/index.ts";
export { OcelleDrawer } from "./components/organisms/ocelle-drawer/index.ts";
export { OcelleEmptyState } from "./components/atoms/ocelle-empty-state/index.ts";
export { OcelleEventTimeline } from "./components/molecules/ocelle-event-timeline/index.ts";
export { OcelleEvidenceChain } from "./components/molecules/ocelle-evidence-chain/index.ts";
export { OcelleEvidenceStep } from "./components/atoms/ocelle-evidence-step/index.ts";
export { OcelleFact } from "./components/atoms/ocelle-fact/index.ts";
export { OcelleFacts } from "./components/molecules/ocelle-facts/index.ts";
export { OcelleFormInput } from "./components/atoms/ocelle-form-input/index.ts";
export type { FormInputType } from "./components/atoms/ocelle-form-input/index.ts";
export { OcelleFormSelect } from "./components/atoms/ocelle-form-select/index.ts";
export { OcelleFormTextarea } from "./components/atoms/ocelle-form-textarea/index.ts";
export { OcelleIcon } from "./components/atoms/ocelle-icon/index.ts";
export type { IconName } from "./components/atoms/ocelle-icon/index.ts";
export { OcelleLink } from "./components/atoms/ocelle-link/index.ts";
export { OcelleListDetail } from "./components/molecules/ocelle-list-detail/index.ts";
export { OcelleListbox } from "./components/molecules/ocelle-listbox/index.ts";
export { OcelleMetric } from "./components/atoms/ocelle-metric/index.ts";
export { OcelleNavItem } from "./components/atoms/ocelle-nav-item/index.ts";
export { OcelleNavPill } from "./components/atoms/ocelle-nav-pill/index.ts";
export type { NavPillItem } from "./components/atoms/ocelle-nav-pill/index.ts";
export { OcelleNotice } from "./components/atoms/ocelle-notice/index.ts";
export type { NoticeSize, NoticeTone } from "./components/atoms/ocelle-notice/index.ts";
export { OcelleOption } from "./components/atoms/ocelle-option/index.ts";
export { OcellePageHeader } from "./components/organisms/ocelle-page-header/index.ts";
export { OcellePersonalRail } from "./components/organisms/ocelle-personal-rail/index.ts";
export { OcellePillTag } from "./components/atoms/ocelle-pill-tag/index.ts";
export { OcelleProgress } from "./components/atoms/ocelle-progress/index.ts";
export { OcelleScroller } from "./components/organisms/ocelle-scroller/index.ts";
export { OcelleSectionHeader } from "./components/organisms/ocelle-section-header/index.ts";
export { OcelleSegment } from "./components/atoms/ocelle-segment/index.ts";
export { OcelleSegmentedChoice } from "./components/atoms/ocelle-segmented-choice/index.ts";
export { OcelleSkipLink } from "./components/atoms/ocelle-skip-link/index.ts";
export { OcelleStatusIndicator } from "./components/atoms/ocelle-status-indicator/index.ts";
export { OcelleTab } from "./components/atoms/ocelle-tab/index.ts";
export { OcelleTabPanel } from "./components/molecules/ocelle-tab-panel/index.ts";
export { OcelleTabs } from "./components/molecules/ocelle-tabs/index.ts";
export { OcelleTimelineEvent } from "./components/atoms/ocelle-timeline-event/index.ts";
export { OcelleTopBar } from "./components/organisms/ocelle-top-bar/index.ts";
export { OcelleTooltip } from "./components/organisms/ocelle-tooltip/index.ts";
export { OcelleWorkflowBoard } from "./components/organisms/ocelle-workflow-board/index.ts";
export { OcelleWorkflowLane } from "./components/organisms/ocelle-workflow-lane/index.ts";
export { OcelleWorkflowCanvas } from "./components/organisms/ocelle-workflow-canvas/index.ts";
export type {
  WorkflowCanvasConnection,
  WorkflowCanvasGraph,
  WorkflowCanvasLayoutEntry,
  WorkflowCanvasMode,
  WorkflowCanvasNode,
  WorkflowCanvasOutcome,
  WorkflowCanvasPoint,
  WorkflowCanvasViewport,
  WorkflowCanvasViewportRequestDetail,
} from "./components/organisms/ocelle-workflow-canvas/index.ts";
export { OcelleWorkflowNode } from "./components/organisms/ocelle-workflow-node/index.ts";
export { OcelleStepIndicator } from "./components/atoms/ocelle-step-indicator/index.ts";
export type { StepIndicatorStep } from "./components/atoms/ocelle-step-indicator/index.ts";
