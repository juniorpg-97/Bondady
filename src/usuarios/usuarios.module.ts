import { Module } from '@nestjs/common';
import { UsuariosController } from './usuarios.controller.js';
import { UsuariosService } from './usuarios.service.js';
import { PerfilController } from './perfil.controller.js';
import { PerfilService } from './perfil.service.js';

@Module({ controllers: [UsuariosController, PerfilController], providers: [UsuariosService, PerfilService], exports: [UsuariosService] })
export class UsuariosModule {}
