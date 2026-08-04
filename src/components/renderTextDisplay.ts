import { renderMarkdown } from "../markdown.js";
import { safeDataAttribute } from "../security.js";
import type { ComponentRenderContext } from "./renderContext.js";
import type { TextDisplayNode } from "./types.js";

export function renderTextDisplay(
    component: TextDisplayNode,
    context: ComponentRenderContext,
): string {
    return `<div class="text-display markdown"${safeDataAttribute(component.id)}>${renderMarkdown(component.content, context.markdown)}</div>`;
}
