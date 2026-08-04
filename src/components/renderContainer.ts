import { safeColor, safeDataAttribute } from "../security.js";
import { renderComponent } from "./renderComponent.js";
import type { ComponentRenderContext } from "./renderContext.js";
import type { ContainerNode } from "./types.js";

export function renderContainer(component: ContainerNode, context: ComponentRenderContext): string {
    const accent = safeColor(component.accentColor);
    const style = accent ? ` style="--component-accent:${accent}"` : "";
    return `<section class="component-container${component.spoiler ? " spoiler-container" : ""}"${style}${safeDataAttribute(component.id)}>${component.components.map((child) => renderComponent(child, context)).join("")}</section>`;
}
