import { Type } from "class-transformer";
import { IsArray, IsInt, IsOptional, IsString, Max, Min, MinLength } from "class-validator";

export class UpdateProfileDto {
    @IsOptional()
    @IsString()
    @MinLength(1)
    name?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(120)
    age?: number;

    @IsOptional()
    @IsString()
    @MinLength(8)
    photoUrl?: string;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    interests?: string[];

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    servicesProvided?: string[];
}
