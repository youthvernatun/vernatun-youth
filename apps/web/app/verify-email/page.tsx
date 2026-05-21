"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";

function VerifyEmailContent(): React.ReactElement {
    const searchParams = useSearchParams();
    const token = searchParams.get("token") ?? "";
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState<boolean>(false);
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        let isActive = true;
        async function runVerification(): Promise<void> {
            if (token.length < 40) {
                if (isActive) {
                    setError("Անվավեր կամ բացակայող հաստատման հղում։");
                    setLoading(false);
                }
                return;
            }
            try {
                await apiRequest<{ ok: true }>("/auth/verify-email", {
                    method: "POST",
                    body: { token },
                });
                if (isActive) {
                    setDone(true);
                    setLoading(false);
                }
            } catch (err: unknown) {
                if (!isActive) {
                    return;
                }
                if (err instanceof ApiError) {
                    setError(err.message);
                } else {
                    setError("Էլ. փոստը հնարավոր չեղաց հաստատել");
                }
                setLoading(false);
            }
        }
        void runVerification();
        return () => {
            isActive = false;
        };
    }, [token]);

    if (loading) {
        return <p className="text-center text-brand-muted">Էլ. փոստի հաստատում…</p>;
    }

    if (done) {
        return (
            <div className="card-brand">
                <h1 className="heading-page mb-2 text-center text-2xl md:text-3xl">Էլ. փոստը հաստատված է</h1>
                <p className="text-center text-sm text-brand-muted">Հաշիվը հաստատված է։ Կարող եք մուտք գործել։</p>
                <p className="mt-6 text-center text-sm">
                    <Link href="/login" className="link-brand !text-brand-orange">
                        Անցնել մուտքի էջ
                    </Link>
                </p>
            </div>
        );
    }

    return (
        <div className="card-brand">
            <h1 className="heading-page mb-2 text-center text-2xl md:text-3xl">Հաստատումը ձախողվեց</h1>
            <p className="rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-center text-sm text-red-200">
                {error ?? "Անվավեր կամ ժամկետանց հաստատման հղում"}
            </p>
            <p className="mt-6 text-center text-sm">
                <Link href="/login" className="link-brand !text-brand-orange">
                    ← Մուտք
                </Link>
            </p>
        </div>
    );
}

export default function VerifyEmailPage(): React.ReactElement {
    return (
        <div className="mx-auto max-w-md">
            <p className="mb-6 text-center">
                <Link href="/login" className="link-brand text-sm tracking-wide">
                    ← Մուտք
                </Link>
            </p>
            <Suspense fallback={<p className="text-center text-brand-muted">Բեռնվում է…</p>}>
                <VerifyEmailContent />
            </Suspense>
        </div>
    );
}
