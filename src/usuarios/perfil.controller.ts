import {
  Body, Controller, Delete, Get, Header, HttpCode, Param, ParseUUIDPipe,
  Post, Put, Req, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Protegido } from '../auth/auth.guards.js';
import type { SolicitudAutenticada } from '../auth/auth.guards.js';
import { Rol } from '../generated/prisma/client.js';
import { EditarPerfilDto, GuardarMascotaDto } from './perfil.dto.js';
import { limiteFoto } from '../imagenes/foto.js';
import type { Archivo } from '../imagenes/foto.js';
import { PerfilService } from './perfil.service.js';
const FotoInterceptor = FileInterceptor('foto', {
  limits: { fileSize: limiteFoto, files: 1, fields: 6, fieldSize: 1024 },
});

@ApiTags('Perfil')
@Controller('perfil')
@Protegido(Rol.CLIENTE)
export class PerfilController {
  constructor(private readonly servicio: PerfilService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  consultar(@Req() req: SolicitudAutenticada) {
    return this.servicio.consultar(req.user.id);
  }

  @Put()
  @Header('Cache-Control', 'no-store')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FotoInterceptor)
  editar(@Req() req: SolicitudAutenticada, @Body() dto: EditarPerfilDto, @UploadedFile() foto?: Archivo) {
    return this.servicio.editar(req.user.id, dto, foto);
  }

  @Get('mascotas')
  @Header('Cache-Control', 'no-store')
  listarMascotas(@Req() req: SolicitudAutenticada) {
    return this.servicio.listarMascotas(req.user.id);
  }

  @Post('mascotas')
  @Header('Cache-Control', 'no-store')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FotoInterceptor)
  crearMascota(@Req() req: SolicitudAutenticada, @Body() dto: GuardarMascotaDto, @UploadedFile() foto?: Archivo) {
    return this.servicio.guardarMascota(req.user.id, dto, foto);
  }

  @Put('mascotas/:id')
  @Header('Cache-Control', 'no-store')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FotoInterceptor)
  editarMascota(@Req() req: SolicitudAutenticada, @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: GuardarMascotaDto, @UploadedFile() foto?: Archivo) {
    return this.servicio.guardarMascota(req.user.id, dto, foto, id);
  }

  @Delete('mascotas/:id')
  @HttpCode(204)
  eliminarMascota(@Req() req: SolicitudAutenticada, @Param('id', ParseUUIDPipe) id: string) {
    return this.servicio.eliminarMascota(req.user.id, id);
  }
}
