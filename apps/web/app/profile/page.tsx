"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { formatDateTime } from "@/lib/ui-hy";

type MeResponse = Readonly<{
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

export default function ProfilePage(): React.ReactElement {
    const token = useAuthStore((s) => s.token);
    const [me, setMe] = useState<MeResponse | null>(null);
    const [name, setName] = useState<string>("");
    const [age, setAge] = useState<string>("");
    const [photoUrl, setPhotoUrl] = useState<string>("");
    const [interests, setInterests] = useState<string>("");
    const [services, setServices] = useState<string>("");
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (token === null) {
            return;
        }
        void (async () => {
            try {
                const data = await apiRequest<MeResponse>("/users/me", { token });
                setMe(data);
                setName(data.name);
                setAge(data.age !== null ? String(data.age) : "");
                setPhotoUrl(data.photoUrl ?? "");
                setInterests(parseStringArray(data.interests).join(", "));
                setServices(parseStringArray(data.servicesProvided).join(", "));
            } catch (e: unknown) {
                if (e instanceof ApiError) {
                    setError(e.message);
                }
            }
        })();
    }, [token]);

    async function onSave(e: React.FormEvent<HTMLFormElement>): Promise<void> {
        e.preventDefault();
        if (token === null) {
            return;
        }
        setMessage(null);
        setError(null);
        try {
            const body: Record<string, unknown> = {
                name,
                photoUrl: photoUrl.length > 0 ? photoUrl : undefined,
                interests: interests
                    .split(",")
                    .map((s) => s.trim())
                    .filter((s) => s.length > 0),
                servicesProvided: services
                    .split(",")
                    .map((s) => s.trim())
                    .filter((s) => s.length > 0),
            };
            if (age.trim().length > 0) {
                body.age = Number(age);
            }
            const data = await apiRequest<MeResponse>("/users/me", {
                method: "PATCH",
                token,
                body,
            });
            setMe(data);
            setMessage("Պահպանվել է");
        } catch (err: unknown) {
            if (err instanceof ApiError) {
                setError(err.message);
            }
        }
    }

    if (token === null) {
        return (
            <div className="card-brand mx-auto max-w-lg text-center">
                <p className="prose-brand">
                    <Link href="/login" className="link-brand">
                        Մուտք գործեք
                    </Link>{" "}
                    ձեր անձնական էջը դիտելու համար։
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-10">
            <div>
                <p className="heading-section mb-1">Ձեր հաշիվը</p>
                <h1 className="heading-page text-white">Անձնական էջ</h1>
            </div>
            {error !== null ? (
                <p className="rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm text-red-200">
                    {error}
                </p>
            ) : null}
            {message !== null ? (
                <p className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-3 py-2 text-sm text-emerald-200">
                    {message}
                </p>
            ) : null}
            <form onSubmit={(e) => void onSave(e)} className="card-brand max-w-xl space-y-5">
                <label className="label-brand">
                    Անուն
                    <input
                        value={name}
                        onChange={(ev) => {
                            setName(ev.target.value);
                        }}
                        className="input-brand"
                        required
                    />
                </label>
                <label className="label-brand">
                    Տարիք
                    <input
                        value={age}
                        onChange={(ev) => {
                            setAge(ev.target.value);
                        }}
                        className="input-brand"
                        inputMode="numeric"
                    />
                </label>
                <label className="label-brand">
                    Նկարի հղում (վերբեռնումից հետո)
                    <input
                        value={photoUrl}
                        onChange={(ev) => {
                            setPhotoUrl(ev.target.value);
                        }}
                        className="input-brand"
                    />
                </label>
                <label className="label-brand">
                    Վերբեռնել նկար
                    <input
                        type="file"
                        accept="image/*"
                        className="mt-2 block w-full text-xs text-brand-muted file:mr-3 file:rounded-lg file:border-0 file:bg-brand-orange file:px-3 file:py-2 file:text-xs file:font-bold file:text-brand-navy"
                        onChange={(ev) => {
                            const file = ev.target.files?.[0];
                            if (file === undefined || token === null) {
                                return;
                            }
                            void (async () => {
                                try {
                                    const presign = await apiRequest<{ uploadUrl: string; fileUrl: string }>(
                                        "/uploads/presign",
                                        {
                                            method: "POST",
                                            token,
                                            body: {
                                                purpose: "profile",
                                                contentType: file.type || "image/jpeg",
                                                fileName: file.name,
                                            },
                                        },
                                    );
                                    const put = await fetch(presign.uploadUrl, {
                                        method: "PUT",
                                        headers: {
                                            "Content-Type": file.type || "image/jpeg",
                                        },
                                        body: file,
                                    });
                                    if (!put.ok) {
                                        setError("Նկարի վերբեռնումը ձախողվեց");
                                        return;
                                    }
                                    setPhotoUrl(presign.fileUrl);
                                } catch (e: unknown) {
                                    if (e instanceof ApiError) {
                                        setError(e.message);
                                    }
                                }
                            })();
                            ev.target.value = "";
                        }}
                    />
                </label>
                <p className="text-xs text-brand-muted">
                    API-ում պետք է S3 կարգավորումներ։ Presign-ի ձախողման դեպքում տեղադրեք հյուրաղեւյա նկարի
                    հղումը։
                </p>
                <label className="label-brand">
                    Հետաքրքրություններ (ստորակետով)
                    <input
                        value={interests}
                        onChange={(ev) => {
                            setInterests(ev.target.value);
                        }}
                        className="input-brand"
                    />
                </label>
                <label className="label-brand">
                    Մատուցվող ծառայություններ (ստորակետով)
                    <input
                        value={services}
                        onChange={(ev) => {
                            setServices(ev.target.value);
                        }}
                        className="input-brand"
                    />
                </label>
                <button type="submit" className="btn-primary">
                    Պահպանել
                </button>
            </form>
            <section className="card-brand">
                <h2 className="heading-section mb-4">Մասնակցություն (գրանցումներից)</h2>
                {me === null ? (
                    <p className="text-sm text-brand-muted">Բեռնվում է…</p>
                ) : me.registrations.length === 0 ? (
                    <p className="text-sm text-brand-muted">Դեռ միջոցառումներ չկան։</p>
                ) : (
                    <ul className="space-y-3">
                        {me.registrations.map((r) => (
                            <li
                                key={r.event.id}
                                className="rounded-xl border border-brand-border bg-brand-elevated/50 p-4 text-sm"
                            >
                                <Link
                                    href={`/events/${r.event.id}`}
                                    className="font-bold text-white transition hover:text-brand-orange"
                                >
                                    {r.event.title}
                                </Link>
                                <div className="mt-1 text-brand-muted">
                                    Գրանցվել է {formatDateTime(r.registeredAt)}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}
