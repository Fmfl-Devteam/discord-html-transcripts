import { type Message, MessageReferenceType, type MessageSnapshot } from "discord.js";
import { normalizeComponent } from "./components/normalizeComponent.js";
import type {
    MentionIndex,
    NormalizedAttachment,
    NormalizedContent,
    NormalizedEmbed,
    NormalizedMessage,
    NormalizedPoll,
} from "./model.js";

function mentionIndex(message: Pick<MessageSnapshot, "mentions">): MentionIndex {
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

function normalizeAttachments(
    message: Pick<MessageSnapshot, "attachments">,
): NormalizedAttachment[] {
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

function normalizeEmbeds(message: Pick<MessageSnapshot, "embeds">): NormalizedEmbed[] {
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

function normalizeContent(
    message: Pick<
        MessageSnapshot,
        "content" | "mentions" | "attachments" | "embeds" | "components"
    >,
): NormalizedContent {
    return {
        content: message.content ?? "",
        mentions: mentionIndex(message),
        attachments: normalizeAttachments(message),
        embeds: normalizeEmbeds(message),
        components: message.components.map(normalizeComponent),
    };
}

function normalizePoll(poll: NonNullable<Message["poll"]>): NormalizedPoll {
    const expiresAt = poll.expiresTimestamp;
    return {
        ...(poll.question.text ? { question: poll.question.text } : {}),
        answers: poll.answers.map((answer) => {
            const emoji = answer.emoji;
            const id = emoji?.id && /^\d+$/.test(emoji.id) ? emoji.id : undefined;
            const name = emoji?.name ?? undefined;
            return {
                ...(answer.text ? { text: answer.text } : {}),
                ...(id || name
                    ? {
                          emoji: {
                              ...(id ? { id } : {}),
                              ...(name ? { name } : {}),
                              animated: emoji?.animated ?? false,
                          },
                      }
                    : {}),
                ...(Number.isSafeInteger(answer.voteCount) && answer.voteCount >= 0
                    ? { voteCount: answer.voteCount }
                    : {}),
            };
        }),
        ...(typeof poll.allowMultiselect === "boolean"
            ? { allowMultiselect: poll.allowMultiselect }
            : {}),
        resultsFinalized: poll.resultsFinalized === true,
        ...(expiresAt !== null && Number.isFinite(expiresAt) ? { expiresAt } : {}),
    };
}

export function normalizeMessage(message: Message): NormalizedMessage {
    const avatarUrl = message.author.displayAvatarURL({ extension: "png", size: 64 });
    const referenceId = message.reference?.messageId;
    const editedAt = message.editedTimestamp ?? undefined;
    const thread = message.thread;
    const forwarded =
        message.messageSnapshots?.map((snapshot) => ({
            ...normalizeContent(snapshot),
            createdAt: snapshot.createdTimestamp,
        })) ?? [];
    const isForward =
        message.reference?.type === MessageReferenceType.Forward || forwarded.length > 0;
    return {
        ...normalizeContent(message),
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
        createdAt: message.createdTimestamp,
        ...(editedAt === undefined ? {} : { editedAt }),
        pinned: message.pinned,
        tts: message.tts,
        system: message.system,
        type: message.type,
        reactions: message.reactions.cache.map((reaction) => ({
            emoji: reaction.emoji.toString(),
            count: reaction.count,
        })),
        ...(message.poll ? { poll: normalizePoll(message.poll) } : {}),
        ...(isForward ? { forwarded } : {}),
        ...(referenceId && !isForward
            ? { reply: { messageId: referenceId, unavailable: true } }
            : {}),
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
