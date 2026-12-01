import { ProductoDto } from '../catalogo/respuestas.dto.js';
import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UploadedFile } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Protegido } from '../auth/auth.guards.js';
import { RecibirImagen } from '../catalogo/imagen-contenido.js';
import type { Archivo } from '../imagenes/foto.js';
import { EstadoDto } from '../catalogo/contenido.dto.js';
import { Rol } from '../generated/prisma/client.js';
import { CrearProductoDto, EditarProductoDto } from './productos.dto.js';
import { ProductosService } from './productos.service.js';

@ApiTags('Productos')
@Controller('productos')
export class ProductosController {
  constructor(private readonly service: ProductosService) {}

  @Get('publicos')
  @ApiOkResponse({ type: [ProductoDto] })
  publicos() {
    return this.service.publicos();
  }

  @Get()
  @ApiOkResponse({ type: [ProductoDto] })
  @Protegido(Rol.ADMINISTRADOR)
  listar() {
    return this.service.listar();
  }

  @Post()
  @RecibirImagen()
  @ApiCreatedResponse({ type: ProductoDto })
  @Protegido(Rol.ADMINISTRADOR)
  crear(@Body() dto: CrearProductoDto, @UploadedFile() foto?: Archivo) {
    return this.service.crear(dto, foto);
  }

  @Patch(':id')
  @RecibirImagen()
  @ApiOkResponse({ type: ProductoDto })
  @Protegido(Rol.ADMINISTRADOR)
  editar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EditarProductoDto, @UploadedFile() foto?: Archivo) {
    return this.service.editar(id, dto, foto);
  }

  @Patch(':id/estado')
  @ApiOkResponse({ type: ProductoDto })
  @Protegido(Rol.ADMINISTRADOR)
  estado(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EstadoDto) {
    return this.service.editar(id, dto);
  }

}
