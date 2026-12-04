import type { Meta, StoryObj } from "@storybook/html-vite";
import { renderSoftwareDelivery } from "./workflow-canvas-software-delivery.ts";
import "./workflow-canvas-software-delivery.css";

const meta: Meta = { title: "Workflow Studio/Software delivery" };
export default meta;

export const Journey: StoryObj = { render: renderSoftwareDelivery };
