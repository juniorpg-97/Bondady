import { UsuarioPublicoDto } from './usuario-publico.dto.js';
import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Protegido } from '../auth/auth.guards.js';
import { Rol } from '../generated/prisma/client.js';
import { CrearUsuarioDto, EditarPersonalDto, EstadoPersonalDto } from './usuarios.dto.js';
import { UsuariosService } from './usuarios.service.js';

@ApiTags('Usuarios')
@Protegido(Rol.ADMINISTRADOR)
@Controller('usuarios/personal')
export class UsuariosController {
  constructor(private readonly usuarios: UsuariosService) {}

  @Post()
  @ApiCreatedResponse({ type: UsuarioPublicoDto })
  crear(@Body() dto: CrearUsuarioDto) {
    return this.usuarios.crear(dto, Rol.PERSONAL);
  }

  @Get()
  @ApiOkResponse({ type: [UsuarioPublicoDto] })
  listar() {
    return this.usuarios.listarPersonal();
  }

  @Patch(':id')
  @ApiOkResponse({ type: UsuarioPublicoDto })
  editar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EditarPersonalDto) {
    return this.usuarios.editarPersonal(id, dto);
  }

  @Patch(':id/estado')
  @ApiOkResponse({ type: UsuarioPublicoDto })
  estado(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EstadoPersonalDto) {
    return this.usuarios.editarPersonal(id, dto);
  }
}
