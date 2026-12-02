import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { assertEstablishmentAccess, type AuthUser } from '../../common/establishment-access';

@Injectable()
export class ServicesService {
  constructor(private prisma: PrismaService) {}

  async create(establishmentId: string, dto: CreateServiceDto, user: AuthUser) {
    await assertEstablishmentAccess(this.prisma, establishmentId, user);
    return this.prisma.service.create({
      data: { ...dto, establishmentId },
    });
  }

  async findByEstablishment(establishmentId: string) {
    return this.prisma.service.findMany({
      where: { establishmentId, active: true },
    });
  }

  /** Lista de gestão (inclui inativos): só para quem administra o estabelecimento. */
  async findAllForManagement(establishmentId: string, user: AuthUser) {
    await assertEstablishmentAccess(this.prisma, establishmentId, user);
    return this.prisma.service.findMany({
      where: { establishmentId },
      orderBy: [{ active: 'desc' }, { name: 'asc' }],
    });
  }

  async findOne(id: string) {
    const service = await this.prisma.service.findUnique({ where: { id } });
    if (!service) throw new NotFoundException('Serviço não encontrado');
    return service;
  }

  /** Confere o acesso ao estabelecimento e que o serviço pertence a ele. */
  private async findOwned(establishmentId: string, id: string, user: AuthUser) {
    await assertEstablishmentAccess(this.prisma, establishmentId, user);
    const service = await this.findOne(id);
    if (service.establishmentId !== establishmentId) throw new NotFoundException('Serviço não encontrado');
    return service;
  }

  async update(establishmentId: string, id: string, dto: UpdateServiceDto, user: AuthUser) {
    await this.findOwned(establishmentId, id, user);
    return this.prisma.service.update({ where: { id }, data: dto });
  }

  async remove(establishmentId: string, id: string, user: AuthUser) {
    await this.findOwned(establishmentId, id, user);
    return this.prisma.service.update({ where: { id }, data: { active: false } });
  }
}
