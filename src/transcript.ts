import type { Message, TextBasedChannel } from "discord.js";
import { AttachmentBuilder, Collection } from "discord.js";
import { createDateFormatter } from "./format.js";
import { inlineDiscordImages } from "./media.js";
import type { TranscriptMetadata } from "./model.js";
import { normalizeMessage, resolveReplies } from "./normalizeMessage.js";
import { type DocumentRenderOptions, renderDocument } from "./renderDocument.js";
import { normalizeMessageComponents } from "./renderMessage.js";
import { sanitizeFilename } from "./security.js";
import { TranscriptFetchError, type TranscriptOptions, type TranscriptResult } from "./types.js";

const MAX_MESSAGES = 10_000;
const DEFAULT_TOTAL_MEDIA_BYTES = 25 * 1024 * 1024;
const DEFAULT_SINGLE_MEDIA_BYTES = 8 * 1024 * 1024;

interface SourceMetadata {
    channelId?: string;
    channelName?: string;
    guildName?: string;
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
    return typeof value === "object" && value !== null;
}

function stringProperty(value: unknown, property: string): string | undefined {
    if (!isRecord(value)) return undefined;
    const result = value[property];
    return typeof result === "string" ? result : undefined;
}

function sourceMetadata(channel: unknown, firstMessage?: Message): SourceMetadata {
    const guild = isRecord(channel) ? channel.guild : undefined;
    const channelId = stringProperty(channel, "id");
    const channelName = stringProperty(channel, "name");
    const guildName = stringProperty(guild, "name") ?? firstMessage?.guild?.name;
    return {
        ...(channelId ? { channelId } : {}),
        ...(channelName ? { channelName } : {}),
        ...(guildName ? { guildName } : {}),
    };
}

function validateLimit(limit: number | undefined): number {
    if (limit === undefined) return MAX_MESSAGES;
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_MESSAGES) {
        throw new RangeError(`Transcript limit must be an integer between 1 and ${MAX_MESSAGES}.`);
    }
    return limit;
}

function byteLimit(value: number | undefined, fallback: number, name: string): number {
    if (value === undefined) return fallback;
    if (!Number.isInteger(value) || value < 0 || value > 100 * 1024 * 1024) {
        throw new RangeError(`${name} must be an integer between 0 and 104857600 bytes.`);
    }
    return value;
}

function dateValue(value: Date | undefined): Date {
    const date = value ? new Date(value) : new Date();
    if (!Number.isFinite(date.getTime())) throw new RangeError("generatedAt must be a valid Date.");
    return date;
}

function documentOptions(options: TranscriptOptions): DocumentRenderOptions {
    return {
        theme: options.theme ?? "auto",
        includeAttachments: options.includeAttachments ?? true,
        includeAvatars: options.includeAvatars ?? true,
        includeComponents: options.includeComponents ?? true,
        includeEmbeds: options.includeEmbeds ?? true,
        includeReactions: options.includeReactions ?? true,
        includeUserIds: options.includeUserIds ?? false,
        includeChannelId: options.includeChannelId ?? false,
        poweredBy: options.poweredBy ?? true,
    };
}

function compareMessages(left: Message, right: Message): number {
    return left.createdTimestamp - right.createdTimestamp || left.id.localeCompare(right.id);
}

async function generate(
    source: readonly Message[],
    options: TranscriptOptions,
    suppliedMetadata?: SourceMetadata,
): Promise<TranscriptResult> {
    const limit = validateLimit(options.limit);
    const sorted = [...source].sort(compareMessages).slice(-limit);
    const filtered =
        (options.includeSystemMessages ?? true)
            ? sorted
            : sorted.filter((message) => !message.system);
    const messages = filtered.map(normalizeMessage);
    resolveReplies(messages);
    const components = messages.map(normalizeMessageComponents);
    const first = sorted[0];
    const metadataSource = suppliedMetadata ?? sourceMetadata(first?.channel, first);
    const generatedAt = dateValue(options.generatedAt);
    const formatter = createDateFormatter({
        locale: options.locale ?? "en-US",
        timezone: options.timezone ?? "UTC",
    });
    const title =
        options.title ??
        (metadataSource.channelName
            ? `Transcript #${metadataSource.channelName}`
            : "Discord Transcript");
    const metadata: TranscriptMetadata = {
        title,
        ...(options.description ? { description: options.description } : {}),
        ...(metadataSource.guildName ? { guildName: metadataSource.guildName } : {}),
        ...(metadataSource.channelName ? { channelName: metadataSource.channelName } : {}),
        ...(metadataSource.channelId ? { channelId: metadataSource.channelId } : {}),
        generatedAt,
    };
    const inlined = options.saveImages
        ? await inlineDiscordImages(
              messages,
              components,
              byteLimit(
                  options.maxInlineMediaBytes,
                  DEFAULT_TOTAL_MEDIA_BYTES,
                  "maxInlineMediaBytes",
              ),
              byteLimit(
                  options.maxSingleMediaBytes,
                  DEFAULT_SINGLE_MEDIA_BYTES,
                  "maxSingleMediaBytes",
              ),
          )
        : new Map<string, string>();
    const filename = sanitizeFilename(options.filename);
    const html = renderDocument(
        messages,
        metadata,
        documentOptions(options),
        formatter,
        inlined,
        components,
    );
    return {
        html,
        filename,
        attachment: new AttachmentBuilder(Buffer.from(html, "utf8"), { name: filename }),
    };
}

/**
 * Generates a standalone HTML transcript from Discord messages that have already been loaded.
 *
 * The input collection or array is copied and is never mutated. Messages are sorted by creation
 * time from oldest to newest, with their snowflake IDs used as a stable tie-breaker. When `limit`
 * is provided, only the newest messages within that limit are included. Message references are
 * resolved only when the referenced message is present in the supplied input; this function does
 * not perform Discord API requests.
 *
 * The returned result contains the complete HTML string, the sanitized `.html` filename, and a
 * discord.js `AttachmentBuilder` that can be passed directly to `channel.send()`.
 *
 * @param messages - A discord.js collection keyed by message ID, or a readonly array of messages.
 * @param options - Controls transcript metadata, included message features, media handling, theme,
 * locale, timezone, filename, and attribution footer. All options are optional.
 * @returns A promise resolving to the generated HTML, filename, and Discord attachment.
 * @throws {RangeError} If `limit`, media byte limits, `generatedAt`, `locale`, or `timezone` is
 * invalid.
 *
 * @example
 * ```ts
 * import { generateFromMessages } from "@fmfl-devteam/discord-html-transcripts";
 *
 * const transcript = await generateFromMessages(messages, {
 *   title: "Ticket Transcript",
 *   theme: "auto",
 *   poweredBy: true,
 * });
 *
 * await targetChannel.send({ files: [transcript.attachment] });
 * ```
 */
export async function generateFromMessages(
    messages: Collection<string, Message> | readonly Message[],
    options: TranscriptOptions = {},
): Promise<TranscriptResult> {
    const values = messages instanceof Collection ? [...messages.values()] : [...messages];
    return generate(values, options);
}

/**
 * Fetches messages from a Discord text-based channel and generates a standalone HTML transcript.
 *
 * Messages are fetched from newest to oldest in batches of at most 100 using Discord's `before`
 * cursor. Duplicate message IDs are removed, and the final transcript is sorted chronologically
 * from oldest to newest. By default, up to 10,000 messages are fetched; use `options.limit` to
 * request a smaller number of the channel's newest messages.
 *
 * The bot must be able to view the channel and read its message history. This function only reads
 * messages: it does not modify the channel, messages, threads, reactions, or attachments. The
 * returned `AttachmentBuilder` can be sent to another channel or the HTML can be written to disk.
 *
 * @param channel - A discord.js text-based channel whose message history should be transcribed.
 * @param options - Controls the fetch limit, transcript metadata, included message features, media
 * handling, theme, locale, timezone, filename, and attribution footer. All options are optional.
 * @returns A promise resolving to the generated HTML, sanitized filename, and Discord attachment.
 * @throws {TranscriptFetchError} If Discord rejects or otherwise fails a message-history request,
 * commonly because `ViewChannel` or `ReadMessageHistory` is missing.
 * @throws {RangeError} If `limit`, media byte limits, `generatedAt`, `locale`, or `timezone` is
 * invalid.
 *
 * @example
 * ```ts
 * import { createTranscript } from "@fmfl-devteam/discord-html-transcripts";
 *
 * const transcript = await createTranscript(ticketChannel, {
 *   filename: `ticket-${ticketChannel.id}.html`,
 *   title: "Support Ticket",
 *   theme: "dark",
 *   includeAttachments: true,
 *   includeComponents: true,
 *   poweredBy: true,
 * });
 *
 * await archiveChannel.send({ files: [transcript.attachment] });
 * ```
 */
export async function createTranscript(
    channel: TextBasedChannel,
    options: TranscriptOptions = {},
): Promise<TranscriptResult> {
    const limit = validateLimit(options.limit);
    const fetched = new Map<string, Message>();
    let before: string | undefined;

    try {
        while (fetched.size < limit) {
            const batchSize = Math.min(100, limit - fetched.size);
            const batch = await channel.messages.fetch({
                limit: batchSize,
                ...(before ? { before } : {}),
            });
            if (batch.size === 0) break;
            for (const message of batch.values()) fetched.set(message.id, message);
            const oldest = [...batch.values()].sort(compareMessages)[0];
            if (!oldest || oldest.id === before) break;
            before = oldest.id;
            if (batch.size < batchSize) break;
        }
    } catch (error) {
        throw new TranscriptFetchError(
            `Could not fetch messages for channel ${channel.id}. Check that the channel is readable and the bot has ViewChannel and ReadMessageHistory permissions.`,
            { cause: error },
        );
    }

    return generate([...fetched.values()], options, sourceMetadata(channel));
}
