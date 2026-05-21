"use client";

import Link from "next/link";
import { useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";

export default function ForgotPasswordPage(): React.ReactElement {
    const [email, setEmail] = useState<string>("");
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState<boolean>(false);
    const [loading, setLoading] = useState<boolean>(false);

    async function onSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
        e.preventDefault();
        setError(null);
        setLoading(true);
        try {
            await apiRequest<{ ok: true }>("/auth/forgot-password", {
                method: "POST",
                body: { email },
            });
            setDone(true);
        } catch (err: unknown) {
            if (err instanceof ApiError) {
                setError(err.message);
            } else {
                setError("Ինչ-որ բան սխալ է գնացել");
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="mx-auto max-w-md">
            <p className="mb-6 text-center">
                <Link href="/login" className="link-brand text-sm tracking-wide">
                    ← Մուտք
                </Link>
            </p>
            <div className="card-brand">
                <h1 className="heading-page mb-2 text-center text-2xl md:text-3xl">Գաղտնաբառի վերակազմավորում</h1>
                {done ? (
                    <div className="prose-brand space-y-4 text-center text-sm">
                        <p>
                            Եթե այդ էլ. փոստով հաշիվ կա, ուղարկվել է վերակազմավորման հղում (վավեր է մեկ
                            ժամ)։ Ստուգեք էլ. փոստը և սպամի թղթապանակը։
                        </p>
                        <p className="text-brand-muted">
                            Դեռ ոչինչ չե՞ք ստացել — սպասեք մի քանի րոպե կամ կապվեք ադմինիստրատորի
                            հետ։
                        </p>
                        {process.env.NODE_ENV === "development" ? (
                            <p className="rounded-lg border border-brand-border bg-brand-elevated/50 px-3 py-3 text-left text-xs text-brand-muted">
                                <span className="font-semibold text-brand-orange">Dev:</span> առանց{" "}
                                <code className="text-brand-cream">SMTP_HOST</code> API{" "}
                                <code className="text-brand-cream">.env</code>-ում էլ. փոստ չի
                                ուղարկվում։ Վերակազմավորման URL-ը գրվում է API տերմինալում (
                                <code className="text-brand-cream">PASSWORD RESET:</code>)։ Տե՛ս{" "}
                                <code className="text-brand-cream">.env.example</code>։
                            </p>
                        ) : null}
                    </div>
                ) : (
                    <>
                        <p className="mb-8 text-center text-sm text-brand-muted">
                            Մուտքագրեք հաշվի էլ. փոստը — կուղարկենք նոր գաղտնաբառ ընտրելու հղում։
                        </p>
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
                            {error !== null ? (
                                <p className="rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm text-red-200">
                                    {error}
                                </p>
                            ) : null}
                            <button type="submit" disabled={loading} className="btn-primary w-full">
                                {loading ? "Ուղարկվում է…" : "Ուղարկել վերակազմավորման հղում"}
                            </button>
                        </form>
                    </>
                )}
            </div>
        </div>
    );
}
