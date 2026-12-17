import {
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import nodemailer from 'nodemailer';

@Injectable()
export class VerificationMailService {
  isConfigured(): boolean {
    return [
      'SMTP_HOST',
      'SMTP_PORT',
      'SMTP_USER',
      'SMTP_PASSWORD',
      'SMTP_FROM',
    ].every((key) => Boolean(process.env[key]?.trim()));
  }

  async sendVerificationEmail(
    recipient: string,
    code: string,
    purpose: 'VERIFY_EMAIL' | 'RESET_PASSWORD' = 'VERIFY_EMAIL',
  ): Promise<void> {
    if (!this.isConfigured() || !/^\d{6}$/.test(code)) {
      throw new ServiceUnavailableException(
        'Service de verification indisponible',
      );
    }

    const port = Number(process.env.SMTP_PORT);

    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new ServiceUnavailableException(
        'Configuration SMTP invalide',
      );
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST!,
      port,
      secure: port === 465,
      requireTLS: port !== 465,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
      dnsTimeout: 10000,
      auth: {
        user: process.env.SMTP_USER!,
        pass: process.env.SMTP_PASSWORD!,
      },
    });

    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM!,
        to: recipient,
        subject: purpose === 'RESET_PASSWORD' ? 'CCPD Mobile - Recuperation du mot de passe' : 'CCPD Mobile - Code de verification',
        text: purpose === 'RESET_PASSWORD' ? `Votre code de recuperation CCPD Mobile : ${code}\nValable 10 minutes. Ne communiquez ce code a personne. Si vous n avez rien demande, ignorez ce message.` : [
          'Bienvenue sur CCPD Mobile.',
          '',
          `Votre code de verification est : ${code}`,
          '',
          'Ce code expire apres 10 minutes.',
          'Ne communiquez ce code a personne.',
          '',
          'Apres verification, vous pourrez vous connecter',
          'a votre compte CCPD Mobile.',
          '',
          'Si vous n avez pas cree de compte,',
          'ignorez cet e-mail.',
        ].join('\n'),
      });
    } finally {
      transporter.close();
    }
  }
}
