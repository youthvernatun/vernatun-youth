import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateNewsDto } from "./dto/create-news.dto";
import { UpdateNewsDto } from "./dto/update-news.dto";

@Injectable()
export class NewsService {
    constructor(private readonly prisma: PrismaService) {}

    list() {
        return this.prisma.news.findMany({
            orderBy: { publishedAt: "desc" },
            include: {
                author: { select: { id: true, name: true, photoUrl: true } },
            },
        });
    }

    async create(dto: CreateNewsDto) {
        return this.prisma.news.create({
            data: {
                title: dto.title,
                content: dto.content,
                category: dto.category,
                authorId: dto.authorId ?? null,
            },
            include: {
                author: { select: { id: true, name: true, photoUrl: true } },
            },
        });
    }

    async update(id: string, dto: UpdateNewsDto) {
        await this.ensureExists(id);
        return this.prisma.news.update({
            where: { id },
            data: {
                title: dto.title,
                content: dto.content,
                category: dto.category,
                authorId: dto.authorId === undefined ? undefined : dto.authorId,
            },
            include: {
                author: { select: { id: true, name: true, photoUrl: true } },
            },
        });
    }

    async remove(id: string) {
        await this.ensureExists(id);
        await this.prisma.news.delete({ where: { id } });
        return { ok: true as const };
    }

    private async ensureExists(id: string): Promise<void> {
        const row = await this.prisma.news.findUnique({ where: { id } });
        if (row === null) {
            throw new NotFoundException("News not found");
        }
    }
}
