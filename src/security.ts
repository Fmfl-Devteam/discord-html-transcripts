const HTML_ESCAPE_PATTERN = /[&<>'"]/g;
const HTML_ESCAPES: Readonly<Record<string, string>> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "'": "&#39;",
    '"': "&quot;",
};

export function escapeHtml(value: string): string {
    return value.replace(HTML_ESCAPE_PATTERN, (character) => HTML_ESCAPES[character] ?? character);
}

export function escapeAttribute(value: string): string {
    return escapeHtml(value).replace(/`/g, "&#96;");
}

export interface UrlPolicy {
    allowAttachment?: boolean;
    allowHttp?: boolean;
}

function hasControlCharacter(value: string): boolean {
    return [...value].some((character) => character.charCodeAt(0) < 32);
}

export function sanitizeUrl(
    value: string | null | undefined,
    policy: UrlPolicy = {},
): string | null {
    if (!value) return null;
    if (policy.allowAttachment && value.startsWith("attachment://")) {
        const filename = value.slice("attachment://".length);
        return filename && !/[\\/#?]/.test(filename) && !hasControlCharacter(filename)
            ? value
            : null;
    }

    try {
        const url = new URL(value);
        if (url.protocol === "https:" || (policy.allowHttp === true && url.protocol === "http:")) {
            return url.href;
        }
    } catch {
        return null;
    }
    return null;
}

export function safeColor(value: number | null | undefined): string | null {
    if (
        !Number.isInteger(value) ||
        value === undefined ||
        value === null ||
        value < 0 ||
        value > 0xffffff
    ) {
        return null;
    }
    return `#${value.toString(16).padStart(6, "0")}`;
}

export function sanitizeFilename(value: string | undefined): string {
    const base = (value ?? "transcript.html")
        .normalize("NFKC")
        .split("")
        .map((character) => (character.charCodeAt(0) < 32 ? "-" : character))
        .join("")
        .replace(/[\\/:*?"<>|]/g, "-")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 180);
    const nonEmpty = base || "transcript.html";
    return nonEmpty.toLowerCase().endsWith(".html") ? nonEmpty : `${nonEmpty}.html`;
}

export function formatBytes(bytes: number): string {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
    const units = ["B", "KiB", "MiB", "GiB"] as const;
    const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    const amount = bytes / 1024 ** index;
    return `${amount >= 10 || index === 0 ? amount.toFixed(0) : amount.toFixed(1)} ${units[index]}`;
}

export function safeDataAttribute(value: string | number | undefined): string {
    return value === undefined ? "" : ` data-component-id="${escapeAttribute(String(value))}"`;
}
