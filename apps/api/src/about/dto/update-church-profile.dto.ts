import { Type } from "class-transformer";
import {
    IsEmail,
    IsNumber,
    IsOptional,
    IsString,
    IsUUID,
    MinLength,
} from "class-validator";

export class UpdateChurchProfileDto {
    @IsString()
    @MinLength(1)
    description!: string;

    @IsString()
    @MinLength(1)
    phone!: string;

    @IsEmail()
    email!: string;

    @Type(() => Number)
    @IsNumber()
    latitude!: number;

    @Type(() => Number)
    @IsNumber()
    longitude!: number;

    @IsOptional()
    @IsUUID()
    youthLeaderUserId?: string | null;
}
