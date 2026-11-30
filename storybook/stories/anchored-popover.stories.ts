import type { Meta, StoryObj } from "@storybook/html-vite";
import "../../packages/elements/src/ocelle-anchored-popover.ts";
import { renderAnchoredPopoverAppearance, renderAnchoredPopoverProfile } from "./anchored-popover.ts";
import "./anchored-popover.css";

const meta: Meta = { title: "Elements/ocelle-anchored-popover" };
export default meta;

function renderProfileStory(): HTMLElement {
  let requests = 0;
  const demo = renderAnchoredPopoverProfile(() => {
    requests += 1;
    demo.dataset.signOutCount = String(requests);
  });
  demo.dataset.signOutCount = "0";
  return demo;
}

async function openForCapture(canvas: HTMLElement): Promise<void> {
  const popover = canvas.querySelector("ocelle-anchored-popover");
  if (popover === null) throw new Error("The story did not render a popover.");
  await popover.updateComplete;
  const trigger = popover.shadowRoot?.querySelector<HTMLButtonElement>('button[part="trigger"]');
  const surface = popover.shadowRoot?.querySelector('[part="surface"]');
  if (trigger == null || surface == null) throw new Error("The story popover did not render its native controls.");
  trigger.click();
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => { resolve(); });
  });
  const box = surface.getBoundingClientRect();
  if (!surface.matches(":popover-open") || box.width <= 0 || box.height <= 0) {
    throw new Error("The story popover did not open and receive a layout box.");
  }
}

export const AppearanceClosed: StoryObj = { render: renderAnchoredPopoverAppearance };
export const AppearanceOpen: StoryObj = {
  render: renderAnchoredPopoverAppearance,
  play: ({ canvasElement }) => openForCapture(canvasElement),
};

export const ProfileClosed: StoryObj = { render: renderProfileStory };
export const ProfileOpen: StoryObj = {
  render: renderProfileStory,
  play: ({ canvasElement }) => openForCapture(canvasElement),
};
