import {
    ChannelType,
    Client,
    ComponentType,
    DMChannel,
    Message,
    MessageReferenceType,
    MessageType,
    SnowflakeUtil,
} from "discord.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { generateFromMessages } from "../src/index.js";
import { fixedOptions } from "./fixtures.js";

const sourceDate = new Date("2026-01-01T14:00:00.000Z");
const sourceId = SnowflakeUtil.generate({ timestamp: sourceDate }).toString();
const channelId = "123456789012345678";
const sourceChannelId = "223456789012345678";
const imageUrl = `https://cdn.discordapp.com/attachments/${sourceChannelId}/123/snapshot.png`;
const author = {
    id: "323456789012345678",
    username: "ada",
    global_name: "Ada",
    discriminator: "0",
    avatar: null,
};
const reference = {
    type: MessageReferenceType.Forward,
    message_id: sourceId,
    channel_id: sourceChannelId,
};

function fromPayload(overrides: Record<string, unknown>): Message {
    const client = new Client({ intents: [] });
    const channel = Reflect.construct(DMChannel, [
        client,
        { id: channelId, type: ChannelType.DM, recipients: [] },
    ]) as DMChannel;
    client.channels.cache.set(channel.id, channel);
    return Reflect.construct(Message, [
        client,
        {
            id: SnowflakeUtil.generate({ timestamp: fixedOptions.generatedAt }).toString(),
            channel_id: channelId,
            author,
            content: "",
            type: MessageType.Default,
            ...overrides,
        },
    ]) as Message;
}

afterEach(() => vi.unstubAllGlobals());

describe("polls and forwarded messages", () => {
    it("renders Discord poll answers, counts, emoji, mode, and expiry as static HTML", async () => {
        const message = fromPayload({
            poll: {
                question: { text: "Which <script>?" },
                answers: [
                    { answer_id: 1, poll_media: { text: "First", emoji: { name: "🎉" } } },
                    {
                        answer_id: 2,
                        poll_media: {
                            text: "<img onerror=x>",
                            emoji: { id: author.id, name: "party" },
                        },
                    },
                ],
                allow_multiselect: true,
                expiry: sourceDate.toISOString(),
                layout_type: 1,
                results: {
                    is_finalized: true,
                    answer_counts: [
                        { id: 1, count: 0 },
                        { id: 2, count: 1 },
                    ],
                },
            },
        });
        const { html } = await generateFromMessages([message], {
            ...fixedOptions,
            timezone: "America/New_York",
        });
        expect(html).toContain("Which &lt;script&gt;?");
        expect(html).toContain("🎉</span>First");
        expect(html).toContain("0 votes");
        expect(html).toContain("1 vote</span>");
        expect(html).toContain(`cdn.discordapp.com/emojis/${author.id}.png`);
        expect(html).toContain("&lt;img onerror=x&gt;");
        expect(html).not.toContain("<img onerror=x>");
        expect(html.indexOf("First")).toBeLessThan(html.indexOf("1 vote</span>"));
        expect(html).toContain("Final results · Multiple answers allowed · Expires");
        expect(html).toContain(`datetime="${sourceDate.toISOString()}">Jan 1, 2026, 9:00:00 AM`);
    });

    it("renders a partial poll with an unavailable question and no answers", async () => {
        const { html } = await generateFromMessages([fromPayload({ poll: {} })], fixedOptions);
        expect(html).toContain("Poll question unavailable");
        expect(html).toContain("Poll answers unavailable");
        expect(html).toContain("Results not finalized");
    });

    it("renders rich snapshot content without relying on the original message or its author", async () => {
        const message = fromPayload({
            message_reference: reference,
            message_snapshots: [
                {
                    message: {
                        type: MessageType.Default,
                        timestamp: sourceDate.toISOString(),
                        content: "**Snapshot** <script>alert(1)</script>",
                        embeds: [{ title: "Snapshot embed", url: "javascript:alert(1)" }],
                        components: [
                            { type: ComponentType.TextDisplay, content: "**Snapshot component**" },
                            {
                                type: ComponentType.File,
                                file: { url: "attachment://snapshot.png" },
                            },
                        ],
                        attachments: [
                            {
                                id: "123",
                                filename: "snapshot.png",
                                content_type: "image/png",
                                size: 3,
                                url: imageUrl,
                                proxy_url: imageUrl,
                            },
                        ],
                    },
                },
            ],
        });
        expect(message.messageSnapshots.get(sourceId)?.author).toBeNull();

        const { html } = await generateFromMessages([message], fixedOptions);
        expect(html).toContain("Forwarded message");
        expect(html).toContain(`datetime="${sourceDate.toISOString()}"`);
        expect(html).toContain("<strong>Snapshot</strong> &lt;script&gt;");
        expect(html).toContain("Snapshot embed");
        expect(html).toContain("<strong>Snapshot component</strong>");
        expect(html).toContain(`src="${imageUrl}"`);
        expect(html).toContain(`href="${imageUrl}"`);
        expect(html).not.toContain('class="reply"');
        expect(html).not.toContain("javascript:alert(1)");

        const fetch = vi.fn().mockImplementation(() =>
            Promise.resolve(
                new Response(new Uint8Array([1, 2, 3]), {
                    headers: { "content-type": "image/png" },
                }),
            ),
        );
        vi.stubGlobal("fetch", fetch);
        const withoutRich = await generateFromMessages([message], {
            ...fixedOptions,
            saveImages: true,
            includeAttachments: false,
            includeEmbeds: false,
            includeComponents: false,
        });
        expect(withoutRich.html).not.toContain(imageUrl);
        expect(withoutRich.html).not.toContain("Snapshot embed");
        expect(withoutRich.html).not.toContain("Snapshot component");
        expect(fetch.mock.calls.map(([url]) => url)).not.toContain(imageUrl);

        const withComponent = await generateFromMessages([message], {
            ...fixedOptions,
            includeAttachments: false,
            saveImages: true,
        });
        expect(withComponent.html).toContain('href="data:image/png;base64,AQID"');
        expect(fetch.mock.calls.map(([url]) => url)).toContain(imageUrl);
    });

    it("shows an unavailable forward even when the original is separately exported", async () => {
        const original = fromPayload({ id: sourceId, content: "Original text" });
        const forward = fromPayload({ message_reference: reference });
        const { html } = await generateFromMessages([original, forward], fixedOptions);
        expect(html).toContain("Forwarded content unavailable");
        expect(html).not.toContain(`href="#message-${sourceId}"`);
    });
});
