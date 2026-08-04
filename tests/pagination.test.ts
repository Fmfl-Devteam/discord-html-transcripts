import type { TextBasedChannel } from "discord.js";
import { Collection } from "discord.js";
import { describe, expect, it, vi } from "vitest";
import { createTranscript, TranscriptFetchError } from "../src/index.js";
import { fixedOptions, makeMessage } from "./fixtures.js";

describe("createTranscript pagination", () => {
    it("fetches batches with before, deduplicates, and renders chronologically", async () => {
        const messages = Array.from({ length: 101 }, (_, index) =>
            makeMessage({
                id: String(9_000_000_000_000_000_000n - BigInt(index)),
                content: `pagination-message-${index}`,
                createdTimestamp: Date.UTC(2026, 0, 2) - index * 1000,
            }),
        );
        const firstBatch = new Collection(
            messages.slice(0, 100).map((message) => [message.id, message]),
        );
        const secondMessage = messages[100];
        if (!secondMessage) throw new Error("Fixture construction failed");
        const secondBatch = new Collection([[secondMessage.id, secondMessage]]);
        const fetch = vi.fn().mockResolvedValueOnce(firstBatch).mockResolvedValueOnce(secondBatch);
        const channel = {
            id: "200",
            name: "pagination",
            guild: { name: "Example Guild" },
            messages: { fetch },
        } as unknown as TextBasedChannel;

        const result = await createTranscript(channel, { ...fixedOptions, limit: 101 });
        expect(fetch).toHaveBeenCalledTimes(2);
        expect(fetch.mock.calls[0]?.[0]).toEqual({ limit: 100 });
        expect(fetch.mock.calls[1]?.[0]).toEqual({ limit: 1, before: messages[99]?.id });
        expect(result.html).toContain("101 messages");
        expect(result.html.indexOf("pagination-message-100")).toBeLessThan(
            result.html.indexOf("pagination-message-0"),
        );
    });

    it("returns a useful permission error", async () => {
        const channel = {
            id: "forbidden",
            messages: { fetch: vi.fn().mockRejectedValue(new Error("Missing Access")) },
        } as unknown as TextBasedChannel;
        await expect(createTranscript(channel, fixedOptions)).rejects.toBeInstanceOf(
            TranscriptFetchError,
        );
        await expect(createTranscript(channel, fixedOptions)).rejects.toThrow("ReadMessageHistory");
    });

    it("handles an empty channel", async () => {
        const channel = {
            id: "empty",
            name: "empty-channel",
            messages: { fetch: vi.fn().mockResolvedValue(new Collection()) },
        } as unknown as TextBasedChannel;
        const result = await createTranscript(channel, fixedOptions);
        expect(result.html).toContain("Transcript #empty-channel");
        expect(result.html).toContain("No messages were available");
    });
});
