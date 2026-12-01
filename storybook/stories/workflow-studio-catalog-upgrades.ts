import { deepActive } from "../../packages/elements/src/focusable.ts";

const current = { version: "1.0.0", digest: "sha256:" + "0123456789abcdef".repeat(4) };
const offered = { version: "1.1.0", digest: "sha256:" + "fedcba9876543210".repeat(4) };
const defaultReviewer = "Rowan Example";
const reviewOffer = "Review the outbound capability before upgrading.";

interface CatalogInstance {
  readonly id: string;
  reviewer: string;
  version: string;
  digest: string;
}

function button(name: string, marker: string): HTMLElementTagNameMap["ocelle-button"] {
  const action = document.createElement("ocelle-button");
  action.textContent = name;
  action.toggleAttribute(marker);
  return action;
}

function versionSection(title: string, marker: string) {
  const section = document.createElement("section");
  section.toggleAttribute("data-catalog-version");
  const heading = document.createElement("h3");
  heading.textContent = title;
  const version = document.createElement("p");
  const digest = document.createElement("ocelle-code-block");
  digest.toggleAttribute(marker);
  digest.digest = true;
  section.append(heading, version, digest);
  return {
    section,
    show(pin: typeof current) {
      version.textContent = pin.version;
      digest.textContent = pin.digest;
    },
  };
}

/** Mounts the catalog controls with optional preplaced instances for the comparison. */
export function renderWorkflowStudioCatalogUpgrades({ seeded = false, compact = false } = {}) {
  const instances: CatalogInstance[] = [];
  const acceptedUpgrades: string[] = [];
  const actions = new Map<string, HTMLElementTagNameMap["ocelle-button"]>();
  let selected: CatalogInstance | undefined;
  let compared: CatalogInstance | undefined;
  const root = document.createElement("article");
  root.dataset.story = "workflow-studio-catalog-upgrades";
  root.toggleAttribute("data-compact", compact);
  root.setAttribute("aria-label", "Catalog upgrades");
  const title = document.createElement("h2");
  title.textContent = "Catalog upgrades";

  const layout = document.createElement("ocelle-list-detail");
  // The list-detail measures its own container. The compact fixture forces that same one-pane route.
  layout.narrow = compact;
  const list = document.createElement("section");
  list.slot = "list";
  list.setAttribute("aria-label", "Catalog instances");
  list.toggleAttribute("data-catalog-instances");
  const entry = document.createElement("ocelle-action-row");
  entry.rowId = "security-review";
  entry.textContent = "Add Security review";
  entry.toggleAttribute("data-place-catalog-entry");
  list.append(entry);

  const detail = document.createElement("section");
  detail.setAttribute("aria-label", "Instance details");
  detail.toggleAttribute("data-catalog-detail");
  detail.hidden = true;
  const back = button("Back to catalog instances", "data-back-to-instances");
  const reviewer = document.createElement("ocelle-form-select");
  reviewer.toggleAttribute("data-catalog-reviewer");
  reviewer.label = "Accountable reviewer";
  reviewer.append(new Option(defaultReviewer, defaultReviewer), new Option("Avery Example", "Avery Example"));
  const pin = versionSection("Current pin", "data-current-digest");
  const compare = button("Compare available version", "data-compare-upgrade");
  detail.append(back, reviewer, pin.section, compare);

  const dialog = document.createElement("ocelle-dialog");
  dialog.toggleAttribute("data-upgrade-comparison");
  dialog.label = "Compare Security review versions";
  const changes = document.createElement("ocelle-facts");
  changes.layout = "stacked";
  changes.toggleAttribute("data-upgrade-capabilities");
  const capability = document.createElement("ocelle-fact");
  capability.label = "Added outbound capability";
  capability.textContent = "metrics:write";
  changes.append(capability);
  const notice = document.createElement("ocelle-notice");
  notice.announce = true;
  const accept = button("Accept upgrade", "data-accept-upgrade");
  accept.slot = "footer";
  const previous = versionSection("Previous", "data-pinned-digest");
  const next = versionSection("New", "data-offered-digest");
  next.show(offered);
  dialog.append(previous.section, next.section, changes, notice, accept);

  function showSelected(instance: CatalogInstance): void {
    reviewer.value = instance.reviewer;
    pin.show(instance);
    compare.hidden = instance.digest === offered.digest;
  }

  function selectInstance(instance: CatalogInstance): void {
    selected = instance;
    detail.hidden = false;
    layout.detailOpen = true;
    showSelected(instance);
    for (const [id, action] of actions) action.setAttribute("aria-current", id === instance.id ? "true" : "");
  }

  function placeInstance(): CatalogInstance {
    const number = String(instances.length + 1);
    const instance = { id: `security-review-${number}`, reviewer: defaultReviewer, ...current };
    instances.push(instance);
    const select = button(`Select Security review ${number}`, "data-select-instance");
    select.dataset.selectInstance = instance.id;
    select.addEventListener("ocelle-button-activate", () => { selectInstance(instance); });
    actions.set(instance.id, select);
    list.append(select);
    return instance;
  }

  function canRestoreFocus(): boolean {
    const active = deepActive();
    return !dialog.open && (active === null || active === layout.shadowRoot?.activeElement
      || compare.matches(":focus-within") || dialog.matches(":focus-within"));
  }

  async function restoreComparisonFocus(instance: CatalogInstance): Promise<void> {
    await layout.updateComplete;
    if (!canRestoreFocus()) return;
    if (compare.checkVisibility({ visibilityProperty: true }) && !compare.busy) {
      compare.focus();
      if (compare.matches(":focus-within")) return;
    }
    layout.detailOpen = false;
    await layout.updateComplete;
    if (canRestoreFocus()) actions.get(instance.id)?.focus();
  }

  entry.addEventListener("ocelle-action-row-activate", () => { selectInstance(placeInstance()); });
  back.addEventListener("ocelle-button-activate", () => {
    const action = selected === undefined ? undefined : actions.get(selected.id);
    layout.detailOpen = false;
    void layout.updateComplete.then(() => { action?.focus(); });
  });
  reviewer.addEventListener("ocelle-form-select-change", () => {
    if (selected !== undefined) selected.reviewer = reviewer.value;
  });
  compare.addEventListener("ocelle-button-activate", () => {
    if (selected === undefined || selected.digest === offered.digest) return;
    compared = selected;
    previous.show(compared);
    accept.disabled = false;
    notice.tone = "info";
    notice.textContent = reviewOffer;
    dialog.open = true;
  });
  accept.addEventListener("ocelle-button-activate", () => {
    if (compared === undefined || compared.digest === offered.digest) return;
    Object.assign(compared, offered);
    acceptedUpgrades.push(compared.id);
    if (selected === compared) showSelected(compared);
    accept.disabled = true;
    notice.tone = "success";
    notice.textContent = "Upgrade accepted.";
  });
  dialog.addEventListener("ocelle-dialog-close", () => {
    const instance = compared;
    compared = undefined;
    // Let synchronous close listeners schedule their pane changes before reading updateComplete.
    if (instance !== undefined) queueMicrotask(() => { void restoreComparisonFocus(instance); });
  });

  layout.append(list, detail);
  root.append(title, layout, dialog);
  if (seeded) {
    const first = placeInstance();
    placeInstance();
    selectInstance(first);
  }
  return { root, readSemanticSnapshot: () => JSON.stringify({ instances, acceptedUpgrades }) };
}
