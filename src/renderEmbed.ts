import type { MarkdownContext } from "./markdown.js";
import { renderMarkdown } from "./markdown.js";
import type { NormalizedEmbed } from "./model.js";
import { escapeAttribute, escapeHtml, safeColor, sanitizeUrl } from "./security.js";

export interface EmbedRenderContext {
    markdown: MarkdownContext;
    inlined: ReadonlyMap<string, string>;
}

function imageUrl(value: string | undefined, context: EmbedRenderContext): string | null {
    if (!value) return null;
    return context.inlined.get(value) ?? sanitizeUrl(value);
}

export function renderEmbed(embed: NormalizedEmbed, context: EmbedRenderContext): string {
    const accent = safeColor(embed.color) ?? "#5865f2";
    const url = sanitizeUrl(embed.url, { allowHttp: true });
    const authorUrl = sanitizeUrl(embed.author?.url, { allowHttp: true });
    const authorIcon = imageUrl(embed.author?.iconUrl, context);
    const thumbnail = imageUrl(embed.thumbnailUrl, context);
    const image = imageUrl(embed.imageUrl, context);
    const footerIcon = imageUrl(embed.footer?.iconUrl, context);
    const providerUrl = sanitizeUrl(embed.provider?.url, { allowHttp: true });
    const videoUrl = sanitizeUrl(embed.video?.url);
    const authorName = embed.author?.name ? escapeHtml(embed.author.name) : "";
    const author = embed.author
        ? `<div class="embed-author">${authorIcon ? `<img src="${escapeAttribute(authorIcon)}" alt="" loading="lazy">` : ""}${authorUrl ? `<a href="${escapeAttribute(authorUrl)}" target="_blank" rel="noopener noreferrer nofollow">${authorName}</a>` : `<span>${authorName}</span>`}</div>`
        : "";
    const title = embed.title
        ? `<div class="embed-title">${url ? `<a href="${escapeAttribute(url)}" target="_blank" rel="noopener noreferrer nofollow">${escapeHtml(embed.title)}</a>` : escapeHtml(embed.title)}</div>`
        : "";
    const fields = embed.fields
        .map(
            (field) =>
                `<div class="embed-field${field.inline ? " inline" : ""}"><strong>${escapeHtml(field.name)}</strong><div class="markdown">${renderMarkdown(field.value, context.markdown)}</div></div>`,
        )
        .join("");
    const provider = embed.provider?.name
        ? `<div class="embed-provider">${providerUrl ? `<a href="${escapeAttribute(providerUrl)}" target="_blank" rel="noopener noreferrer nofollow">${escapeHtml(embed.provider.name)}</a>` : escapeHtml(embed.provider.name)}</div>`
        : "";
    const footer =
        embed.footer || embed.timestamp
            ? `<div class="embed-footer">${footerIcon ? `<img src="${escapeAttribute(footerIcon)}" alt="" loading="lazy">` : ""}<span>${embed.footer ? escapeHtml(embed.footer.text) : ""}${embed.footer && embed.timestamp ? " · " : ""}${embed.timestamp ? escapeHtml(context.markdown.dateFormatter.format(new Date(embed.timestamp))) : ""}</span></div>`
            : "";

    return `<article class="embed" style="--embed-color:${accent}"><div class="embed-body">${author}${title}${embed.description ? `<div class="embed-description markdown">${renderMarkdown(embed.description, context.markdown)}</div>` : ""}${fields ? `<div class="embed-fields">${fields}</div>` : ""}${provider}${videoUrl ? `<a class="embed-video" href="${escapeAttribute(videoUrl)}" target="_blank" rel="noopener noreferrer nofollow">Open embedded video${embed.video?.width && embed.video.height ? ` (${embed.video.width}×${embed.video.height})` : ""}</a>` : ""}${footer}</div>${thumbnail ? `<img class="embed-thumbnail" src="${escapeAttribute(thumbnail)}" alt="Embed thumbnail" loading="lazy" referrerpolicy="no-referrer">` : ""}${image ? `<img class="embed-image" src="${escapeAttribute(image)}" alt="Embed image" loading="lazy" referrerpolicy="no-referrer">` : ""}</article>`;
}
