import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { DAY_NAMES, toMinutes } from '../employees/employees.service';
import { UpdateStatusDto } from './dto/update-status.dto';

@Injectable()
export class AppointmentsService {
  constructor(private prisma: PrismaService) {}

  async create(establishmentId: string, clientId: string, dto: CreateAppointmentDto) {
    const [service, employee] = await Promise.all([
      this.prisma.service.findUnique({ where: { id: dto.serviceId } }),
      this.prisma.employee.findUnique({ where: { id: dto.employeeId }, include: { schedules: true } }),
    ]);
    if (!service || service.establishmentId !== establishmentId || !service.active) {
      throw new NotFoundException('Serviço não encontrado');
    }
    if (!employee || employee.establishmentId !== establishmentId || !employee.active) {
      throw new NotFoundException('Profissional não encontrado');
    }

    const startTime = new Date(dto.startTime);
    const endTime = new Date(startTime.getTime() + service.durationMinutes * 60000);
    if (startTime <= new Date()) throw new BadRequestException('Escolha um horário futuro.');

    // O atendimento precisa caber inteiro no expediente do profissional naquele dia.
    const schedule = employee.schedules.find((s) => s.dayOfWeek === DAY_NAMES[startTime.getDay()]);
    const startMin = startTime.getHours() * 60 + startTime.getMinutes();
    const sameDay = endTime.getDate() === startTime.getDate();
    if (
      !schedule ||
      !sameDay ||
      startMin < toMinutes(schedule.startTime) ||
      startMin + service.durationMinutes > toMinutes(schedule.endTime)
    ) {
      throw new BadRequestException('O profissional não atende nesse horário.');
    }

    const conflict = await this.prisma.appointment.findFirst({
      where: {
        employeeId: dto.employeeId,
        status: { notIn: ['CANCELLED'] },
        OR: [{ startTime: { lt: endTime }, endTime: { gt: startTime } }],
      },
    });
    if (conflict) throw new BadRequestException('Horário indisponível');

    return this.prisma.appointment.create({
      data: {
        establishmentId,
        clientId,
        employeeId: dto.employeeId,
        serviceId: dto.serviceId,
        startTime,
        endTime,
        notes: dto.notes,
      },
      include: {
        client: { select: { id: true, name: true, email: true, phone: true } },
        employee: { select: { id: true, name: true } },
        service: true,
      },
    });
  }

  async findByEstablishment(
    establishmentId: string,
    filters: { date?: string; from?: string; to?: string; status?: string },
  ) {
    const where: any = { establishmentId };
    if (filters.status) where.status = filters.status;

    // "date" busca um dia; "from"/"to" buscam um intervalo de dias (ambos inclusivos).
    const from = filters.date ?? filters.from;
    const to = filters.date ?? filters.to ?? filters.from;
    if (from && to) {
      for (const d of [from, to]) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) {
          throw new BadRequestException('Data inválida. Use o formato AAAA-MM-DD.');
        }
      }
      const end = new Date(`${to}T00:00:00`);
      end.setDate(end.getDate() + 1);
      where.startTime = { gte: new Date(`${from}T00:00:00`), lt: end };
    }
    return this.prisma.appointment.findMany({
      where,
      include: {
        client: { select: { id: true, name: true, email: true, phone: true } },
        employee: { select: { id: true, name: true } },
        service: true,
      },
      orderBy: { startTime: 'asc' },
    });
  }

  async findByClient(clientId: string) {
    return this.prisma.appointment.findMany({
      where: { clientId },
      include: {
        employee: { select: { id: true, name: true } },
        service: true,
        establishment: { select: { id: true, name: true, address: true } },
      },
      orderBy: { startTime: 'desc' },
    });
  }

  async updateStatus(id: string, dto: UpdateStatusDto) {
    const appointment = await this.prisma.appointment.findUnique({ where: { id } });
    if (!appointment) throw new NotFoundException('Agendamento não encontrado');
    return this.prisma.appointment.update({ where: { id }, data: { status: dto.status } });
  }

  async getStats(establishmentId: string) {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const DAILY_DAYS = 30;
    const startOfDaily = new Date(startOfToday);
    startOfDaily.setDate(startOfDaily.getDate() - (DAILY_DAYS - 1));

    const [total, thisMonthAppts, lastMonthAppts, dailyAppts, byService, byEmployee, services, employees] =
      await Promise.all([
        this.prisma.appointment.count({ where: { establishmentId } }),
        this.prisma.appointment.findMany({
          where: { establishmentId, startTime: { gte: startOfMonth } },
          select: { status: true, service: { select: { price: true } } },
        }),
        this.prisma.appointment.findMany({
          where: { establishmentId, startTime: { gte: startOfLastMonth, lt: startOfMonth } },
          select: { status: true, service: { select: { price: true } } },
        }),
        this.prisma.appointment.findMany({
          where: { establishmentId, startTime: { gte: startOfDaily } },
          select: { startTime: true, status: true },
        }),
        this.prisma.appointment.groupBy({
          by: ['serviceId'],
          where: { establishmentId, status: 'COMPLETED' },
          _count: true,
          orderBy: { _count: { serviceId: 'desc' } },
          take: 5,
        }),
        this.prisma.appointment.groupBy({
          by: ['employeeId'],
          where: { establishmentId, status: 'COMPLETED' },
          _count: true,
          orderBy: { _count: { employeeId: 'desc' } },
          take: 5,
        }),
        this.prisma.service.findMany({ where: { establishmentId }, select: { id: true, name: true } }),
        this.prisma.employee.findMany({ where: { establishmentId }, select: { id: true, name: true } }),
      ]);

    const serviceNames = new Map(services.map((sv) => [sv.id, sv.name]));
    const employeeNames = new Map(employees.map((e) => [e.id, e.name]));

    const summarize = (appts: { status: string; service: { price: unknown } }[]) => {
      const completed = appts.filter((a) => a.status === 'COMPLETED');
      return {
        count: appts.length,
        completed: completed.length,
        cancelled: appts.filter((a) => a.status === 'CANCELLED').length,
        noShow: appts.filter((a) => a.status === 'NO_SHOW').length,
        revenue: completed.reduce((sum, a) => sum + Number(a.service.price), 0),
      };
    };
    const thisMonth = summarize(thisMonthAppts);
    const lastMonth = summarize(lastMonthAppts);

    // Série diária (horário local do servidor), incluindo dias sem agendamento.
    const dayKey = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const daily = new Map<string, { date: string; total: number; cancelled: number }>();
    for (let i = 0; i < DAILY_DAYS; i++) {
      const d = new Date(startOfDaily);
      d.setDate(d.getDate() + i);
      daily.set(dayKey(d), { date: dayKey(d), total: 0, cancelled: 0 });
    }
    for (const a of dailyAppts) {
      const bucket = daily.get(dayKey(a.startTime));
      if (!bucket) continue; // agendamentos futuros ficam fora da série
      bucket.total++;
      if (a.status === 'CANCELLED') bucket.cancelled++;
    }

    return {
      total,
      thisMonth: thisMonth.count,
      lastMonth: lastMonth.count,
      cancelledThisMonth: thisMonth.cancelled,
      noShowThisMonth: thisMonth.noShow,
      completedThisMonth: thisMonth.completed,
      revenueThisMonth: thisMonth.revenue,
      revenueLastMonth: lastMonth.revenue,
      completedLastMonth: lastMonth.completed,
      daily: [...daily.values()],
      byService: byService.map((g) => ({
        serviceId: g.serviceId,
        serviceName: serviceNames.get(g.serviceId) ?? 'Serviço removido',
        count: g._count,
      })),
      byEmployee: byEmployee.map((g) => ({
        employeeId: g.employeeId,
        employeeName: employeeNames.get(g.employeeId) ?? 'Funcionário removido',
        count: g._count,
      })),
    };
  }
}
