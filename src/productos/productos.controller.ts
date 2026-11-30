import { ProductoDto } from '../catalogo/respuestas.dto.js';
import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Protegido } from '../auth/auth.guards.js';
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
  @ApiCreatedResponse({ type: ProductoDto })
  @Protegido(Rol.ADMINISTRADOR)
  crear(@Body() dto: CrearProductoDto) {
    return this.service.crear(dto);
  }

  @Patch(':id')
  @ApiOkResponse({ type: ProductoDto })
  @Protegido(Rol.ADMINISTRADOR)
  editar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EditarProductoDto) {
    return this.service.editar(id, dto);
  }

  @Patch(':id/estado')
  @ApiOkResponse({ type: ProductoDto })
  @Protegido(Rol.ADMINISTRADOR)
  estado(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EstadoDto) {
    return this.service.editar(id, dto);
  }

}
