import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { NotificationType } from "@vernatun/database";
import { NotificationsService } from "../notifications/notifications.service";
import { PrismaService } from "../prisma/prisma.service";

type ReminderJobData = Readonly<{
    registrationId: string;
}>;

@Processor("event-reminders")
export class EventReminderProcessor extends WorkerHost {
    constructor(
        private readonly prisma: PrismaService,
        private readonly notifications: NotificationsService,
    ) {
        super();
    }

    async process(job: Job<ReminderJobData>): Promise<void> {
        const registrationId = job.data.registrationId;
        const reg = await this.prisma.eventRegistration.findUnique({
            where: { id: registrationId },
            include: { event: true, user: true },
        });
        if (reg === null) {
            return;
        }
        const now = Date.now();
        const start = reg.event.startsAt.getTime();
        if (start <= now) {
            return;
        }
        await this.notifications.createForUser({
            userId: reg.userId,
            type: NotificationType.EVENT_REMINDER,
            title: "Event reminder",
            body: `"${reg.event.title}" starts soon.`,
            metadata: { eventId: reg.eventId },
        });
    }
}
