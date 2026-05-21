import { Body, Controller, Get, Param, Patch, Query, Req, UseGuards } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { UserRole } from "@vernatun/database";
import { Roles } from "../common/decorators/roles.decorator";
import { RolesGuard } from "../common/guards/roles.guard";
import { UsersService } from "./users.service";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { UserSearchQueryDto } from "./dto/user-search-query.dto";

type AuthedRequest = { user: { sub: string } };

@Controller("users")
export class UsersController {
    constructor(private readonly users: UsersService) {}

    @UseGuards(AuthGuard("jwt"))
    @Get("me")
    async me(@Req() req: AuthedRequest) {
        return this.users.getMe(req.user.sub);
    }

    @UseGuards(AuthGuard("jwt"))
    @Patch("me")
    async updateMe(@Req() req: AuthedRequest, @Body() body: UpdateProfileDto) {
        return this.users.updateMe(req.user.sub, body);
    }

    @UseGuards(AuthGuard("jwt"))
    @Get("search")
    async search(@Req() req: AuthedRequest, @Query() query: UserSearchQueryDto) {
        return this.users.searchMessengerContacts(req.user.sub, query.q);
    }

    @UseGuards(AuthGuard("jwt"), RolesGuard)
    @Roles(UserRole.ADMIN)
    @Get("admin")
    listAdmin() {
        return this.users.listForAdmin();
    }

    @Get(":id")
    async publicProfile(@Param("id") id: string) {
        return this.users.getPublicProfile(id);
    }
}
