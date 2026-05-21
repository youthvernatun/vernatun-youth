import { Body, Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { ChatService } from "./chat.service";
import { CreateDirectRoomDto } from "./dto/create-direct-room.dto";
import { CreateGroupRoomDto } from "./dto/create-group-room.dto";

type AuthedRequest = { user: { sub: string } };

@Controller("chat")
export class ChatController {
    constructor(private readonly chat: ChatService) {}

    @UseGuards(AuthGuard("jwt"))
    @Get("rooms")
    listRooms(@Req() req: AuthedRequest) {
        return this.chat.listRooms(req.user.sub);
    }

    @UseGuards(AuthGuard("jwt"))
    @Get("rooms/:roomId/messages")
    listMessages(@Req() req: AuthedRequest, @Param("roomId") roomId: string) {
        return this.chat.listMessages(req.user.sub, roomId);
    }

    @UseGuards(AuthGuard("jwt"))
    @Post("rooms/direct")
    createDirect(@Req() req: AuthedRequest, @Body() body: CreateDirectRoomDto) {
        return this.chat.createDirectRoom(req.user.sub, body);
    }

    @UseGuards(AuthGuard("jwt"))
    @Post("rooms/group")
    createGroup(@Req() req: AuthedRequest, @Body() body: CreateGroupRoomDto) {
        return this.chat.createGroupRoom(req.user.sub, body);
    }
}
