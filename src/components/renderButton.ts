import { escapeAttribute, escapeHtml, safeDataAttribute, sanitizeUrl } from "../security.js";
import { renderComponentEmoji } from "./renderEmoji.js";
import type { ButtonNode } from "./types.js";

const BUTTON_STYLES: Readonly<Record<number, string>> = {
    1: "primary",
    2: "secondary",
    3: "success",
    4: "danger",
    5: "link",
    6: "premium",
};

export function renderButton(component: ButtonNode): string {
    const style = BUTTON_STYLES[component.style] ?? "secondary";
    const label = component.label ?? (component.style === 6 ? "Premium" : "Button");
    const contents = `${renderComponentEmoji(component.emoji)}<span>${escapeHtml(label)}</span>${component.style === 5 ? '<span aria-hidden="true">↗</span>' : ""}`;
    const customId = component.customId
        ? ` data-custom-id="${escapeAttribute(component.customId)}"`
        : "";
    const common = `class="component-button button-${style}"${component.disabled ? ' aria-disabled="true"' : ""}${customId}${safeDataAttribute(component.id)}`;
    const url = component.style === 5 ? sanitizeUrl(component.url, { allowHttp: true }) : null;
    if (url && !component.disabled) {
        return `<a ${common} href="${escapeAttribute(url)}" target="_blank" rel="noopener noreferrer nofollow">${contents}</a>`;
    }
    const sku = component.skuId ? ` data-sku-id="${escapeAttribute(component.skuId)}"` : "";
    return `<span ${common}${sku} role="button">${contents}</span>`;
}
