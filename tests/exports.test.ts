import { readFile } from "node:fs/promises";
import {
    createTranscript,
    generateFromMessages,
    TranscriptFetchError,
    type TranscriptOptions,
    type TranscriptResult,
} from "@fmfl-devteam/discord-html-transcripts";
import { describe, expect, it } from "vitest";

describe("published API", () => {
    it("exports all public functions and types from the scoped package root", () => {
        const options: TranscriptOptions = {
            theme: "auto",
            startDate: new Date("2026-01-01"),
            endDate: new Date("2026-01-02"),
            filter: (message) => !message.author.bot,
        };
        const resultShape: Pick<TranscriptResult, "filename"> = { filename: "test.html" };
        expect(options.theme).toBe("auto");
        expect(resultShape.filename).toBe("test.html");
        expect(createTranscript).toBeTypeOf("function");
        expect(generateFromMessages).toBeTypeOf("function");
        expect(TranscriptFetchError).toBeTypeOf("function");
    });

    it("declares correct dual-module package exports and publication files", async () => {
        const packageJson = JSON.parse(await readFile("package.json", "utf8")) as Record<
            string,
            unknown
        >;
        expect(packageJson.name).toBe("@fmfl-devteam/discord-html-transcripts");
        expect(packageJson.publishConfig).toEqual({ access: "public" });
        expect(packageJson.files).toEqual(["dist", "README.md", "LICENSE"]);
        expect(packageJson.exports).toEqual({
            ".": {
                import: {
                    types: "./dist/index.d.ts",
                    default: "./dist/index.js",
                },
                require: {
                    types: "./dist/index.d.cts",
                    default: "./dist/index.cjs",
                },
            },
        });
    });
});
