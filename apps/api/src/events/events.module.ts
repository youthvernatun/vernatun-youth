import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { NotificationsModule } from "../notifications/notifications.module";
import { EventReminderProcessor } from "./event-reminder.processor";
import { EventsController } from "./events.controller";
import { EventsService } from "./events.service";

@Module({
    imports: [
        NotificationsModule,
        BullModule.registerQueue({
            name: "event-reminders",
        }),
    ],
    controllers: [EventsController],
    providers: [EventsService, EventReminderProcessor],
    exports: [EventsService],
})
export class EventsModule {}
