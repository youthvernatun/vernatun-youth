import { IsDateString, IsOptional, IsString, MinLength } from "class-validator";

export class CreateEventDto {
    @IsString()
    @MinLength(1)
    title!: string;

    @IsString()
    @MinLength(1)
    description!: string;

    @IsDateString()
    startsAt!: string;

    @IsOptional()
    @IsDateString()
    endsAt?: string;
}
