import { Injectable, BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ChangeEmailDto } from './dto/change-email.dto';
import { ConfirmEmailDto } from './dto/confirm-email.dto';

import { toSafeUser } from '../users/safe-user';

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hora
const EMAIL_CHANGE_TTL_MS = 24 * 60 * 60 * 1000; // 24 horas

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private mail: MailService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('E-mail já cadastrado');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        phone: dto.phone,
        role: dto.role,
        passwordHash,
      },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });

    const token = this.signToken(user.id, user.email, user.role);
    return { user, token };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException('Credenciais inválidas');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Credenciais inválidas');

    const token = this.signToken(user.id, user.email, user.role);
    return { user: toSafeUser(user), token };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const genericResponse = {
      message: 'Se este e-mail estiver cadastrado, enviamos um link de redefinição de senha.',
    };

    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) return genericResponse;

    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = this.hashToken(rawToken);

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        resetPasswordToken: hashedToken,
        resetPasswordExpires: new Date(Date.now() + RESET_TOKEN_TTL_MS),
      },
    });

    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${rawToken}`;
    await this.mail.sendPasswordResetEmail(user.email, resetUrl);

    return genericResponse;
  }

  async resetPassword(dto: ResetPasswordDto) {
    const hashedToken = this.hashToken(dto.token);

    const user = await this.prisma.user.findUnique({ where: { resetPasswordToken: hashedToken } });
    if (!user || !user.resetPasswordExpires || user.resetPasswordExpires < new Date()) {
      throw new BadRequestException('Token inválido ou expirado');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, resetPasswordToken: null, resetPasswordExpires: null },
    });

    return { message: 'Senha redefinida com sucesso.' };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();

    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!valid) throw new BadRequestException('Senha atual incorreta');

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash } });

    return { message: 'Senha alterada com sucesso.' };
  }

  async changeEmail(userId: string, dto: ChangeEmailDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();

    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!valid) throw new BadRequestException('Senha atual incorreta');

    if (dto.newEmail === user.email) throw new BadRequestException('Esse já é o seu e-mail atual.');

    const existing = await this.prisma.user.findUnique({ where: { email: dto.newEmail } });
    if (existing) throw new ConflictException('E-mail já cadastrado');

    // O e-mail só muda quando o novo endereço confirmar pelo link (confirmEmailChange).
    const rawToken = crypto.randomBytes(32).toString('hex');
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        pendingEmail: dto.newEmail,
        emailChangeToken: this.hashToken(rawToken),
        emailChangeExpires: new Date(Date.now() + EMAIL_CHANGE_TTL_MS),
      },
    });

    const confirmUrl = `${process.env.FRONTEND_URL}/confirm-email?token=${rawToken}`;
    await Promise.all([
      this.mail.sendEmailChangeConfirmation(dto.newEmail, confirmUrl),
      this.mail.sendEmailChangeNotice(user.email, dto.newEmail),
    ]);

    return {
      pendingEmail: dto.newEmail,
      message: `Enviamos um link de confirmação para ${dto.newEmail}. O e-mail só muda depois da confirmação.`,
    };
  }

  async confirmEmailChange(dto: ConfirmEmailDto) {
    const user = await this.prisma.user.findUnique({
      where: { emailChangeToken: this.hashToken(dto.token) },
    });
    if (!user || !user.pendingEmail || !user.emailChangeExpires || user.emailChangeExpires < new Date()) {
      throw new BadRequestException('Link inválido ou expirado. Peça a troca de e-mail novamente pelo seu perfil.');
    }

    // Alguém pode ter se cadastrado com esse e-mail enquanto a troca estava pendente.
    const taken = await this.prisma.user.findUnique({ where: { email: user.pendingEmail } });
    if (taken) {
      await this.clearPendingEmail(user.id);
      throw new ConflictException('Esse e-mail passou a ser usado por outra conta. Escolha outro endereço.');
    }

    // Um link de redefinição de senha pendente foi enviado ao e-mail antigo: invalida.
    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        email: user.pendingEmail,
        pendingEmail: null,
        emailChangeToken: null,
        emailChangeExpires: null,
        resetPasswordToken: null,
        resetPasswordExpires: null,
      },
    });

    return { email: updated.email, message: 'E-mail confirmado. Use o novo endereço no próximo login.' };
  }

  async cancelEmailChange(userId: string) {
    await this.clearPendingEmail(userId);
    return { message: 'Troca de e-mail cancelada.' };
  }

  private clearPendingEmail(userId: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { pendingEmail: null, emailChangeToken: null, emailChangeExpires: null },
    });
  }

  private hashToken(token: string) {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private signToken(sub: string, email: string, role: string) {
    return this.jwt.sign({ sub, email, role });
  }
}
