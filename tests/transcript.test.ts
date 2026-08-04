import { AttachmentBuilder, Collection, MessageType } from "discord.js";
import { describe, expect, it } from "vitest";
import { generateFromMessages } from "../src/index.js";
import { fileAttachment, fixedOptions, imageAttachment, makeMessage } from "./fixtures.js";

describe("generateFromMessages", () => {
    it("renders a standalone text transcript with message metadata", async () => {
        const message = makeMessage({
            content: "Hello transcript",
            editedTimestamp: Date.UTC(2026, 0, 1, 13),
            pinned: true,
            tts: true,
            webhookId: "webhook-1",
            thread: { id: "thread-1", name: "Follow-up" },
        });
        const result = await generateFromMessages(new Collection([[message.id, message]]), {
            ...fixedOptions,
            title: "Ticket Transcript",
            description: "Resolved ticket",
            filename: "ticket-42",
            includeUserIds: true,
            includeChannelId: true,
            theme: "dark",
        });

        expect(result.filename).toBe("ticket-42.html");
        expect(result.attachment).toBeInstanceOf(AttachmentBuilder);
        expect(result.html).toContain("<!doctype html>");
        expect(result.html).toContain('data-theme="dark"');
        expect(result.html).toContain("Ticket Transcript");
        expect(result.html).toContain("Hello transcript");
        expect(result.html).toContain("Pinned");
        expect(result.html).toContain("WEBHOOK");
        expect(result.html).toContain("Follow-up");
        expect(result.html).toContain('data-author-id="100"');
        expect(result.html).toContain('<footer class="transcript-footer">');
        expect(result.html).toContain(
            'This transcript was generated with <a href="https://www.npmjs.com/package/@fmfl-devteam/discord-html-transcripts"',
        );
    });

    it("renders Discord markdown, mentions, emojis, timestamps, and blocks safely", async () => {
        const content = [
            "# Heading",
            "**bold** *italic* __under__ ~~strike~~ ||secret|| `code`",
            "- first",
            "- second",
            "> quote",
            "[safe](https://example.com) [bad](javascript:alert(1))",
            "<@101> <@&102> <#103> <:wave:123456789012345678> <t:1767225600:F>",
            "```html",
            '<script>alert("x")</script>',
            "```",
        ].join("\n");
        const result = await generateFromMessages(
            [
                makeMessage({
                    content,
                    users: [{ id: "101", name: "Grace" }],
                    roles: [{ id: "102", name: "Maintainer" }],
                    channels: [{ id: "103", name: "support" }],
                }),
            ],
            fixedOptions,
        );

        expect(result.html).toContain("<h3>Heading</h3>");
        expect(result.html).toContain("<strong>bold</strong>");
        expect(result.html).toContain("@Grace");
        expect(result.html).toContain("@Maintainer");
        expect(result.html).toContain("#support");
        expect(result.html).toContain("cdn.discordapp.com/emojis/123456789012345678.png");
        expect(result.html).toContain("&lt;script&gt;");
        expect(result.html).not.toContain("<script>");
        expect(result.html).not.toContain('href="javascript:');
    });

    it("resolves loaded replies and marks missing references", async () => {
        const original = makeMessage({ id: "100000000000000001", content: "Original content" });
        const reply = makeMessage({
            id: "100000000000000002",
            content: "Reply",
            referenceId: original.id,
            type: MessageType.Reply,
        });
        const missing = makeMessage({
            id: "100000000000000003",
            content: "Another reply",
            referenceId: "999999999999999999",
            type: MessageType.Reply,
        });
        const result = await generateFromMessages([missing, reply, original], fixedOptions);

        expect(result.html).toContain('href="#message-100000000000000001"');
        expect(result.html).toContain("Original content");
        expect(result.html).toContain("Referenced message 999999999999999999 is unavailable");
    });

    it("renders embeds and protects every untrusted embed field", async () => {
        const result = await generateFromMessages(
            [
                makeMessage({
                    embeds: [
                        {
                            title: '<img src=x onerror="alert(1)">',
                            description: "**Description**",
                            url: "javascript:alert(1)",
                            color: 0x57f287,
                            author: { name: "Author", url: "https://example.com", iconURL: null },
                            thumbnail: { url: "https://cdn.discordapp.com/embed/thumbnail.png" },
                            image: { url: "https://cdn.discordapp.com/embed/image.png" },
                            fields: [{ name: "Field", value: "Value", inline: true }],
                            footer: { text: "Footer", iconURL: null },
                            timestamp: "2026-01-01T00:00:00.000Z",
                            video: {
                                url: "https://example.com/video.mp4",
                                width: 1280,
                                height: 720,
                            },
                            provider: { name: "Provider", url: "https://example.com" },
                        },
                    ],
                }),
            ],
            fixedOptions,
        );

        expect(result.html).toContain("embed-field inline");
        expect(result.html).toContain("<strong>Description</strong>");
        expect(result.html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
        expect(result.html).not.toContain('href="javascript:');
        expect(result.html).toContain("Open embedded video (1280×720)");
    });

    it("renders images and generic attachments without trusting filenames", async () => {
        const result = await generateFromMessages(
            [
                makeMessage({
                    attachments: [
                        imageAttachment("SPOILER_capture.png"),
                        fileAttachment('report"><script>alert(1)</script>.pdf'),
                    ],
                }),
            ],
            fixedOptions,
        );

        expect(result.html).toContain("attachment-image spoiler-media");
        expect(result.html).toContain("application/pdf");
        expect(result.html).toContain("&lt;script&gt;");
        expect(result.html).not.toContain("<script>");
    });

    it("renders reaction emoji and count", async () => {
        const result = await generateFromMessages(
            [
                makeMessage({
                    reactions: [
                        { emoji: "👍", count: 7 },
                        { emoji: "<:ok:1234>", count: 2 },
                    ],
                }),
            ],
            fixedOptions,
        );
        expect(result.html).toContain("👍");
        expect(result.html).toContain("<strong>7</strong>");
        expect(result.html).toContain("&lt;:ok:1234&gt;");
    });

    it("handles an empty list and validates options", async () => {
        const empty = await generateFromMessages([], fixedOptions);
        expect(empty.html).toContain("No messages were available");
        expect(empty.html).toContain("0 messages");
        await expect(generateFromMessages([], { limit: 0 })).rejects.toThrow("between 1 and 10000");
        await expect(generateFromMessages([], { timezone: "Not/AZone" })).rejects.toThrow(
            "Invalid transcript locale or timezone",
        );
    });

    it("sorts oldest to newest with a stable id tie-breaker", async () => {
        const timestamp = Date.UTC(2026, 0, 1);
        const result = await generateFromMessages(
            [
                makeMessage({ id: "3", content: "third", createdTimestamp: timestamp + 1 }),
                makeMessage({ id: "2", content: "second", createdTimestamp: timestamp }),
                makeMessage({ id: "1", content: "first", createdTimestamp: timestamp }),
            ],
            fixedOptions,
        );
        expect(result.html.indexOf("<p>first</p>")).toBeLessThan(
            result.html.indexOf("<p>second</p>"),
        );
        expect(result.html.indexOf("<p>second</p>")).toBeLessThan(
            result.html.indexOf("<p>third</p>"),
        );
    });

    it("can exclude system messages and optional sections", async () => {
        const result = await generateFromMessages(
            [
                makeMessage({
                    system: true,
                    type: MessageType.ChannelPinnedMessage,
                    content: "system",
                }),
                makeMessage({ content: "normal", attachments: [fileAttachment()] }),
            ],
            {
                ...fixedOptions,
                includeSystemMessages: false,
                includeAttachments: false,
                includeEmbeds: false,
                includeComponents: false,
                includeReactions: false,
                poweredBy: false,
            },
        );
        expect(result.html).not.toContain(">system<");
        expect(result.html).not.toContain("report.pdf");
        expect(result.html).not.toContain('class="transcript-footer"');
    });
});
