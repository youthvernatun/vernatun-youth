"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { formatDateTime } from "@/lib/ui-hy";

type NotificationRow = Readonly<{
    id: string;
    title: string;
    body: string;
    read: boolean;
    createdAt: string;
}>;

export default function HomePage(): React.ReactElement {
    const token = useAuthStore((s) => s.token);
    const user = useAuthStore((s) => s.user);
    const [notifications, setNotifications] = useState<NotificationRow[]>([]);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (token === null) {
            return;
        }
        void (async () => {
            try {
                const rows = await apiRequest<NotificationRow[]>("/notifications", { token });
                setNotifications(rows);
            } catch (e: unknown) {
                if (e instanceof ApiError) {
                    setError(e.message);
                }
            }
        })();
    }, [token]);

    if (token === null || user === null) {
        return (
            <div className="card-brand mx-auto max-w-lg text-center">
                <p className="prose-brand">
                    Շարունակելու համար{" "}
                    <Link href="/login" className="link-brand">
                        մուտք գործեք
                    </Link>
                    ։
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-10">
            <div>
                <p className="heading-section mb-1">Վահանակ</p>
                <h1 className="heading-page text-white">Բարի գալուստ, {user.name}</h1>
                <p className="prose-brand mt-4 max-w-2xl">
                    Օգտագործեք նավիգացիան՝ լուրեր, միջոցառումներ, զրույցներ և ձեր անձնական էջի համար։
                    Ճամբարներին և համաժողովներին գրանցվելիս դրանք ավտոմատ կհայտնվեն ձեր էջում։
                </p>
            </div>
            <section className="card-brand">
                <h2 className="heading-section mb-4">Վերջին ծանուցումներ</h2>
                {error !== null ? (
                    <p className="text-sm text-red-300">{error}</p>
                ) : notifications.length === 0 ? (
                    <p className="text-sm text-brand-muted">Դեռ ծանուցումներ չկան։</p>
                ) : (
                    <ul className="space-y-3">
                        {notifications.slice(0, 8).map((n) => (
                            <li
                                key={n.id}
                                className="rounded-xl border border-brand-border bg-brand-elevated/60 p-4 text-sm"
                            >
                                <div className="font-bold text-white">{n.title}</div>
                                <div className="mt-1 text-brand-cream/90">{n.body}</div>
                                <div className="mt-2 text-xs text-brand-muted">
                                    {formatDateTime(n.createdAt)}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}
