"use client";

import Link from "next/link";
import { useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { feedbackTypeLabel } from "@/lib/ui-hy";

const TYPES = ["QUESTION", "SUGGESTION", "COMPLAINT"] as const;

export default function FeedbackPage(): React.ReactElement {
    const token = useAuthStore((s) => s.token);
    const [type, setType] = useState<string>("QUESTION");
    const [content, setContent] = useState<string>("");
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    async function onSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
        e.preventDefault();
        if (token === null) {
            return;
        }
        setMessage(null);
        setError(null);
        try {
            await apiRequest("/feedback", {
                method: "POST",
                token,
                body: { type, content },
            });
            setContent("");
            setMessage("Ուղարկվել է։ Ձեր հաղորդագրությունը տեսանելի է միայն ադմինիստրատորներին։");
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
                    հարցեր, առաջարկություններ կամ բողոքներ ուղարկելու համար։
                </p>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-xl space-y-8">
            <div>
                <p className="heading-section mb-1">Կապ ղեկավարության հետ</p>
                <h1 className="heading-page text-2xl text-white md:text-3xl">
                    Հարցեր, առաջարկություններ, բողոքներ
                </h1>
                <p className="prose-brand mt-4 text-sm">
                    Դիմումները տեսանելի են միայն ադմինիստրատորներին։
                </p>
            </div>
            <div className="card-brand">
                <form onSubmit={(e) => void onSubmit(e)} className="space-y-5">
                    <label className="label-brand">
                        Տեսակ
                        <select
                            value={type}
                            onChange={(ev) => {
                                setType(ev.target.value);
                            }}
                            className="select-brand"
                        >
                            {TYPES.map((t) => (
                                <option key={t} value={t}>
                                    {feedbackTypeLabel(t)}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="label-brand">
                        Հաղորդագրություն
                        <textarea
                            value={content}
                            onChange={(ev) => {
                                setContent(ev.target.value);
                            }}
                            className="textarea-brand"
                            rows={5}
                            required
                        />
                    </label>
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
                    <button type="submit" className="btn-primary w-full">
                        Ուղարկել
                    </button>
                </form>
            </div>
        </div>
    );
}
