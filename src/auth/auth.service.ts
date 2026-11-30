import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.module.js';
import { usuarioPublico } from '../usuarios/usuarios.service.js';
import { CredencialesDto } from '../usuarios/usuarios.dto.js';

export type Perfil = Prisma.UsuarioGetPayload<{ select: typeof usuarioPublico }>;

@Injectable()
export class AuthService {
  constructor(private readonly db: PrismaService, private readonly config: ConfigService) {}

  async autenticar(dto: CredencialesDto): Promise<Perfil> {
    const usuario = await this.db.usuario.findUnique({
      where: { email: dto.email }, select: { ...usuarioPublico, passwordHash: true },
    });
    // Fixed bcrypt hash used only to keep the missing-account path comparable.
    const valido = await bcrypt.compare(dto.password, usuario?.passwordHash ?? '$2b$12$C6UzMDM.H6dfI/f/IKcEe.5YDxLEqG/6g4N0SZFhJqFF5Z3Yv4pQO');
    if (!usuario?.activo || !valido) throw new UnauthorizedException('Credenciales inválidas');
    const { id, nombre, email, rol, activo, creadoEn } = usuario;
    return { id, nombre, email, rol, activo, creadoEn };
  }

  iniciarSesion(usuario: Perfil) {
    const token = jwt.sign({}, this.secret, {
      algorithm: 'HS256', subject: usuario.id, issuer: 'bondady', expiresIn: '8h',
    });
    return { token, usuario };
  }

  async verificar(token: string): Promise<Perfil> {
    let id: string;
    try {
      const claims = jwt.verify(token, this.secret, { algorithms: ['HS256'], issuer: 'bondady' });
      if (typeof claims === 'string' || typeof claims.sub !== 'string' ||
          !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(claims.sub)) {
        throw new Error('Invalid subject');
      }
      id = claims.sub;
    } catch {
      throw new UnauthorizedException('Sesión inválida');
    }
    const usuario = await this.db.usuario.findUnique({ where: { id }, select: usuarioPublico });
    if (!usuario?.activo) throw new UnauthorizedException('Sesión inválida');
    return usuario;
  }

  private get secret() {
    return this.config.getOrThrow<string>('JWT_SECRET');
  }
}
