export interface SettingsSection {
  id: string;
  label: string;
  action: string;
  apply: () => void;
  content: readonly { title: string; text: string }[];
}

export interface SettingsCategory {
  id: string;
  label: string;
  sections: readonly SettingsSection[];
}

export function renderSettingsDialog(_categories: readonly [SettingsCategory, ...SettingsCategory[]]): HTMLElement {
  const host = document.createElement("div");
  host.dataset.story = "settings-dialog";
  const opener = document.createElement("ocelle-button");
  opener.textContent = "Open settings";
  const dialog = document.createElement("ocelle-dialog");
  dialog.label = "Settings";
  opener.addEventListener("click", () => { dialog.open = true; });
  host.append(opener, dialog);
  return host;
}
