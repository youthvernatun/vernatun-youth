import { Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as nodemailer from "nodemailer";

@Injectable()
export class MailService {
    private readonly logger = new Logger(MailService.name);

    constructor(private readonly config: ConfigService) {}

    /**
     * @returns `true` if a message was handed to SMTP, `false` if SMTP is not configured (link logged only).
     */
    async sendPasswordReset(to: string, resetUrl: string): Promise<boolean> {
        const subject = "Reset your Vernatun Youth password";
        const text = `You asked to reset your password.\n\nOpen this link (valid for 1 hour):\n${resetUrl}\n\nIf you did not request this, ignore this email.`;
        const html = `<p>You asked to reset your password.</p><p><a href="${resetUrl}">Reset password</a></p><p>This link is valid for <strong>1 hour</strong>.</p><p>If you did not request this, you can ignore this email.</p>`;
        return this.sendMailWithOptionalSmtp({
            to,
            subject,
            text,
            html,
            devLogLabel: "PASSWORD RESET",
            devLinkLabel: "Reset link (open in browser within 1 hour):",
            devUrl: resetUrl,
            smtpErrorContext: "password reset",
        });
    }

    /**
     * @returns `true` if a message was handed to SMTP, `false` if SMTP is not configured (link logged only).
     */
    async sendEmailVerification(to: string, verificationUrl: string): Promise<boolean> {
        const subject = "Verify your Vernatun Youth email";
        const text = `Welcome to Vernatun Youth.\n\nVerify your email by opening this link:\n${verificationUrl}\n\nIf you did not create this account, you can ignore this email.`;
        const html = `<p>Welcome to Vernatun Youth.</p><p><a href="${verificationUrl}">Verify email</a></p><p>If you did not create this account, you can ignore this email.</p>`;
        return this.sendMailWithOptionalSmtp({
            to,
            subject,
            text,
            html,
            devLogLabel: "EMAIL VERIFICATION",
            devLinkLabel: "Verification link:",
            devUrl: verificationUrl,
            smtpErrorContext: "email verification",
        });
    }

    private async sendMailWithOptionalSmtp(params: {
        to: string;
        subject: string;
        text: string;
        html: string;
        devLogLabel: string;
        devLinkLabel: string;
        devUrl: string;
        smtpErrorContext: string;
    }): Promise<boolean> {
        const host = this.config.get<string>("SMTP_HOST")?.trim() ?? "";
        if (host.length === 0) {
            this.logger.warn(
                [
                    "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
                    `${params.devLogLabel}: SMTP_HOST is not set — no email was sent.`,
                    `Recipient would be: ${params.to}`,
                    params.devLinkLabel,
                    params.devUrl,
                    "Configure SMTP_* and MAIL_FROM in .env to send real email.",
                    "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
                ].join("\n"),
            );
            return false;
        }
        const port = Number(this.config.get<string>("SMTP_PORT") ?? "587");
        const secure = this.config.get<string>("SMTP_SECURE") === "true";
        const user = this.config.get<string>("SMTP_USER")?.trim() ?? "";
        const pass = this.config.get<string>("SMTP_PASS") ?? "";
        const from = this.config.get<string>("MAIL_FROM")?.trim() || user || "noreply@localhost";

        const transporter = nodemailer.createTransport({
            host,
            port,
            secure,
            auth:
                user.length > 0 && pass.length > 0
                    ? {
                          user,
                          pass,
                      }
                    : undefined,
        });

        try {
            const info = await transporter.sendMail({
                from,
                to: params.to,
                subject: params.subject,
                text: params.text,
                html: params.html,
            });
            this.logger.log(
                `${params.smtpErrorContext} mail queued/sent to ${params.to} (${String(info.messageId)})`,
            );
        } catch (err: unknown) {
            const detail = err instanceof Error ? err.message : String(err);
            this.logger.error(
                `SMTP failed for ${params.smtpErrorContext} to ${params.to}: ${detail}`,
                err instanceof Error ? err.stack : undefined,
            );
            throw new ServiceUnavailableException(
                "Could not send email. Check SMTP settings in .env and the API logs.",
            );
        }
        return true;
    }
}
