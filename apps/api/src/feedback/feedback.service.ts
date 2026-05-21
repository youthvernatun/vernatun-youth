import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateFeedbackDto } from "./dto/create-feedback.dto";

@Injectable()
export class FeedbackService {
    constructor(private readonly prisma: PrismaService) {}

    async submit(userId: string, dto: CreateFeedbackDto) {
        return this.prisma.feedback.create({
            data: {
                userId,
                type: dto.type,
                content: dto.content,
            },
            include: {
                user: { select: { id: true, name: true, email: true } },
            },
        });
    }

    listForAdmin() {
        return this.prisma.feedback.findMany({
            orderBy: { createdAt: "desc" },
            include: {
                user: { select: { id: true, name: true, email: true } },
            },
        });
    }
}
