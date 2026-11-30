import { HistorialDto, OperacionRegistradaDto } from '../fidelizacion/respuestas.dto.js';
import { TarjetaDto } from './tarjeta-publica.dto.js';
import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Req } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Protegido } from '../auth/auth.guards.js';
import type { SolicitudAutenticada } from '../auth/auth.guards.js';
import { AcreditacionDto, PaginacionDto } from '../fidelizacion/fidelizacion.dto.js';
import { FidelizacionService } from '../fidelizacion/fidelizacion.service.js';
import { Rol } from '../generated/prisma/client.js';
import { CodigoTarjetaDto } from './tarjetas.dto.js';
import { TarjetasService } from './tarjetas.service.js';

@ApiTags('Tarjetas')
@Controller('tarjetas')
export class TarjetasController {
  constructor(private readonly tarjetas: TarjetasService, private readonly fidelizacion: FidelizacionService) {}

  @Get('mi-tarjeta')
  @ApiOkResponse({ type: TarjetaDto })
  @Protegido(Rol.CLIENTE)
  miTarjeta(@Req() req: SolicitudAutenticada) {
    return this.tarjetas.consultar({ usuarioId: req.user.id });
  }

  @Get('mi-tarjeta/movimientos')
  @ApiOkResponse({ type: HistorialDto })
  @Protegido(Rol.CLIENTE)
  movimientos(@Req() req: SolicitudAutenticada, @Query() dto: PaginacionDto) {
    return this.tarjetas.movimientos(req.user.id, dto);
  }

  @Get('codigo/:codigo')
  @ApiOkResponse({ type: TarjetaDto })
  @Protegido(Rol.PERSONAL, Rol.ADMINISTRADOR)
  escanear(@Param() { codigo }: CodigoTarjetaDto) {
    return this.tarjetas.consultar({ codigo });
  }

  @Post(':id/movimientos')
  @ApiCreatedResponse({ type: OperacionRegistradaDto })
  @Protegido(Rol.PERSONAL, Rol.ADMINISTRADOR)
  acreditar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AcreditacionDto, @Req() req: SolicitudAutenticada) {
    return this.fidelizacion.acreditar(id, dto, req.user.id);
  }
}
