import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { DAY_NAMES, SLOT_STEP_MINUTES, toMinutes } from '../employees/employees.service';
import { assertEstablishmentAccess, type AuthUser } from '../../common/establishment-access';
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
    // Mesma grade oferecida em getAvailableSlots (de 30 em 30 min a partir do início do expediente).
    if (startTime.getSeconds() !== 0 || (startMin - toMinutes(schedule.startTime)) % SLOT_STEP_MINUTES !== 0) {
      throw new BadRequestException('Escolha um dos horários disponíveis.');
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
    user: AuthUser,
  ) {
    await assertEstablishmentAccess(this.prisma, establishmentId, user, { allowEmployee: true });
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

  async updateStatus(id: string, dto: UpdateStatusDto, user: AuthUser) {
    const appointment = await this.prisma.appointment.findUnique({ where: { id } });
    if (!appointment) throw new NotFoundException('Agendamento não encontrado');
    await assertEstablishmentAccess(this.prisma, appointment.establishmentId, user, { allowEmployee: true });
    return this.prisma.appointment.update({ where: { id }, data: { status: dto.status } });
  }

  /** Sem checagem de acesso: também é usado internamente pelos Insights. Use getStatsFor na API. */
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

  async getStatsFor(establishmentId: string, user: AuthUser) {
    await assertEstablishmentAccess(this.prisma, establishmentId, user);
    return this.getStats(establishmentId);
  }

  /** Clientes que já agendaram no estabelecimento, com totais de visitas e gastos. */
  async getClients(establishmentId: string, user: AuthUser) {
    await assertEstablishmentAccess(this.prisma, establishmentId, user);

    const appts = await this.prisma.appointment.findMany({
      where: { establishmentId },
      select: {
        startTime: true,
        status: true,
        service: { select: { price: true } },
        client: { select: { id: true, name: true, email: true, phone: true, avatarUrl: true } },
      },
      orderBy: { startTime: 'asc' },
    });

    const now = new Date();
    const clients = new Map<
      string,
      {
        id: string;
        name: string;
        email: string;
        phone: string | null;
        avatarUrl: string | null;
        totalAppointments: number;
        completed: number;
        cancelled: number;
        noShow: number;
        totalSpent: number;
        firstAppointment: Date;
        lastVisit: Date | null;
        nextAppointment: Date | null;
      }
    >();

    for (const a of appts) {
      let c = clients.get(a.client.id);
      if (!c) {
        c = {
          ...a.client,
          totalAppointments: 0,
          completed: 0,
          cancelled: 0,
          noShow: 0,
          totalSpent: 0,
          firstAppointment: a.startTime,
          lastVisit: null,
          nextAppointment: null,
        };
        clients.set(a.client.id, c);
      }
      c.totalAppointments++;
      if (a.status === 'COMPLETED') {
        c.completed++;
        c.totalSpent += Number(a.service.price);
        c.lastVisit = a.startTime; // lista em ordem crescente: o último sobrescreve
      } else if (a.status === 'CANCELLED') {
        c.cancelled++;
      } else if (a.status === 'NO_SHOW') {
        c.noShow++;
      } else if (a.startTime > now && !c.nextAppointment) {
        c.nextAppointment = a.startTime; // primeiro futuro = o mais próximo
      }
    }

    return [...clients.values()];
  }

  /** Histórico de agendamentos de um cliente no estabelecimento (mais recentes primeiro). */
  async getClientHistory(establishmentId: string, clientId: string, user: AuthUser) {
    await assertEstablishmentAccess(this.prisma, establishmentId, user);
    return this.prisma.appointment.findMany({
      where: { establishmentId, clientId },
      include: {
        employee: { select: { id: true, name: true } },
        service: { select: { name: true, price: true } },
      },
      orderBy: { startTime: 'desc' },
    });
  }
}
