const DEFAULT_API_BASE = "http://localhost:4000";

function configuredApiUrl(): string {
    const url: string | undefined = process.env.NEXT_PUBLIC_API_URL;
    if (url === undefined || url.length === 0) {
        return DEFAULT_API_BASE;
    }
    return url.replace(/\/$/, "");
}

function isLoopbackHost(hostname: string): boolean {
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
}

/** On a phone over Wi‑Fi, localhost points at the phone — use the page host instead. */
function resolveForBrowser(base: string): string {
    if (typeof window === "undefined") {
        return base;
    }
    let parsed: URL;
    try {
        parsed = new URL(base);
    } catch {
        return base;
    }
    if (!isLoopbackHost(parsed.hostname)) {
        return base;
    }
    parsed.hostname = window.location.hostname;
    return parsed.toString().replace(/\/$/, "");
}

export function getApiBaseUrl(): string {
    return resolveForBrowser(configuredApiUrl());
}

export function getSocketBaseUrl(): string {
    const wsUrl: string | undefined = process.env.NEXT_PUBLIC_WS_URL;
    const base: string =
        wsUrl !== undefined && wsUrl.length > 0 ? wsUrl.replace(/\/$/, "") : configuredApiUrl();
    return resolveForBrowser(base);
}
