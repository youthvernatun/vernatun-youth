export const NOTIFY_PUSH_EVENT = "notify.push" as const;

export type NotifyPushPayload = Readonly<{
    userId: string;
    notification: Readonly<{
        id: string;
        type: string;
        title: string;
        body: string;
        metadata: unknown;
        read: boolean;
        createdAt: string;
    }>;
}>;
