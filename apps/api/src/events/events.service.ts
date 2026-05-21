import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { NotificationType } from "@vernatun/database";
import { NotificationsService } from "../notifications/notifications.service";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import { Queue } from "bullmq";
import { PrismaService } from "../prisma/prisma.service";
import { CreateEventCommentDto } from "./dto/create-event-comment.dto";
import { CreateEventDto } from "./dto/create-event.dto";
import { UpdateEventDto } from "./dto/update-event.dto";
import { isPastEvent, isRegistrationOpen } from "./event-time.util";

const REMINDER_MS_BEFORE = 24 * 60 * 60 * 1000;

@Injectable()
export class EventsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly notifications: NotificationsService,
        @InjectQueue("event-reminders") private readonly reminderQueue: Queue,
    ) {}

    list() {
        return this.prisma.event.findMany({ orderBy: { startsAt: "desc" } });
    }

    async getById(id: string) {
        return this.ensureEvent(id);
    }

    async create(dto: CreateEventDto) {
        const startsAt = new Date(dto.startsAt);
        const endsAt = dto.endsAt !== undefined ? new Date(dto.endsAt) : null;
        return this.prisma.event.create({
            data: {
                title: dto.title,
                description: dto.description,
                startsAt,
                endsAt,
            },
        });
    }

    async update(id: string, dto: UpdateEventDto) {
        await this.ensureEvent(id);
        const startsAt = dto.startsAt !== undefined ? new Date(dto.startsAt) : undefined;
        const endsAt =
            dto.endsAt === undefined ? undefined : dto.endsAt !== null ? new Date(dto.endsAt) : null;
        await this.prisma.event.update({
            where: { id },
            data: {
                title: dto.title,
                description: dto.description,
                startsAt,
                endsAt,
            },
        });
        await this.rescheduleAllRemindersForEvent(id);
        return this.prisma.event.findUniqueOrThrow({ where: { id } });
    }

    async register(userId: string, eventId: string) {
        const event = await this.ensureEvent(eventId);
        if (!isRegistrationOpen(event)) {
            throw new BadRequestException("Registration is closed for past events");
        }
        try {
            const reg = await this.prisma.eventRegistration.create({
                data: { userId, eventId },
            });
            await this.scheduleReminderJob(reg.id);
            await this.notifications.createForUser({
                userId,
                type: NotificationType.EVENT_UPDATE,
                title: "Registration confirmed",
                body: `You are registered for "${event.title}".`,
                metadata: { eventId },
            });
            return reg;
        } catch (e: unknown) {
            if (
                typeof e === "object" &&
                e !== null &&
                "code" in e &&
                (e as { code: string }).code === "P2002"
            ) {
                throw new ConflictException("Already registered for this event");
            }
            throw e;
        }
    }

    async listRegistrations(eventId: string) {
        await this.ensureEvent(eventId);
        return this.prisma.eventRegistration.findMany({
            where: { eventId },
            orderBy: { registeredAt: "asc" },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        age: true,
                        photoUrl: true,
                        interests: true,
                        servicesProvided: true,
                    },
                },
            },
        });
    }

    async exportRegistrationsXlsx(eventId: string): Promise<Buffer> {
        const event = await this.ensureEvent(eventId);
        const rows = await this.prisma.eventRegistration.findMany({
            where: { eventId },
            include: { user: true },
            orderBy: { registeredAt: "asc" },
        });
        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet("Registrations");
        sheet.addRow([`Event: ${event.title}`]);
        const header = sheet.addRow(["Name", "Email", "Age", "Registered At"]);
        header.font = { bold: true };
        sheet.getColumn(1).width = 24;
        sheet.getColumn(2).width = 32;
        sheet.getColumn(3).width = 8;
        sheet.getColumn(4).width = 22;
        for (const r of rows) {
            sheet.addRow([
                r.user.name,
                r.user.email,
                r.user.age ?? "",
                r.registeredAt.toISOString(),
            ]);
        }
        const buf = await workbook.xlsx.writeBuffer();
        return Buffer.from(buf);
    }

    async exportRegistrationsPdf(eventId: string): Promise<Buffer> {
        const event = await this.ensureEvent(eventId);
        const rows = await this.prisma.eventRegistration.findMany({
            where: { eventId },
            include: { user: true },
            orderBy: { registeredAt: "asc" },
        });
        return await new Promise<Buffer>((resolve, reject) => {
            const chunks: Buffer[] = [];
            const doc = new PDFDocument({ margin: 50 });
            doc.on("data", (c: Buffer) => {
                chunks.push(c);
            });
            doc.on("end", () => {
                resolve(Buffer.concat(chunks));
            });
            doc.on("error", reject);
            doc.fontSize(18).text(`Registrations: ${event.title}`, { underline: true });
            doc.moveDown();
            doc.fontSize(11);
            let y = doc.y;
            for (const r of rows) {
                const line = `${r.user.name} | ${r.user.email} | age: ${r.user.age ?? "—"} | ${r.registeredAt.toISOString()}`;
                doc.text(line, { width: 500 });
                y = doc.y;
                if (y > 700) {
                    doc.addPage();
                }
            }
            doc.end();
        });
    }

    async listComments(eventId: string) {
        await this.ensureEvent(eventId);
        return this.prisma.eventComment.findMany({
            where: { eventId },
            orderBy: { createdAt: "desc" },
            include: {
                user: { select: { id: true, name: true, photoUrl: true } },
            },
        });
    }

    async addComment(userId: string, eventId: string, dto: CreateEventCommentDto) {
        const event = await this.ensureEvent(eventId);
        if (!isPastEvent(event)) {
            throw new BadRequestException("Comments are only allowed after the event has ended");
        }
        return this.prisma.eventComment.create({
            data: { userId, eventId, content: dto.content },
            include: {
                user: { select: { id: true, name: true, photoUrl: true } },
            },
        });
    }

    private async ensureEvent(id: string) {
        const event = await this.prisma.event.findUnique({ where: { id } });
        if (event === null) {
            throw new NotFoundException("Event not found");
        }
        return event;
    }

    private async scheduleReminderJob(registrationId: string): Promise<void> {
        const reg = await this.prisma.eventRegistration.findUnique({
            where: { id: registrationId },
            include: { event: true },
        });
        if (reg === null) {
            return;
        }
        const event = reg.event;
        if (!isRegistrationOpen(event)) {
            return;
        }
        const fireAt = event.startsAt.getTime() - REMINDER_MS_BEFORE;
        const delay = Math.max(0, fireAt - Date.now());
        const jobId = `evtrem-${registrationId}`;
        const existing = await this.reminderQueue.getJob(jobId);
        await existing?.remove();
        await this.reminderQueue.add(
            "remind",
            { registrationId },
            { jobId, delay, removeOnComplete: true },
        );
    }

    private async rescheduleAllRemindersForEvent(eventId: string): Promise<void> {
        const regs = await this.prisma.eventRegistration.findMany({ where: { eventId } });
        for (const r of regs) {
            const job = await this.reminderQueue.getJob(`evtrem-${r.id}`);
            await job?.remove();
        }
        const event = await this.ensureEvent(eventId);
        if (!isRegistrationOpen(event)) {
            return;
        }
        for (const r of regs) {
            await this.scheduleReminderJob(r.id);
        }
    }
}
