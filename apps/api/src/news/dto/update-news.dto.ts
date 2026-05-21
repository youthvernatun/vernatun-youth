import { IsEnum, IsOptional, IsString, IsUUID, MinLength } from "class-validator";
import { NewsCategory } from "@vernatun/database";

export class UpdateNewsDto {
    @IsOptional()
    @IsString()
    @MinLength(1)
    title?: string;

    @IsOptional()
    @IsString()
    @MinLength(1)
    content?: string;

    @IsOptional()
    @IsEnum(NewsCategory)
    category?: NewsCategory;

    @IsOptional()
    @IsUUID()
    authorId?: string;
}
