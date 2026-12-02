import { Body, Controller, Delete, Get, Param, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { ServicesService } from './services.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('services')
@Controller('establishments/:establishmentId/services')
export class ServicesController {
  constructor(private service: ServicesService) {}

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Criar serviço no estabelecimento' })
  create(@Param('establishmentId') estId: string, @Body() dto: CreateServiceDto, @CurrentUser() user: any) {
    return this.service.create(estId, dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'Listar serviços do estabelecimento' })
  findAll(@Param('establishmentId') estId: string) {
    return this.service.findByEstablishment(estId);
  }

  // Precisa vir antes de ':id', senão "all" seria lido como um ID.
  @Get('all')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.EMPLOYEE)
  @ApiOperation({ summary: 'Listar todos os serviços, inclusive inativos (gestão)' })
  findAllForManagement(@Param('establishmentId') estId: string, @CurrentUser() user: any) {
    return this.service.findAllForManagement(estId, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalhes de um serviço' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Put(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Atualizar serviço' })
  update(
    @Param('establishmentId') estId: string,
    @Param('id') id: string,
    @Body() dto: CreateServiceDto,
    @CurrentUser() user: any,
  ) {
    return this.service.update(estId, id, dto, user);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Atualizar parte de um serviço (ex.: ativar/desativar)' })
  patch(
    @Param('establishmentId') estId: string,
    @Param('id') id: string,
    @Body() dto: UpdateServiceDto,
    @CurrentUser() user: any,
  ) {
    return this.service.update(estId, id, dto, user);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Desativar serviço' })
  remove(@Param('establishmentId') estId: string, @Param('id') id: string, @CurrentUser() user: any) {
    return this.service.remove(estId, id, user);
  }
}
