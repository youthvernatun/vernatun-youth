import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { UserRole } from "@vernatun/database";
import { Roles } from "../common/decorators/roles.decorator";
import { RolesGuard } from "../common/guards/roles.guard";
import { AboutService } from "./about.service";
import { AddCouncilMemberDto } from "./dto/add-council-member.dto";
import { UpdateChurchProfileDto } from "./dto/update-church-profile.dto";

@Controller("about")
export class AboutController {
    constructor(private readonly about: AboutService) {}

    @Get()
    get() {
        return this.about.get();
    }

    @UseGuards(AuthGuard("jwt"), RolesGuard)
    @Roles(UserRole.ADMIN)
    @Put("church")
    upsertChurch(@Body() body: UpdateChurchProfileDto) {
        return this.about.upsertChurch(body);
    }

    @UseGuards(AuthGuard("jwt"), RolesGuard)
    @Roles(UserRole.ADMIN)
    @Post("council")
    addCouncil(@Body() body: AddCouncilMemberDto) {
        return this.about.addCouncilMember(body);
    }

    @UseGuards(AuthGuard("jwt"), RolesGuard)
    @Roles(UserRole.ADMIN)
    @Delete("council/:userId")
    removeCouncil(@Param("userId") userId: string) {
        return this.about.removeCouncilMember(userId);
    }
}
