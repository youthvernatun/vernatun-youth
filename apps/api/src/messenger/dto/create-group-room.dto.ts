import { ArrayMinSize, IsArray, IsString, IsUUID, MinLength } from "class-validator";

export class CreateGroupRoomDto {
    @IsString()
    @MinLength(1)
    name!: string;

    @IsArray()
    @ArrayMinSize(1)
    @IsUUID("4", { each: true })
    memberIds!: string[];
}
