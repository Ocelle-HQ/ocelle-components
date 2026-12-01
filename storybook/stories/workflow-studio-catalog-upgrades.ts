const current = { version: "1.0.0", digest: "sha256:" + "0123456789abcdef".repeat(4) };
const offered = { version: "1.1.0", digest: "sha256:" + "fedcba9876543210".repeat(4) };
const defaultReviewer = "Rowan Example";

function button(name: string, marker: string): HTMLElementTagNameMap["ocelle-button"] {
  const action = document.createElement("ocelle-button");
  action.textContent = name;
  action.toggleAttribute(marker);
  return action;
}

function versionSection(title: string, pin: typeof current, marker: string): HTMLElement {
  const section = document.createElement("section");
  const heading = document.createElement("h3");
  heading.textContent = title;
  const version = document.createElement("p");
  version.textContent = pin.version;
  const digest = document.createElement("ocelle-code-block");
  digest.toggleAttribute(marker);
  digest.digest = true;
  digest.textContent = pin.digest;
  section.append(heading, version, digest);
  return section;
}

/** Mounts the catalog controls with optional preplaced instances for the comparison. */
export function renderWorkflowStudioCatalogUpgrades({ seeded = false, compact = false } = {}) {
  const instances = seeded ? [1, 2].map((number) => ({
    id: `security-review-${String(number)}`,
    reviewer: defaultReviewer,
    ...current,
  })) : [];
  const root = document.createElement("article");
  root.dataset.story = "workflow-studio-catalog-upgrades";
  root.toggleAttribute("data-compact", compact);
  root.setAttribute("aria-label", "Catalog upgrades");
  const title = document.createElement("h2");
  title.textContent = "Catalog upgrades";

  const layout = document.createElement("ocelle-list-detail");
  layout.narrow = compact;
  layout.detailOpen = seeded;
  const list = document.createElement("section");
  list.slot = "list";
  list.setAttribute("aria-label", "Catalog instances");
  list.toggleAttribute("data-catalog-instances");
  const entry = document.createElement("ocelle-action-row");
  entry.rowId = "security-review";
  entry.textContent = "Add Security review";
  entry.toggleAttribute("data-place-catalog-entry");
  list.append(entry);
  for (const [index, instance] of instances.entries()) {
    const select = button(`Select Security review ${String(index + 1)}`, "data-select-instance");
    select.dataset.selectInstance = instance.id;
    if (index === 0) select.setAttribute("aria-current", "true");
    list.append(select);
  }

  const detail = document.createElement("section");
  detail.setAttribute("aria-label", "Instance details");
  detail.toggleAttribute("data-catalog-detail");
  detail.hidden = !seeded;
  const back = button("Back to catalog instances", "data-back-to-instances");
  back.hidden = !compact;
  back.addEventListener("ocelle-button-activate", () => { layout.detailOpen = false; });
  const reviewer = document.createElement("ocelle-form-select");
  reviewer.toggleAttribute("data-catalog-reviewer");
  reviewer.label = "Accountable reviewer";
  reviewer.append(new Option(defaultReviewer, defaultReviewer), new Option("Avery Example", "Avery Example"));
  reviewer.value = defaultReviewer;
  const compare = button("Compare available version", "data-compare-upgrade");
  detail.append(back, reviewer, versionSection("Current pin", current, "data-current-digest"), compare);

  const dialog = document.createElement("ocelle-dialog");
  dialog.toggleAttribute("data-upgrade-comparison");
  dialog.label = "Compare Security review versions";
  const changes = document.createElement("ocelle-facts");
  changes.layout = "stacked";
  changes.toggleAttribute("data-upgrade-capabilities");
  const notice = document.createElement("ocelle-notice");
  notice.tone = "info";
  notice.textContent = "Review the outbound capability before upgrading.";
  const accept = button("Accept upgrade", "data-accept-upgrade");
  accept.slot = "footer";
  dialog.append(
    versionSection("Previous", current, "data-pinned-digest"),
    versionSection("New", offered, "data-offered-digest"),
    changes, notice, accept,
  );
  compare.addEventListener("ocelle-button-activate", () => { dialog.open = true; });

  layout.append(list, detail);
  root.append(title, layout, dialog);
  return { root, readSemanticSnapshot: () => JSON.stringify({ instances, acceptedUpgrades: [] }) };
}
