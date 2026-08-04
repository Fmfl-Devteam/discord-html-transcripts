import { MessageType } from "discord.js";
import { normalizeComponent } from "./components/normalizeComponent.js";
import { renderComponent } from "./components/renderComponent.js";
import type { ComponentRenderContext, ResolvedMedia } from "./components/renderContext.js";
import type { ComponentNode } from "./components/types.js";
import { renderMarkdown } from "./markdown.js";
import type { NormalizedMessage } from "./model.js";
import { renderAttachment } from "./renderAttachment.js";
import { renderEmbed } from "./renderEmbed.js";
import { escapeAttribute, escapeHtml, sanitizeUrl } from "./security.js";
import type { TranscriptOptions } from "./types.js";

export interface MessageRenderContext {
    options: Required<
        Pick<
            TranscriptOptions,
            | "includeAttachments"
            | "includeAvatars"
            | "includeComponents"
            | "includeEmbeds"
            | "includeReactions"
            | "includeUserIds"
        >
    >;
    dateFormatter: Intl.DateTimeFormat;
    inlined: ReadonlyMap<string, string>;
    normalizedComponents: readonly ComponentNode[];
}

function initials(name: string): string {
    return name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("")
        .slice(0, 2);
}

function resolveMedia(
    message: NormalizedMessage,
    value: string,
    inlined: ReadonlyMap<string, string>,
): ResolvedMedia | null {
    if (value.startsWith("attachment://")) {
        const name = value.slice("attachment://".length);
        const attachment = message.attachments.find((item) => item.name === name);
        if (!attachment) return null;
        const url =
            inlined.get(attachment.url) ??
            sanitizeUrl(attachment.url) ??
            sanitizeUrl(attachment.proxyUrl);
        return url
            ? {
                  url,
                  name: attachment.name,
                  size: attachment.size,
                  ...(attachment.contentType ? { contentType: attachment.contentType } : {}),
              }
            : null;
    }
    const url = inlined.get(value) ?? sanitizeUrl(value);
    if (!url) return null;
    const attachment = message.attachments.find(
        (item) => item.url === value || item.proxyUrl === value,
    );
    return {
        url,
        ...(attachment
            ? {
                  name: attachment.name,
                  size: attachment.size,
                  ...(attachment.contentType ? { contentType: attachment.contentType } : {}),
              }
            : {}),
    };
}

export function renderMessage(message: NormalizedMessage, context: MessageRenderContext): string {
    const markdownContext = { mentions: message.mentions, dateFormatter: context.dateFormatter };
    const componentContext: ComponentRenderContext = {
        markdown: markdownContext,
        resolveMedia: (value) => resolveMedia(message, value, context.inlined),
        resolveDefault: (type, id) => {
            if (type === "user") return `@${message.mentions.users.get(id) ?? id}`;
            if (type === "role") return `@${message.mentions.roles.get(id) ?? id}`;
            if (type === "channel") return `#${message.mentions.channels.get(id) ?? id}`;
            return id;
        },
    };
    const avatar =
        context.options.includeAvatars && message.author.avatarUrl
            ? (context.inlined.get(message.author.avatarUrl) ??
              sanitizeUrl(message.author.avatarUrl))
            : null;
    const badges = [
        message.author.bot ? '<span class="badge">BOT</span>' : "",
        message.author.webhook ? '<span class="badge webhook">WEBHOOK</span>' : "",
        message.pinned ? '<span class="message-flag" title="Pinned message">Pinned</span>' : "",
        message.tts ? '<span class="message-flag">TTS</span>' : "",
        message.system ? '<span class="message-flag">SYSTEM</span>' : "",
    ].join("");
    const reply = message.reply
        ? `<div class="reply"><span class="reply-line" aria-hidden="true"></span>${message.reply.unavailable ? `<span>Referenced message ${escapeHtml(message.reply.messageId)} is unavailable</span>` : `<a href="#message-${escapeAttribute(message.reply.messageId)}"><strong>${escapeHtml(message.reply.author ?? "Unknown")}</strong> ${escapeHtml(message.reply.content || "Attachment or component")}</a>`}</div>`
        : "";
    const systemFallback =
        message.system && !message.content
            ? `<p class="system-content">Discord system event: ${escapeHtml(MessageType[message.type] ?? String(message.type))}</p>`
            : "";
    const attachments = context.options.includeAttachments
        ? message.attachments.map((item) => renderAttachment(item, context)).join("")
        : "";
    const embeds = context.options.includeEmbeds
        ? message.embeds
              .map((embed) =>
                  renderEmbed(embed, { markdown: markdownContext, inlined: context.inlined }),
              )
              .join("")
        : "";
    const components = context.options.includeComponents
        ? context.normalizedComponents
              .map((item) => renderComponent(item, componentContext))
              .join("")
        : "";
    const reactions = context.options.includeReactions
        ? message.reactions
              .map(
                  (reaction) =>
                      `<span class="reaction"><span>${escapeHtml(reaction.emoji)}</span><strong>${reaction.count}</strong></span>`,
              )
              .join("")
        : "";
    const thread = message.thread
        ? `<div class="thread-reference"><span aria-hidden="true">#</span> Thread: <strong>${escapeHtml(message.thread.name)}</strong></div>`
        : "";

    return `<article class="message${message.system ? " system-message" : ""}" id="message-${escapeAttribute(message.id)}" data-message-id="${escapeAttribute(message.id)}"${context.options.includeUserIds ? ` data-author-id="${escapeAttribute(message.author.id)}"` : ""}>
    ${reply}
    <div class="message-grid">
      <div class="avatar">${avatar ? `<img src="${escapeAttribute(avatar)}" alt="${escapeAttribute(message.author.displayName)}'s avatar" loading="lazy" referrerpolicy="no-referrer">` : `<span aria-hidden="true">${escapeHtml(initials(message.author.displayName))}</span>`}</div>
      <div class="message-main">
        <header class="message-header"><strong class="author">${escapeHtml(message.author.displayName)}</strong>${message.author.displayName !== message.author.username ? `<span class="username">@${escapeHtml(message.author.username)}</span>` : ""}${badges}<time datetime="${new Date(message.createdAt).toISOString()}" title="${escapeAttribute(context.dateFormatter.format(new Date(message.createdAt)))}">${escapeHtml(context.dateFormatter.format(new Date(message.createdAt)))}</time>${message.editedAt ? `<span class="edited" title="Edited ${escapeAttribute(context.dateFormatter.format(new Date(message.editedAt)))}">(edited)</span>` : ""}</header>
        ${message.content ? `<div class="message-content markdown">${renderMarkdown(message.content, markdownContext)}</div>` : ""}${systemFallback}${attachments ? `<div class="attachments">${attachments}</div>` : ""}${embeds ? `<div class="embeds">${embeds}</div>` : ""}${components ? `<div class="components">${components}</div>` : ""}${thread}${reactions ? `<div class="reactions" aria-label="Reactions">${reactions}</div>` : ""}
      </div>
    </div>
  </article>`;
}

export function normalizeMessageComponents(message: NormalizedMessage): ComponentNode[] {
    return message.components.map(normalizeComponent);
}
