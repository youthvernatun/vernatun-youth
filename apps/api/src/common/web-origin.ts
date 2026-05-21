type CorsCallback = (err: Error | null, allow?: boolean) => void;

function parseWebOrigins(): readonly string[] {
    const raw: string = process.env.WEB_ORIGIN ?? "http://localhost:3000";
    return raw
        .split(",")
        .map((entry: string) => entry.trim())
        .filter((entry: string) => entry.length > 0);
}

function isPrivateNetworkHost(hostname: string): boolean {
    if (hostname === "localhost" || hostname === "127.0.0.1") {
        return true;
    }
    if (hostname.startsWith("192.168.")) {
        return true;
    }
    if (hostname.startsWith("10.")) {
        return true;
    }
    return /^172\.(1[6-9]|2\d|3[01])\./.test(hostname);
}

export function isWebOriginAllowed(origin: string | undefined): boolean {
    if (origin === undefined || origin.length === 0) {
        return true;
    }
    const allowed: readonly string[] = parseWebOrigins();
    if (allowed.includes(origin)) {
        return true;
    }
    if (process.env.NODE_ENV === "production") {
        return false;
    }
    try {
        const url = new URL(origin);
        if (url.protocol !== "http:" && url.protocol !== "https:") {
            return false;
        }
        return isPrivateNetworkHost(url.hostname);
    } catch {
        return false;
    }
}

export function createWebOriginCorsCallback(): (origin: string | undefined, callback: CorsCallback) => void {
    return (origin: string | undefined, callback: CorsCallback): void => {
        if (isWebOriginAllowed(origin)) {
            callback(null, true);
            return;
        }
        callback(new Error("Not allowed by CORS"));
    };
}
