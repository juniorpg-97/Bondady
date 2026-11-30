import { RecompensaDto } from '../catalogo/respuestas.dto.js';
import { OperacionRegistradaDto } from '../fidelizacion/respuestas.dto.js';
import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Req } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Protegido } from '../auth/auth.guards.js';
import { EstadoDto } from '../catalogo/contenido.dto.js';
import { Rol } from '../generated/prisma/client.js';
import type { SolicitudAutenticada } from '../auth/auth.guards.js';
import { CanjeDto } from '../fidelizacion/fidelizacion.dto.js';
import { FidelizacionService } from '../fidelizacion/fidelizacion.service.js';
import { CrearRecompensaDto, EditarRecompensaDto } from './recompensas.dto.js';
import { RecompensasService } from './recompensas.service.js';

@ApiTags('Recompensas')
@Controller('recompensas')
export class RecompensasController {
  constructor(private readonly service: RecompensasService, private readonly fidelizacion: FidelizacionService) {}

  @Get()
  @ApiOkResponse({ type: [RecompensaDto] })
  @Protegido(Rol.ADMINISTRADOR)
  listar() {
    return this.service.listar();
  }

  @Post()
  @ApiCreatedResponse({ type: RecompensaDto })
  @Protegido(Rol.ADMINISTRADOR)
  crear(@Body() dto: CrearRecompensaDto) {
    return this.service.crear(dto);
  }

  @Patch(':id')
  @ApiOkResponse({ type: RecompensaDto })
  @Protegido(Rol.ADMINISTRADOR)
  editar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EditarRecompensaDto) {
    return this.service.editar(id, dto);
  }

  @Patch(':id/estado')
  @ApiOkResponse({ type: RecompensaDto })
  @Protegido(Rol.ADMINISTRADOR)
  estado(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EstadoDto) {
    return this.service.editar(id, dto);
  }

  @Post(':id/canjes')
  @ApiCreatedResponse({ type: OperacionRegistradaDto })
  @Protegido(Rol.PERSONAL, Rol.ADMINISTRADOR)
  canjear(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CanjeDto, @Req() req: SolicitudAutenticada) {
    return this.fidelizacion.canjear(id, dto, req.user.id);
  }
}
