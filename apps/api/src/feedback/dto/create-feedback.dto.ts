import { IsEnum, IsString, MinLength } from "class-validator";
import { FeedbackType } from "@vernatun/database";

export class CreateFeedbackDto {
    @IsEnum(FeedbackType)
    type!: FeedbackType;

    @IsString()
    @MinLength(1)
    content!: string;
}
