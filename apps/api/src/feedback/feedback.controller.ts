import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { UserRole } from "@vernatun/database";
import { Roles } from "../common/decorators/roles.decorator";
import { RolesGuard } from "../common/guards/roles.guard";
import { CreateFeedbackDto } from "./dto/create-feedback.dto";
import { FeedbackService } from "./feedback.service";

type AuthedRequest = { user: { sub: string } };

@Controller("feedback")
export class FeedbackController {
    constructor(private readonly feedback: FeedbackService) {}

    @UseGuards(AuthGuard("jwt"))
    @Post()
    submit(@Req() req: AuthedRequest, @Body() body: CreateFeedbackDto) {
        return this.feedback.submit(req.user.sub, body);
    }

    @UseGuards(AuthGuard("jwt"), RolesGuard)
    @Roles(UserRole.ADMIN)
    @Get()
    listAdmin() {
        return this.feedback.listForAdmin();
    }
}
