import { formatDiscordTimestamp } from "./format.js";
import type { MentionIndex } from "./model.js";
import { escapeAttribute, escapeHtml, sanitizeUrl } from "./security.js";

export interface MarkdownContext {
    mentions: MentionIndex;
    dateFormatter: Intl.DateTimeFormat;
}

interface TokenStore {
    add(html: string): string;
    restore(value: string): string;
}

function createTokenStore(): TokenStore {
    const tokens: string[] = [];
    return {
        add(html) {
            const index = tokens.push(html) - 1;
            return `\uE000${index}\uE001`;
        },
        restore(value) {
            return value.replace(
                /\uE000(\d+)\uE001/g,
                (_, index: string) => tokens[Number(index)] ?? "",
            );
        },
    };
}

function renderEmoji(name: string, id: string, animated: boolean): string {
    const extension = animated ? "gif" : "png";
    const url = `https://cdn.discordapp.com/emojis/${id}.${extension}?size=48&quality=lossless`;
    return `<img class="custom-emoji" src="${url}" alt=":${escapeAttribute(name)}:" title=":${escapeAttribute(name)}:" loading="lazy">`;
}

function renderInline(source: string, context: MarkdownContext): string {
    const clean = [...source]
        .filter((character) => {
            const code = character.charCodeAt(0);
            return code >= 32 || character === "\n" || character === "\r" || character === "\t";
        })
        .join("")
        .replaceAll("\uE000", "")
        .replaceAll("\uE001", "");
    const tokens = createTokenStore();

    let value = clean.replace(/`([^`\n]+)`/g, (_, code: string) =>
        tokens.add(`<code>${escapeHtml(code)}</code>`),
    );

    value = value.replace(
        /\[([^\]\n]+)\]\(([^)\s]+)\)/g,
        (original, label: string, href: string) => {
            const safe = sanitizeUrl(href, { allowHttp: true });
            if (!safe) return original;
            return tokens.add(
                `<a href="${escapeAttribute(safe)}" target="_blank" rel="noopener noreferrer nofollow">${escapeHtml(label)}</a>`,
            );
        },
    );

    value = value.replace(/https?:\/\/[^\s<>\uE000]+/g, (candidate) => {
        const punctuation = candidate.match(/[),.!?]+$/)?.[0] ?? "";
        const raw = punctuation ? candidate.slice(0, -punctuation.length) : candidate;
        const safe = sanitizeUrl(raw, { allowHttp: true });
        if (!safe) return candidate;
        return `${tokens.add(`<a href="${escapeAttribute(safe)}" target="_blank" rel="noopener noreferrer nofollow">${escapeHtml(raw)}</a>`)}${punctuation}`;
    });

    value = escapeHtml(value);
    value = value.replace(/&lt;(a?):([A-Za-z0-9_]{1,32}):(\d{2,})&gt;/g, (_, animated, name, id) =>
        tokens.add(renderEmoji(String(name), String(id), animated === "a")),
    );
    value = value.replace(/&lt;@(\d+)&gt;/g, (_, id: string) => {
        const name = context.mentions.users.get(id) ?? `unknown-user:${id}`;
        return `<span class="mention mention-user" title="User ${escapeAttribute(id)}">@${escapeHtml(name)}</span>`;
    });
    value = value.replace(/&lt;@&amp;(\d+)&gt;/g, (_, id: string) => {
        const name = context.mentions.roles.get(id) ?? `unknown-role:${id}`;
        return `<span class="mention mention-role" title="Role ${escapeAttribute(id)}">@${escapeHtml(name)}</span>`;
    });
    value = value.replace(/&lt;#(\d+)&gt;/g, (_, id: string) => {
        const name = context.mentions.channels.get(id) ?? `unknown-channel:${id}`;
        return `<span class="mention mention-channel" title="Channel ${escapeAttribute(id)}">#${escapeHtml(name)}</span>`;
    });
    value = value.replace(/&lt;t:(\d{1,12})(?::([tTdDfFR]))?&gt;/g, (_, seconds, style) => {
        const date = new Date(Number(seconds) * 1000);
        if (!Number.isFinite(date.getTime())) return "Invalid timestamp";
        const label = formatDiscordTimestamp(
            Number(seconds),
            String(style || "f"),
            context.dateFormatter,
        );
        return `<time class="discord-timestamp" datetime="${escapeAttribute(date.toISOString())}">${escapeHtml(label)}</time>`;
    });

    value = value
        .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
        .replace(/__([^_\n]+)__/g, "<u>$1</u>")
        .replace(/~~([^~\n]+)~~/g, "<s>$1</s>")
        .replace(/\|\|([^|\n]+)\|\|/g, '<span class="spoiler-text" tabindex="0">$1</span>')
        .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "<em>$1</em>")
        .replace(/(?<!_)_([^_\n]+)_(?!_)/g, "<em>$1</em>");

    return tokens.restore(value);
}

function renderList(items: string[], ordered: boolean, context: MarkdownContext): string {
    const tag = ordered ? "ol" : "ul";
    return `<${tag}>${items.map((item) => `<li>${renderInline(item, context)}</li>`).join("")}</${tag}>`;
}

export function renderMarkdown(source: string, context: MarkdownContext): string {
    if (!source) return "";
    const lines = source.replace(/\r\n?/g, "\n").split("\n");
    const output: string[] = [];
    let paragraph: string[] = [];
    let code: { language: string; lines: string[] } | null = null;
    let quote: string[] = [];
    let list: { ordered: boolean; items: string[] } | null = null;

    const flushParagraph = (): void => {
        if (paragraph.length > 0) {
            output.push(
                `<p>${paragraph.map((line) => renderInline(line, context)).join("<br>")}</p>`,
            );
            paragraph = [];
        }
    };
    const flushQuote = (): void => {
        if (quote.length > 0) {
            output.push(
                `<blockquote>${quote.map((line) => renderInline(line, context)).join("<br>")}</blockquote>`,
            );
            quote = [];
        }
    };
    const flushList = (): void => {
        if (list) {
            output.push(renderList(list.items, list.ordered, context));
            list = null;
        }
    };
    const flushBlocks = (): void => {
        flushParagraph();
        flushQuote();
        flushList();
    };

    for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
        const line = lines[lineIndex] ?? "";
        if (code) {
            if (/^\s*```/.test(line)) {
                output.push(
                    `<pre${code.language ? ` data-language="${escapeAttribute(code.language)}"` : ""}><code>${escapeHtml(code.lines.join("\n"))}</code></pre>`,
                );
                code = null;
            } else {
                code.lines.push(line);
            }
            continue;
        }

        const fence = line.match(/^\s*```([^`]*)$/);
        if (fence) {
            flushBlocks();
            code = { language: (fence[1] ?? "").trim().slice(0, 40), lines: [] };
            continue;
        }
        if (!line.trim()) {
            flushBlocks();
            continue;
        }

        const multilineQuote = line.match(/^>>>\s?(.*)$/);
        if (multilineQuote) {
            flushBlocks();
            const first = multilineQuote[1] ?? "";
            const remaining = [first, ...lines.slice(lineIndex + 1)].join("\n");
            output.push(`<blockquote>${renderMarkdown(remaining, context)}</blockquote>`);
            break;
        }

        const heading = line.match(/^(#{1,3})\s+(.+)$/);
        if (heading) {
            flushBlocks();
            const level = (heading[1]?.length ?? 1) + 2;
            output.push(`<h${level}>${renderInline(heading[2] ?? "", context)}</h${level}>`);
            continue;
        }
        const quoted = line.match(/^>\s?(.*)$/);
        if (quoted) {
            flushParagraph();
            flushList();
            quote.push(quoted[1] ?? "");
            continue;
        }
        const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
        const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
        if (unordered || ordered) {
            flushParagraph();
            flushQuote();
            const isOrdered = Boolean(ordered);
            if (list && list.ordered !== isOrdered) flushList();
            list ??= { ordered: isOrdered, items: [] };
            list.items.push((ordered?.[1] ?? unordered?.[1]) as string);
            continue;
        }
        flushQuote();
        flushList();
        paragraph.push(line);
    }

    if (code) {
        output.push(`<pre><code>${escapeHtml(code.lines.join("\n"))}</code></pre>`);
    }
    flushBlocks();
    return output.join("");
}
