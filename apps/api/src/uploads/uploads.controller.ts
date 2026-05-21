import { Body, Controller, Post, Req, UseGuards } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { PresignUploadDto } from "./dto/presign-upload.dto";
import { UploadsService } from "./uploads.service";

type AuthedRequest = { user: { sub: string } };

@Controller("uploads")
export class UploadsController {
    constructor(private readonly uploads: UploadsService) {}

    @UseGuards(AuthGuard("jwt"))
    @Post("presign")
    presign(@Req() req: AuthedRequest, @Body() body: PresignUploadDto) {
        return this.uploads.createPresignedPut(req.user.sub, body);
    }
}
