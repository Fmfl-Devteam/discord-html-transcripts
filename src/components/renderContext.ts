import type { MarkdownContext } from "../markdown.js";

export interface ResolvedMedia {
    url: string;
    name?: string;
    size?: number;
    contentType?: string;
}

export interface ComponentRenderContext {
    markdown: MarkdownContext;
    resolveMedia(value: string): ResolvedMedia | null;
    resolveDefault(type: string, id: string): string;
}
