import type { Message } from "discord.js";
import { Collection, MessageType } from "discord.js";

interface FixtureAuthor {
    id: string;
    username: string;
    displayName: string;
    globalName: string | null;
    bot: boolean;
    avatarUrl: string;
}

export interface MessageFixture {
    id: string;
    channelId: string;
    guildId: string | null;
    content: string;
    createdTimestamp: number;
    editedTimestamp: number | null;
    pinned: boolean;
    tts: boolean;
    system: boolean;
    type: MessageType;
    webhookId: string | null;
    author: FixtureAuthor;
    displayName?: string;
    components: unknown[];
    attachments: unknown[];
    embeds: unknown[];
    reactions: Array<{ emoji: string; count: number }>;
    referenceId?: string;
    thread?: { id: string; name: string };
    users?: Array<{ id: string; name: string }>;
    roles?: Array<{ id: string; name: string }>;
    channels?: Array<{ id: string; name: string }>;
}

let sequence = 0;

export function makeMessage(overrides: Partial<MessageFixture> = {}): Message {
    sequence += 1;
    const id = overrides.id ?? String(1_000_000_000_000_000_000n + BigInt(sequence));
    const author: FixtureAuthor = overrides.author ?? {
        id: "100",
        username: "ada",
        displayName: "Ada",
        globalName: "Ada Lovelace",
        bot: false,
        avatarUrl: "https://cdn.discordapp.com/avatars/100/avatar.png",
    };
    const users = new Collection(
        (overrides.users ?? []).map((item) => [
            item.id,
            { id: item.id, username: item.name, displayName: item.name },
        ]),
    );
    const roles = new Collection(
        (overrides.roles ?? []).map((item) => [item.id, { id: item.id, name: item.name }]),
    );
    const channels = new Collection(
        (overrides.channels ?? []).map((item) => [item.id, { id: item.id, name: item.name }]),
    );
    const attachments = new Collection(
        (overrides.attachments ?? []).map((item, index) => {
            const record = item as Record<string, unknown>;
            const recordId = record.id;
            return [
                typeof recordId === "string" || typeof recordId === "number"
                    ? String(recordId)
                    : String(index),
                item,
            ];
        }),
    );
    const reactions = new Collection(
        (overrides.reactions ?? []).map((reaction, index) => [
            String(index),
            { emoji: { toString: () => reaction.emoji }, count: reaction.count },
        ]),
    );
    const channel = {
        id: overrides.channelId ?? "200",
        name: "tickets",
        guild: { name: "Example Guild" },
    };
    const fixture = {
        id,
        channelId: overrides.channelId ?? "200",
        guildId: overrides.guildId === undefined ? "300" : overrides.guildId,
        guild: overrides.guildId === null ? null : { name: "Example Guild" },
        channel,
        content: overrides.content ?? "Hello transcript",
        createdTimestamp: overrides.createdTimestamp ?? Date.UTC(2026, 0, 1, 12, 0, sequence),
        editedTimestamp: overrides.editedTimestamp ?? null,
        pinned: overrides.pinned ?? false,
        tts: overrides.tts ?? false,
        system: overrides.system ?? false,
        type: overrides.type ?? MessageType.Default,
        webhookId: overrides.webhookId ?? null,
        author: {
            ...author,
            displayAvatarURL: () => author.avatarUrl,
        },
        member: overrides.displayName ? { displayName: overrides.displayName } : null,
        mentions: { users, roles, channels },
        components: overrides.components ?? [],
        attachments,
        embeds: overrides.embeds ?? [],
        reactions: { cache: reactions },
        reference: overrides.referenceId
            ? {
                  messageId: overrides.referenceId,
                  channelId: overrides.channelId ?? "200",
                  guildId: "300",
              }
            : null,
        thread: overrides.thread ?? null,
    };
    return fixture as unknown as Message;
}

export function imageAttachment(name = "image.png"): unknown {
    return {
        id: "att-image",
        name,
        url: `https://cdn.discordapp.com/attachments/200/att-image/${name}`,
        proxyURL: `https://media.discordapp.net/attachments/200/att-image/${name}`,
        contentType: "image/png",
        description: "A screenshot",
        size: 12_345,
        width: 800,
        height: 600,
        duration: null,
        spoiler: name.startsWith("SPOILER_"),
    };
}

export function fileAttachment(name = "report.pdf"): unknown {
    return {
        id: "att-file",
        name,
        url: `https://cdn.discordapp.com/attachments/200/att-file/${name}`,
        proxyURL: `https://media.discordapp.net/attachments/200/att-file/${name}`,
        contentType: "application/pdf",
        description: null,
        size: 54_321,
        width: null,
        height: null,
        duration: null,
        spoiler: false,
    };
}

export const fixedOptions = {
    generatedAt: new Date("2026-01-02T03:04:05.000Z"),
    timezone: "UTC",
    locale: "en-US",
    includeAvatars: false,
} as const;
