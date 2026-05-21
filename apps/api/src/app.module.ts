import { join } from "node:path";
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { BullModule } from "@nestjs/bullmq";
import { EventEmitterModule } from "@nestjs/event-emitter";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { EventsModule } from "./events/events.module";
import { NewsModule } from "./news/news.module";
import { AboutModule } from "./about/about.module";
import { FeedbackModule } from "./feedback/feedback.module";
import { UploadsModule } from "./uploads/uploads.module";
import { MessengerModule } from "./messenger/messenger.module";
import { NotificationsModule } from "./notifications/notifications.module";

/** From `dist/` or `src/`, go up to repo root and `apps/api` for `.env` files. */
const envFilePaths: string[] = [
    join(__dirname, "..", "..", "..", ".env"),
    join(__dirname, "..", ".env"),
];

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: envFilePaths,
        }),
        EventEmitterModule.forRoot(),
        BullModule.forRoot({
            connection: {
                host: process.env.REDIS_HOST ?? "127.0.0.1",
                port: Number(process.env.REDIS_PORT ?? 6379),
                password: process.env.REDIS_PASSWORD || undefined,
            },
        }),
        PrismaModule,
        AuthModule,
        UsersModule,
        EventsModule,
        NewsModule,
        AboutModule,
        FeedbackModule,
        UploadsModule,
        MessengerModule,
        NotificationsModule,
    ],
})
export class AppModule {}
