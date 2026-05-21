import {
    BadRequestException,
    ConflictException,
    Injectable,
    ServiceUnavailableException,
    UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import * as bcrypt from "bcrypt";
import { createHash, randomBytes } from "node:crypto";
import { UserRole } from "@vernatun/database";
import { PrismaService } from "../prisma/prisma.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { MailService } from "./mail.service";

const SALT_ROUNDS = 12;
const RESET_TOKEN_BYTES = 32;
const RESET_EXPIRY_MS = 60 * 60 * 1000;
const EMAIL_VERIFICATION_TOKEN_BYTES = 32;
const EMAIL_VERIFICATION_EXPIRY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly jwt: JwtService,
        private readonly config: ConfigService,
        private readonly mail: MailService,
    ) {}

    async register(dto: RegisterDto): Promise<{ ok: true }> {
        const email = this.normalizeEmailOrThrow(dto.email);
        const name = dto.name.trim();
        if (name.length === 0) {
            throw new BadRequestException("Name is required");
        }
        const existing = await this.prisma.user.findFirst({
            where: { email: { equals: email, mode: "insensitive" } },
        });
        if (existing !== null) {
            throw new ConflictException("Email already registered");
        }
        const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
        const bootstrapEmail = this.config.get<string>("BOOTSTRAP_ADMIN_EMAIL");
        const isFirstUser = (await this.prisma.user.count()) === 0;
        const role: UserRole =
            email === bootstrapEmail?.trim().toLowerCase() || isFirstUser ? UserRole.ADMIN : UserRole.USER;
        const user = await this.prisma.user.create({
            data: {
                email,
                passwordHash,
                name,
                role,
            },
        });
        await this.issueEmailVerification(user.id, user.email);
        return { ok: true };
    }

    async login(dto: LoginDto): Promise<{ accessToken: string }> {
        const email = this.normalizeEmailOrThrow(dto.email);
        const user = await this.prisma.user.findFirst({
            where: { email: { equals: email, mode: "insensitive" } },
        });
        if (user === null) {
            throw new UnauthorizedException("Invalid credentials");
        }
        if (user.emailVerifiedAt === null) {
            throw new UnauthorizedException("Please verify your email before signing in");
        }
        const ok = await bcrypt.compare(dto.password, user.passwordHash);
        if (!ok) {
            throw new UnauthorizedException("Invalid credentials");
        }
        return { accessToken: await this.signToken(user.id, user.email, user.role) };
    }

    /**
     * Idempotent from the caller’s perspective: same JSON success whether or not the email exists.
     */
    async requestPasswordReset(emailRaw: string): Promise<void> {
        const email = emailRaw.trim().toLowerCase();
        if (email.length === 0) {
            return;
        }
        const user = await this.prisma.user.findFirst({
            where: { email: { equals: email, mode: "insensitive" } },
        });
        if (user === null) {
            return;
        }
        await this.prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
        const rawToken = randomBytes(RESET_TOKEN_BYTES).toString("base64url");
        const tokenHash = createHash("sha256").update(rawToken).digest("hex");
        const expiresAt = new Date(Date.now() + RESET_EXPIRY_MS);
        await this.prisma.passwordResetToken.create({
            data: {
                userId: user.id,
                tokenHash,
                expiresAt,
            },
        });
        const webOrigin = (this.config.get<string>("WEB_ORIGIN") ?? "http://localhost:3000").replace(
            /\/$/,
            "",
        );
        const pathRaw = this.config.get<string>("PASSWORD_RESET_PATH") ?? "/reset-password";
        const path = pathRaw.startsWith("/") ? pathRaw : `/${pathRaw}`;
        const resetUrl = `${webOrigin}${path}?token=${encodeURIComponent(rawToken)}`;
        await this.mail.sendPasswordReset(user.email, resetUrl);
    }

    async verifyEmail(rawToken: string): Promise<void> {
        const token = rawToken.trim();
        if (token.length < 40) {
            throw new BadRequestException("Invalid verification link");
        }
        const tokenHash = createHash("sha256").update(token).digest("hex");
        const row = await this.prisma.emailVerificationToken.findFirst({
            where: {
                tokenHash,
                expiresAt: { gt: new Date() },
            },
        });
        if (row === null) {
            throw new BadRequestException("Invalid or expired verification link");
        }
        await this.prisma.$transaction([
            this.prisma.user.update({
                where: { id: row.userId },
                data: { emailVerifiedAt: new Date() },
            }),
            this.prisma.emailVerificationToken.deleteMany({ where: { userId: row.userId } }),
        ]);
    }

    async resetPassword(rawToken: string, newPassword: string): Promise<void> {
        const tokenHash = createHash("sha256").update(rawToken).digest("hex");
        const row = await this.prisma.passwordResetToken.findFirst({
            where: {
                tokenHash,
                expiresAt: { gt: new Date() },
            },
        });
        if (row === null) {
            throw new BadRequestException("Invalid or expired reset link");
        }
        const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
        await this.prisma.$transaction([
            this.prisma.user.update({
                where: { id: row.userId },
                data: { passwordHash },
            }),
            this.prisma.passwordResetToken.deleteMany({ where: { userId: row.userId } }),
        ]);
    }

    private async signToken(userId: string, email: string, role: UserRole): Promise<string> {
        return this.jwt.signAsync({
            sub: userId,
            email,
            role,
        });
    }

    private normalizeEmailOrThrow(rawEmail: string): string {
        const email = rawEmail.trim().toLowerCase();
        if (email.length === 0) {
            throw new BadRequestException("Email is required");
        }
        return email;
    }

    private async issueEmailVerification(userId: string, email: string): Promise<void> {
        await this.prisma.emailVerificationToken.deleteMany({ where: { userId } });
        const rawToken = randomBytes(EMAIL_VERIFICATION_TOKEN_BYTES).toString("base64url");
        const tokenHash = createHash("sha256").update(rawToken).digest("hex");
        const expiresAt = new Date(Date.now() + EMAIL_VERIFICATION_EXPIRY_MS);
        await this.prisma.emailVerificationToken.create({
            data: {
                userId,
                tokenHash,
                expiresAt,
            },
        });
        const webOrigin = (this.config.get<string>("WEB_ORIGIN") ?? "http://localhost:3000").replace(
            /\/$/,
            "",
        );
        const pathRaw = this.config.get<string>("EMAIL_VERIFICATION_PATH") ?? "/verify-email";
        const path = pathRaw.startsWith("/") ? pathRaw : `/${pathRaw}`;
        const verificationUrl = `${webOrigin}${path}?token=${encodeURIComponent(rawToken)}`;
        const sent = await this.mail.sendEmailVerification(email, verificationUrl);
        if (!sent) {
            throw new ServiceUnavailableException(
                "Email delivery is not configured. Set SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS/MAIL_FROM, then try registering again.",
            );
        }
    }
}
