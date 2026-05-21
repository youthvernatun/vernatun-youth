"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";

function ResetPasswordForm(): React.ReactElement {
    const router = useRouter();
    const searchParams = useSearchParams();
    const tokenFromUrl = searchParams.get("token") ?? "";

    const [password, setPassword] = useState<string>("");
    const [confirm, setConfirm] = useState<string>("");
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);

    async function onSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
        e.preventDefault();
        setError(null);
        if (password !== confirm) {
            setError("Գաղտնաբառերը չեն համընկնում");
            return;
        }
        if (tokenFromUrl.length < 40) {
            setError("Անվավեր կամ բացակայող հղում։ Նոր հղում խնդրեք մուտքի էջից։");
            return;
        }
        setLoading(true);
        try {
            await apiRequest<{ ok: true }>("/auth/reset-password", {
                method: "POST",
                body: { token: tokenFromUrl, password },
            });
            router.push("/login?reset=1");
        } catch (err: unknown) {
            if (err instanceof ApiError) {
                setError(err.message);
            } else {
                setError("Վերակազմավորումը ձախողվեց");
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="card-brand">
            <h1 className="heading-page mb-2 text-center text-2xl md:text-3xl">Նոր գաղտնաբառ</h1>
            <p className="mb-8 text-center text-sm text-brand-muted">
                Ընտրեք հաշվի նոր գաղտնաբառ (նվազագույն 8 նիշ)։
            </p>
            <form onSubmit={(e) => void onSubmit(e)} className="space-y-5">
                <label className="label-brand">
                    Նոր գաղտնաբառ
                    <input
                        type="password"
                        value={password}
                        onChange={(ev) => {
                            setPassword(ev.target.value);
                        }}
                        className="input-brand"
                        autoComplete="new-password"
                        minLength={8}
                        required
                    />
                </label>
                <label className="label-brand">
                    Հաստատել գաղտնաբառը
                    <input
                        type="password"
                        value={confirm}
                        onChange={(ev) => {
                            setConfirm(ev.target.value);
                        }}
                        className="input-brand"
                        autoComplete="new-password"
                        minLength={8}
                        required
                    />
                </label>
                {error !== null ? (
                    <p className="rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm text-red-200">
                        {error}
                    </p>
                ) : null}
                <button type="submit" disabled={loading} className="btn-primary w-full">
                    {loading ? "Պահպանվում է…" : "Թարմացնել գաղտնաբառը"}
                </button>
            </form>
        </div>
    );
}

export default function ResetPasswordPage(): React.ReactElement {
    return (
        <div className="mx-auto max-w-md">
            <p className="mb-6 text-center">
                <Link href="/login" className="link-brand text-sm tracking-wide">
                    ← Մուտք
                </Link>
            </p>
            <Suspense fallback={<p className="text-center text-brand-muted">Բեռնվում է…</p>}>
                <ResetPasswordForm />
            </Suspense>
        </div>
    );
}
