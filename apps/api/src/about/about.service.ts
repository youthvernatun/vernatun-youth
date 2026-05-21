import {
    ConflictException,
    Injectable,
    NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AddCouncilMemberDto } from "./dto/add-council-member.dto";
import { UpdateChurchProfileDto } from "./dto/update-church-profile.dto";

@Injectable()
export class AboutService {
    constructor(private readonly prisma: PrismaService) {}

    async get() {
        const church = await this.prisma.churchProfile.findFirst({
            include: {
                youthLeader: {
                    select: {
                        id: true,
                        name: true,
                        photoUrl: true,
                        age: true,
                    },
                },
            },
        });
        const council = await this.prisma.councilMember.findMany({
            orderBy: { sortOrder: "asc" },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        photoUrl: true,
                        age: true,
                    },
                },
            },
        });
        return { church, council };
    }

    async upsertChurch(dto: UpdateChurchProfileDto) {
        const existing = await this.prisma.churchProfile.findFirst();
        const data = {
            description: dto.description,
            phone: dto.phone,
            email: dto.email,
            latitude: dto.latitude,
            longitude: dto.longitude,
            youthLeaderUserId:
                dto.youthLeaderUserId === undefined ? undefined : dto.youthLeaderUserId,
        };
        if (existing !== null) {
            return this.prisma.churchProfile.update({
                where: { id: existing.id },
                data,
                include: {
                    youthLeader: {
                        select: {
                            id: true,
                            name: true,
                            photoUrl: true,
                            age: true,
                        },
                    },
                },
            });
        }
        return this.prisma.churchProfile.create({
            data: {
                description: dto.description,
                phone: dto.phone,
                email: dto.email,
                latitude: dto.latitude,
                longitude: dto.longitude,
                youthLeaderUserId: dto.youthLeaderUserId ?? null,
            },
            include: {
                youthLeader: {
                    select: {
                        id: true,
                        name: true,
                        photoUrl: true,
                        age: true,
                    },
                },
            },
        });
    }

    async addCouncilMember(dto: AddCouncilMemberDto) {
        const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
        if (user === null) {
            throw new NotFoundException("User not found");
        }
        try {
            return await this.prisma.councilMember.create({
                data: {
                    userId: dto.userId,
                    sortOrder: dto.sortOrder ?? 0,
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            photoUrl: true,
                            age: true,
                        },
                    },
                },
            });
        } catch (e: unknown) {
            if (
                typeof e === "object" &&
                e !== null &&
                "code" in e &&
                (e as { code: string }).code === "P2002"
            ) {
                throw new ConflictException("User is already on the council");
            }
            throw e;
        }
    }

    async removeCouncilMember(userId: string) {
        const row = await this.prisma.councilMember.findUnique({ where: { userId } });
        if (row === null) {
            throw new NotFoundException("Council member not found");
        }
        await this.prisma.councilMember.delete({ where: { userId } });
        return { ok: true as const };
    }
}
