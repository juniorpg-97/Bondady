import { SesionDto, UsuarioPublicoDto } from '../usuarios/usuario-publico.dto.js';
import { Body, Controller, Get, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { Rol } from '../generated/prisma/client.js';
import { RegistroClienteDto, CredencialesDto } from '../usuarios/usuarios.dto.js';
import { UsuariosService } from '../usuarios/usuarios.service.js';
import { LocalGuard, Protegido } from './auth.guards.js';
import type { SolicitudAutenticada } from './auth.guards.js';
import { AuthService } from './auth.service.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService, private readonly usuarios: UsuariosService) {}

  @Post('registro-cliente')
  @ApiCreatedResponse({ type: UsuarioPublicoDto })
  registrar(@Body() dto: RegistroClienteDto) {
    return this.usuarios.crear(dto, Rol.CLIENTE);
  }

  @Post('login')
  @ApiOkResponse({ type: SesionDto })
  @HttpCode(200)
  @ApiBody({ type: CredencialesDto })
  @ApiUnauthorizedResponse({ description: 'Credenciales inválidas' })
  @UseGuards(LocalGuard)
  iniciar(@Req() req: SolicitudAutenticada) {
    return this.auth.iniciarSesion(req.user);
  }

  @Get('me')
  @ApiOkResponse({ type: UsuarioPublicoDto })
  @Protegido()
  perfil(@Req() req: SolicitudAutenticada) {
    return req.user;
  }
}
