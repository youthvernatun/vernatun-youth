"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";
import { getApiBaseUrl } from "@/lib/config";
import { useAuthStore } from "@/lib/auth-store";
import { formatDateTime } from "@/lib/ui-hy";

type EventDetail = Readonly<{
    id: string;
    title: string;
    description: string;
    startsAt: string;
    endsAt: string | null;
}>;

type CommentRow = Readonly<{
    id: string;
    content: string;
    createdAt: string;
    user: { id: string; name: string; photoUrl: string | null };
}>;

function eventEndTime(e: EventDetail): Date {
    return new Date(e.endsAt ?? e.startsAt);
}

function isPast(e: EventDetail): boolean {
    return eventEndTime(e).getTime() < Date.now();
}

export default function EventDetailPage(): React.ReactElement {
    const params = useParams();
    const id = typeof params.id === "string" ? params.id : "";
    const token = useAuthStore((s) => s.token);
    const user = useAuthStore((s) => s.user);
    const [event, setEvent] = useState<EventDetail | null>(null);
    const [comments, setComments] = useState<CommentRow[]>([]);
    const [commentText, setCommentText] = useState<string>("");
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (id.length === 0) {
            return;
        }
        void (async () => {
            try {
                const ev = await apiRequest<EventDetail>(`/events/${id}`);
                setEvent(ev);
                const c = await apiRequest<CommentRow[]>(`/events/${id}/comments`);
                setComments(c);
            } catch (e: unknown) {
                if (e instanceof ApiError) {
                    setError(e.message);
                }
            }
        })();
    }, [id]);

    async function submitComment(e: React.FormEvent<HTMLFormElement>): Promise<void> {
        e.preventDefault();
        if (token === null || id.length === 0) {
            return;
        }
        try {
            await apiRequest(`/events/${id}/comments`, {
                method: "POST",
                token,
                body: { content: commentText },
            });
            setCommentText("");
            const c = await apiRequest<CommentRow[]>(`/events/${id}/comments`);
            setComments(c);
        } catch (err: unknown) {
            if (err instanceof ApiError) {
                alert(err.message);
            }
        }
    }

    async function downloadExport(kind: "xlsx" | "pdf"): Promise<void> {
        if (token === null || id.length === 0) {
            return;
        }
        const base = getApiBaseUrl();
        const res = await fetch(`${base}/events/${id}/export/${kind}`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
            alert("Արտահանումը ձախողվեց");
            return;
        }
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `event-${id}.${kind === "xlsx" ? "xlsx" : "pdf"}`;
        a.click();
        URL.revokeObjectURL(url);
    }

    if (error !== null) {
        return <p className="text-red-300">{error}</p>;
    }
    if (event === null) {
        return <p className="text-brand-muted">Բեռնվում է…</p>;
    }

    return (
        <div className="space-y-8">
            <Link href="/events" className="link-brand text-sm tracking-wide">
                ← Բոլոր միջոցառումները
            </Link>
            <div>
                <h1 className="heading-page text-white">{event.title}</h1>
                <p className="prose-brand mt-4 whitespace-pre-wrap">{event.description}</p>
                <p className="mt-4 text-sm font-semibold uppercase tracking-wide text-brand-muted">
                    Սկիզբ {formatDateTime(event.startsAt)}
                    {event.endsAt !== null ? ` · Ավարտ ${formatDateTime(event.endsAt)}` : null}
                </p>
            </div>
            {user?.role === "ADMIN" ? (
                <div className="flex flex-wrap gap-3">
                    <button
                        type="button"
                        className="btn-secondary text-xs"
                        onClick={() => void downloadExport("xlsx")}
                    >
                        Արտահանել Excel
                    </button>
                    <button
                        type="button"
                        className="btn-secondary text-xs"
                        onClick={() => void downloadExport("pdf")}
                    >
                        Արտահանել PDF
                    </button>
                </div>
            ) : null}
            <section className="card-brand">
                <h2 className="heading-section mb-4">
                    Մեկնաբանություններ {isPast(event) ? "" : "(միջոցառումից հետո)"}
                </h2>
                {isPast(event) && token !== null ? (
                    <form onSubmit={(ev) => void submitComment(ev)} className="space-y-3">
                        <textarea
                            value={commentText}
                            onChange={(ev) => {
                                setCommentText(ev.target.value);
                            }}
                            className="textarea-brand !mt-0"
                            rows={4}
                            required
                        />
                        <button type="submit" className="btn-primary text-xs">
                            Հրապարակել
                        </button>
                    </form>
                ) : null}
                {!isPast(event) ? (
                    <p className="text-sm text-brand-muted">Մեկնաբանությունները հասանելի են միջոցառումն ավարտվելուց հետո։</p>
                ) : null}
                <ul className="mt-6 space-y-3">
                    {comments.map((c) => (
                        <li
                            key={c.id}
                            className="rounded-xl border border-brand-border bg-brand-elevated/50 p-4 text-sm"
                        >
                            <div className="font-bold text-white">
                                <Link href={`/users/${c.user.id}`} className="link-brand !no-underline hover:!underline">
                                    {c.user.name}
                                </Link>
                            </div>
                            <p className="prose-brand mt-2">{c.content}</p>
                            <div className="mt-2 text-xs text-brand-muted">
                                {formatDateTime(c.createdAt)}
                            </div>
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    );
}
