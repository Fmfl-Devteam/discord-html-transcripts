import { ChannelType } from "discord.js";
import { escapeAttribute, escapeHtml, safeDataAttribute } from "../security.js";
import type { ComponentRenderContext } from "./renderContext.js";
import { renderComponentEmoji } from "./renderEmoji.js";
import type { SelectNode } from "./types.js";

const SELECT_NAMES: Readonly<Record<SelectNode["selectType"], string>> = {
    string: "String select",
    user: "User select",
    role: "Role select",
    mentionable: "Mentionable select",
    channel: "Channel select",
};

export function renderSelectMenu(component: SelectNode, context: ComponentRenderContext): string {
    const customId = component.customId
        ? ` data-custom-id="${escapeAttribute(component.customId)}"`
        : "";
    const options = component.options
        .map(
            (option) =>
                `<li${option.default ? ' class="selected" aria-current="true"' : ""}>${renderComponentEmoji(option.emoji)}<span><strong>${escapeHtml(option.label)}</strong>${option.description ? `<small>${escapeHtml(option.description)}</small>` : ""}</span>${option.default ? '<span class="check" aria-label="Default">✓</span>' : ""}</li>`,
        )
        .join("");
    const defaults = component.defaults
        .map(
            (item) =>
                `<span class="select-default">${escapeHtml(context.resolveDefault(item.type, item.id))}</span>`,
        )
        .join("");
    const channels = component.channelTypes
        .map((type) => ChannelType[type] ?? String(type))
        .map(escapeHtml)
        .join(", ");

    return `<div class="select-menu${component.disabled ? " disabled" : ""}" role="group" aria-label="${SELECT_NAMES[component.selectType]}"${component.disabled ? ' aria-disabled="true"' : ""}${customId}${safeDataAttribute(component.id)}>
    <div class="select-control"><span>${escapeHtml(component.placeholder ?? SELECT_NAMES[component.selectType])}</span><span aria-hidden="true">⌄</span></div>
    <div class="select-meta">Choose ${component.minValues}–${component.maxValues}${channels ? ` · Channels: ${channels}` : ""}</div>
    ${options ? `<ul class="select-options">${options}</ul>` : ""}
    ${defaults ? `<div class="select-defaults"><span>Defaults:</span>${defaults}</div>` : ""}
  </div>`;
}
