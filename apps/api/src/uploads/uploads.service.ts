import { BadRequestException, Injectable, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";
import { extname } from "path";
import { PresignUploadDto } from "./dto/presign-upload.dto";

function isNonEmptyConfigured(value: string | undefined): value is string {
    return value !== undefined && value.trim().length > 0;
}

const ALLOWED_CONTENT_TYPES = new Set<string>([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "audio/webm",
    "audio/mpeg",
    "audio/wav",
    "audio/ogg",
    "application/pdf",
]);

@Injectable()
export class UploadsService {
    private readonly client: S3Client | null;

    constructor(private readonly config: ConfigService) {
        const region = this.config.get<string>("S3_REGION");
        const accessKeyId = this.config.get<string>("S3_ACCESS_KEY_ID");
        const secretAccessKey = this.config.get<string>("S3_SECRET_ACCESS_KEY");
        if (
            !isNonEmptyConfigured(region) ||
            !isNonEmptyConfigured(accessKeyId) ||
            !isNonEmptyConfigured(secretAccessKey)
        ) {
            this.client = null;
            return;
        }
        this.client = new S3Client({
            region,
            credentials: { accessKeyId, secretAccessKey },
        });
    }

    async createPresignedPut(
        userId: string,
        dto: PresignUploadDto,
    ): Promise<{ uploadUrl: string; fileUrl: string; key: string }> {
        if (this.client === null) {
            throw new ServiceUnavailableException(
                "Object storage is not configured. Set S3_REGION, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_BUCKET, and S3_PUBLIC_BASE_URL.",
            );
        }
        if (!ALLOWED_CONTENT_TYPES.has(dto.contentType)) {
            throw new BadRequestException("Unsupported content type");
        }
        const bucket = this.config.getOrThrow<string>("S3_BUCKET");
        const publicBase = this.config.getOrThrow<string>("S3_PUBLIC_BASE_URL").replace(/\/$/, "");
        const ext = extname(dto.fileName).slice(0, 32) || "";
        const safeExt = /^[.a-zA-Z0-9]+$/.test(ext) ? ext : "";
        const key =
            dto.purpose === "profile"
                ? `profiles/${userId}/${randomUUID()}${safeExt}`
                : `chat/${userId}/${randomUUID()}${safeExt}`;
        const command = new PutObjectCommand({
            Bucket: bucket,
            Key: key,
            ContentType: dto.contentType,
        });
        const uploadUrl = await getSignedUrl(this.client, command, { expiresIn: 900 });
        const fileUrl = `${publicBase}/${key}`;
        return { uploadUrl, fileUrl, key };
    }
}
