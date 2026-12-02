import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { assertEstablishmentAccess, type AuthUser } from '../../common/establishment-access';

/** Campos que qualquer pessoa pode ver: o necessário para escolher o profissional e o horário. */
const PUBLIC_EMPLOYEE_SELECT = {
  id: true,
  name: true,
  schedules: { select: { dayOfWeek: true, startTime: true, endTime: true } },
} as const;

@Injectable()
export class EmployeesService {
  constructor(private prisma: PrismaService) {}

  async create(establishmentId: string, dto: CreateEmployeeDto, user: AuthUser) {
    await assertEstablishmentAccess(this.prisma, establishmentId, user);
    const { schedules, ...employeeData } = dto;
    return this.prisma.employee.create({
      data: {
        ...employeeData,
        establishmentId,
        schedules: schedules
          ? { create: schedules }
          : undefined,
      },
      include: { schedules: true },
    });
  }

  /** Lista pública: sem e-mail, telefone nem conta vinculada. */
  async findByEstablishment(establishmentId: string) {
    return this.prisma.employee.findMany({
      where: { establishmentId, active: true },
      select: PUBLIC_EMPLOYEE_SELECT,
      orderBy: { name: 'asc' },
    });
  }

  /** Lista de gestão, com dados de contato: só para quem administra o estabelecimento. */
  async findAllForManagement(establishmentId: string, user: AuthUser) {
    await assertEstablishmentAccess(this.prisma, establishmentId, user, { allowEmployee: true });
    return this.prisma.employee.findMany({
      where: { establishmentId, active: true },
      include: { schedules: true },
      orderBy: { name: 'asc' },
    });
  }

  /** Detalhe público de um funcionário do estabelecimento. */
  async findPublic(establishmentId: string, id: string) {
    const employee = await this.prisma.employee.findFirst({
      where: { id, establishmentId, active: true },
      select: PUBLIC_EMPLOYEE_SELECT,
    });
    if (!employee) throw new NotFoundException('Funcionário não encontrado');
    return employee;
  }

  async findOne(id: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
      include: { schedules: true },
    });
    if (!employee) throw new NotFoundException('Funcionário não encontrado');
    return employee;
  }

  async update(establishmentId: string, id: string, dto: Partial<CreateEmployeeDto>, user: AuthUser) {
    await assertEstablishmentAccess(this.prisma, establishmentId, user);
    const employee = await this.findOne(id);
    if (employee.establishmentId !== establishmentId) throw new NotFoundException('Funcionário não encontrado');
    const { schedules, ...rest } = dto;
    return this.prisma.employee.update({
      where: { id },
      data: rest,
      include: { schedules: true },
    });
  }

  async getAvailableSlots(employeeId: string, serviceId: string, date: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) {
      throw new BadRequestException('Data inválida. Use o formato AAAA-MM-DD.');
    }

    const employee = await this.findOne(employeeId);
    if (!employee.active) return [];
    const service = await this.prisma.service.findUnique({ where: { id: serviceId } });
    if (!service) throw new NotFoundException('Serviço não encontrado');

    // Meia-noite no horário local. new Date('AAAA-MM-DD') seria meia-noite UTC,
    // que no Brasil cai no dia anterior e trocaria o dia da semana.
    const dayStart = new Date(`${date}T00:00:00`);
    const nextDay = new Date(dayStart);
    nextDay.setDate(nextDay.getDate() + 1);

    const schedule = employee.schedules.find((s) => s.dayOfWeek === DAY_NAMES[dayStart.getDay()]);
    if (!schedule) return [];

    const existingAppointments = await this.prisma.appointment.findMany({
      where: {
        employeeId,
        startTime: { lt: nextDay },
        endTime: { gt: dayStart },
        status: { notIn: ['CANCELLED'] },
      },
      orderBy: { startTime: 'asc' },
    });

    const now = new Date();
    const slots: string[] = [];
    const startMinutes = toMinutes(schedule.startTime);
    const endMinutes = toMinutes(schedule.endTime);

    // Grade fixa a partir do início do expediente: um serviço de 2h pode começar às 9h, e não só às 8h, 10h...
    for (let m = startMinutes; m + service.durationMinutes <= endMinutes; m += SLOT_STEP_MINUTES) {
      const slotStart = new Date(dayStart);
      slotStart.setMinutes(m);
      if (slotStart <= now) continue;
      const slotEnd = new Date(slotStart.getTime() + service.durationMinutes * 60000);

      const conflict = existingAppointments.some(
        (a) => slotStart < a.endTime && slotEnd > a.startTime,
      );
      if (!conflict) slots.push(slotStart.toISOString());
    }

    return slots;
  }
}

export const DAY_NAMES = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'] as const;

/** Intervalo entre os horários oferecidos, contado a partir do início do expediente. */
export const SLOT_STEP_MINUTES = 30;

/** "08:30" -> 510 */
export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}
