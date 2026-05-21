import { IsEnum, IsOptional, IsString, IsUUID, MinLength } from "class-validator";
import { NewsCategory } from "@vernatun/database";

export class CreateNewsDto {
    @IsString()
    @MinLength(1)
    title!: string;

    @IsString()
    @MinLength(1)
    content!: string;

    @IsEnum(NewsCategory)
    category!: NewsCategory;

    @IsOptional()
    @IsUUID()
    authorId?: string;
}
