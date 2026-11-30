import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { UsuariosModule } from '../usuarios/usuarios.module.js';
import { AuthController } from './auth.controller.js';
import { LocalGuard, LocalStrategy } from './auth.guards.js';

@Module({
  imports: [UsuariosModule, PassportModule.register({ session: false })],
  controllers: [AuthController],
  providers: [LocalStrategy, LocalGuard],
})
export class AuthModule {}
