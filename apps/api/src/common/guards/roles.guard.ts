import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY } from "../decorators/roles.decorator";

type RequestUser = Readonly<{ sub: string; role: string }>;

@Injectable()
export class RolesGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (requiredRoles === undefined || requiredRoles.length === 0) {
            return true;
        }
        const request = context.switchToHttp().getRequest<{ user?: RequestUser }>();
        const user = request.user;
        if (user === undefined) {
            return false;
        }
        return requiredRoles.includes(user.role);
    }
}
