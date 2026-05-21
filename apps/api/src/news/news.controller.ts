import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { UserRole } from "@vernatun/database";
import { Roles } from "../common/decorators/roles.decorator";
import { RolesGuard } from "../common/guards/roles.guard";
import { CreateNewsDto } from "./dto/create-news.dto";
import { UpdateNewsDto } from "./dto/update-news.dto";
import { NewsService } from "./news.service";

@Controller("news")
export class NewsController {
    constructor(private readonly news: NewsService) {}

    @Get()
    list() {
        return this.news.list();
    }

    @UseGuards(AuthGuard("jwt"), RolesGuard)
    @Roles(UserRole.ADMIN)
    @Post()
    create(@Body() body: CreateNewsDto) {
        return this.news.create(body);
    }

    @UseGuards(AuthGuard("jwt"), RolesGuard)
    @Roles(UserRole.ADMIN)
    @Patch(":id")
    update(@Param("id") id: string, @Body() body: UpdateNewsDto) {
        return this.news.update(id, body);
    }

    @UseGuards(AuthGuard("jwt"), RolesGuard)
    @Roles(UserRole.ADMIN)
    @Delete(":id")
    remove(@Param("id") id: string) {
        return this.news.remove(id);
    }
}
