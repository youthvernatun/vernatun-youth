import { Injectable, NotFoundException } from "@nestjs/common";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { Notification, NotificationType, Prisma } from "@vernatun/database";
import { NOTIFY_PUSH_EVENT, NotifyPushPayload } from "../realtime/notify.constants";
import { PrismaService } from "../prisma/prisma.service";

function toPayload(n: Notification): NotifyPushPayload["notification"] {
    return {
        id: n.id,
        type: n.type,
        title: n.title,
        body: n.body,
        metadata: n.metadata,
        read: n.read,
        createdAt: n.createdAt.toISOString(),
    };
}

@Injectable()
export class NotificationsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly emitter: EventEmitter2,
    ) {}

    async createForUser(params: {
        userId: string;
        type: NotificationType;
        title: string;
        body: string;
        metadata?: Prisma.InputJsonValue;
    }): Promise<Notification> {
        const n = await this.prisma.notification.create({
            data: {
                userId: params.userId,
                type: params.type,
                title: params.title,
                body: params.body,
                metadata: params.metadata ?? {},
            },
        });
        this.emitter.emit(NOTIFY_PUSH_EVENT, {
            userId: params.userId,
            notification: toPayload(n),
        } satisfies NotifyPushPayload);
        return n;
    }

    listForUser(userId: string) {
        return this.prisma.notification.findMany({
            where: { userId },
            orderBy: { createdAt: "desc" },
            take: 100,
        });
    }

    async markRead(userId: string, notificationId: string) {
        const existing = await this.prisma.notification.findFirst({
            where: { id: notificationId, userId },
        });
        if (existing === null) {
            throw new NotFoundException("Notification not found");
        }
        return this.prisma.notification.update({
            where: { id: notificationId },
            data: { read: true },
        });
    }
}
