import { describe, expect, it } from "vitest";
import { generateFromMessages } from "../src/index.js";
import { fileAttachment, fixedOptions, imageAttachment, makeMessage } from "./fixtures.js";

const buttonRow = {
    type: 1,
    components: [
        { type: 2, style: 1, label: "Primary", custom_id: "primary", emoji: { name: "✓" } },
        { type: 2, style: 2, label: "Disabled", custom_id: "disabled", disabled: true },
        { type: 2, style: 3, label: "Success", custom_id: "success" },
        { type: 2, style: 4, label: "Danger", custom_id: "danger" },
        { type: 2, style: 5, label: "Docs", url: "https://example.com/docs" },
        { type: 2, style: 6, sku_id: "987654321" },
    ],
};

const selectRows = [
    {
        type: 1,
        components: [
            {
                type: 3,
                custom_id: "string-select",
                placeholder: "Choose a plan",
                min_values: 1,
                max_values: 2,
                options: [
                    {
                        label: "Stable",
                        value: "stable",
                        description: "Production channel",
                        emoji: { name: "✅" },
                        default: true,
                    },
                    { label: '<script>alert("x")</script>', value: "unsafe" },
                ],
            },
        ],
    },
    {
        type: 1,
        components: [
            {
                type: 5,
                custom_id: "users",
                placeholder: "Choose users",
                default_values: [{ id: "101", type: "user" }],
            },
        ],
    },
    {
        type: 1,
        components: [
            { type: 6, custom_id: "roles", default_values: [{ id: "102", type: "role" }] },
        ],
    },
    {
        type: 1,
        components: [
            { type: 7, custom_id: "mentionables", disabled: true, min_values: 0, max_values: 3 },
        ],
    },
    {
        type: 1,
        components: [
            {
                type: 8,
                custom_id: "channels",
                channel_types: [0, 2, 11],
                default_values: [{ id: "103", type: "channel" }],
            },
        ],
    },
];

describe("classic message components", () => {
    it("renders every button style and disabled state", async () => {
        const result = await generateFromMessages(
            [makeMessage({ components: [buttonRow] })],
            fixedOptions,
        );
        expect(result.html).toContain("button-primary");
        expect(result.html).toContain("button-secondary");
        expect(result.html).toContain("button-success");
        expect(result.html).toContain("button-danger");
        expect(result.html).toContain("button-link");
        expect(result.html).toContain("button-premium");
        expect(result.html).toContain('aria-disabled="true"');
        expect(result.html).toContain('data-sku-id="987654321"');
    });

    it("renders all five select menu types and their API metadata", async () => {
        const result = await generateFromMessages(
            [
                makeMessage({
                    components: selectRows,
                    users: [{ id: "101", name: "Grace" }],
                    roles: [{ id: "102", name: "Maintainer" }],
                    channels: [{ id: "103", name: "support" }],
                }),
            ],
            fixedOptions,
        );
        for (const name of [
            "String select",
            "User select",
            "Role select",
            "Mentionable select",
            "Channel select",
        ]) {
            expect(result.html).toContain(`aria-label="${name}"`);
        }
        expect(result.html).toContain("Production channel");
        expect(result.html).toContain("@Grace");
        expect(result.html).toContain("@Maintainer");
        expect(result.html).toContain("#support");
        expect(result.html).toContain("GuildText, GuildVoice, GuildPublicThread");
        expect(result.html).toContain("&lt;script&gt;");
        expect(result.html).not.toContain("<script>");
    });
});

describe("Components V2", () => {
    const container = {
        type: 17,
        id: 1,
        accent_color: 0xed4245,
        spoiler: true,
        components: [
            { type: 10, id: 2, content: "## V2 title\nText with **markdown** and <@101>." },
            {
                type: 9,
                id: 3,
                components: [{ type: 10, content: "Section with a button" }],
                accessory: {
                    type: 2,
                    style: 5,
                    label: "Open",
                    url: "https://example.com",
                    disabled: false,
                },
            },
            {
                type: 9,
                components: [{ type: 10, content: "Section with thumbnail" }],
                accessory: {
                    type: 11,
                    media: { url: "attachment://image.png" },
                    description: "Preview",
                    spoiler: true,
                },
            },
            { type: 14, divider: true, spacing: 2 },
            {
                type: 12,
                items: [
                    {
                        media: { url: "https://cdn.discordapp.com/gallery/one.png" },
                        description: "First image",
                        spoiler: false,
                    },
                    {
                        media: { url: "https://cdn.discordapp.com/gallery/two.png" },
                        description: "Second image",
                        spoiler: true,
                    },
                ],
            },
            {
                type: 13,
                file: { url: "attachment://report.pdf" },
                name: 'report"><img src=x onerror=alert(1)>.pdf',
                size: 54_321,
                spoiler: true,
            },
            buttonRow,
        ],
    };

    it("recursively renders containers, displays, sections, separators, galleries, files, and rows", async () => {
        const result = await generateFromMessages(
            [
                makeMessage({
                    components: [container],
                    attachments: [imageAttachment(), fileAttachment()],
                    users: [{ id: "101", name: "Grace" }],
                }),
            ],
            fixedOptions,
        );
        expect(result.html).toContain("component-container spoiler-container");
        expect(result.html).toContain("--component-accent:#ed4245");
        expect(result.html).toContain("text-display markdown");
        expect(result.html).toContain("component-section");
        expect(result.html).toContain("Section with a button");
        expect(result.html).toContain("thumbnail spoiler-media");
        expect(result.html).toContain("component-separator spacing-2 with-divider");
        expect(result.html).toContain("media-gallery");
        expect(result.html).toContain("First image");
        expect(result.html).toContain("file-card spoiler-file");
        expect(result.html).toContain("action-row");
        expect(result.html).not.toContain("<img src=x onerror=alert(1)>");
        const start = result.html.indexOf('<div class="components">');
        const end = result.html.indexOf("</main>", start);
        expect(result.html.slice(start, end)).toMatchSnapshot();
    });

    it("supports every display component at top level", async () => {
        const components = [
            { type: 10, content: "Standalone text" },
            {
                type: 9,
                components: [{ type: 10, content: "Standalone section" }],
                accessory: { type: 11, media: { url: "https://cdn.discordapp.com/a.png" } },
            },
            { type: 14, divider: false, spacing: 1 },
            { type: 12, items: [{ media: { url: "https://cdn.discordapp.com/b.png" } }] },
            { type: 13, file: { url: "attachment://report.pdf" } },
        ];
        const result = await generateFromMessages(
            [makeMessage({ components, attachments: [fileAttachment()] })],
            fixedOptions,
        );
        expect(result.html).toContain("Standalone text");
        expect(result.html).toContain('role="separator"');
        expect(result.html).toContain("Gallery media");
        expect(result.html).toContain("report.pdf");
    });

    it("contains future unknown components without aborting the transcript", async () => {
        const result = await generateFromMessages(
            [
                makeMessage({
                    components: [{ type: 99, id: 88, dangerous: "<script>alert(1)</script>" }],
                }),
            ],
            fixedOptions,
        );
        expect(result.html).toContain("Unsupported component <span>type 99</span>");
        expect(result.html).toContain('data-component-id="88"');
        expect(result.html).not.toContain("<script>");
    });
});
