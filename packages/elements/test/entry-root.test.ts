import { describe, expect, it } from "vitest";
import { commands } from "vitest/browser";
import * as root from "../src/index.ts";

// The package root (005 FR-002, US1 scenario 17's runtime half; research.md R-02, T014, T052; 011 FR-001, T014;
// specs/010-feedback-forms T015, T033, T051; 013 contracts/elements.md § Modules and exports, T006, T025): importing
// only src/index.ts defines every element of the package, each as the class the root exports (analysis F1 (a): the
// mark joins in 005 phase 5): `ocelle-icon`, `ocelle-brand-mark`; since 009 (T017) `ocelle-scroller`, since 009 phase 3
// (T034) `ocelle-workflow-board` and `ocelle-workflow-lane`, and since 009 phase 4 (T051) `ocelle-list-detail`; since
// 011 `ocelle-card`, `ocelle-section-header`, `ocelle-page-header` (T027), `ocelle-context-sidebar` (T034) and
// `ocelle-personal-rail` (T042); since 010 `ocelle-notice` (phase 2), `ocelle-form-input` (phase 3) and
// `ocelle-form-select` (phase 4); since 012 `ocelle-button` (tasks.md T018) and `ocelle-action-row` (tasks.md T051);
// since 013 `ocelle-facts`, `ocelle-fact`, `ocelle-empty-state` and `ocelle-progress`; since 014 (research.md R-16,
// T017) `ocelle-listbox`, `ocelle-option`, `ocelle-tabs`, `ocelle-tab`, `ocelle-tab-panel`, `ocelle-segmented-choice`,
// `ocelle-segment`, `ocelle-copy-field` and `ocelle-link`; and since 020 (T006) `ocelle-disclosure` and (T026)
// `ocelle-code-block`, since 019 the data table, event timeline and evidence chain with their items, and since 018
// `ocelle-status-indicator`, `ocelle-metric` (tasks.md T025) and `ocelle-pill-tag` (tasks.md T036). This file's own iframe (Vitest browser mode, isolate on) holds only what this import defines.
describe("importing src/index.ts", () => {
  it("registers OcelleAnchoredPopover at the root and exposes its native trigger name", async () => {
    const popover = document.createElement("ocelle-anchored-popover");
    popover.id = "root-anchored-popover";
    popover.setAttribute("label", "Compact controls");
    document.body.append(popover);
    try {
      await popover.updateComplete;
      const trigger = popover.shadowRoot?.querySelector("button");
      const name = trigger === null || trigger === undefined ? undefined : (await commands.axState(popover.id, "button") as { name?: string }).name;
      const registered = customElements.get("ocelle-anchored-popover");
      const exported = (root as Record<string, unknown>).OcelleAnchoredPopover;
      expect({ type: typeof exported, registered, name }).toEqual({ type: "function", registered: exported, name: "Compact controls" });
    } finally {
      popover.remove();
    }
  });

  it("defines ocelle-icon, ocelle-brand-mark, ocelle-notice, ocelle-form-input and ocelle-form-select as the OcelleIcon, OcelleBrandMark, OcelleNotice, OcelleFormInput and OcelleFormSelect it exports", () => {
    const exported = root as Record<string, unknown>;
    expect([exported.OcelleIcon, exported.OcelleBrandMark, exported.OcelleNotice, exported.OcelleFormInput, exported.OcelleFormSelect].map((each) => typeof each)).toEqual([
      "function",
      "function",
      "function",
      "function",
      "function",
    ]);
    expect({
      icon: customElements.get("ocelle-icon"),
      mark: customElements.get("ocelle-brand-mark"),
      notice: customElements.get("ocelle-notice"),
      input: customElements.get("ocelle-form-input"),
      select: customElements.get("ocelle-form-select"),
    }).toEqual({ icon: exported.OcelleIcon, mark: exported.OcelleBrandMark, notice: exported.OcelleNotice, input: exported.OcelleFormInput, select: exported.OcelleFormSelect });
  });

  it("defines ocelle-icon, ocelle-brand-mark, ocelle-scroller, ocelle-workflow-board, ocelle-workflow-lane, ocelle-list-detail, ocelle-card, ocelle-section-header, ocelle-page-header, ocelle-context-sidebar, ocelle-personal-rail, ocelle-button and ocelle-action-row as the OcelleIcon, OcelleBrandMark, OcelleScroller, OcelleWorkflowBoard, OcelleWorkflowLane, OcelleListDetail, OcelleCard, OcelleSectionHeader, OcellePageHeader, OcelleContextSidebar, OcellePersonalRail, OcelleButton and OcelleActionRow it exports", () => {
    const exported = root as Record<string, unknown>;
    expect(
      [
        exported.OcelleIcon,
        exported.OcelleBrandMark,
        exported.OcelleScroller,
        exported.OcelleWorkflowBoard,
        exported.OcelleWorkflowLane,
        exported.OcelleListDetail,
        exported.OcelleCard,
        exported.OcelleSectionHeader,
        exported.OcellePageHeader,
        exported.OcelleContextSidebar,
        exported.OcellePersonalRail,
        exported.OcelleButton,
        exported.OcelleActionRow,
      ].map((each) => typeof each),
    ).toEqual(["function", "function", "function", "function", "function", "function", "function", "function", "function", "function", "function", "function", "function"]);
    expect({
      icon: customElements.get("ocelle-icon"),
      mark: customElements.get("ocelle-brand-mark"),
      scroller: customElements.get("ocelle-scroller"),
      board: customElements.get("ocelle-workflow-board"),
      lane: customElements.get("ocelle-workflow-lane"),
      listDetail: customElements.get("ocelle-list-detail"),
      card: customElements.get("ocelle-card"),
      header: customElements.get("ocelle-section-header"),
      page: customElements.get("ocelle-page-header"),
      sidebar: customElements.get("ocelle-context-sidebar"),
      rail: customElements.get("ocelle-personal-rail"),
      button: customElements.get("ocelle-button"),
      row: customElements.get("ocelle-action-row"),
    }).toEqual({
      icon: exported.OcelleIcon,
      mark: exported.OcelleBrandMark,
      scroller: exported.OcelleScroller,
      board: exported.OcelleWorkflowBoard,
      lane: exported.OcelleWorkflowLane,
      listDetail: exported.OcelleListDetail,
      card: exported.OcelleCard,
      header: exported.OcelleSectionHeader,
      page: exported.OcellePageHeader,
      sidebar: exported.OcelleContextSidebar,
      rail: exported.OcellePersonalRail,
      button: exported.OcelleButton,
      row: exported.OcelleActionRow,
    });
  });

  it("defines ocelle-facts and ocelle-fact as the OcelleFacts and OcelleFact it exports, and a sheet renders its pair (013)", async () => {
    const exported = root as Record<string, unknown>;
    document.body.innerHTML = '<ocelle-facts id="s"><ocelle-fact label="Owner">Ada</ocelle-fact></ocelle-facts>';
    await (document.getElementById("s") as unknown as { updateComplete: Promise<unknown> }).updateComplete;
    expect({
      facts: customElements.get("ocelle-facts"),
      fact: customElements.get("ocelle-fact"),
      term: document.getElementById("s")?.shadowRoot?.querySelector("dt")?.textContent,
    }).toEqual({ facts: exported.OcelleFacts, fact: exported.OcelleFact, term: "Owner" });
  });

  it("defines ocelle-empty-state as the OcelleEmptyState it exports, and an empty state renders its heading slot (013)", async () => {
    const exported = root as Record<string, unknown>;
    document.body.innerHTML = '<ocelle-empty-state id="e"><h2 slot="heading">No missions yet</h2></ocelle-empty-state>';
    await (document.getElementById("e") as unknown as { updateComplete: Promise<unknown> }).updateComplete;
    expect({
      type: typeof exported.OcelleEmptyState,
      state: customElements.get("ocelle-empty-state"),
      heading: document.getElementById("e")?.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="heading"]')?.assignedElements().map((each) => each.textContent),
    }).toEqual({ type: "function", state: exported.OcelleEmptyState, heading: ["No missions yet"] });
  });

  it("defines ocelle-progress as the OcelleProgress it exports, and a bar renders its track (013 phase 3)", async () => {
    const exported = root as Record<string, unknown>;
    document.body.innerHTML = '<ocelle-progress id="p" value="7" max="12" label="Tasks done"></ocelle-progress>';
    await (document.getElementById("p") as unknown as { updateComplete: Promise<unknown> }).updateComplete;
    expect({
      type: typeof exported.OcelleProgress,
      progress: customElements.get("ocelle-progress"),
      track: document.getElementById("p")?.shadowRoot?.querySelector('[part="track"]') !== null && document.getElementById("p")?.shadowRoot !== null,
    }).toEqual({ type: "function", progress: exported.OcelleProgress, track: true });
  });

  it("defines ocelle-event-timeline and ocelle-timeline-event as the OcelleEventTimeline and OcelleTimelineEvent it exports, and a timeline renders its event in a listitem (019 phase 2)", async () => {
    const exported = root as Record<string, unknown>;
    document.body.innerHTML = '<ocelle-event-timeline id="t"><ocelle-timeline-event id="ev" time="14:02">Mission created</ocelle-timeline-event></ocelle-event-timeline>';
    await (document.getElementById("t") as unknown as { updateComplete: Promise<unknown> }).updateComplete;
    expect({
      types: [typeof exported.OcelleEventTimeline, typeof exported.OcelleTimelineEvent],
      timeline: customElements.get("ocelle-event-timeline"),
      event: customElements.get("ocelle-timeline-event"),
      assigned: document.getElementById("t")?.shadowRoot?.querySelector<HTMLSlotElement>("li > slot")?.assignedElements().map((each) => each.id),
    }).toEqual({ types: ["function", "function"], timeline: exported.OcelleEventTimeline, event: exported.OcelleTimelineEvent, assigned: ["ev"] });
  });

  it("defines ocelle-evidence-chain and ocelle-evidence-step as the OcelleEvidenceChain and OcelleEvidenceStep it exports, and a chain renders its step in a listitem (019 phase 3)", async () => {
    const exported = root as Record<string, unknown>;
    document.body.innerHTML = '<ocelle-evidence-chain id="c"><ocelle-evidence-step id="st">Spec</ocelle-evidence-step></ocelle-evidence-chain>';
    await (document.getElementById("c") as unknown as { updateComplete: Promise<unknown> }).updateComplete;
    expect({
      types: [typeof exported.OcelleEvidenceChain, typeof exported.OcelleEvidenceStep],
      chain: customElements.get("ocelle-evidence-chain"),
      step: customElements.get("ocelle-evidence-step"),
      assigned: document.getElementById("c")?.shadowRoot?.querySelector<HTMLSlotElement>("li > slot")?.assignedElements().map((each) => each.id),
    }).toEqual({ types: ["function", "function"], chain: exported.OcelleEvidenceChain, step: exported.OcelleEvidenceStep, assigned: ["st"] });
  });

  it("defines ocelle-data-table as the OcelleDataTable it exports, and a data table renders its region with the table assigned (019)", async () => {
    const exported = root as Record<string, unknown>;
    document.body.innerHTML = '<ocelle-data-table id="d"><table id="t"><tbody><tr><td>WP01</td></tr></tbody></table></ocelle-data-table>';
    await (document.getElementById("d") as unknown as { updateComplete: Promise<unknown> }).updateComplete;
    expect({
      type: typeof exported.OcelleDataTable,
      table: customElements.get("ocelle-data-table"),
      assigned: document.getElementById("d")?.shadowRoot?.querySelector<HTMLSlotElement>(".region-box slot")?.assignedNodes().map((node) => (node as Element).id),
    }).toEqual({ type: "function", table: exported.OcelleDataTable, assigned: ["t"] });
  });

  it("defines ocelle-listbox and ocelle-option as the OcelleListbox and OcelleOption it exports", () => {
    const exported = root as Record<string, unknown>;
    expect([exported.OcelleListbox, exported.OcelleOption].map((each) => typeof each)).toEqual(["function", "function"]);
    expect({ listbox: customElements.get("ocelle-listbox"), option: customElements.get("ocelle-option") }).toEqual({ listbox: exported.OcelleListbox, option: exported.OcelleOption });
  });

  it("defines ocelle-tabs, ocelle-tab and ocelle-tab-panel as the OcelleTabs, OcelleTab and OcelleTabPanel it exports", () => {
    const exported = root as Record<string, unknown>;
    expect([exported.OcelleTabs, exported.OcelleTab, exported.OcelleTabPanel].map((each) => typeof each)).toEqual(["function", "function", "function"]);
    expect({ tabs: customElements.get("ocelle-tabs"), tab: customElements.get("ocelle-tab"), panel: customElements.get("ocelle-tab-panel") }).toEqual({ tabs: exported.OcelleTabs, tab: exported.OcelleTab, panel: exported.OcelleTabPanel });
  });

  it("defines ocelle-segmented-choice and ocelle-segment as the OcelleSegmentedChoice and OcelleSegment it exports", () => {
    const exported = root as Record<string, unknown>;
    expect([exported.OcelleSegmentedChoice, exported.OcelleSegment].map((each) => typeof each)).toEqual(["function", "function"]);
    expect({ group: customElements.get("ocelle-segmented-choice"), segment: customElements.get("ocelle-segment") }).toEqual({ group: exported.OcelleSegmentedChoice, segment: exported.OcelleSegment });
  });

  it("defines ocelle-copy-field as the OcelleCopyField it exports", () => {
    const exported = root as Record<string, unknown>;
    expect(typeof exported.OcelleCopyField).toBe("function");
    expect(customElements.get("ocelle-copy-field")).toEqual(exported.OcelleCopyField);
  });

  it("defines ocelle-link as the OcelleLink it exports", () => {
    const exported = root as Record<string, unknown>;
    expect(typeof exported.OcelleLink).toBe("function");
    expect(customElements.get("ocelle-link")).toEqual(exported.OcelleLink);
  });

  it("defines ocelle-disclosure as the OcelleDisclosure it exports, and a disclosure renders its summary (020 phase 1)", async () => {
    const exported = root as Record<string, unknown>;
    document.body.innerHTML = '<ocelle-disclosure id="d"><span slot="summary">Advanced settings</span><p>Panel</p></ocelle-disclosure>';
    await (document.getElementById("d") as unknown as { updateComplete: Promise<unknown> }).updateComplete;
    expect({
      type: typeof exported.OcelleDisclosure,
      disclosure: customElements.get("ocelle-disclosure"),
      summary: document.getElementById("d")?.shadowRoot?.querySelectorAll('[part="summary"]').length,
    }).toEqual({ type: "function", disclosure: exported.OcelleDisclosure, summary: 1 });
  });

  it("defines ocelle-code-block as the OcelleCodeBlock it exports, and a code block renders its text in its code part (020 phase 2)", async () => {
    const exported = root as Record<string, unknown>;
    document.body.innerHTML = '<ocelle-code-block id="c">git push origin main</ocelle-code-block>';
    await (document.getElementById("c") as unknown as { updateComplete: Promise<unknown> }).updateComplete;
    expect({
      type: typeof exported.OcelleCodeBlock,
      codeBlock: customElements.get("ocelle-code-block"),
      text: document.getElementById("c")?.shadowRoot?.querySelector('[part="code"]')?.textContent ?? null,
    }).toEqual({ type: "function", codeBlock: exported.OcelleCodeBlock, text: "git push origin main" });
  });

  it("defines ocelle-status-indicator as the OcelleStatusIndicator it exports, and an indicator renders its dot (018)", async () => {
    const exported = root as Record<string, unknown>;
    document.body.innerHTML = '<ocelle-status-indicator id="s" tone="success"></ocelle-status-indicator>';
    await (document.getElementById("s") as unknown as { updateComplete: Promise<unknown> }).updateComplete;
    expect({
      type: typeof exported.OcelleStatusIndicator,
      indicator: customElements.get("ocelle-status-indicator"),
      dot: document.getElementById("s")?.shadowRoot?.querySelector('[part="dot"]')?.localName,
    }).toEqual({ type: "function", indicator: exported.OcelleStatusIndicator, dot: "span" });
  });

  it("defines ocelle-metric as the OcelleMetric it exports, and a metric renders its term and definition (018)", async () => {
    const exported = root as Record<string, unknown>;
    document.body.innerHTML = '<ocelle-metric id="m" label="Open missions" display-value="12"></ocelle-metric>';
    await (document.getElementById("m") as unknown as { updateComplete: Promise<unknown> }).updateComplete;
    const shadow = document.getElementById("m")?.shadowRoot;
    expect({
      type: typeof exported.OcelleMetric,
      metric: customElements.get("ocelle-metric"),
      label: shadow?.querySelector('[part="label"]')?.localName,
      value: shadow?.querySelector('[part="value"]')?.textContent,
    }).toEqual({ type: "function", metric: exported.OcelleMetric, label: "dt", value: "12" });
  });

  it("defines ocelle-pill-tag as the OcellePillTag it exports, and a static pill renders its pill part around its text (018)", async () => {
    const exported = root as Record<string, unknown>;
    document.body.innerHTML = '<ocelle-pill-tag id="t" status="warning">Blocked</ocelle-pill-tag>';
    await (document.getElementById("t") as unknown as { updateComplete: Promise<unknown> }).updateComplete;
    const shadow = document.getElementById("t")?.shadowRoot;
    expect({
      type: typeof exported.OcellePillTag,
      pill: customElements.get("ocelle-pill-tag"),
      part: shadow?.querySelector('[part="pill"]')?.localName,
      text: shadow?.querySelector<HTMLSlotElement>(".label slot")?.assignedNodes().map((node) => node.textContent),
    }).toEqual({ type: "function", pill: exported.OcellePillTag, part: "span", text: ["Blocked"] });
  });
});
