import { escapeAttribute, escapeHtml, safeDataAttribute } from "../security.js";
import type { ComponentRenderContext } from "./renderContext.js";
import type { ThumbnailNode } from "./types.js";

export function renderThumbnail(component: ThumbnailNode, context: ComponentRenderContext): string {
    const media = context.resolveMedia(component.url);
    const description = component.description ?? "Section thumbnail";
    if (!media) {
        return `<div class="media-fallback thumbnail-fallback" role="img" aria-label="${escapeAttribute(description)}">Image unavailable</div>`;
    }
    return `<figure class="thumbnail${component.spoiler ? " spoiler-media" : ""}"${safeDataAttribute(component.id)}><img src="${escapeAttribute(media.url)}" alt="${escapeAttribute(description)}" loading="lazy" referrerpolicy="no-referrer"><figcaption>${escapeHtml(description)}</figcaption></figure>`;
}
