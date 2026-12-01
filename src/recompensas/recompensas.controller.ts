import { RecompensaDto } from '../catalogo/respuestas.dto.js';
import { OperacionRegistradaDto } from '../fidelizacion/respuestas.dto.js';
import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UploadedFile, Req } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Protegido } from '../auth/auth.guards.js';
import { RecibirImagen } from '../catalogo/imagen-contenido.js';
import type { Archivo } from '../imagenes/foto.js';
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
  @RecibirImagen()
  @ApiCreatedResponse({ type: RecompensaDto })
  @Protegido(Rol.ADMINISTRADOR)
  crear(@Body() dto: CrearRecompensaDto, @UploadedFile() foto?: Archivo) {
    return this.service.crear(dto, foto);
  }

  @Patch(':id')
  @RecibirImagen()
  @ApiOkResponse({ type: RecompensaDto })
  @Protegido(Rol.ADMINISTRADOR)
  editar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EditarRecompensaDto, @UploadedFile() foto?: Archivo) {
    return this.service.editar(id, dto, foto);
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
