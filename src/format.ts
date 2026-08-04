export interface DateFormatOptions {
    locale: string;
    timezone: string;
}

export function createDateFormatter(options: DateFormatOptions): Intl.DateTimeFormat {
    try {
        return new Intl.DateTimeFormat(options.locale, {
            dateStyle: "medium",
            timeStyle: "medium",
            timeZone: options.timezone,
        });
    } catch (error) {
        throw new RangeError(
            `Invalid transcript locale or timezone: ${options.locale} / ${options.timezone}`,
            { cause: error },
        );
    }
}

export function formatDiscordTimestamp(
    unixSeconds: number,
    style: string | undefined,
    formatter: Intl.DateTimeFormat,
): string {
    const date = new Date(unixSeconds * 1000);
    if (!Number.isFinite(date.getTime())) return "Invalid timestamp";
    if (style === "R") {
        const difference = date.getTime() - Date.now();
        const formatterRelative = new Intl.RelativeTimeFormat(formatter.resolvedOptions().locale, {
            numeric: "auto",
        });
        const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
            ["year", 365 * 86_400_000],
            ["month", 30 * 86_400_000],
            ["day", 86_400_000],
            ["hour", 3_600_000],
            ["minute", 60_000],
            ["second", 1000],
        ];
        const unit =
            units.find(([, milliseconds]) => Math.abs(difference) >= milliseconds) ?? units.at(-1);
        if (unit) return formatterRelative.format(Math.round(difference / unit[1]), unit[0]);
    }
    return formatter.format(date);
}
