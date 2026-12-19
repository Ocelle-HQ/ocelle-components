import type { Meta, StoryObj } from "@storybook/html-vite";
import "../../packages/elements/src/components/atoms/ocelle-button/index.ts";
import "../../packages/elements/src/components/organisms/ocelle-dialog/index.ts";
import "../../packages/elements/src/components/atoms/ocelle-disclosure/index.ts";
import "../../packages/elements/src/components/atoms/ocelle-nav-item/index.ts";
import "../../packages/elements/src/components/organisms/ocelle-scroller/index.ts";
import { renderSettingsDialog } from "./settings-dialog.ts";
import "./settings-dialog.css";

const meta: Meta = { title: "Recipes/Settings dialog" };
export default meta;

function example(view: "closed" | "landing" | "detail"): HTMLElement {
  const status = document.createElement("p");
  status.role = "status";
  status.textContent = "Preview only";
  const announce = (message: string) => () => {
    status.textContent = message;
  };
  const host = renderSettingsDialog([
    {
      id: "appearance", label: "Appearance",
      sections: [
        {
          id: "scheme", label: "Color scheme", action: "Use system colors",
          apply: announce("Preview follows the system."),
          choices: ["Clear daylight", "Soft linen", "Rosewood", "Sea glass", "Deep ocean", "Midnight", "Graphite"].map(label => ({
            label, apply: announce(label + " selected for preview."),
          })),
          content: [
            { title: "System colors", text: "Follow your device’s light or dark setting. Changes take effect when the system switches, even while the workspace is open." },
            { title: "Workspace colors", text: "Choose a palette for the project list, editor and activity panels. Shared documents keep their own colors when you export them." },
            { title: "Reading after dark", text: "Midnight and Graphite use darker surfaces. Choose one to keep a low-light workspace during the day." },
            { title: "High contrast", text: "When your device uses forced colors, its colors take priority over your chosen palette." },
            { title: "Sharing your workspace", text: "Teammates see their own palette. Changing yours leaves their preferences untouched." },
            { title: "Returning to defaults", text: "Select Use system colors to clear a palette preview and follow the device again." },
          ],
        },
        {
          id: "density", label: "Layout density", action: "Use compact rows",
          apply: announce("Compact rows selected for preview."),
          content: [{ title: "Project list", text: "Fit more projects on screen by reducing the space between rows." }],
        },
        {
          id: "type", label: "Reading size", action: "Use larger text",
          apply: announce("Larger text selected for preview."),
          content: [{ title: "Editor text", text: "Increase the size of notes and descriptions without changing exported documents." }],
        },
      ],
    },
    {
      id: "shortcuts", label: "Shortcuts",
      sections: [
        {
          id: "search", label: "Quick search", action: "Enable quick search",
          apply: announce("Quick search enabled for preview."),
          content: [{ title: "Find a project", text: "Press Control and K together to search the current workspace." }],
        },
        {
          id: "defaults", label: "Keyboard defaults", action: "Restore shortcuts",
          apply: announce("Default shortcuts restored for preview."),
          content: [{ title: "Custom shortcuts", text: "Restore the original key combinations for this workspace." }],
        },
      ],
    },
  ]);
  const dialog = host.querySelector("ocelle-dialog");
  if (!dialog) throw new Error("Missing settings dialog");
  status.slot = "footer";
  dialog.append(status);
  if (view === "detail") {
    // Let the landing buttons connect before replacing them through the ordinary navigation path.
    void dialog.updateComplete.then(() => dialog.querySelector<HTMLElement>("ocelle-disclosure ocelle-nav-item")?.click());
  }
  dialog.open = view !== "closed";
  return host;
}

export const UserOpens: StoryObj = { render: () => example("closed") };
export const OpenLanding: StoryObj = { render: () => example("landing") };
export const OpenDetail: StoryObj = { render: () => example("detail") };
