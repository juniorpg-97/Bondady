import {
  CanActivate, ExecutionContext, ForbiddenException, Injectable,
  SetMetadata, UnauthorizedException, ValidationPipe, applyDecorators, UseGuards,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard, PassportStrategy } from '@nestjs/passport';
import { ApiBearerAuth, ApiForbiddenResponse, ApiUnauthorizedResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { Strategy } from 'passport-local';
import { Rol } from '../generated/prisma/client.js';
import { CredencialesDto } from '../usuarios/usuarios.dto.js';
import { AuthService } from './auth.service.js';
import type { Perfil } from './auth.service.js';

export type SolicitudAutenticada = Request & { user: Perfil };

export const validationOptions = {
  transform: true, whitelist: true, forbidNonWhitelisted: true,
  validationError: { target: false, value: false },
};

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  private readonly pipe = new ValidationPipe(validationOptions);

  constructor(private readonly auth: AuthService) {
    super({ usernameField: 'email', passReqToCallback: true });
  }

  async validate(req: Request) {
    const dto: CredencialesDto = await this.pipe.transform(
      req.body, { type: 'body', metatype: CredencialesDto },
    );
    return this.auth.autenticar(dto);
  }
}

@Injectable()
export class LocalGuard extends AuthGuard('local') {}

@Injectable()
export class SesionGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<SolicitudAutenticada>();
    const token = /^Bearer ([^\s]+)$/i.exec(req.headers.authorization ?? '')?.[1];
    if (!token) throw new UnauthorizedException('Se requiere JWT Bearer');
    req.user = await this.auth.verificar(token);
    return true;
  }
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const roles = this.reflector.getAllAndOverride<Rol[]>('roles', [context.getHandler(), context.getClass()]);
    if (roles?.length && !roles.includes(context.switchToHttp().getRequest<SolicitudAutenticada>().user.rol)) {
      throw new ForbiddenException('Rol sin permisos');
    }
    return true;
  }
}

export function Protegido(...roles: Rol[]) {
  return applyDecorators(
    SetMetadata('roles', roles),
    UseGuards(SesionGuard, RolesGuard),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: 'Sesión ausente o inválida' }),
    ...(roles.length ? [ApiForbiddenResponse({ description: 'Rol sin permisos' })] : []),
  );
}
