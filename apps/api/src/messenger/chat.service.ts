import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from "@nestjs/common";
import { MessageType, NotificationType } from "@vernatun/database";
import { NotificationsService } from "../notifications/notifications.service";
import { PrismaService } from "../prisma/prisma.service";
import { CreateDirectRoomDto } from "./dto/create-direct-room.dto";
import { CreateGroupRoomDto } from "./dto/create-group-room.dto";
import { SendChatMessageDto } from "./dto/send-chat-message.dto";

function buildDmKey(userIdA: string, userIdB: string): string {
    return [userIdA, userIdB].sort().join("__");
}

@Injectable()
export class ChatService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly notifications: NotificationsService,
    ) {}

    async listMessages(userId: string, roomId: string) {
        await this.assertMember(userId, roomId);
        return this.prisma.message.findMany({
            where: { roomId },
            orderBy: { createdAt: "asc" },
            take: 200,
            include: {
                sender: { select: { id: true, name: true, photoUrl: true } },
            },
        });
    }

    async listRooms(userId: string) {
        return this.prisma.chatRoom.findMany({
            where: { members: { some: { userId } } },
            orderBy: { createdAt: "desc" },
            include: {
                members: {
                    include: {
                        user: { select: { id: true, name: true, photoUrl: true } },
                    },
                },
                messages: {
                    orderBy: { createdAt: "desc" },
                    take: 1,
                    include: {
                        sender: { select: { id: true, name: true, photoUrl: true } },
                    },
                },
            },
        });
    }

    async createDirectRoom(userId: string, dto: CreateDirectRoomDto) {
        if (userId === dto.targetUserId) {
            throw new BadRequestException("Cannot open a direct room with yourself");
        }
        const target = await this.prisma.user.findUnique({ where: { id: dto.targetUserId } });
        if (target === null) {
            throw new NotFoundException("User not found");
        }
        const dmKey = buildDmKey(userId, dto.targetUserId);
        const existing = await this.prisma.chatRoom.findUnique({
            where: { dmKey },
            include: {
                members: {
                    include: {
                        user: { select: { id: true, name: true, photoUrl: true } },
                    },
                },
            },
        });
        if (existing !== null) {
            return existing;
        }
        return this.prisma.chatRoom.create({
            data: {
                isGroup: false,
                dmKey,
                members: {
                    create: [{ userId }, { userId: dto.targetUserId }],
                },
            },
            include: {
                members: {
                    include: {
                        user: { select: { id: true, name: true, photoUrl: true } },
                    },
                },
            },
        });
    }

    async createGroupRoom(userId: string, dto: CreateGroupRoomDto) {
        const unique = Array.from(new Set([userId, ...dto.memberIds]));
        const users = await this.prisma.user.findMany({ where: { id: { in: unique } } });
        if (users.length !== unique.length) {
            throw new BadRequestException("One or more members do not exist");
        }
        return this.prisma.chatRoom.create({
            data: {
                isGroup: true,
                name: dto.name,
                members: {
                    create: unique.map((id) => ({ userId: id })),
                },
            },
            include: {
                members: {
                    include: {
                        user: { select: { id: true, name: true, photoUrl: true } },
                    },
                },
            },
        });
    }

    async assertMember(userId: string, roomId: string): Promise<void> {
        const member = await this.prisma.chatRoomMember.findUnique({
            where: { roomId_userId: { roomId, userId } },
        });
        if (member === null) {
            throw new ForbiddenException("Not a member of this room");
        }
    }

    async sendMessage(userId: string, dto: SendChatMessageDto) {
        await this.assertMember(userId, dto.roomId);
        if (dto.type === MessageType.TEXT) {
            if (dto.content === undefined || dto.content.trim().length === 0) {
                throw new BadRequestException("Text messages require non-empty content");
            }
        }
        if (dto.type === MessageType.FILE || dto.type === MessageType.VOICE) {
            if (dto.fileUrl === undefined || dto.fileUrl.trim().length === 0) {
                throw new BadRequestException("File and voice messages require fileUrl");
            }
        }
        const msg = await this.prisma.message.create({
            data: {
                roomId: dto.roomId,
                senderId: userId,
                content: dto.content ?? null,
                fileUrl: dto.fileUrl ?? null,
                type: dto.type,
            },
            include: {
                sender: { select: { id: true, name: true, photoUrl: true } },
            },
        });
        const members = await this.prisma.chatRoomMember.findMany({
            where: { roomId: dto.roomId },
            select: { userId: true },
        });
        const preview =
            dto.type === MessageType.TEXT
                ? dto.content ?? ""
                : dto.type === MessageType.VOICE
                  ? "Voice message"
                  : "File attachment";
        for (const m of members) {
            if (m.userId === userId) {
                continue;
            }
            await this.notifications.createForUser({
                userId: m.userId,
                type: NotificationType.MESSAGE,
                title: "New message",
                body: preview.slice(0, 200),
                metadata: { roomId: dto.roomId, messageId: msg.id },
            });
        }
        return msg;
    }
}
