import {
    Body,
    Controller,
    Get,
    Header,
    Param,
    Patch,
    Post,
    Req,
    Res,
    UseGuards,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import type { Response } from "express";
import { Roles } from "../common/decorators/roles.decorator";
import { RolesGuard } from "../common/guards/roles.guard";
import { UserRole } from "@vernatun/database";
import { CreateEventCommentDto } from "./dto/create-event-comment.dto";
import { CreateEventDto } from "./dto/create-event.dto";
import { UpdateEventDto } from "./dto/update-event.dto";
import { EventsService } from "./events.service";

type AuthedRequest = { user: { sub: string } };

@Controller("events")
export class EventsController {
    constructor(private readonly events: EventsService) {}

    @Get()
    list() {
        return this.events.list();
    }

    @UseGuards(AuthGuard("jwt"), RolesGuard)
    @Roles(UserRole.ADMIN)
    @Post()
    create(@Body() body: CreateEventDto) {
        return this.events.create(body);
    }

    @Get(":id/comments")
    comments(@Param("id") id: string) {
        return this.events.listComments(id);
    }

    @UseGuards(AuthGuard("jwt"), RolesGuard)
    @Roles(UserRole.ADMIN)
    @Get(":id/registrations")
    registrations(@Param("id") id: string) {
        return this.events.listRegistrations(id);
    }

    @UseGuards(AuthGuard("jwt"), RolesGuard)
    @Roles(UserRole.ADMIN)
    @Get(":id/export/xlsx")
    @Header("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    async exportXlsx(@Param("id") id: string, @Res({ passthrough: false }) res: Response) {
        const buf = await this.events.exportRegistrationsXlsx(id);
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="event-${id}-registrations.xlsx"`,
        );
        res.send(buf);
    }

    @UseGuards(AuthGuard("jwt"), RolesGuard)
    @Roles(UserRole.ADMIN)
    @Get(":id/export/pdf")
    @Header("Content-Type", "application/pdf")
    async exportPdf(@Param("id") id: string, @Res({ passthrough: false }) res: Response) {
        const buf = await this.events.exportRegistrationsPdf(id);
        res.setHeader("Content-Disposition", `attachment; filename="event-${id}-registrations.pdf"`);
        res.send(buf);
    }

    @Get(":id")
    getOne(@Param("id") id: string) {
        return this.events.getById(id);
    }

    @UseGuards(AuthGuard("jwt"), RolesGuard)
    @Roles(UserRole.ADMIN)
    @Patch(":id")
    update(@Param("id") id: string, @Body() body: UpdateEventDto) {
        return this.events.update(id, body);
    }

    @UseGuards(AuthGuard("jwt"))
    @Post(":id/register")
    register(@Req() req: AuthedRequest, @Param("id") id: string) {
        return this.events.register(req.user.sub, id);
    }

    @UseGuards(AuthGuard("jwt"))
    @Post(":id/comments")
    addComment(
        @Req() req: AuthedRequest,
        @Param("id") id: string,
        @Body() body: CreateEventCommentDto,
    ) {
        return this.events.addComment(req.user.sub, id, body);
    }
}
