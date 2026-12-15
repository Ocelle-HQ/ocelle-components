function createDemo(kind: "appearance" | "profile", label: string, glyph: string) {
  const demo = document.createElement("div");
  demo.dataset.anchoredPopoverDemo = kind;

  const popover = document.createElement("ocelle-anchored-popover");
  popover.label = label;
  const trigger = document.createElement("span");
  trigger.slot = "trigger";
  trigger.setAttribute("aria-hidden", "true");
  trigger.textContent = glyph;
  popover.append(trigger);
  demo.append(popover);
  return { demo, popover };
}

function action(label: string): HTMLButtonElement {
  const control = document.createElement("button");
  control.type = "button";
  control.textContent = label;
  return control;
}

/** A fictional host owns the appearance choice in this demo. */
export function renderAnchoredPopoverAppearance(): HTMLElement {
  const { demo, popover } = createDemo("appearance", "Appearance menu", "");
  const light = action("Light");
  const dark = action("Dark");
  const choose = (choice: HTMLButtonElement): void => {
    light.setAttribute("aria-pressed", String(choice === light));
    dark.setAttribute("aria-pressed", String(choice === dark));
  };
  choose(light);
  for (const control of [light, dark]) {
    control.addEventListener("click", () => {
      choose(control);
      popover.close();
    });
  }
  popover.append(light, dark);
  return demo;
}

/** The host supplies the fictional Sign out action. */
export function renderAnchoredPopoverProfile(onSignOut: () => void): HTMLElement {
  const initials = "AR";
  const { demo, popover } = createDemo("profile", `${initials} profile menu`, initials);
  popover.placement = "above";
  const signOut = action("Sign out");
  signOut.addEventListener("click", () => {
    popover.close();
    onSignOut();
  });
  popover.append(signOut);
  return demo;
}
