import { ComponentType } from "discord.js";
import type {
    ComponentEmoji,
    ComponentNode,
    SelectDefaultNode,
    SelectOptionNode,
    TextDisplayNode,
} from "./types.js";

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
    return typeof value === "object" && value !== null;
}

function rawComponent(value: unknown): unknown {
    if (!isRecord(value) || typeof value.toJSON !== "function") return value;
    try {
        return Reflect.apply(value.toJSON, value, []) as unknown;
    } catch {
        return value;
    }
}

function numberValue(value: unknown): number | undefined {
    return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function isComponentType(value: number): value is ComponentType {
    return Object.values(ComponentType).some(
        (candidate) => typeof candidate === "number" && Number(candidate) === value,
    );
}

function stringValue(value: unknown): string | undefined {
    return typeof value === "string" ? value : undefined;
}

function booleanValue(value: unknown, fallback = false): boolean {
    return typeof value === "boolean" ? value : fallback;
}

function field(record: UnknownRecord, snake: string, camel = snake): unknown {
    return record[snake] ?? record[camel];
}

function normalizeEmoji(value: unknown): ComponentEmoji | undefined {
    if (!isRecord(value)) return undefined;
    const id = stringValue(value.id);
    const name = stringValue(value.name);
    if (!id && !name) return undefined;
    return {
        ...(id ? { id } : {}),
        ...(name ? { name } : {}),
        animated: booleanValue(value.animated),
    };
}

function normalizeChildren(value: unknown): ComponentNode[] {
    if (!Array.isArray(value)) return [];
    return value.map(normalizeComponent);
}

function normalizeOption(value: unknown): SelectOptionNode | null {
    if (!isRecord(value)) return null;
    const label = stringValue(value.label);
    const optionValue = stringValue(value.value);
    if (!label || optionValue === undefined) return null;
    const description = stringValue(value.description);
    const emoji = normalizeEmoji(value.emoji);
    return {
        label,
        value: optionValue,
        ...(description ? { description } : {}),
        ...(emoji ? { emoji } : {}),
        default: booleanValue(value.default),
    };
}

function normalizeDefault(value: unknown): SelectDefaultNode | null {
    if (!isRecord(value)) return null;
    const id = stringValue(value.id);
    const type = stringValue(value.type);
    return id && type ? { id, type } : null;
}

function mediaUrl(value: unknown): string {
    const raw = rawComponent(value);
    if (!isRecord(raw)) return "";
    return stringValue(raw.url) ?? "";
}

function componentBase(record: UnknownRecord, type: number): { type: number; id?: number } {
    const id = numberValue(record.id);
    return { type, ...(id === undefined ? {} : { id }) };
}

function normalizeSelect(record: UnknownRecord, type: ComponentType): ComponentNode {
    const selectTypes: Readonly<
        Record<number, "string" | "user" | "role" | "mentionable" | "channel">
    > = {
        [ComponentType.StringSelect]: "string",
        [ComponentType.UserSelect]: "user",
        [ComponentType.RoleSelect]: "role",
        [ComponentType.MentionableSelect]: "mentionable",
        [ComponentType.ChannelSelect]: "channel",
    };
    const options = Array.isArray(record.options)
        ? record.options
              .map(normalizeOption)
              .filter((item): item is SelectOptionNode => item !== null)
        : [];
    const defaultValues = field(record, "default_values", "defaultValues");
    const defaults = Array.isArray(defaultValues)
        ? defaultValues
              .map(normalizeDefault)
              .filter((item): item is SelectDefaultNode => item !== null)
        : [];
    const channelTypes = field(record, "channel_types", "channelTypes");
    const placeholder = stringValue(record.placeholder);
    const customId = stringValue(field(record, "custom_id", "customId"));
    return {
        ...componentBase(record, type),
        kind: "select",
        selectType: selectTypes[type] ?? "string",
        ...(placeholder ? { placeholder } : {}),
        minValues: numberValue(field(record, "min_values", "minValues")) ?? 1,
        maxValues: numberValue(field(record, "max_values", "maxValues")) ?? 1,
        disabled: booleanValue(record.disabled),
        ...(customId ? { customId } : {}),
        options,
        defaults,
        channelTypes: Array.isArray(channelTypes)
            ? channelTypes.filter((item): item is number => typeof item === "number")
            : [],
    };
}

export function normalizeComponent(input: unknown): ComponentNode {
    const raw = rawComponent(input);
    if (!isRecord(raw)) return { kind: "unknown", type: -1 };
    const numericType = numberValue(raw.type) ?? -1;
    const base = componentBase(raw, numericType);
    if (!isComponentType(numericType)) return { ...base, kind: "unknown" };
    const type = numericType;

    switch (type) {
        case ComponentType.ActionRow:
            return { ...base, kind: "action-row", components: normalizeChildren(raw.components) };
        case ComponentType.Button: {
            const label = stringValue(raw.label);
            const emoji = normalizeEmoji(raw.emoji);
            const url = stringValue(raw.url);
            const customId = stringValue(field(raw, "custom_id", "customId"));
            const skuId = stringValue(field(raw, "sku_id", "skuId"));
            return {
                ...base,
                kind: "button",
                style: numberValue(raw.style) ?? 2,
                ...(label ? { label } : {}),
                ...(emoji ? { emoji } : {}),
                disabled: booleanValue(raw.disabled),
                ...(url ? { url } : {}),
                ...(customId ? { customId } : {}),
                ...(skuId ? { skuId } : {}),
            };
        }
        case ComponentType.StringSelect:
        case ComponentType.UserSelect:
        case ComponentType.RoleSelect:
        case ComponentType.MentionableSelect:
        case ComponentType.ChannelSelect:
            return normalizeSelect(raw, type);
        case ComponentType.Container: {
            const accentColor = numberValue(field(raw, "accent_color", "accentColor"));
            return {
                ...base,
                kind: "container",
                components: normalizeChildren(raw.components),
                ...(accentColor === undefined ? {} : { accentColor }),
                spoiler: booleanValue(raw.spoiler),
            };
        }
        case ComponentType.TextDisplay:
            return { ...base, kind: "text-display", content: stringValue(raw.content) ?? "" };
        case ComponentType.Section: {
            const components = normalizeChildren(raw.components).filter(
                (item): item is TextDisplayNode => item.kind === "text-display",
            );
            return {
                ...base,
                kind: "section",
                components,
                accessory: normalizeComponent(raw.accessory),
            };
        }
        case ComponentType.Thumbnail: {
            const description = stringValue(raw.description);
            return {
                ...base,
                kind: "thumbnail",
                url: mediaUrl(raw.media),
                ...(description ? { description } : {}),
                spoiler: booleanValue(raw.spoiler),
            };
        }
        case ComponentType.MediaGallery: {
            const items = Array.isArray(raw.items)
                ? raw.items.flatMap((item) => {
                      if (!isRecord(item)) return [];
                      const description = stringValue(item.description);
                      return [
                          {
                              url: mediaUrl(item.media),
                              ...(description ? { description } : {}),
                              spoiler: booleanValue(item.spoiler),
                          },
                      ];
                  })
                : [];
            return { ...base, kind: "media-gallery", items };
        }
        case ComponentType.File: {
            const name = stringValue(raw.name);
            const size = numberValue(raw.size);
            return {
                ...base,
                kind: "file",
                url: mediaUrl(raw.file),
                ...(name ? { name } : {}),
                ...(size === undefined ? {} : { size }),
                spoiler: booleanValue(raw.spoiler),
            };
        }
        case ComponentType.Separator:
            return {
                ...base,
                kind: "separator",
                divider: booleanValue(raw.divider, true),
                spacing: numberValue(raw.spacing) === 2 ? 2 : 1,
            };
        default:
            return { ...base, kind: "unknown" };
    }
}
