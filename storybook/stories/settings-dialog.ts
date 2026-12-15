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

function action(label: string, activate: () => void): HTMLElement {
  const button = document.createElement("ocelle-button");
  button.textContent = label;
  button.addEventListener("ocelle-button-activate", activate);
  return button;
}

function details(section: SettingsSection): HTMLElement {
  const region = document.createElement("section");
  region.ariaLabel = section.label + " details";
  region.tabIndex = 0;
  for (const { title, text } of section.content) {
    const heading = document.createElement("h4");
    heading.textContent = title;
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    region.append(heading, paragraph);
  }
  return region;
}

export function renderSettingsDialog(categories: readonly [SettingsCategory, ...SettingsCategory[]]): HTMLElement {
  const host = document.createElement("div");
  host.dataset.story = "settings-dialog";
  const dialog = document.createElement("ocelle-dialog");
  dialog.label = "Settings";
  const navigation = document.createElement("nav");
  navigation.ariaLabel = "Settings categories";
  const panel = document.createElement("article");
  const heading = document.createElement("h3");
  heading.tabIndex = -1;
  let current: HTMLElementTagNameMap["ocelle-nav-item"] | undefined;

  function select(item: HTMLElementTagNameMap["ocelle-nav-item"], title: string, ...content: HTMLElement[]): void {
    if (current) current.current = undefined;
    item.current = "page";
    current = item;
    heading.textContent = title;
    panel.replaceChildren(heading, ...content);
    heading.focus();
  }

  function link(label: string, href: string, show: () => void): HTMLElementTagNameMap["ocelle-nav-item"] {
    const item = document.createElement("ocelle-nav-item");
    item.label = label;
    item.href = href;
    item.addEventListener("click", event => {
      event.preventDefault();
      show();
    });
    return item;
  }

  for (const category of categories) {
    const href = "#" + category.id;
    const buttons: (() => HTMLElement)[] = [];
    const landing = () => { select(parent, category.label, ...buttons.map(create => create())); };
    const parent = link(category.label, href, landing);
    navigation.append(parent);
    for (const section of category.sections) {
      const open = () => { select(child, category.label + " / " + section.label, action(section.action, section.apply), details(section)); };
      const child = link(section.label, href + "/" + section.id, open);
      navigation.append(child);
      buttons.push(() => action(section.label, open));
    }
    if (category === categories[0]) landing();
  }
  dialog.append(navigation, panel);
  host.append(action("Open settings", () => { dialog.open = true; }), dialog);
  return host;
}
