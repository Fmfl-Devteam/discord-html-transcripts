export interface MentionIndex {
    users: ReadonlyMap<string, string>;
    roles: ReadonlyMap<string, string>;
    channels: ReadonlyMap<string, string>;
}

export interface NormalizedAuthor {
    id: string;
    username: string;
    displayName: string;
    avatarUrl?: string;
    bot: boolean;
    webhook: boolean;
}

export interface NormalizedAttachment {
    id: string;
    name: string;
    url: string;
    proxyUrl?: string;
    contentType?: string;
    description?: string;
    size: number;
    width?: number;
    height?: number;
    duration?: number;
    spoiler: boolean;
}

export interface NormalizedEmbedField {
    name: string;
    value: string;
    inline: boolean;
}

export interface NormalizedEmbed {
    title?: string;
    description?: string;
    url?: string;
    color?: number;
    author?: { name: string; url?: string; iconUrl?: string };
    thumbnailUrl?: string;
    imageUrl?: string;
    fields: NormalizedEmbedField[];
    footer?: { text: string; iconUrl?: string };
    timestamp?: number;
    video?: { url?: string; width?: number; height?: number };
    provider?: { name?: string; url?: string };
}

export interface NormalizedReaction {
    emoji: string;
    count: number;
}

export interface NormalizedReply {
    messageId: string;
    author?: string;
    content?: string;
    unavailable: boolean;
}

export interface NormalizedMessage {
    id: string;
    channelId: string;
    guildId?: string;
    author: NormalizedAuthor;
    content: string;
    mentions: MentionIndex;
    createdAt: number;
    editedAt?: number;
    pinned: boolean;
    tts: boolean;
    system: boolean;
    type: number;
    attachments: NormalizedAttachment[];
    embeds: NormalizedEmbed[];
    reactions: NormalizedReaction[];
    components: unknown[];
    reply?: NormalizedReply;
    thread?: { id: string; name: string };
}

export interface TranscriptMetadata {
    title: string;
    description?: string;
    guildName?: string;
    channelName?: string;
    channelId?: string;
    generatedAt: Date;
}
