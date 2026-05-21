import { IsEnum, IsOptional, IsString, IsUUID, MinLength } from "class-validator";
import { MessageType } from "@vernatun/database";

export class SendChatMessageDto {
    @IsUUID()
    roomId!: string;

    @IsEnum(MessageType)
    type!: MessageType;

    @IsOptional()
    @IsString()
    @MinLength(1)
    content?: string;

    @IsOptional()
    @IsString()
    @MinLength(8)
    fileUrl?: string;
}
