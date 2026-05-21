"use client";

import Link from "next/link";
import { emailVerifiedLabel, formatDateTime, roleLabel } from "@/lib/ui-hy";

export type AdminMemberRow = Readonly<{
    id: string;
    name: string;
    email: string;
    role: string;
    emailVerifiedAt: string | null;
    createdAt: string;
    registrations: ReadonlyArray<{
        registeredAt: string;
        event: { id: string; title: string; startsAt: string; endsAt: string | null };
    }>;
    _count: { feedbackSubmissions: number };
}>;

type AdminMembersSectionProps = Readonly<{
    members: ReadonlyArray<AdminMemberRow>;
    selectedUserId: string | null;
    onSelectUser: (userId: string | null) => void;
}>;

export function AdminMembersSection({
    members,
    selectedUserId,
    onSelectUser,
}: AdminMembersSectionProps): React.ReactElement {
    return (
        <section className="card-brand space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="heading-section">Գրանցված անդամներ</h2>
                {selectedUserId !== null ? (
                    <button
                        type="button"
                        className="btn-ghost text-xs"
                        onClick={() => {
                            onSelectUser(null);
                        }}
                    >
                        Ցույց տալ բոլոր feedback-ները
                    </button>
                ) : null}
            </div>
            {members.length === 0 ? (
                <p className="text-sm text-brand-muted">Դեռ գրանցված անդամներ չկան։</p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[800px] text-left text-sm">
                        <thead>
                            <tr className="border-b border-brand-border text-xs uppercase tracking-wide text-brand-muted">
                                <th className="py-2 pr-3 font-semibold">Անուն</th>
                                <th className="py-2 pr-3 font-semibold">Էլ. փոստ</th>
                                <th className="py-2 pr-3 font-semibold">Դեր</th>
                                <th className="py-2 pr-3 font-semibold">Հաստատում</th>
                                <th className="py-2 pr-3 font-semibold">Հաշիվ</th>
                                <th className="py-2 pr-3 font-semibold">Միջոցառումներ</th>
                                <th className="py-2 font-semibold">Feedback</th>
                            </tr>
                        </thead>
                        <tbody>
                            {members.map((m) => {
                                const isSelected = selectedUserId === m.id;
                                const feedbackCount = m._count.feedbackSubmissions;
                                return (
                                    <tr
                                        key={m.id}
                                        className={
                                            isSelected
                                                ? "border-t border-brand-orange/50 bg-brand-orange/10"
                                                : "border-t border-brand-border"
                                        }
                                    >
                                        <td className="py-3 pr-3">
                                            <Link href={`/users/${m.id}`} className="link-brand font-semibold">
                                                {m.name}
                                            </Link>
                                        </td>
                                        <td className="py-3 pr-3 text-brand-cream/90">{m.email}</td>
                                        <td className="py-3 pr-3">{roleLabel(m.role)}</td>
                                        <td className="py-3 pr-3">{emailVerifiedLabel(m.emailVerifiedAt)}</td>
                                        <td className="py-3 pr-3 text-xs text-brand-muted">
                                            {formatDateTime(m.createdAt)}
                                        </td>
                                        <td className="py-3 pr-3">
                                            {m.registrations.length === 0 ? (
                                                <span className="text-xs text-brand-muted">—</span>
                                            ) : (
                                                <ul className="space-y-1.5">
                                                    {m.registrations.map((r) => (
                                                        <li key={r.event.id} className="text-xs">
                                                            <Link
                                                                href={`/events/${r.event.id}`}
                                                                className="link-brand font-semibold"
                                                            >
                                                                {r.event.title}
                                                            </Link>
                                                            <div className="text-brand-muted">
                                                                {formatDateTime(r.registeredAt)}
                                                            </div>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </td>
                                        <td className="py-3">
                                            {feedbackCount > 0 ? (
                                                <button
                                                    type="button"
                                                    className={
                                                        isSelected
                                                            ? "rounded-md bg-brand-orange px-2 py-1 text-xs font-bold text-brand-navy"
                                                            : "rounded-md border border-brand-border px-2 py-1 text-xs font-semibold text-brand-orange hover:bg-brand-orange/15"
                                                    }
                                                    onClick={() => {
                                                        onSelectUser(isSelected ? null : m.id);
                                                    }}
                                                >
                                                    {feedbackCount}
                                                </button>
                                            ) : (
                                                <span className="text-xs text-brand-muted">0</span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}
