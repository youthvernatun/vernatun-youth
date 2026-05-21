"use client";

import Link from "next/link";
import { useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";

export default function RegisterPage(): React.ReactElement {
    const [name, setName] = useState<string>("");
    const [email, setEmail] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [done, setDone] = useState<boolean>(false);

    async function onSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
        e.preventDefault();
        setError(null);
        setLoading(true);
        try {
            await apiRequest<{ ok: true }>("/auth/register", {
                method: "POST",
                body: { name, email, password },
            });
            setDone(true);
        } catch (err: unknown) {
            if (err instanceof ApiError) {
                setError(err.message);
            } else {
                setError("Գրանցումը ձախողվեց");
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="mx-auto max-w-md">
            <p className="mb-6 text-center">
                <Link href="/" className="link-brand text-sm tracking-wide">
                    ← Գլխավոր էջ
                </Link>
            </p>
            <div className="card-brand">
                <h1 className="heading-page mb-2 text-center text-2xl md:text-3xl">Հաշիվ ստեղծել</h1>
                {done ? (
                    <div className="prose-brand space-y-4 text-center text-sm">
                        <p>
                            Գրանցումն ավարտված է։ Ստուգեք էլ. փոստը և սեղմեք հաստատման հղումը մուտքից
                            առաջ։
                        </p>
                        <p className="text-brand-muted">
                            Նամակը չե՞ք տեսնում — ստուգեք սպամի թղթապանակը։
                        </p>
                    </div>
                ) : (
                    <>
                        <p className="mb-8 text-center text-sm text-brand-muted">
                            Միացեք Vernatun Youth-ին — առաջին հաշիվը դառնում է ձեր խմբի ադմինիստրատոր։
                        </p>
                        <form onSubmit={(e) => void onSubmit(e)} className="space-y-5">
                            <label className="label-brand">
                                Անուն
                                <input
                                    value={name}
                                    onChange={(ev) => {
                                        setName(ev.target.value);
                                    }}
                                    className="input-brand"
                                    autoComplete="name"
                                    required
                                />
                            </label>
                            <label className="label-brand">
                                Էլ. փոստ
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(ev) => {
                                        setEmail(ev.target.value);
                                    }}
                                    className="input-brand"
                                    autoComplete="email"
                                    required
                                />
                            </label>
                            <label className="label-brand">
                                Գաղտնաբառ (նվազագույն 8 նիշ)
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(ev) => {
                                        setPassword(ev.target.value);
                                    }}
                                    className="input-brand"
                                    minLength={8}
                                    autoComplete="new-password"
                                    required
                                />
                            </label>
                            {error !== null ? (
                                <p className="rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm text-red-200">
                                    {error}
                                </p>
                            ) : null}
                            <button type="submit" disabled={loading} className="btn-primary w-full">
                                {loading ? "Ստեղծվում է…" : "Հաշիվ ստեղծել"}
                            </button>
                        </form>
                    </>
                )}
                <p className="mt-8 text-center text-sm text-brand-muted">
                    Արդեն գրանցված եք{" "}
                    <Link href="/login" className="link-brand !text-brand-orange">
                        Մուտք
                    </Link>
                </p>
            </div>
        </div>
    );
}
