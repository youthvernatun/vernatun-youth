import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { PrismaService } from "../../prisma/prisma.service";

type JwtPayload = Readonly<{
    sub: string;
    email: string;
    role: string;
}>;

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(
        private readonly config: ConfigService,
        private readonly prisma: PrismaService,
    ) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: config.getOrThrow<string>("JWT_SECRET"),
        });
    }

    async validate(payload: JwtPayload): Promise<{ sub: string; email: string; role: string }> {
        const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
        if (user === null) {
            throw new UnauthorizedException();
        }
        return { sub: user.id, email: user.email, role: user.role };
    }
}
