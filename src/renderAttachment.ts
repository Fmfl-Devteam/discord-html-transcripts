import type { NormalizedAttachment } from "./model.js";
import { escapeAttribute, escapeHtml, formatBytes, sanitizeUrl } from "./security.js";

export interface AttachmentRenderContext {
    inlined: ReadonlyMap<string, string>;
}

const SAFE_IMAGE_TYPES = new Set([
    "image/png",
    "image/jpeg",
    "image/gif",
    "image/webp",
    "image/avif",
]);

function extensionType(name: string): "image" | "video" | "audio" | "text" | "file" {
    const extension = name.split(".").at(-1)?.toLowerCase() ?? "";
    if (["png", "jpg", "jpeg", "gif", "webp", "avif"].includes(extension)) return "image";
    if (["mp4", "webm", "mov"].includes(extension)) return "video";
    if (["mp3", "ogg", "wav", "flac", "m4a"].includes(extension)) return "audio";
    if (["txt", "md", "json", "csv", "log", "xml"].includes(extension)) return "text";
    return "file";
}

export function renderAttachment(
    attachment: NormalizedAttachment,
    context: AttachmentRenderContext,
): string {
    const original = sanitizeUrl(attachment.url);
    const proxy = sanitizeUrl(attachment.proxyUrl);
    const url = context.inlined.get(attachment.url) ?? original ?? proxy;
    const contentKind = attachment.contentType?.split("/", 1)[0];
    const kind =
        contentKind === "image"
            ? SAFE_IMAGE_TYPES.has(attachment.contentType ?? "")
                ? "image"
                : "file"
            : (contentKind ?? extensionType(attachment.name));
    const description = attachment.description ?? attachment.name;
    if (!url) {
        return `<div class="attachment file-card unavailable"><span class="file-icon">?</span><span><strong>${escapeHtml(attachment.name)}</strong><small>Attachment unavailable</small></span></div>`;
    }

    const className = `attachment attachment-${kind}${attachment.spoiler ? " spoiler-media" : ""}`;
    if (kind === "image") {
        return `<figure class="${className}"><a href="${escapeAttribute(original ?? url)}" target="_blank" rel="noopener noreferrer nofollow"><img src="${escapeAttribute(url)}" alt="${escapeAttribute(description)}" loading="lazy" referrerpolicy="no-referrer"${attachment.width ? ` width="${attachment.width}"` : ""}${attachment.height ? ` height="${attachment.height}"` : ""}></a>${attachment.description ? `<figcaption>${escapeHtml(attachment.description)}</figcaption>` : ""}</figure>`;
    }
    if (kind === "video") {
        return `<figure class="${className}"><video controls preload="metadata" src="${escapeAttribute(url)}" aria-label="${escapeAttribute(description)}"></video>${attachment.description ? `<figcaption>${escapeHtml(attachment.description)}</figcaption>` : ""}</figure>`;
    }
    if (kind === "audio") {
        return `<div class="${className}"><strong>${escapeHtml(attachment.name)}</strong><audio controls preload="metadata" src="${escapeAttribute(url)}"></audio></div>`;
    }
    return `<a class="${className} file-card" href="${escapeAttribute(url)}" target="_blank" rel="noopener noreferrer nofollow" download><span class="file-icon" aria-hidden="true">${kind === "text" ? "TXT" : "↓"}</span><span><strong>${escapeHtml(attachment.name)}</strong><small>${escapeHtml(attachment.contentType ?? "Unknown file type")} · ${formatBytes(attachment.size)}</small></span></a>`;
}
