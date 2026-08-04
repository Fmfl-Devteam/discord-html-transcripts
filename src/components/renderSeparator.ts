import { safeDataAttribute } from "../security.js";
import type { SeparatorNode } from "./types.js";

export function renderSeparator(component: SeparatorNode): string {
    const className = `component-separator spacing-${component.spacing}${component.divider ? " with-divider" : ""}`;
    return component.divider
        ? `<hr class="${className}"${safeDataAttribute(component.id)}>`
        : `<div class="${className}" role="separator" aria-hidden="true"${safeDataAttribute(component.id)}></div>`;
}
