import type { Message, TextBasedChannel } from "discord.js";
import { AttachmentBuilder, Collection, SnowflakeUtil } from "discord.js";
import { createDateFormatter } from "./format.js";
import { inlineDiscordImages } from "./media.js";
import type { TranscriptMetadata } from "./model.js";
import { normalizeMessage, resolveReplies } from "./normalizeMessage.js";
import { type DocumentRenderOptions, renderDocument } from "./renderDocument.js";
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

function compareSnowflakes(left: string, right: string): number {
    return left.length - right.length || left.localeCompare(right);
}

function compareCandidates(left: Message, right: Message): number {
    return left.createdTimestamp - right.createdTimestamp || compareSnowflakes(left.id, right.id);
}

function dateBound(date: Date | undefined, fallback: number, name: string): number {
    if (date === undefined) return fallback;
    if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
        throw new RangeError(`${name} must be a valid Date.`);
    }
    return date.getTime();
}

function messageSelection(options: TranscriptOptions) {
    const filter = options.filter;
    if (options.startDate === undefined && options.endDate === undefined && filter === undefined) {
        return undefined;
    }
    const start = dateBound(options.startDate, -Infinity, "startDate");
    const end = dateBound(options.endDate, Infinity, "endDate");
    if (start > end) throw new RangeError("startDate must be at or before endDate.");
    if (filter !== undefined && typeof filter !== "function") {
        throw new TypeError("filter must be a function.");
    }
    const includeSystem = options.includeSystemMessages ?? true;
    return {
        start,
        end,
        matches(message: Message): boolean {
            if (message.createdTimestamp < start || message.createdTimestamp >= end) return false;
            if (!includeSystem && message.system) return false;
            if (filter === undefined) return true;
            const result: unknown = filter(message);
            // Report the invalid return type without leaving an async predicate's rejection unhandled.
            if (result instanceof Promise) void result.catch(() => {});
            if (typeof result !== "boolean") throw new TypeError("filter must return a boolean.");
            return result;
        },
    };
}

async function generate(
    sorted: readonly Message[],
    options: TranscriptOptions,
    suppliedMetadata?: SourceMetadata,
): Promise<TranscriptResult> {
    const filtered =
        (options.includeSystemMessages ?? true)
            ? sorted
            : sorted.filter((message) => !message.system);
    const messages = filtered.map(normalizeMessage);
    resolveReplies(messages);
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
    const rendering = documentOptions(options);
    const inlined = options.saveImages
        ? await inlineDiscordImages(
              messages,
              rendering,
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
    const html = renderDocument(messages, metadata, rendering, formatter, inlined);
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
 * is provided, only the newest messages within that limit are included. With date bounds or a
 * filter, the limit counts matching messages. Message references are resolved only when the
 * referenced message is exported. This function does not perform Discord API requests.
 *
 * The returned result contains the complete HTML string, the sanitized `.html` filename, and a
 * discord.js `AttachmentBuilder` that can be passed directly to `channel.send()`.
 *
 * @param messages - A discord.js collection keyed by message ID, or a readonly array of messages.
 * @param options - Controls transcript metadata, included message features, media handling, theme,
 * locale, timezone, filename, and attribution footer. All options are optional.
 * @returns A promise resolving to the generated HTML, filename, and Discord attachment.
 * @throws {RangeError} If the date range, `limit`, media byte limits, `generatedAt`, `locale`, or
 * `timezone` is invalid.
 * @throws {TypeError} If the filter is invalid or returns a non-boolean value.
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
    const limit = validateLimit(options.limit);
    const selection = messageSelection(options);
    if (!selection) return generate(values.sort(compareMessages).slice(-limit), options);

    const matching: Message[] = [];
    values.sort((left, right) => compareCandidates(right, left));
    for (const message of values) {
        if (message.createdTimestamp < selection.start) break;
        if (!selection.matches(message)) continue;
        matching.push(message);
        if (matching.length === limit) break;
    }
    matching.sort(compareMessages);
    const first = matching[0] ?? values.at(-1);
    return generate(matching, options, sourceMetadata(first?.channel, first));
}

async function fetchMessagePage(
    channel: TextBasedChannel,
    limit: number,
    before: string | undefined,
    selective: boolean,
) {
    try {
        return await channel.messages.fetch({
            limit,
            ...(before ? { before } : {}),
            ...(selective ? { cache: false } : {}),
        });
    } catch (error) {
        throw new TranscriptFetchError(
            `Could not fetch messages for channel ${channel.id}. Check that the channel is readable and the bot has ViewChannel and ReadMessageHistory permissions.`,
            { cause: error },
        );
    }
}

/**
 * Fetches messages from a Discord text-based channel and generates a standalone HTML transcript.
 *
 * Messages are fetched from newest to oldest in batches of at most 100 using Discord's `before`
 * cursor. Duplicate message IDs are removed, and the final transcript is sorted chronologically
 * from oldest to newest. By default, up to 10,000 messages are retained. With date bounds or a
 * filter, the limit counts matching messages and the fetch may inspect more of the history.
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
 * @throws {RangeError} If the date range, `limit`, media byte limits, `generatedAt`, `locale`, or
 * `timezone` is invalid.
 * @throws {TypeError} If the filter is invalid or returns a non-boolean value.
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
    const selection = messageSelection(options);
    const metadata = sourceMetadata(channel);
    if (
        selection &&
        (selection.start === selection.end || selection.end <= SnowflakeUtil.epochNumber)
    ) {
        return generate([], options, metadata);
    }

    let before: string | undefined;
    // An end beyond the 42-bit snowflake timestamp covers every possible Discord message.
    if (selection && selection.end < SnowflakeUtil.epochNumber + 2 ** 42) {
        before = SnowflakeUtil.generate({
            timestamp: selection.end,
            workerId: 0n,
            processId: 0n,
            increment: 0n,
        }).toString();
    }

    const retained = new Map<string, Message>();
    while (retained.size < limit) {
        const batchSize = selection ? 100 : Math.min(100, limit - retained.size);
        const batch = await fetchMessagePage(channel, batchSize, before, selection !== undefined);
        const page = [...batch.values()].sort(selection ? compareCandidates : compareMessages);
        const oldest = page[0];
        if (!oldest) break;

        if (selection) {
            for (const message of page.reverse()) {
                if (before !== undefined && compareSnowflakes(message.id, before) >= 0) continue;
                if (!selection.matches(message)) continue;
                retained.set(message.id, message);
                if (retained.size === limit) break;
            }
            if (oldest.createdTimestamp < selection.start) break;
        } else {
            for (const message of page) retained.set(message.id, message);
        }

        if (before !== undefined && compareSnowflakes(oldest.id, before) >= 0) break;
        if (batch.size < batchSize) break;
        before = oldest.id;
    }

    return generate([...retained.values()].sort(compareMessages).slice(-limit), options, metadata);
}
