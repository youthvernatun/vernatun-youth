"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { AdminFeedbackSection, type AdminFeedbackRow } from "@/components/admin/AdminFeedbackSection";
import {
    AdminMembersSection,
    type AdminMemberRow,
} from "@/components/admin/AdminMembersSection";
import { newsCategoryLabel } from "@/lib/ui-hy";

const NEWS_CATEGORIES = [
    "UPCOMING_EVENT",
    "MARRIAGE",
    "CHURCH_COURSE",
    "TESTIMONIAL",
    "YOUTH_ARTICLE",
] as const;

type NewsRow = Readonly<{
    id: string;
    title: string;
    category: string;
    publishedAt: string;
}>;

export default function AdminPage(): React.ReactElement {
    const router = useRouter();
    const token = useAuthStore((s) => s.token);
    const user = useAuthStore((s) => s.user);

    const [newsTitle, setNewsTitle] = useState<string>("");
    const [newsContent, setNewsContent] = useState<string>("");
    const [newsCategory, setNewsCategory] = useState<string>(NEWS_CATEGORIES[0]);
    const [churchDescription, setChurchDescription] = useState<string>("");
    const [churchPhone, setChurchPhone] = useState<string>("");
    const [churchEmail, setChurchEmail] = useState<string>("");
    const [churchLat, setChurchLat] = useState<string>("0");
    const [churchLng, setChurchLng] = useState<string>("0");
    const [youthLeaderUserId, setYouthLeaderUserId] = useState<string>("");
    const [councilUserId, setCouncilUserId] = useState<string>("");
    const [newsList, setNewsList] = useState<NewsRow[]>([]);
    const [members, setMembers] = useState<AdminMemberRow[]>([]);
    const [feedback, setFeedback] = useState<AdminFeedbackRow[]>([]);
    const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
    const [feedbackTypeFilter, setFeedbackTypeFilter] = useState<string>("ALL");
    const [eventTitle, setEventTitle] = useState<string>("");
    const [eventDescription, setEventDescription] = useState<string>("");
    const [eventStarts, setEventStarts] = useState<string>("");
    const [eventEnds, setEventEnds] = useState<string>("");
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (user?.role !== "ADMIN") {
            return;
        }
        if (token === null) {
            return;
        }
        void (async () => {
            try {
                const newsRows = await apiRequest<NewsRow[]>("/news", { token });
                setNewsList(newsRows);
                const memberRows = await apiRequest<AdminMemberRow[]>("/users/admin", { token });
                setMembers(memberRows);
                const rows = await apiRequest<AdminFeedbackRow[]>("/feedback", { token });
                setFeedback(rows);
                const about = await apiRequest<{
                    church: {
                        description: string;
                        phone: string;
                        email: string;
                        latitude: number;
                        longitude: number;
                        youthLeaderUserId: string | null;
                    } | null;
                }>("/about");
                if (about.church !== null) {
                    setChurchDescription(about.church.description);
                    setChurchPhone(about.church.phone);
                    setChurchEmail(about.church.email);
                    setChurchLat(String(about.church.latitude));
                    setChurchLng(String(about.church.longitude));
                    setYouthLeaderUserId(about.church.youthLeaderUserId ?? "");
                }
            } catch (e: unknown) {
                if (e instanceof ApiError) {
                    setError(e.message);
                }
            }
        })();
    }, [token, user?.role]);

    useEffect(() => {
        if (user !== null && user.role !== "ADMIN") {
            router.replace("/home");
        }
    }, [user, router]);

    async function submitNews(): Promise<void> {
        if (token === null) {
            return;
        }
        setMessage(null);
        try {
            await apiRequest("/news", {
                method: "POST",
                token,
                body: { title: newsTitle, content: newsContent, category: newsCategory },
            });
            setNewsTitle("");
            setNewsContent("");
            setMessage("Լուրը ստեղծվել է");
            const newsRows = await apiRequest<NewsRow[]>("/news", { token });
            setNewsList(newsRows);
        } catch (e: unknown) {
            if (e instanceof ApiError) {
                setError(e.message);
            }
        }
    }

    async function deleteNewsItem(newsId: string): Promise<void> {
        if (token === null) {
            return;
        }
        try {
            await apiRequest(`/news/${newsId}`, { method: "DELETE", token });
            const newsRows = await apiRequest<NewsRow[]>("/news", { token });
            setNewsList(newsRows);
            setMessage("Լուրը ջնջվել է");
        } catch (e: unknown) {
            if (e instanceof ApiError) {
                setError(e.message);
            }
        }
    }

    async function saveChurch(): Promise<void> {
        if (token === null) {
            return;
        }
        setMessage(null);
        try {
            await apiRequest("/about/church", {
                method: "PUT",
                token,
                body: {
                    description: churchDescription,
                    phone: churchPhone,
                    email: churchEmail,
                    latitude: Number(churchLat),
                    longitude: Number(churchLng),
                    youthLeaderUserId:
                        youthLeaderUserId.trim().length > 0 ? youthLeaderUserId.trim() : null,
                },
            });
            setMessage("Եկեղեցու պրոֆիլը պահպանվել է");
        } catch (e: unknown) {
            if (e instanceof ApiError) {
                setError(e.message);
            }
        }
    }

    async function addCouncil(): Promise<void> {
        if (token === null) {
            return;
        }
        try {
            await apiRequest("/about/council", {
                method: "POST",
                token,
                body: { userId: councilUserId.trim() },
            });
            setCouncilUserId("");
            setMessage("Խորհրդի անդամը ավելացվել է");
        } catch (e: unknown) {
            if (e instanceof ApiError) {
                setError(e.message);
            }
        }
    }

    async function createEvent(): Promise<void> {
        if (token === null) {
            return;
        }
        try {
            const body: Record<string, string> = {
                title: eventTitle,
                description: eventDescription,
                startsAt: new Date(eventStarts).toISOString(),
            };
            if (eventEnds.trim().length > 0) {
                body.endsAt = new Date(eventEnds).toISOString();
            }
            await apiRequest("/events", { method: "POST", token, body });
            setEventTitle("");
            setEventDescription("");
            setEventStarts("");
            setEventEnds("");
            setMessage("Միջոցառումը ստեղծվել է");
        } catch (e: unknown) {
            if (e instanceof ApiError) {
                setError(e.message);
            }
        }
    }

    if (token === null || user === null) {
        return (
            <div className="card-brand mx-auto max-w-lg text-center">
                <p className="prose-brand">
                    <Link href="/login" className="link-brand">
                        Մուտք գործեք
                    </Link>{" "}
                    ադմինիստրատորի հաշվով։
                </p>
            </div>
        );
    }
    if (user.role !== "ADMIN") {
        return <p className="text-brand-muted">Մուտքն արգելված է։</p>;
    }

    return (
        <div className="space-y-10">
            <div>
                <p className="heading-section mb-1">Վահանակ</p>
                <h1 className="heading-page text-white">Կառավարում</h1>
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
            <AdminMembersSection
                members={members}
                selectedUserId={selectedUserId}
                onSelectUser={setSelectedUserId}
            />
            <AdminFeedbackSection
                feedback={feedback}
                selectedUserId={selectedUserId}
                feedbackTypeFilter={feedbackTypeFilter}
                onFeedbackTypeFilterChange={setFeedbackTypeFilter}
                members={members}
            />
            <section className="card-brand space-y-4">
                <h2 className="heading-section">Լուրեր</h2>
                <input
                    value={newsTitle}
                    onChange={(e) => {
                        setNewsTitle(e.target.value);
                    }}
                    placeholder="Վերնագիր"
                    className="input-brand text-sm !mt-0"
                />
                <textarea
                    value={newsContent}
                    onChange={(e) => {
                        setNewsContent(e.target.value);
                    }}
                    placeholder="Բովանդակություն"
                    rows={4}
                    className="textarea-brand text-sm !mt-0"
                />
                <select
                    value={newsCategory}
                    onChange={(e) => {
                        setNewsCategory(e.target.value);
                    }}
                    className="select-brand text-sm !mt-0"
                >
                    {NEWS_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                            {newsCategoryLabel(c)}
                        </option>
                    ))}
                </select>
                <button type="button" className="btn-primary text-xs" onClick={() => void submitNews()}>
                    Ստեղծել լուր
                </button>
                <ul className="mt-4 space-y-2 text-sm">
                    {newsList.map((n) => (
                        <li
                            key={n.id}
                            className="flex items-center justify-between gap-2 border-t border-brand-border pt-3"
                        >
                            <span className="text-brand-cream">
                                {n.title}{" "}
                                <span className="text-xs text-brand-muted">
                                    ({newsCategoryLabel(n.category)})
                                </span>
                            </span>
                            <button
                                type="button"
                                className="text-sm font-bold text-red-400 hover:text-red-300"
                                onClick={() => void deleteNewsItem(n.id)}
                            >
                                Ջնջել
                            </button>
                        </li>
                    ))}
                </ul>
            </section>
            <section className="card-brand space-y-4">
                <h2 className="heading-section">Եկեղեցի (Մեր մասին)</h2>
                <textarea
                    value={churchDescription}
                    onChange={(e) => {
                        setChurchDescription(e.target.value);
                    }}
                    rows={3}
                    className="textarea-brand text-sm !mt-0"
                />
                <input
                    value={churchPhone}
                    onChange={(e) => {
                        setChurchPhone(e.target.value);
                    }}
                    placeholder="Հեռախոս"
                    className="input-brand text-sm !mt-0"
                />
                <input
                    value={churchEmail}
                    onChange={(e) => {
                        setChurchEmail(e.target.value);
                    }}
                    placeholder="Էլ. փոստ"
                    className="input-brand text-sm !mt-0"
                />
                <div className="flex gap-2">
                    <input
                        value={churchLat}
                        onChange={(e) => {
                            setChurchLat(e.target.value);
                        }}
                        placeholder="Լայնություն"
                        className="input-brand text-sm !mt-0"
                    />
                    <input
                        value={churchLng}
                        onChange={(e) => {
                            setChurchLng(e.target.value);
                        }}
                        placeholder="Երկայնություն"
                        className="input-brand text-sm !mt-0"
                    />
                </div>
                <label className="label-brand !normal-case">
                    Երիտասարդական ղեկավար (ընտրովի)
                    <select
                        value={youthLeaderUserId}
                        onChange={(e) => {
                            setYouthLeaderUserId(e.target.value);
                        }}
                        className="select-brand text-sm !mt-0"
                    >
                        <option value="">— Չնշված —</option>
                        {members.map((m) => (
                            <option key={m.id} value={m.id}>
                                {m.name} ({m.email})
                            </option>
                        ))}
                    </select>
                </label>
                <button type="button" className="btn-primary text-xs" onClick={() => void saveChurch()}>
                    Պահպանել եկեղեցու պրոֆիլը
                </button>
            </section>
            <section className="card-brand space-y-4">
                <h2 className="heading-section">Խորհուրդ</h2>
                <label className="label-brand !normal-case">
                    Խորհրդի անդամ
                    <select
                        value={councilUserId}
                        onChange={(e) => {
                            setCouncilUserId(e.target.value);
                        }}
                        className="select-brand text-sm !mt-0"
                    >
                        <option value="">— Ընտրեք անդամ —</option>
                        {members.map((m) => (
                            <option key={m.id} value={m.id}>
                                {m.name} ({m.email})
                            </option>
                        ))}
                    </select>
                </label>
                <button type="button" className="btn-primary text-xs" onClick={() => void addCouncil()}>
                    Ավելացնել խորհրդի անդամ
                </button>
            </section>
            <section className="card-brand space-y-4">
                <h2 className="heading-section">Միջոցառումներ</h2>
                <input
                    value={eventTitle}
                    onChange={(e) => {
                        setEventTitle(e.target.value);
                    }}
                    placeholder="Վերնագիր"
                    className="input-brand text-sm !mt-0"
                />
                <textarea
                    value={eventDescription}
                    onChange={(e) => {
                        setEventDescription(e.target.value);
                    }}
                    placeholder="Նկարագրություն"
                    rows={3}
                    className="textarea-brand text-sm !mt-0"
                />
                <label className="label-brand !normal-case">
                    Սկիզբ
                    <input
                        type="datetime-local"
                        value={eventStarts}
                        onChange={(e) => {
                            setEventStarts(e.target.value);
                        }}
                        className="input-brand text-sm"
                    />
                </label>
                <label className="label-brand !normal-case">
                    Ավարտ (ընտրովի)
                    <input
                        type="datetime-local"
                        value={eventEnds}
                        onChange={(e) => {
                            setEventEnds(e.target.value);
                        }}
                        className="input-brand text-sm"
                    />
                </label>
                <button type="button" className="btn-primary text-xs" onClick={() => void createEvent()}>
                    Ստեղծել միջոցառում
                </button>
                <p className="text-xs text-brand-muted">
                    Գրանցումները արտահանեք յուրաքանչյուր միջոցառման էջից (Excel / PDF) ադմին հաշվով մուտք
                    գործելիս։
                </p>
            </section>
        </div>
    );
}
