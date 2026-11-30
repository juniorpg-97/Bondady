import { Module } from '@nestjs/common';
import { FidelizacionService } from './fidelizacion.service.js';

@Module({ providers: [FidelizacionService], exports: [FidelizacionService] })
export class FidelizacionModule {}
