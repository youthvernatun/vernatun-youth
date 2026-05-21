"use client";

import { useEffect, useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";
import { formatDateTime, newsCategoryLabel } from "@/lib/ui-hy";

type NewsRow = Readonly<{
    id: string;
    title: string;
    content: string;
    category: string;
    publishedAt: string;
    author: { id: string; name: string; photoUrl: string | null } | null;
}>;

export default function NewsPage(): React.ReactElement {
    const [items, setItems] = useState<NewsRow[]>([]);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        void (async () => {
            try {
                const rows = await apiRequest<NewsRow[]>("/news");
                setItems(rows);
            } catch (e: unknown) {
                if (e instanceof ApiError) {
                    setError(e.message);
                }
            }
        })();
    }, []);

    return (
        <div className="space-y-8">
            <div>
                <p className="heading-section mb-1">Պատմություններ և թարմացումներ</p>
                <h1 className="heading-page text-white">Լուրեր</h1>
            </div>
            {error !== null ? <p className="text-sm text-red-300">{error}</p> : null}
            <ul className="space-y-6">
                {items.map((n) => (
                    <li key={n.id} className="card-brand">
                        <div className="text-xs font-bold uppercase tracking-widest text-brand-orange">
                            {newsCategoryLabel(n.category)}
                        </div>
                        <h2 className="mt-2 text-xl font-bold text-white">{n.title}</h2>
                        <p className="prose-brand mt-3 whitespace-pre-wrap">{n.content}</p>
                        <div className="mt-4 text-xs text-brand-muted">
                            {formatDateTime(n.publishedAt)}
                            {n.author !== null ? ` · ${n.author.name}` : null}
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}
