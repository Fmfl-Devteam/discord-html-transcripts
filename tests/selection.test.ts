import {
    Collection,
    type FetchMessagesOptions,
    type Message,
    SnowflakeUtil,
    type TextBasedChannel,
} from "discord.js";
import { describe, expect, it, vi } from "vitest";
import {
    createTranscript,
    generateFromMessages,
    TranscriptFetchError,
    type TranscriptOptions,
} from "../src/index.js";
import { fixedOptions, makeMessage } from "./fixtures.js";

const time = Date.UTC(2026, 0, 1);

function messageAt(
    offset: number,
    content: string,
    options: { increment?: bigint; system?: boolean; referenceId?: string } = {},
): Message {
    const createdTimestamp = time + offset;
    const id = SnowflakeUtil.generate({
        timestamp: createdTimestamp,
        workerId: 0n,
        processId: 0n,
        increment: options.increment ?? 0n,
    }).toString();
    return makeMessage({ ...options, createdTimestamp, id, content });
}

function collection(messages: readonly Message[]) {
    return new Collection(messages.map((message) => [message.id, message]));
}

function channelWith(messages: readonly Message[]) {
    const fetch = vi.fn(async ({ limit = 100, before }: FetchMessagesOptions) =>
        collection(
            messages
                .filter((message) => before === undefined || BigInt(message.id) < BigInt(before))
                .sort((left, right) => (BigInt(left.id) < BigInt(right.id) ? 1 : -1))
                .slice(0, limit),
        ),
    );
    const channel = {
        id: "200",
        name: "ticket-archive",
        messages: { fetch },
    } as unknown as TextBasedChannel;
    return { channel, fetch };
}

describe("transcript message selection", () => {
    const input = [
        messageAt(0, "out before start"),
        messageAt(1, "matches at start", { increment: 1n }),
        messageAt(1, "matches second at start", { increment: 2n }),
        messageAt(2, "reject by filter"),
        messageAt(3, "matches but system", { system: true }),
        messageAt(4, "matches newest eligible"),
        messageAt(5, "matches at end", { increment: 0n }),
        messageAt(5, "matches after end cursor", { increment: 4_194_303n }),
    ];

    it.each(["loaded", "channel"] as const)(
        "selects the newest matches from %s messages and renders them oldest first",
        async (source) => {
            const { channel, fetch } = channelWith(input);
            const filter = vi.fn((message: Message) => message.content.startsWith("matches"));
            const options = {
                ...fixedOptions,
                startDate: new Date(time + 1),
                endDate: new Date(time + 5),
                includeSystemMessages: false,
                limit: 2,
                filter,
            };
            const { html } =
                source === "channel"
                    ? await createTranscript(channel, options)
                    : await generateFromMessages(collection(input), options);

            expect(filter.mock.calls.map(([message]) => message.content)).toEqual([
                "matches newest eligible",
                "reject by filter",
                "matches second at start",
            ]);
            expect(html).toContain("2 messages");
            expect(html.indexOf("matches second at start")).toBeLessThan(
                html.indexOf("matches newest eligible"),
            );
            expect(html).not.toContain("matches at start");
            expect(html).not.toContain("matches at end");
            expect(html).not.toContain("matches after end cursor");
            if (source === "channel") {
                expect(fetch).toHaveBeenCalledExactlyOnceWith({
                    limit: 100,
                    before: input[6]?.id,
                    cache: false,
                });
            }
        },
    );

    it("scans a full page past the first match and checks all messages at the lower bound", async () => {
        const oldest = messageAt(1, "stop below lower bound");
        const earlier = messageAt(2, "lower bound match", { increment: 1n });
        const later = messageAt(2, "lower bound rejected", { increment: 2n });
        const newer = Array.from({ length: 99 }, (_, index) =>
            messageAt(index + 3, index === 98 ? "newest match" : `rejected ${index}`),
        );
        const { channel, fetch } = channelWith([oldest, earlier, later, ...newer]);
        const filter = vi.fn((message: Message) => message.content.endsWith("match"));
        const { html } = await createTranscript(channel, {
            ...fixedOptions,
            startDate: new Date(time + 2),
            filter,
            limit: 3,
        });

        expect(fetch.mock.calls).toEqual([
            [{ limit: 100, cache: false }],
            [{ limit: 100, before: later.id, cache: false }],
        ]);
        expect(filter).toHaveBeenCalledTimes(101);
        expect(html).toContain("lower bound match");
        expect(html).toContain("newest match");
        expect(html).not.toContain("stop below lower bound");
    });

    it("stops at a lower bound inside a full page", async () => {
        const { channel, fetch } = channelWith(
            Array.from({ length: 120 }, (_, index) => messageAt(index, `m-${index}`)),
        );
        const { html } = await createTranscript(channel, {
            ...fixedOptions,
            startDate: new Date(time + 115),
        });
        expect(fetch).toHaveBeenCalledTimes(1);
        expect(html).toContain("5 messages");
        expect(html).toContain("m-115");
        expect(html).not.toContain("m-114");
    });

    it("stops evaluating and fetching when the matching limit is reached on a full page", async () => {
        const messages = Array.from({ length: 120 }, (_, index) => messageAt(index, `m-${index}`));
        const { channel, fetch } = channelWith(messages);
        const filter = vi.fn(() => true);
        const { html } = await createTranscript(channel, { ...fixedOptions, filter, limit: 1 });
        expect(fetch).toHaveBeenCalledTimes(1);
        expect(filter).toHaveBeenCalledExactlyOnceWith(messages.at(-1));
        expect(html).toContain("1 message");
        expect(html).toContain("m-119");
    });

    it("ignores overlapping messages and stops when a page repeats", async () => {
        const messages = Array.from({ length: 150 }, (_, index) => messageAt(index, `m-${index}`));
        const { channel, fetch } = channelWith(messages);
        const first = collection(messages.slice(50));
        const second = collection(messages.slice(0, 100));
        fetch
            .mockResolvedValueOnce(first)
            .mockResolvedValueOnce(second)
            .mockResolvedValueOnce(second);
        const filter = vi.fn(() => false);

        const { html } = await createTranscript(channel, { ...fixedOptions, filter, limit: 1 });
        expect(fetch).toHaveBeenCalledTimes(3);
        expect(filter).toHaveBeenCalledTimes(150);
        expect(html).toContain("0 messages");
    });

    it("preserves the channel metadata for an empty date window without making a fetch", async () => {
        const { channel, fetch } = channelWith(input);
        const date = new Date(time);
        const { html } = await createTranscript(channel, {
            ...fixedOptions,
            startDate: date,
            endDate: date,
            includeChannelId: true,
        });
        expect(fetch).not.toHaveBeenCalled();
        expect(html).toContain("Transcript #ticket-archive");
        expect(html).toContain("0 messages · ID 200");
    });

    it("uses the selected loaded message for metadata and falls back when there are no matches", async () => {
        const older = makeMessage({ channelId: "201", createdTimestamp: time });
        const newer = makeMessage({ channelId: "202", createdTimestamp: time + 1 });
        const all = [newer, older];
        const selected = await generateFromMessages(all, {
            ...fixedOptions,
            includeChannelId: true,
            startDate: new Date(time + 1),
        });
        const empty = await generateFromMessages(all, {
            ...fixedOptions,
            includeChannelId: true,
            filter: () => false,
        });
        expect(selected.html).toContain("1 message · ID 202");
        expect(empty.html).toContain("0 messages · ID 201");
        expect(all).toEqual([newer, older]);
    });

    it("resolves replies only to messages in the export", async () => {
        const original = messageAt(0, "Original");
        const reply = messageAt(1, "Reply", { referenceId: original.id });
        const { html } = await generateFromMessages([original, reply], {
            ...fixedOptions,
            startDate: new Date(time + 1),
        });
        expect(html).toContain(`Referenced message ${original.id} is unavailable`);
        expect(html).not.toContain(`href="#message-${original.id}"`);
    });

    it("preserves limit-before-system-filter behavior when no selector is supplied", async () => {
        const messages = [messageAt(0, "regular"), messageAt(1, "system", { system: true })];
        const { channel, fetch } = channelWith(messages);
        const options = { ...fixedOptions, includeSystemMessages: false, limit: 1 };
        expect((await createTranscript(channel, options)).html).toContain("0 messages");
        expect((await generateFromMessages(messages, options)).html).toContain("0 messages");
        expect(fetch).toHaveBeenCalledExactlyOnceWith({ limit: 1 });
    });

    it.each([
        [{ startDate: new Date(NaN) }, RangeError],
        [{ endDate: "2026-01-01" }, RangeError],
        [{ startDate: new Date(time + 1), endDate: new Date(time) }, RangeError],
        [{ filter: "invalid predicate" }, TypeError],
    ] as const)("validates selector options before fetching (%o)", async (invalid, error) => {
        const { channel, fetch } = channelWith(input);
        const options = invalid as TranscriptOptions;
        await expect(createTranscript(channel, options)).rejects.toBeInstanceOf(error);
        await expect(generateFromMessages(input, options)).rejects.toBeInstanceOf(error);
        expect(fetch).not.toHaveBeenCalled();
    });

    it("rejects non-boolean predicate results and propagates predicate exceptions", async () => {
        const { channel } = channelWith(input);
        const cause = new Error("predicate failed");
        const filter = () => {
            throw cause;
        };
        await expect(createTranscript(channel, { filter })).rejects.toBe(cause);
        await expect(generateFromMessages(input, { filter })).rejects.toBe(cause);
        const invalid = (() => Promise.reject(cause)) as unknown as TranscriptOptions["filter"];
        const options = { filter: invalid } as TranscriptOptions;
        await expect(createTranscript(channel, options)).rejects.toThrow(
            "filter must return a boolean",
        );
        await expect(generateFromMessages(input, options)).rejects.toThrow(
            "filter must return a boolean",
        );
    });

    it("wraps Discord fetch errors when a selector is supplied", async () => {
        const { channel, fetch } = channelWith(input);
        const cause = new Error("missing access");
        fetch.mockRejectedValueOnce(cause);
        const result = createTranscript(channel, { filter: () => true });
        await expect(result).rejects.toBeInstanceOf(TranscriptFetchError);
        await expect(result).rejects.toHaveProperty("cause", cause);
    });
});
