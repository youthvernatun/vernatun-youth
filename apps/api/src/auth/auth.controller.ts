import { Body, Controller, Post } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { ForgotPasswordDto } from "./dto/forgot-password.dto";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";
import { VerifyEmailDto } from "./dto/verify-email.dto";

@Controller("auth")
export class AuthController {
    constructor(private readonly auth: AuthService) {}

    @Post("register")
    async register(@Body() body: RegisterDto): Promise<{ ok: true }> {
        return this.auth.register(body);
    }

    @Post("login")
    async login(@Body() body: LoginDto): Promise<{ accessToken: string }> {
        return this.auth.login(body);
    }

    @Post("forgot-password")
    async forgotPassword(@Body() body: ForgotPasswordDto): Promise<{ ok: true }> {
        await this.auth.requestPasswordReset(body.email);
        return { ok: true };
    }

    @Post("reset-password")
    async resetPassword(@Body() body: ResetPasswordDto): Promise<{ ok: true }> {
        await this.auth.resetPassword(body.token, body.password);
        return { ok: true };
    }

    @Post("verify-email")
    async verifyEmail(@Body() body: VerifyEmailDto): Promise<{ ok: true }> {
        await this.auth.verifyEmail(body.token);
        return { ok: true };
    }
}
