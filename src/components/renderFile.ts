import { escapeAttribute, escapeHtml, formatBytes, safeDataAttribute } from "../security.js";
import type { ComponentRenderContext } from "./renderContext.js";
import type { FileNode } from "./types.js";

export function renderFile(component: FileNode, context: ComponentRenderContext): string {
    const media = context.resolveMedia(component.url);
    const name =
        component.name ?? media?.name ?? component.url.replace("attachment://", "") ?? "File";
    const size = component.size ?? media?.size;
    if (!media) {
        return `<div class="file-card unavailable"${safeDataAttribute(component.id)}><span class="file-icon" aria-hidden="true">?</span><span><strong>${escapeHtml(name)}</strong><small>File unavailable</small></span></div>`;
    }
    return `<a class="file-card${component.spoiler ? " spoiler-file" : ""}" href="${escapeAttribute(media.url)}" target="_blank" rel="noopener noreferrer nofollow" download${safeDataAttribute(component.id)}><span class="file-icon" aria-hidden="true">↓</span><span><strong>${escapeHtml(name)}</strong>${size === undefined ? "" : `<small>${formatBytes(size)}</small>`}</span></a>`;
}
