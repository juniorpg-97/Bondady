import { Global, Module } from '@nestjs/common';
import { RolesGuard, SesionGuard } from './auth.guards.js';
import { AuthService } from './auth.service.js';

@Global()
@Module({ providers: [AuthService, SesionGuard, RolesGuard], exports: [AuthService, SesionGuard, RolesGuard] })
export class SesionModule {}
