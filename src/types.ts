import type { AttachmentBuilder } from "discord.js";

export type TranscriptTheme = "light" | "dark" | "auto";

export interface TranscriptOptions {
    /** Maximum number of messages. Channel fetches are capped at 10,000. */
    limit?: number;
    filename?: string;
    title?: string;
    description?: string;
    includeSystemMessages?: boolean;
    includeAttachments?: boolean;
    includeComponents?: boolean;
    includeEmbeds?: boolean;
    includeReactions?: boolean;
    includeAvatars?: boolean;
    includeUserIds?: boolean;
    includeChannelId?: boolean;
    /** Include the package attribution footer. Defaults to true. */
    poweredBy?: boolean;
    /** Inline supported images from Discord's CDN as data URLs. */
    saveImages?: boolean;
    /** Total byte budget used by saveImages. Defaults to 25 MiB. */
    maxInlineMediaBytes?: number;
    /** Per-image byte budget used by saveImages. Defaults to 8 MiB. */
    maxSingleMediaBytes?: number;
    theme?: TranscriptTheme;
    timezone?: string;
    locale?: string;
    /** Primarily useful for deterministic archives and tests. */
    generatedAt?: Date;
}

export interface TranscriptResult {
    html: string;
    filename: string;
    attachment: AttachmentBuilder;
}

export class TranscriptFetchError extends Error {
    public override readonly name = "TranscriptFetchError";
}
