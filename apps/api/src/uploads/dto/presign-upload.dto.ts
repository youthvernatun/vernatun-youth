import { IsIn, IsString, MinLength } from "class-validator";

const PURPOSES = ["profile", "chat"] as const;

export type UploadPurpose = (typeof PURPOSES)[number];

export class PresignUploadDto {
    @IsString()
    @IsIn([...PURPOSES])
    purpose!: UploadPurpose;

    @IsString()
    @MinLength(3)
    contentType!: string;

    @IsString()
    @MinLength(1)
    fileName!: string;
}
