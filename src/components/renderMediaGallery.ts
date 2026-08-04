import { escapeAttribute, escapeHtml, safeDataAttribute } from "../security.js";
import type { ComponentRenderContext } from "./renderContext.js";
import type { MediaGalleryNode } from "./types.js";

export function renderMediaGallery(
    component: MediaGalleryNode,
    context: ComponentRenderContext,
): string {
    const items = component.items
        .map((item) => {
            const media = context.resolveMedia(item.url);
            const description = item.description ?? "Gallery media";
            if (!media) {
                return `<div class="media-fallback" role="img" aria-label="${escapeAttribute(description)}">Media unavailable</div>`;
            }
            const isVideo = media.contentType?.startsWith("video/");
            const content = isVideo
                ? `<video controls preload="metadata" src="${escapeAttribute(media.url)}" aria-label="${escapeAttribute(description)}"></video>`
                : `<img src="${escapeAttribute(media.url)}" alt="${escapeAttribute(description)}" loading="lazy" referrerpolicy="no-referrer">`;
            return `<figure class="gallery-item${item.spoiler ? " spoiler-media" : ""}">${content}${item.description ? `<figcaption>${escapeHtml(item.description)}</figcaption>` : ""}</figure>`;
        })
        .join("");
    return `<div class="media-gallery"${safeDataAttribute(component.id)}>${items}</div>`;
}
