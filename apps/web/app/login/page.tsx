"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";

function LoginForm(): React.ReactElement {
    const router = useRouter();
    const searchParams = useSearchParams();
    const setFromToken = useAuthStore((s) => s.setFromToken);
    const [email, setEmail] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const resetOk = searchParams.get("reset") === "1";

    async function onSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
        e.preventDefault();
        setError(null);
        setLoading(true);
        try {
            const res = await apiRequest<{ accessToken: string }>("/auth/login", {
                method: "POST",
                body: { email, password },
            });
            await setFromToken(res.accessToken);
            router.push("/home");
        } catch (err: unknown) {
            if (err instanceof ApiError) {
                setError(err.message);
            } else {
                setError("Մուտքը ձախողվեց");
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
                <h1 className="heading-page mb-2 text-center text-2xl md:text-3xl">Մուտք</h1>
                <p className="mb-8 text-center text-sm text-brand-muted">
                    Բարի վերադարձ — օգտագործեք գրանցման էլ. փոստը և գաղտնաբառը։
                </p>
                {resetOk ? (
                    <p className="mb-6 rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-3 py-2 text-center text-sm text-emerald-200">
                        Գաղտնաբառը թարմացվել է։ Մուտք գործեք նոր գաղտնաբառով։
                    </p>
                ) : null}
                <form onSubmit={(e) => void onSubmit(e)} className="space-y-5">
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
                        Գաղտնաբառ
                        <input
                            type="password"
                            value={password}
                            onChange={(ev) => {
                                setPassword(ev.target.value);
                            }}
                            className="input-brand"
                            autoComplete="current-password"
                            required
                        />
                    </label>
                    {error !== null ? (
                        <p className="rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm text-red-200">
                            {error}
                        </p>
                    ) : null}
                    <button type="submit" disabled={loading} className="btn-primary w-full">
                        {loading ? "Մուտք գործվում է…" : "Մուտք"}
                    </button>
                </form>
                <p className="mt-4 text-center text-sm">
                    <Link href="/forgot-password" className="link-brand">
                        Մոռացե՞լ եք գաղտնաբառը
                    </Link>
                </p>
                <p className="mt-6 text-center text-sm text-brand-muted">
                    Հաշիվ չունե՞ք{" "}
                    <Link href="/register" className="link-brand !text-brand-orange">
                        Ստեղծել
                    </Link>
                </p>
            </div>
        </div>
    );
}

export default function LoginPage(): React.ReactElement {
    return (
        <Suspense
            fallback={
                <div className="mx-auto max-w-md">
                    <p className="text-center text-brand-muted">Բեռնվում է…</p>
                </div>
            }
        >
            <LoginForm />
        </Suspense>
    );
}
