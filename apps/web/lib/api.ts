import { getApiBaseUrl } from "./config";

export class ApiError extends Error {
    constructor(
        message: string,
        public readonly status: number,
        public readonly body: unknown,
    ) {
        super(message);
        this.name = "ApiError";
    }
}

export type ApiRequestOptions = Readonly<{
    method?: string;
    token?: string | null;
    body?: unknown;
    headers?: HeadersInit;
}>;

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
    const base = getApiBaseUrl();
    const headers = new Headers(options.headers);
    if (options.token !== undefined && options.token !== null && options.token.length > 0) {
        headers.set("Authorization", `Bearer ${options.token}`);
    }
    let body: BodyInit | undefined;
    if (options.body !== undefined) {
        headers.set("Content-Type", "application/json");
        body = JSON.stringify(options.body);
    }
    const res = await fetch(`${base}${path}`, {
        method: options.method ?? "GET",
        headers,
        body,
        cache: "no-store",
    });
    const text = await res.text();
    const parsed: unknown = text.length > 0 ? (JSON.parse(text) as unknown) : null;
    if (!res.ok) {
        const message =
            typeof parsed === "object" &&
            parsed !== null &&
            "message" in parsed &&
            typeof (parsed as { message: unknown }).message === "string"
                ? (parsed as { message: string }).message
                : res.statusText;
        throw new ApiError(message, res.status, parsed);
    }
    return parsed as T;
}
