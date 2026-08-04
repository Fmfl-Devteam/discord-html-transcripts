import type { Message } from "discord.js";
import type {
    MentionIndex,
    NormalizedAttachment,
    NormalizedEmbed,
    NormalizedMessage,
} from "./model.js";

function mentionIndex(message: Message): MentionIndex {
    return {
        users: new Map(
            message.mentions.users.map(
                (user) => [user.id, user.displayName || user.username] as const,
            ),
        ),
        roles: new Map(message.mentions.roles.map((role) => [role.id, role.name] as const)),
        channels: new Map(
            message.mentions.channels.map(
                (channel) =>
                    [
                        channel.id,
                        "name" in channel && typeof channel.name === "string"
                            ? channel.name
                            : channel.id,
                    ] as const,
            ),
        ),
    };
}

function normalizeAttachments(message: Message): NormalizedAttachment[] {
    return message.attachments.map((attachment) => ({
        id: attachment.id,
        name: attachment.name,
        url: attachment.url,
        ...(attachment.proxyURL ? { proxyUrl: attachment.proxyURL } : {}),
        ...(attachment.contentType ? { contentType: attachment.contentType } : {}),
        ...(attachment.description ? { description: attachment.description } : {}),
        size: attachment.size,
        ...(attachment.width === null ? {} : { width: attachment.width }),
        ...(attachment.height === null ? {} : { height: attachment.height }),
        ...(attachment.duration === null ? {} : { duration: attachment.duration }),
        spoiler: attachment.spoiler,
    }));
}

function normalizeEmbeds(message: Message): NormalizedEmbed[] {
    return message.embeds.map((embed) => ({
        ...(embed.title ? { title: embed.title } : {}),
        ...(embed.description ? { description: embed.description } : {}),
        ...(embed.url ? { url: embed.url } : {}),
        ...(embed.color === null ? {} : { color: embed.color }),
        ...(embed.author
            ? {
                  author: {
                      name: embed.author.name,
                      ...(embed.author.url ? { url: embed.author.url } : {}),
                      ...(embed.author.iconURL ? { iconUrl: embed.author.iconURL } : {}),
                  },
              }
            : {}),
        ...(embed.thumbnail?.url ? { thumbnailUrl: embed.thumbnail.url } : {}),
        ...(embed.image?.url ? { imageUrl: embed.image.url } : {}),
        fields: embed.fields.map((field) => ({
            name: field.name,
            value: field.value,
            inline: field.inline ?? false,
        })),
        ...(embed.footer
            ? {
                  footer: {
                      text: embed.footer.text,
                      ...(embed.footer.iconURL ? { iconUrl: embed.footer.iconURL } : {}),
                  },
              }
            : {}),
        ...(embed.timestamp ? { timestamp: Date.parse(embed.timestamp) } : {}),
        ...(embed.video
            ? {
                  video: {
                      ...(embed.video.url ? { url: embed.video.url } : {}),
                      ...(embed.video.width === undefined ? {} : { width: embed.video.width }),
                      ...(embed.video.height === undefined ? {} : { height: embed.video.height }),
                  },
              }
            : {}),
        ...(embed.provider
            ? {
                  provider: {
                      ...(embed.provider.name ? { name: embed.provider.name } : {}),
                      ...(embed.provider.url ? { url: embed.provider.url } : {}),
                  },
              }
            : {}),
    }));
}

export function normalizeMessage(message: Message): NormalizedMessage {
    const avatarUrl = message.author.displayAvatarURL({ extension: "png", size: 64 });
    const referenceId = message.reference?.messageId;
    const editedAt = message.editedTimestamp ?? undefined;
    const thread = message.thread;
    return {
        id: message.id,
        channelId: message.channelId,
        ...(message.guildId ? { guildId: message.guildId } : {}),
        author: {
            id: message.author.id,
            username: message.author.username,
            displayName:
                message.member?.displayName ??
                message.author.globalName ??
                message.author.displayName,
            ...(avatarUrl ? { avatarUrl } : {}),
            bot: message.author.bot,
            webhook: message.webhookId !== null,
        },
        content: message.content,
        mentions: mentionIndex(message),
        createdAt: message.createdTimestamp,
        ...(editedAt === undefined ? {} : { editedAt }),
        pinned: message.pinned,
        tts: message.tts,
        system: message.system,
        type: message.type,
        attachments: normalizeAttachments(message),
        embeds: normalizeEmbeds(message),
        reactions: message.reactions.cache.map((reaction) => ({
            emoji: reaction.emoji.toString(),
            count: reaction.count,
        })),
        components: [...message.components],
        ...(referenceId ? { reply: { messageId: referenceId, unavailable: true } } : {}),
        ...(thread ? { thread: { id: thread.id, name: thread.name } } : {}),
    };
}

export function resolveReplies(messages: NormalizedMessage[]): void {
    const index = new Map(messages.map((message) => [message.id, message] as const));
    for (const message of messages) {
        if (!message.reply) continue;
        const referenced = index.get(message.reply.messageId);
        if (!referenced) continue;
        message.reply = {
            messageId: referenced.id,
            author: referenced.author.displayName,
            content: referenced.content.slice(0, 180),
            unavailable: false,
        };
    }
}
