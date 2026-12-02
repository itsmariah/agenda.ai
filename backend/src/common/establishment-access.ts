import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface AuthUser {
  id: string;
  role: Role;
}

/**
 * Garante que o usuário pode gerenciar o estabelecimento:
 * - ADMIN: só se for o dono;
 * - EMPLOYEE: só com `allowEmployee` e se estiver vinculado a ele (Employee.userId).
 *
 * O RolesGuard só confere o tipo de conta; sem esta checagem, qualquer dono de
 * negócio acessaria os dados de outro estabelecimento sabendo o ID.
 */
export async function assertEstablishmentAccess(
  prisma: PrismaService,
  establishmentId: string,
  user: AuthUser,
  { allowEmployee = false }: { allowEmployee?: boolean } = {},
): Promise<void> {
  const est = await prisma.establishment.findUnique({
    where: { id: establishmentId },
    select: { ownerId: true },
  });
  if (!est) throw new NotFoundException('Estabelecimento não encontrado');

  if (user.role === Role.ADMIN && est.ownerId === user.id) return;

  if (allowEmployee && user.role === Role.EMPLOYEE) {
    const link = await prisma.employee.findFirst({
      where: { establishmentId, userId: user.id, active: true },
      select: { id: true },
    });
    if (link) return;
  }

  throw new ForbiddenException('Você não tem acesso a este estabelecimento.');
}
