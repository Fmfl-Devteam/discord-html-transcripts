import { escapeAttribute, safeDataAttribute } from "../security.js";
import type { UnknownNode } from "./types.js";

export function renderUnknownComponent(component: UnknownNode): string {
    return `<div class="unknown-component" role="note" aria-label="Unsupported component type ${escapeAttribute(String(component.type))}"${safeDataAttribute(component.id)}>Unsupported component <span>type ${component.type}</span></div>`;
}
