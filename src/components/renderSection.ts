import { safeDataAttribute } from "../security.js";
import { renderButton } from "./renderButton.js";
import type { ComponentRenderContext } from "./renderContext.js";
import { renderTextDisplay } from "./renderTextDisplay.js";
import { renderThumbnail } from "./renderThumbnail.js";
import type { SectionNode } from "./types.js";

export function renderSection(component: SectionNode, context: ComponentRenderContext): string {
    const accessory =
        component.accessory.kind === "button"
            ? renderButton(component.accessory)
            : component.accessory.kind === "thumbnail"
              ? renderThumbnail(component.accessory, context)
              : '<div class="media-fallback">Unsupported accessory</div>';
    return `<section class="component-section"${safeDataAttribute(component.id)}><div class="section-content">${component.components.map((item) => renderTextDisplay(item, context)).join("")}</div><aside class="section-accessory">${accessory}</aside></section>`;
}
