export const HY_LOCALE = "hy-AM";

export function formatDateTime(iso: string): string {
    return new Date(iso).toLocaleString(HY_LOCALE);
}

export const NEWS_CATEGORY_LABELS: Readonly<Record<string, string>> = {
    UPCOMING_EVENT: "Առաջիկա միջոցառում",
    MARRIAGE: "Ամուսնություն",
    CHURCH_COURSE: "Եկեղեցական դասընթաց",
    TESTIMONIAL: "Վկայություն",
    YOUTH_ARTICLE: "Երիտասարդական հոդված",
};

export const FEEDBACK_TYPE_LABELS: Readonly<Record<string, string>> = {
    QUESTION: "Հարց",
    SUGGESTION: "Առաջարկություն",
    COMPLAINT: "Բողոք",
};

export const USER_ROLE_LABELS: Readonly<Record<string, string>> = {
    USER: "Օգտատեր",
    ADMIN: "Ադմին",
};

export function newsCategoryLabel(category: string): string {
    return NEWS_CATEGORY_LABELS[category] ?? category.replaceAll("_", " ");
}

export function feedbackTypeLabel(type: string): string {
    return FEEDBACK_TYPE_LABELS[type] ?? type;
}

export function roleLabel(role: string): string {
    return USER_ROLE_LABELS[role] ?? role;
}

export function emailVerifiedLabel(verifiedAt: string | null): string {
    return verifiedAt !== null ? "Հաստատված" : "Չհաստատված";
}

export function memberCountLabel(count: number): string {
    return `${count} անդամ`;
}
