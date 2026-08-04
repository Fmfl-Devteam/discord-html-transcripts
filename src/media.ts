import type { ComponentNode } from "./components/types.js";
import type { NormalizedMessage } from "./model.js";
import { sanitizeUrl } from "./security.js";

const ALLOWED_IMAGE_TYPES = new Set([
    "image/png",
    "image/jpeg",
    "image/gif",
    "image/webp",
    "image/avif",
]);

function isDiscordMediaUrl(value: string): boolean {
    const safe = sanitizeUrl(value);
    if (!safe) return false;
    const hostname = new URL(safe).hostname.toLowerCase();
    return (
        hostname === "cdn.discordapp.com" ||
        hostname === "media.discordapp.net" ||
        hostname.endsWith(".discordapp.com") ||
        hostname.endsWith(".discordapp.net")
    );
}

function componentUrls(component: ComponentNode): string[] {
    switch (component.kind) {
        case "action-row":
        case "container":
            return component.components.flatMap(componentUrls);
        case "section":
            return [
                ...component.components.flatMap(componentUrls),
                ...componentUrls(component.accessory),
            ];
        case "thumbnail":
            return [component.url];
        case "media-gallery":
            return component.items.map((item) => item.url);
        case "file":
            return [component.url];
        case "button":
        case "select":
        case "text-display":
        case "separator":
        case "unknown":
            return [];
    }
}

async function readLimited(response: Response, maximum: number): Promise<Uint8Array | null> {
    const statedSize = Number(response.headers.get("content-length") ?? 0);
    if (statedSize > maximum) return null;
    if (!response.body) return null;
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    while (true) {
        const result = await reader.read();
        if (result.done) break;
        length += result.value.byteLength;
        if (length > maximum) {
            await reader.cancel();
            return null;
        }
        chunks.push(result.value);
    }
    const output = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
        output.set(chunk, offset);
        offset += chunk.byteLength;
    }
    return output;
}

export async function inlineDiscordImages(
    messages: readonly NormalizedMessage[],
    components: readonly ComponentNode[][],
    maximumTotal: number,
    maximumSingle: number,
): Promise<ReadonlyMap<string, string>> {
    const urls = new Set<string>();
    for (const message of messages) {
        if (message.author.avatarUrl) urls.add(message.author.avatarUrl);
        for (const attachment of message.attachments) {
            if (attachment.contentType?.startsWith("image/")) urls.add(attachment.url);
        }
        for (const embed of message.embeds) {
            if (embed.imageUrl) urls.add(embed.imageUrl);
            if (embed.thumbnailUrl) urls.add(embed.thumbnailUrl);
            if (embed.author?.iconUrl) urls.add(embed.author.iconUrl);
            if (embed.footer?.iconUrl) urls.add(embed.footer.iconUrl);
        }
    }
    for (const list of components) {
        for (const component of list) {
            for (const url of componentUrls(component)) urls.add(url);
        }
    }

    const inlined = new Map<string, string>();
    let consumed = 0;
    for (const url of urls) {
        if (!isDiscordMediaUrl(url) || consumed >= maximumTotal) continue;
        try {
            const response = await fetch(url, {
                redirect: "error",
                signal: AbortSignal.timeout(10_000),
                headers: { "user-agent": "@fmfl-devteam/discord-html-transcripts/0.1" },
            });
            const contentType = response.headers
                .get("content-type")
                ?.split(";", 1)[0]
                ?.toLowerCase();
            if (!response.ok || !contentType || !ALLOWED_IMAGE_TYPES.has(contentType)) continue;
            const remaining = Math.min(maximumSingle, maximumTotal - consumed);
            const bytes = await readLimited(response, remaining);
            if (!bytes) continue;
            consumed += bytes.byteLength;
            inlined.set(url, `data:${contentType};base64,${Buffer.from(bytes).toString("base64")}`);
        } catch {
            // External media is optional; the original secure URL remains available.
        }
    }
    return inlined;
}
