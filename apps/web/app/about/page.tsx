"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";

type AboutResponse = Readonly<{
    church: {
        description: string;
        phone: string;
        email: string;
        latitude: number;
        longitude: number;
        youthLeader: {
            id: string;
            name: string;
            photoUrl: string | null;
            age: number | null;
        } | null;
    } | null;
    council: ReadonlyArray<{
        sortOrder: number;
        user: { id: string; name: string; photoUrl: string | null; age: number | null };
    }>;
}>;

export default function AboutPage(): React.ReactElement {
    const [data, setData] = useState<AboutResponse | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        void (async () => {
            try {
                const res = await apiRequest<AboutResponse>("/about");
                setData(res);
            } catch (e: unknown) {
                if (e instanceof ApiError) {
                    setError(e.message);
                }
            }
        })();
    }, []);

    if (error !== null) {
        return <p className="text-red-300">{error}</p>;
    }
    if (data === null) {
        return <p className="text-brand-muted">Բեռնվում է…</p>;
    }

    const mapSrc =
        data.church !== null
            ? `https://www.openstreetmap.org/export/embed.html?bbox=${data.church.longitude - 0.02}%2C${data.church.latitude - 0.02}%2C${data.church.longitude + 0.02}%2C${data.church.latitude + 0.02}&layer=mapnik&marker=${data.church.latitude}%2C${data.church.longitude}`
            : null;

    return (
        <div className="space-y-10">
            <div>
                <p className="heading-section mb-1">Մեր եկեղեցին</p>
                <h1 className="heading-page text-white">Մեր մասին</h1>
            </div>
            {data.church === null ? (
                <p className="prose-brand">Եկեղեցու պրոֆիլը դեռ կարգավորված չէ։</p>
            ) : (
                <div className="card-brand space-y-6">
                    <p className="prose-brand whitespace-pre-wrap">{data.church.description}</p>
                    <div className="flex flex-wrap gap-6 text-sm">
                        <p>
                            <span className="font-bold uppercase tracking-wide text-brand-orange">Հեռախոս</span>
                            <br />
                            <a href={`tel:${data.church.phone}`} className="link-brand">
                                {data.church.phone}
                            </a>
                        </p>
                        <p>
                            <span className="font-bold uppercase tracking-wide text-brand-orange">Էլ. փոստ</span>
                            <br />
                            <a href={`mailto:${data.church.email}`} className="link-brand">
                                {data.church.email}
                            </a>
                        </p>
                    </div>
                    {mapSrc !== null ? (
                        <iframe
                            title="Եկեղեցու տեղադրություն"
                            className="h-64 w-full max-w-2xl rounded-xl border-2 border-brand-border"
                            src={mapSrc}
                        />
                    ) : null}
                    <section>
                        <h2 className="heading-section mb-2">Երիտասարդական ղեկավար</h2>
                        {data.church.youthLeader === null ? (
                            <p className="text-sm text-brand-muted">Նշանակված չէ։</p>
                        ) : (
                            <Link href={`/users/${data.church.youthLeader.id}`} className="link-brand text-lg font-bold">
                                {data.church.youthLeader.name}
                            </Link>
                        )}
                    </section>
                </div>
            )}
            <section className="card-brand">
                <h2 className="heading-section mb-4">Խորհուրդ</h2>
                {data.council.length === 0 ? (
                    <p className="text-sm text-brand-muted">Խորհրդի անդամներ չեն նշված։</p>
                ) : (
                    <ul className="space-y-2">
                        {data.council.map((c) => (
                            <li key={c.user.id}>
                                <Link href={`/users/${c.user.id}`} className="link-brand font-semibold">
                                    {c.user.name}
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}
