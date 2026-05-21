"use client";

import Link from "next/link";
import { feedbackTypeLabel, formatDateTime } from "@/lib/ui-hy";

export type AdminFeedbackRow = Readonly<{
    id: string;
    type: string;
    content: string;
    createdAt: string;
    user: { id: string; name: string; email: string };
}>;

const FEEDBACK_TYPES = ["QUESTION", "SUGGESTION", "COMPLAINT"] as const;

type AdminFeedbackSectionProps = Readonly<{
    feedback: ReadonlyArray<AdminFeedbackRow>;
    selectedUserId: string | null;
    feedbackTypeFilter: string;
    onFeedbackTypeFilterChange: (type: string) => void;
    members: ReadonlyArray<{ id: string; name: string }>;
}>;

export function AdminFeedbackSection({
    feedback,
    selectedUserId,
    feedbackTypeFilter,
    onFeedbackTypeFilterChange,
    members,
}: AdminFeedbackSectionProps): React.ReactElement {
    const filtered = feedback.filter((f) => {
        if (selectedUserId !== null && f.user.id !== selectedUserId) {
            return false;
        }
        if (feedbackTypeFilter !== "ALL" && f.type !== feedbackTypeFilter) {
            return false;
        }
        return true;
    });

    const selectedMemberName =
        selectedUserId !== null
            ? (members.find((m) => m.id === selectedUserId)?.name ?? null)
            : null;

    return (
        <section className="card-brand space-y-4">
            <h2 className="heading-section">Հետադարձ կապ</h2>
            <div className="flex flex-wrap gap-3">
                <label className="flex flex-col gap-1 text-xs text-brand-muted">
                    Տեսակ
                    <select
                        value={feedbackTypeFilter}
                        onChange={(e) => {
                            onFeedbackTypeFilterChange(e.target.value);
                        }}
                        className="select-brand text-sm !mt-0 min-w-[10rem]"
                    >
                        <option value="ALL">Բոլորը</option>
                        {FEEDBACK_TYPES.map((t) => (
                            <option key={t} value={t}>
                                {feedbackTypeLabel(t)}
                            </option>
                        ))}
                    </select>
                </label>
                {selectedMemberName !== null ? (
                    <p className="self-end text-sm text-brand-muted">
                        Ֆիլտր՝ <span className="text-brand-cream">{selectedMemberName}</span>
                    </p>
                ) : null}
            </div>
            {feedback.length === 0 ? (
                <p className="text-sm text-brand-muted">Դեռ feedback չկա։</p>
            ) : filtered.length === 0 ? (
                <p className="text-sm text-brand-muted">Այս ֆիլտրով հաղորդագրություններ չկան։</p>
            ) : (
                <ul className="space-y-3 text-sm">
                    {filtered.map((f) => (
                        <li
                            key={f.id}
                            className="rounded-xl border border-brand-border bg-brand-elevated/40 p-3"
                        >
                            <div className="text-xs text-brand-muted">
                                {feedbackTypeLabel(f.type)} · {formatDateTime(f.createdAt)} ·{" "}
                                <Link href={`/users/${f.user.id}`} className="link-brand">
                                    {f.user.name}
                                </Link>{" "}
                                ({f.user.email})
                            </div>
                            <p className="prose-brand mt-2 whitespace-pre-wrap">{f.content}</p>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
