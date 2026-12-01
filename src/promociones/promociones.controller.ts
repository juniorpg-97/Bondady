import { PromocionDto } from '../catalogo/respuestas.dto.js';
import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UploadedFile } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Protegido } from '../auth/auth.guards.js';
import { RecibirImagen } from '../catalogo/imagen-contenido.js';
import type { Archivo } from '../imagenes/foto.js';
import { EstadoDto } from '../catalogo/contenido.dto.js';
import { Rol } from '../generated/prisma/client.js';
import { CrearPromocionDto, EditarPromocionDto } from './promociones.dto.js';
import { PromocionesService } from './promociones.service.js';

@ApiTags('Promociones')
@Controller('promociones')
export class PromocionesController {
  constructor(private readonly service: PromocionesService) {}

  @Get('publicas')
  @ApiOkResponse({ type: [PromocionDto] })
  publicos() {
    return this.service.publicas();
  }

  @Get()
  @ApiOkResponse({ type: [PromocionDto] })
  @Protegido(Rol.ADMINISTRADOR)
  listar() {
    return this.service.listar();
  }

  @Post()
  @RecibirImagen()
  @ApiCreatedResponse({ type: PromocionDto })
  @Protegido(Rol.ADMINISTRADOR)
  crear(@Body() dto: CrearPromocionDto, @UploadedFile() foto?: Archivo) {
    return this.service.crear(dto, foto);
  }

  @Patch(':id')
  @RecibirImagen()
  @ApiOkResponse({ type: PromocionDto })
  @Protegido(Rol.ADMINISTRADOR)
  editar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EditarPromocionDto, @UploadedFile() foto?: Archivo) {
    return this.service.editar(id, dto, foto);
  }

  @Patch(':id/estado')
  @ApiOkResponse({ type: PromocionDto })
  @Protegido(Rol.ADMINISTRADOR)
  estado(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EstadoDto) {
    return this.service.editar(id, dto);
  }

}
