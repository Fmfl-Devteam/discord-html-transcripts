import { safeDataAttribute } from "../security.js";
import { renderComponent } from "./renderComponent.js";
import type { ComponentRenderContext } from "./renderContext.js";
import type { ActionRowNode } from "./types.js";

export function renderActionRow(component: ActionRowNode, context: ComponentRenderContext): string {
    return `<div class="action-row"${safeDataAttribute(component.id)}>${component.components.map((child) => renderComponent(child, context)).join("")}</div>`;
}
