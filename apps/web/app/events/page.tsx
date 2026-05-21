"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { formatDateTime } from "@/lib/ui-hy";

type EventRow = Readonly<{
    id: string;
    title: string;
    description: string;
    startsAt: string;
    endsAt: string | null;
}>;

function eventEndTime(e: EventRow): Date {
    return new Date(e.endsAt ?? e.startsAt);
}

function isPast(e: EventRow): boolean {
    return eventEndTime(e).getTime() < Date.now();
}

export default function EventsPage(): React.ReactElement {
    const token = useAuthStore((s) => s.token);
    const [events, setEvents] = useState<EventRow[]>([]);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        void (async () => {
            try {
                const rows = await apiRequest<EventRow[]>("/events");
                setEvents(rows);
            } catch (e: unknown) {
                if (e instanceof ApiError) {
                    setError(e.message);
                }
            }
        })();
    }, []);

    async function registerFor(eventId: string): Promise<void> {
        if (token === null) {
            return;
        }
        try {
            await apiRequest(`/events/${eventId}/register`, { method: "POST", token });
            alert("Գրանցվել եք");
        } catch (e: unknown) {
            if (e instanceof ApiError) {
                alert(e.message);
            }
        }
    }

    return (
        <div className="space-y-8">
            <div>
                <p className="heading-section mb-1">Հավաքույթներ և ուղևորություններ</p>
                <h1 className="heading-page text-white">Միջոցառումներ</h1>
                <p className="prose-brand mt-4 max-w-2xl text-sm md:text-base">
                    Մուտք գործելուց հետո մեկ սեղմմանով գրանցվեք։ Միջոցառումն ավարտվելուց հետո կարող եք
                    մեկնաբանություններ թողնել էջում։
                </p>
            </div>
            {error !== null ? <p className="text-sm text-red-300">{error}</p> : null}
            <ul className="space-y-4">
                {events.map((e) => (
                    <li key={e.id} className="card-brand">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="min-w-0 flex-1">
                                <Link
                                    href={`/events/${e.id}`}
                                    className="text-xl font-bold text-white transition hover:text-brand-orange"
                                >
                                    {e.title}
                                </Link>
                                <p className="prose-brand mt-2 text-sm">{e.description}</p>
                                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-brand-muted">
                                    Սկիզբ {formatDateTime(e.startsAt)}
                                    {e.endsAt !== null ? ` · Ավարտ ${formatDateTime(e.endsAt)}` : null}
                                    {isPast(e) ? (
                                        <span className="ml-2 text-brand-orange">· Անցած</span>
                                    ) : null}
                                </p>
                            </div>
                            {token !== null && !isPast(e) ? (
                                <button
                                    type="button"
                                    onClick={() => void registerFor(e.id)}
                                    className="btn-primary shrink-0 text-xs"
                                >
                                    Գրանցվել
                                </button>
                            ) : null}
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}
