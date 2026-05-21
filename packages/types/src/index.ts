/** Shared API response shapes used by web (optional; Prisma enums live in @vernatun/database). */

export type JwtPayload = Readonly<{
    sub: string;
    email: string;
    role: string;
}>;
