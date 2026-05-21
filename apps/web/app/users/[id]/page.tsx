"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";

type PublicProfile = Readonly<{
    id: string;
    name: string;
    age: number | null;
    photoUrl: string | null;
    interests: unknown;
    servicesProvided: unknown;
    registrations: ReadonlyArray<{
        registeredAt: string;
        event: { id: string; title: string; startsAt: string; endsAt: string | null };
    }>;
}>;

function parseStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) {
        return [];
    }
    return value.filter((x): x is string => typeof x === "string");
}

export default function PublicUserPage(): React.ReactElement {
    const params = useParams();
    const id = typeof params.id === "string" ? params.id : "";
    const [profile, setProfile] = useState<PublicProfile | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (id.length === 0) {
            return;
        }
        void (async () => {
            try {
                const data = await apiRequest<PublicProfile>(`/users/${id}`);
                setProfile(data);
            } catch (e: unknown) {
                if (e instanceof ApiError) {
                    setError(e.message);
                }
            }
        })();
    }, [id]);

    if (error !== null) {
        return <p className="text-red-300">{error}</p>;
    }
    if (profile === null) {
        return <p className="text-brand-muted">Բեռնվում է…</p>;
    }

    const interests = parseStringArray(profile.interests);
    const services = parseStringArray(profile.servicesProvided);

    return (
        <div className="space-y-8">
            <div className="card-brand flex items-start gap-6">
                {profile.photoUrl !== null ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={profile.photoUrl}
                        alt=""
                        className="h-28 w-28 shrink-0 rounded-full border-2 border-brand-orange/40 object-cover shadow-glow"
                    />
                ) : (
                    <div
                        className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-brand-border bg-brand-elevated text-3xl font-extrabold text-brand-orange"
                        aria-hidden
                    >
                        {profile.name.slice(0, 1).toUpperCase()}
                    </div>
                )}
                <div>
                    <p className="heading-section mb-1">Անդամ</p>
                    <h1 className="heading-page text-2xl text-white md:text-3xl">{profile.name}</h1>
                    {profile.age !== null ? (
                        <p className="mt-2 text-sm font-semibold text-brand-muted">Տարիք {profile.age}</p>
                    ) : null}
                </div>
            </div>
            {interests.length > 0 ? (
                <section className="card-brand">
                    <h2 className="heading-section mb-2">Հետաքրքրություններ</h2>
                    <p className="prose-brand">{interests.join(", ")}</p>
                </section>
            ) : null}
            {services.length > 0 ? (
                <section className="card-brand">
                    <h2 className="heading-section mb-2">Ծառայություններ</h2>
                    <p className="prose-brand">{services.join(", ")}</p>
                </section>
            ) : null}
            <section className="card-brand">
                <h2 className="heading-section mb-4">Ճամբարներ և համաժողովներ</h2>
                {profile.registrations.length === 0 ? (
                    <p className="text-sm text-brand-muted">Հանրային գրանցումներ դեռ չկան։</p>
                ) : (
                    <ul className="space-y-2">
                        {profile.registrations.map((r) => (
                            <li key={r.event.id}>
                                <Link href={`/events/${r.event.id}`} className="link-brand font-semibold">
                                    {r.event.title}
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}
