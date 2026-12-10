import { settings } from '../../core/config.js';
import { maskEmail } from '../../core/security/masking.js';
import { isGoogleApiTimeoutError, withGoogleApiTimeout } from '../google/google-request.js';

export interface SendMailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface MailSendResult {
  success: boolean;
  status: 'ENVIADO' | 'NO_CONFIGURADO' | 'FALLO';
  messageId?: string;
  error?: string;
  /** El POST de envío pudo ser aceptado, pero se agotó el tiempo antes de confirmar la entrega. */
  deliveryUncertain?: boolean;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export class GmailService {
  private static cachedToken: { token: string; expiresAt: number } | null = null;

  /**
   * Comprueba si Gmail API OAuth está completamente configurado.
   */
  static isConfigured(): boolean {
    return (
      Boolean(settings.GMAIL_ENABLED) &&
      Boolean(settings.GMAIL_CLIENT_ID) &&
      Boolean(settings.GMAIL_CLIENT_SECRET) &&
      Boolean(settings.GMAIL_REFRESH_TOKEN) &&
      Boolean(settings.GMAIL_SENDER_EMAIL)
    );
  }

  /**
   * Obtiene o renueva el token de acceso OAuth2 usando el refresh_token.
   */
  static async getAccessToken(): Promise<string | null> {
    if (!this.isConfigured()) return null;

    const now = Date.now();
    if (this.cachedToken && this.cachedToken.expiresAt > now + 60000) {
      return this.cachedToken.token;
    }

    try {
      const bodyParams = new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: settings.GMAIL_CLIENT_ID,
        client_secret: settings.GMAIL_CLIENT_SECRET,
        refresh_token: settings.GMAIL_REFRESH_TOKEN,
      });

      const result = await withGoogleApiTimeout(async (signal) => {
        const res = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: bodyParams.toString(),
          signal,
        });
        if (!res.ok) return { ok: false as const, status: res.status };
        return { ok: true as const, data: (await res.json()) as { access_token?: string; expires_in?: number } };
      });

      if (!result.ok) {
        console.error('[GmailService] Error renovando OAuth token:', result.status);
        return null;
      }

      const data = result.data;
      if (!data.access_token) return null;

      this.cachedToken = {
        token: data.access_token,
        expiresAt: now + (data.expires_in ?? 3600) * 1000,
      };

      return data.access_token;
    } catch (err) {
      console.error(
        '[GmailService] Excepción renovando OAuth token:',
        isGoogleApiTimeoutError(err) ? 'La petición a Google excedió el tiempo límite.' : err instanceof Error ? err.message : String(err),
      );
      return null;
    }
  }

  /**
   * Construye el mensaje RFC 2822 y lo codifica en base64url para la API de Gmail.
   */
  private static buildRawMessage(opts: SendMailOptions): string {
    const senderName = settings.GMAIL_SENDER_NAME || 'Ashakids';
    const senderEmail = settings.GMAIL_SENDER_EMAIL || 'notificaciones@ashakids.life';
    const utf8Subject = `=?UTF-8?B?${Buffer.from(opts.subject, 'utf-8').toString('base64')}?=`;
    const utf8Sender = `=?UTF-8?B?${Buffer.from(senderName, 'utf-8').toString('base64')}?= <${senderEmail}>`;

    const boundary = `ashakids_boundary_${Date.now().toString(16)}`;

    let message = '';
    message += `From: ${utf8Sender}\r\n`;
    message += `To: ${opts.to}\r\n`;
    message += `Subject: ${utf8Subject}\r\n`;
    message += `Date: ${new Date().toUTCString()}\r\n`;
    message += `MIME-Version: 1.0\r\n`;

    if (opts.html) {
      message += `Content-Type: multipart/alternative; boundary="${boundary}"\r\n\r\n`;
      message += `--${boundary}\r\n`;
      message += `Content-Type: text/plain; charset="UTF-8"\r\n`;
      message += `Content-Transfer-Encoding: base64\r\n\r\n`;
      message += `${Buffer.from(opts.text, 'utf-8').toString('base64')}\r\n\r\n`;
      message += `--${boundary}\r\n`;
      message += `Content-Type: text/html; charset="UTF-8"\r\n`;
      message += `Content-Transfer-Encoding: base64\r\n\r\n`;
      message += `${Buffer.from(opts.html, 'utf-8').toString('base64')}\r\n\r\n`;
      message += `--${boundary}--\r\n`;
    } else {
      message += `Content-Type: text/plain; charset="UTF-8"\r\n`;
      message += `Content-Transfer-Encoding: base64\r\n\r\n`;
      message += `${Buffer.from(opts.text, 'utf-8').toString('base64')}\r\n`;
    }

    // Convertir a base64url sin padding
    return Buffer.from(message, 'utf-8')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }

  /**
   * Envía un correo electrónico genérico a través de Gmail REST API.
   */
  static async sendMail(opts: SendMailOptions): Promise<MailSendResult> {
    if (!this.isConfigured()) {
      console.log(
        `[GmailService] Modo simulado (GMAIL_ENABLED=false o faltan credenciales): Destino=${maskEmail(opts.to)}, Asunto="${opts.subject}"`
      );
      return { success: true, status: 'NO_CONFIGURADO' };
    }

    try {
      const token = await this.getAccessToken();
      if (!token) {
        return { success: false, status: 'FALLO', error: 'No se pudo obtener el token de acceso OAuth2' };
      }

      const raw = this.buildRawMessage(opts);

      const result = await withGoogleApiTimeout(async (signal) => {
        const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ raw }),
          signal,
        });
        if (!res.ok) return { ok: false as const, status: res.status, detail: await res.text() };
        return { ok: true as const, data: (await res.json()) as { id?: string } };
      });

      if (!result.ok) {
        console.error('[GmailService] Error enviando correo:', result.status);
        return { success: false, status: 'FALLO', error: `Gmail API ${result.status}: ${result.detail}` };
      }

      return { success: true, status: 'ENVIADO', messageId: result.data.id };
    } catch (err: any) {
      const deliveryUncertain = isGoogleApiTimeoutError(err);
      const error = deliveryUncertain
        ? 'No se pudo confirmar el envío con Google. Verifica la entrega antes de reenviar.'
        : err?.message || 'Error desconocido';
      console.error('[GmailService] Excepción enviando correo:', deliveryUncertain ? 'timeout' : error);
      return {
        success: false,
        status: 'FALLO',
        error,
        ...(deliveryUncertain ? { deliveryUncertain: true } : {}),
      };
    }
  }

  /**
   * Envía correo de bienvenida con código de acceso.
   */
  static async sendWelcomeEmail(params: {
    to: string;
    name: string;
    role: string;
    code: string;
  }): Promise<MailSendResult> {
    const origin = (settings.PUBLIC_ORIGIN || 'https://ashakids.life').replace(/\/+$/, '');
    const loginUrl = `${origin}/login`;

    const text = `¡Hola, ${params.name}!

Te damos la bienvenida a ASHAKids, la plataforma integral de desarrollo y rehabilitación de habla y lenguaje infantil.

Tu cuenta como ${params.role} ha sido habilitada exitosamente:
• Código de usuario: ${params.code}

Puedes ingresar a tu panel en: ${loginUrl}

Por seguridad, te recomendamos cambiar tu contraseña una vez que inicies sesión.

Equipo ASHAKids
https://ashakids.life`;

    const html = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: 'Nunito', Arial, sans-serif; background-color: #F8F7FC; color: #1C1135; margin: 0; padding: 20px; }
    .card { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 24px; padding: 32px; border: 1px solid #E8E5F4; box-shadow: 0 4px 12px rgba(107, 70, 254, 0.05); }
    .header { text-align: center; margin-bottom: 24px; }
    .logo-badge { display: inline-block; background: #EDE9FE; color: #6B46FE; font-weight: 900; font-size: 20px; padding: 10px 24px; border-radius: 9999px; }
    h1 { font-size: 22px; font-weight: 800; color: #1C1135; margin: 16px 0 8px; text-align: center; }
    p { font-size: 15px; line-height: 1.6; color: #615274; }
    .credentials { background: #F8F7FC; border: 1px dashed #6B46FE; border-radius: 16px; padding: 20px; margin: 24px 0; }
    .cred-item { font-size: 14px; margin: 6px 0; color: #1C1135; font-weight: 700; }
    .cred-val { color: #6B46FE; font-family: monospace; font-size: 16px; font-weight: 800; }
    .btn { display: block; text-align: center; background: #6B46FE; color: #ffffff !important; text-decoration: none; font-weight: 800; font-size: 15px; padding: 14px 28px; border-radius: 16px; margin: 28px 0; }
    .footer { text-align: center; font-size: 12px; color: #9E95B7; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="logo-badge">ASHAKids</div>
      <h1>¡Te damos la bienvenida!</h1>
    </div>
    <p>Hola <strong>${escapeHtml(params.name)}</strong>,</p>
    <p>Tu cuenta como <strong>${escapeHtml(params.role)}</strong> está lista para ser utilizada en la plataforma de desarrollo de lenguaje infantil.</p>
    
    <div class="credentials">
      <div class="cred-item">Código de acceso: <span class="cred-val">${escapeHtml(params.code)}</span></div>
    </div>

    <a href="${escapeHtml(loginUrl)}" class="btn">Ingresar a mi cuenta</a>

    <p style="font-size: 13px; color: #9E95B7;">Por motivos de seguridad y confidencialidad clínica, recuerda actualizar tu contraseña tras ingresar.</p>
    <div class="footer">
      © ${new Date().getFullYear()} ASHAKids • <a href="https://ashakids.life" style="color: #6B46FE; text-decoration: none;">ashakids.life</a>
    </div>
  </div>
</body>
</html>`;

    return this.sendMail({
      to: params.to,
      subject: '¡Te damos la bienvenida a ASHAKids!',
      text,
      html,
    });
  }

  /**
   * Envía correo de confirmación de cita con enlace de Google Meet.
   */
  static async sendAppointmentConfirmation(params: {
    to: string;
    patientOrTherapistName: string;
    topic: string;
    date: string;
    time: string;
    meetUrl?: string;
    /** Familias: sin enlace; se les indica que entren desde AshaKids cuando el terapeuta inicie. */
    portalNotice?: boolean;
  }): Promise<MailSendResult> {
    const link = params.meetUrl;
    const portalLine = 'Para la videoconsulta, entra a tu cuenta de AshaKids: podrás unirte cuando tu terapeuta inicie la reunión.';
    const buttonBg = '#1A73E8';

    const text = `Hola ${params.patientOrTherapistName},

Se ha confirmado tu cita terapéutica en ASHAKids:
• Motivo: ${params.topic}
• Fecha: ${params.date}
• Hora: ${params.time}
${link ? `• Enlace de videoconsulta (Google Meet): ${link}\n` : params.portalNotice ? `• ${portalLine}\n` : ''}
Te recomendamos conectarte 5 minutos antes de la sesión.

Equipo ASHAKids
https://ashakids.life`;

    const html = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: 'Nunito', Arial, sans-serif; background-color: #F8F7FC; color: #1C1135; margin: 0; padding: 20px; }
    .card { max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 24px; padding: 32px; border: 1px solid #E8E5F4; }
    .logo-badge { display: inline-block; background: #EDE9FE; color: #6B46FE; font-weight: 900; font-size: 18px; padding: 8px 20px; border-radius: 9999px; }
    h1 { font-size: 20px; font-weight: 800; color: #1C1135; margin: 16px 0; }
    p { font-size: 14px; color: #615274; line-height: 1.6; }
    .details { background: #F8F7FC; border-radius: 16px; padding: 18px; margin: 20px 0; }
    .detail-row { font-size: 14px; margin: 6px 0; color: #1C1135; }
    .btn { display: block; text-align: center; background: ${buttonBg}; color: #ffffff !important; text-decoration: none; font-weight: 800; font-size: 15px; padding: 14px 28px; border-radius: 16px; margin: 24px 0; }
    .footer { text-align: center; font-size: 12px; color: #9E95B7; }
  </style>
</head>
<body>
  <div class="card">
    <div style="text-align: center;"><div class="logo-badge">ASHAKids Citas</div></div>
    <h1>Confirmación de Cita Terapéutica</h1>
    <p>Hola <strong>${escapeHtml(params.patientOrTherapistName)}</strong>,</p>
    <p>Tu sesión ha sido programada con éxito:</p>
    <div class="details">
      <div class="detail-row"><strong>Sesión:</strong> ${escapeHtml(params.topic)}</div>
      <div class="detail-row"><strong>Fecha:</strong> ${escapeHtml(params.date)}</div>
      <div class="detail-row"><strong>Hora:</strong> ${escapeHtml(params.time)}</div>
    </div>
    ${
      link
        ? `<a href="${escapeHtml(link)}" class="btn">Unirse con Google Meet</a>`
        : params.portalNotice ? `<p>${portalLine}</p>` : ''
    }
    <div class="footer">
      © ${new Date().getFullYear()} ASHAKids • Plataforma de Telerehabilitación
    </div>
  </div>
</body>
</html>`;

    return this.sendMail({
      to: params.to,
      subject: `Confirmación de Cita: ${params.topic}`,
      text,
      html,
    });
  }

  static async sendAppointmentReminder(params: {
    to: string;
    responsibleName: string;
    childName: string;
    date: string;
    time: string;
    meetUrl?: string;
    portalNotice?: boolean;
  }): Promise<MailSendResult> {
    const text = `Hola ${params.responsibleName},

Te recordamos que la sesión de ${params.childName} en ASHAKids empieza en cinco minutos.
• Fecha: ${params.date}
• Hora: ${params.time}
${params.meetUrl ? `• Enlace de Google Meet: ${params.meetUrl}\n` : params.portalNotice ? '• Entra desde tu cuenta de AshaKids: podrás unirte a la reunión cuando tu terapeuta la inicie.\n' : ''}
Si la hora cambió, revisa la agenda en tu cuenta de Ashakids.

Equipo Ashakids
https://ashakids.life`;
    return this.sendMail({
      to: params.to,
      subject: 'Tu sesión de Ashakids empieza en 5 minutos',
      text,
    });
  }

  static async sendAccountActivationEmail(params: {
    to: string;
    name: string;
    role: string;
    code: string;
    activationUrl: string;
  }): Promise<MailSendResult> {
    return this.sendMail({
      to: params.to,
      subject: 'Activa tu cuenta de Ashakids',
      text: `Hola ${params.name},

Se creó tu cuenta de Ashakids como ${params.role}.
Código de acceso: ${params.code}

Abre este enlace para crear tu contraseña personal. El enlace vence en dos horas y solo puede utilizarse una vez:
${params.activationUrl}

Si no esperabas esta invitación, contacta al centro.

Equipo Ashakids
https://ashakids.life`,
    });
  }

  /**
   * Avisa a la familia que su solicitud de acceso no fue aprobada, con el motivo del admin.
   * Es el aviso que siempre llega: WhatsApp solo admite texto libre dentro de la ventana de 24 h.
   */
  static async sendAccessRequestRejectionEmail(params: {
    to: string;
    name: string;
    motivo: string;
  }): Promise<MailSendResult> {
    return this.sendMail({
      to: params.to,
      subject: 'Sobre tu solicitud de acceso a Ashakids',
      text: `Hola ${params.name},

Revisamos la solicitud de acceso que nos enviaste por WhatsApp y por ahora no pudimos aprobarla.

Motivo: ${params.motivo}

Si crees que es un error o quieres corregir tus datos, puedes escribirnos de nuevo por WhatsApp para enviar una nueva solicitud o comunicarte con el equipo de Ashakids.

Equipo Ashakids
https://ashakids.life`,
    });
  }

  /**
   * Envía correo para restablecimiento de contraseña.
   */
  static async sendPasswordResetEmail(params: {
    to: string;
    resetUrl: string;
  }): Promise<MailSendResult> {
    const text = `Hola,

Recibimos una solicitud para restablecer tu contraseña en ASHAKids.

Puedes crear una nueva contraseña en el siguiente enlace:
${params.resetUrl}

Si no solicitaste este cambio, puedes ignorar este mensaje; tu cuenta permanece segura.

Equipo ASHAKids
https://ashakids.life`;

    const html = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: 'Nunito', Arial, sans-serif; background-color: #F8F7FC; color: #1C1135; margin: 0; padding: 20px; }
    .card { max-width: 500px; margin: 0 auto; background: #ffffff; border-radius: 24px; padding: 32px; border: 1px solid #E8E5F4; }
    .logo-badge { display: inline-block; background: #EDE9FE; color: #6B46FE; font-weight: 900; font-size: 18px; padding: 8px 20px; border-radius: 9999px; }
    h1 { font-size: 20px; font-weight: 800; color: #1C1135; margin: 16px 0; }
    p { font-size: 14px; color: #615274; line-height: 1.6; }
    .btn { display: block; text-align: center; background: #6B46FE; color: #ffffff !important; text-decoration: none; font-weight: 800; font-size: 15px; padding: 14px 28px; border-radius: 16px; margin: 24px 0; }
  </style>
</head>
<body>
  <div class="card">
    <div style="text-align: center;"><div class="logo-badge">ASHAKids</div></div>
    <h1>Restablecer Contraseña</h1>
    <p>Recibimos una solicitud para cambiar tu contraseña de acceso.</p>
    <a href="${escapeHtml(params.resetUrl)}" class="btn">Crear nueva contraseña</a>
    <p style="font-size: 12px; color: #9E95B7;">Si no solicitaste este cambio, puedes ignorar este correo de forma segura.</p>
  </div>
</body>
</html>`;

    return this.sendMail({
      to: params.to,
      subject: 'Restablecer contraseña en ASHAKids',
      text,
      html,
    });
  }

  /**
   * Envía correo de confirmación de suscripción al boletín (doble confirmación).
   */
  static async sendNewsletterConfirmation(params: {
    to: string;
    confirmationUrl: string;
    unsubscribeUrl: string;
  }): Promise<MailSendResult> {
    const text = `Confirma tu suscripción al boletín de ASHAKids

Para empezar a recibir recursos educativos, novedades y actividades de estimulación del habla, por favor confirma tu correo en:
${params.confirmationUrl}

Si no deseas recibir estos correos, puedes darte de baja en:
${params.unsubscribeUrl}

Equipo ASHAKids`;

    return this.sendMail({
      to: params.to,
      subject: 'Confirma tu suscripción al boletín de ASHAKids',
      text,
    });
  }
}
