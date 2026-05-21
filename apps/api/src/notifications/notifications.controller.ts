import { Controller, Get, Param, Patch, Req, UseGuards } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { NotificationsService } from "./notifications.service";

type AuthedRequest = { user: { sub: string } };

@Controller("notifications")
export class NotificationsController {
    constructor(private readonly notifications: NotificationsService) {}

    @UseGuards(AuthGuard("jwt"))
    @Get()
    list(@Req() req: AuthedRequest) {
        return this.notifications.listForUser(req.user.sub);
    }

    @UseGuards(AuthGuard("jwt"))
    @Patch(":id/read")
    markRead(@Req() req: AuthedRequest, @Param("id") id: string) {
        return this.notifications.markRead(req.user.sub, id);
    }
}
