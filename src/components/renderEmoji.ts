import { escapeAttribute, escapeHtml } from "../security.js";
import type { ComponentEmoji } from "./types.js";

export function renderComponentEmoji(emoji: ComponentEmoji | undefined): string {
    if (!emoji) return "";
    if (!emoji.id) return `<span class="component-emoji">${escapeHtml(emoji.name ?? "")}</span>`;
    const extension = emoji.animated ? "gif" : "png";
    const name = emoji.name ?? "emoji";
    return `<img class="component-emoji custom-emoji" src="https://cdn.discordapp.com/emojis/${escapeAttribute(emoji.id)}.${extension}?size=40&quality=lossless" alt=":${escapeAttribute(name)}:" loading="lazy">`;
}
