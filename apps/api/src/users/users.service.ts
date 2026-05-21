import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@vernatun/database";
import { PrismaService } from "../prisma/prisma.service";
import { UpdateProfileDto } from "./dto/update-profile.dto";

@Injectable()
export class UsersService {
    constructor(private readonly prisma: PrismaService) {}

    async getMe(userId: string) {
        return this.findPrivateProfile(userId);
    }

    async updateMe(userId: string, dto: UpdateProfileDto) {
        const interests =
            dto.interests !== undefined ? (dto.interests as Prisma.InputJsonValue) : undefined;
        const servicesProvided =
            dto.servicesProvided !== undefined
                ? (dto.servicesProvided as Prisma.InputJsonValue)
                : undefined;
        await this.prisma.user.update({
            where: { id: userId },
            data: {
                name: dto.name,
                age: dto.age,
                photoUrl: dto.photoUrl,
                ...(interests !== undefined ? { interests } : {}),
                ...(servicesProvided !== undefined ? { servicesProvided } : {}),
            },
        });
        return this.findPrivateProfile(userId);
    }

    listForAdmin() {
        return this.prisma.user.findMany({
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                emailVerifiedAt: true,
                createdAt: true,
                registrations: this.participationSelect,
                _count: { select: { feedbackSubmissions: true } },
            },
        });
    }

    async getPublicProfile(userId: string) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { id: true },
        });
        if (user === null) {
            throw new NotFoundException("User not found");
        }
        return this.findPublicProfile(userId);
    }

    /**
     * Find members by display name for messenger contact picking. Each whitespace-separated
     * token must appear in `name` (profiles use a single "name" field, e.g. "First Last").
     */
    async searchMessengerContacts(
        requesterId: string,
        rawQuery: string,
    ): Promise<ReadonlyArray<{ id: string; name: string; photoUrl: string | null }>> {
        const trimmed = rawQuery.trim();
        if (trimmed.length < 2) {
            return [];
        }
        const tokens = trimmed.split(/\s+/).filter((t) => t.length > 0);
        if (tokens.length === 0) {
            return [];
        }
        const andClause: Prisma.UserWhereInput[] = tokens.map((token) => ({
            name: { contains: token, mode: Prisma.QueryMode.insensitive },
        }));
        return this.prisma.user.findMany({
            where: {
                id: { not: requesterId },
                AND: andClause,
            },
            select: { id: true, name: true, photoUrl: true },
            take: 25,
            orderBy: { name: "asc" },
        });
    }

    private readonly participationSelect = {
        orderBy: { registeredAt: "desc" as const },
        select: {
            registeredAt: true,
            event: {
                select: {
                    id: true,
                    title: true,
                    startsAt: true,
                    endsAt: true,
                },
            },
        },
    };

    private async findPrivateProfile(userId: string) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                email: true,
                name: true,
                age: true,
                photoUrl: true,
                interests: true,
                servicesProvided: true,
                role: true,
                registrations: this.participationSelect,
            },
        });
        if (user === null) {
            throw new NotFoundException("User not found");
        }
        return user;
    }

    private async findPublicProfile(userId: string) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                name: true,
                age: true,
                photoUrl: true,
                interests: true,
                servicesProvided: true,
                registrations: this.participationSelect,
            },
        });
        if (user === null) {
            throw new NotFoundException("User not found");
        }
        return user;
    }
}
