import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { OnEvent } from "@nestjs/event-emitter";
import {
    ConnectedSocket,
    MessageBody,
    OnGatewayConnection,
    OnGatewayInit,
    SubscribeMessage,
    WebSocketGateway,
    WebSocketServer,
} from "@nestjs/websockets";
import { createAdapter } from "@socket.io/redis-adapter";
import { Server, Socket } from "socket.io";
import Redis from "ioredis";
import { createWebOriginCorsCallback } from "../common/web-origin";
import { NOTIFY_PUSH_EVENT, NotifyPushPayload } from "../realtime/notify.constants";
import { ChatService } from "./chat.service";
import { SendChatMessageDto } from "./dto/send-chat-message.dto";

type SocketData = {
    userId?: string;
};

@WebSocketGateway({
    namespace: "/messenger",
    cors: {
        origin: createWebOriginCorsCallback(),
        credentials: true,
    },
})
export class MessengerGateway implements OnGatewayInit, OnGatewayConnection {
    @WebSocketServer()
    server!: Server;

    private readonly logger = new Logger(MessengerGateway.name);

    constructor(
        private readonly jwt: JwtService,
        private readonly config: ConfigService,
        private readonly chat: ChatService,
    ) {}

    afterInit(server: Server): void {
        if (process.env.SOCKET_IO_REDIS_ADAPTER !== "true") {
            return;
        }
        const host = this.config.get<string>("REDIS_HOST") ?? "127.0.0.1";
        const port = Number(this.config.get<string>("REDIS_PORT") ?? 6379);
        const password = this.config.get<string>("REDIS_PASSWORD") || undefined;
        const pubClient = new Redis({ host, port, password });
        const subClient = pubClient.duplicate();
        server.adapter(createAdapter(pubClient, subClient));
        this.logger.log("Socket.IO Redis adapter enabled");
    }

    async handleConnection(client: Socket): Promise<void> {
        const raw =
            typeof client.handshake.auth?.token === "string"
                ? client.handshake.auth.token
                : undefined;
        const header = client.handshake.headers.authorization;
        const bearer =
            typeof header === "string" && header.startsWith("Bearer ")
                ? header.slice("Bearer ".length)
                : undefined;
        const token = raw ?? bearer;
        if (token === undefined || token.length === 0) {
            client.disconnect(true);
            return;
        }
        try {
            const payload = await this.jwt.verifyAsync<{ sub: string }>(token);
            (client.data as SocketData).userId = payload.sub;
            await client.join(`user:${payload.sub}`);
        } catch {
            client.disconnect(true);
        }
    }

    @SubscribeMessage("chat:joinRooms")
    async onJoinRooms(
        @ConnectedSocket() client: Socket,
        @MessageBody() body: { roomIds: string[] },
    ): Promise<{ ok: true } | { ok: false; error: string }> {
        const userId = (client.data as SocketData).userId;
        if (userId === undefined) {
            return { ok: false, error: "Unauthorized" };
        }
        if (!Array.isArray(body?.roomIds)) {
            return { ok: false, error: "roomIds must be an array" };
        }
        for (const id of body.roomIds) {
            if (typeof id !== "string") {
                return { ok: false, error: "Invalid room id" };
            }
            await this.chat.assertMember(userId, id);
            await client.join(`chat:${id}`);
        }
        return { ok: true };
    }

    @SubscribeMessage("chat:send")
    async onSend(
        @ConnectedSocket() client: Socket,
        @MessageBody() body: SendChatMessageDto,
    ): Promise<unknown> {
        const userId = (client.data as SocketData).userId;
        if (userId === undefined) {
            return { error: "Unauthorized" };
        }
        const msg = await this.chat.sendMessage(userId, body);
        this.server.to(`chat:${body.roomId}`).emit("chat:message", msg);
        return msg;
    }

    @OnEvent(NOTIFY_PUSH_EVENT)
    handleNotifyPush(payload: NotifyPushPayload): void {
        const server = this.server;
        if (server === undefined) {
            return;
        }
        server.to(`user:${payload.userId}`).emit("notification", payload.notification);
    }
}
