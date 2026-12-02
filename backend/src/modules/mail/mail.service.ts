import { Injectable, Logger } from '@nestjs/common';
import { Resend } from 'resend';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly client = new Resend(process.env.RESEND_API_KEY);
  private readonly from = process.env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev';

  async sendPasswordResetEmail(to: string, resetUrl: string) {
    const { error } = await this.client.emails.send({
      from: this.from,
      to,
      subject: 'Redefinição de senha — agenda.ai',
      html: `
        <p>Recebemos uma solicitação para redefinir sua senha no agenda.ai.</p>
        <p><a href="${resetUrl}">Clique aqui para criar uma nova senha</a></p>
        <p>Se você não solicitou isso, pode ignorar este e-mail. O link expira em 1 hora.</p>
      `,
    });

    if (error) {
      this.logger.error(`Falha ao enviar e-mail de redefinição para ${to}: ${JSON.stringify(error)}`);
    }
  }

  async sendEmailChangeConfirmation(to: string, confirmUrl: string) {
    // Em desenvolvimento o Resend de teste só entrega para o dono da conta:
    // o link também vai para o terminal para dar para testar o fluxo.
    if (process.env.NODE_ENV !== 'production') {
      this.logger.log(`[dev] Link de confirmação de e-mail para ${to}: ${confirmUrl}`);
    }

    const { error } = await this.client.emails.send({
      from: this.from,
      to,
      subject: 'Confirme seu novo e-mail — agenda.ai',
      html: `
        <p>Recebemos um pedido para usar este endereço na sua conta do agenda.ai.</p>
        <p><a href="${confirmUrl}">Clique aqui para confirmar o novo e-mail</a></p>
        <p>O link expira em 24 horas. Se você não fez esse pedido, ignore este e-mail.</p>
      `,
    });

    if (error) {
      this.logger.error(`Falha ao enviar confirmação de e-mail para ${to}: ${JSON.stringify(error)}`);
    }
  }

  /** Avisa o endereço atual de que alguém pediu para trocar o e-mail da conta. */
  async sendEmailChangeNotice(to: string, newEmail: string) {
    const { error } = await this.client.emails.send({
      from: this.from,
      to,
      subject: 'Pedido de troca de e-mail — agenda.ai',
      html: `
        <p>Foi pedida a troca do e-mail da sua conta do agenda.ai para <strong>${escapeHtml(newEmail)}</strong>.</p>
        <p>A troca só acontece depois que o novo endereço for confirmado.</p>
        <p>Se não foi você, entre na sua conta, cancele a troca no seu perfil e altere sua senha.</p>
      `,
    });

    if (error) {
      this.logger.error(`Falha ao enviar aviso de troca de e-mail para ${to}: ${JSON.stringify(error)}`);
    }
  }
}

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
