import type { ComponentNode } from "./components/types.js";
import type { NormalizedMessage, TranscriptMetadata } from "./model.js";
import { renderMessage } from "./renderMessage.js";
import { escapeAttribute, escapeHtml } from "./security.js";
import { TRANSCRIPT_CSS } from "./styles.js";
import type { TranscriptTheme } from "./types.js";

export interface DocumentRenderOptions {
    theme: TranscriptTheme;
    includeAttachments: boolean;
    includeAvatars: boolean;
    includeComponents: boolean;
    includeEmbeds: boolean;
    includeReactions: boolean;
    includeUserIds: boolean;
    includeChannelId: boolean;
    poweredBy: boolean;
}

export function renderDocument(
    messages: readonly NormalizedMessage[],
    metadata: TranscriptMetadata,
    options: DocumentRenderOptions,
    formatter: Intl.DateTimeFormat,
    inlined: ReadonlyMap<string, string>,
    components: readonly ComponentNode[][],
): string {
    const channelContext = [
        metadata.guildName,
        metadata.channelName ? `#${metadata.channelName}` : undefined,
    ]
        .filter(Boolean)
        .map((item) => escapeHtml(item ?? ""))
        .join(" · ");
    const channelId =
        options.includeChannelId && metadata.channelId
            ? ` · ID ${escapeHtml(metadata.channelId)}`
            : "";
    const content = messages.length
        ? messages
              .map((message, index) =>
                  renderMessage(message, {
                      options,
                      dateFormatter: formatter,
                      inlined,
                      normalizedComponents: components[index] ?? [],
                  }),
              )
              .join("\n")
        : '<div class="empty-state">No messages were available for this transcript.</div>';
    const footer = options.poweredBy
        ? '<footer class="transcript-footer">This transcript was generated with <a href="https://www.npmjs.com/package/@fmfl-devteam/discord-html-transcripts" target="_blank" rel="noopener noreferrer">@fmfl-devteam/discord-html-transcripts</a>.</footer>'
        : "";

    return `<!doctype html>
<html lang="${escapeAttribute(formatter.resolvedOptions().locale)}" data-theme="${options.theme}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; media-src https: data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
  <meta name="generator" content="@fmfl-devteam/discord-html-transcripts">
  <title>${escapeHtml(metadata.title)}</title>
  <style>${TRANSCRIPT_CSS}</style>
</head>
<body>
  <header class="transcript-header">
    ${channelContext ? `<div class="channel-context">${channelContext}</div>` : ""}
    <h1>${escapeHtml(metadata.title)}</h1>
    ${metadata.description ? `<p class="transcript-description">${escapeHtml(metadata.description)}</p>` : ""}
    <div class="transcript-meta"><span>Created ${escapeHtml(formatter.format(metadata.generatedAt))}</span><span>${messages.length} message${messages.length === 1 ? "" : "s"}${channelId}</span></div>
  </header>
  <main class="transcript" aria-label="Discord message transcript">${content}</main>
  ${footer}
</body>
</html>`;
}
