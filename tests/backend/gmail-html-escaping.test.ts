import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  GmailService,
  type SendMailOptions,
} from '../../backend/dist/infrastructure/mailer/gmail.service.js';

describe('GmailService HTML escaping & welcome email safety', () => {
  it('escapes HTML special characters in appointment confirmation body and Meet href', async () => {
    const originalSendMail = GmailService.sendMail;
    let captured: SendMailOptions | undefined;

    GmailService.sendMail = async (opts: SendMailOptions) => {
      captured = opts;
      return { success: true, status: 'ENVIADO', messageId: 'synthetic-id' };
    };

    try {
      const result = await GmailService.sendAppointmentConfirmation({
        to: 'familia@example.test',
        patientOrTherapistName: 'Ana <script>alert("xss")</script> & \'Bob\'',
        topic: 'Terapia "A" & <B> \'C\'',
        date: '2030-11-01<x>',
        time: '10:00 "AM"',
        meetUrl: 'https://meet.google.com/abc?a=1&b="2"\'<3>',
      });

      assert.equal(result.status, 'ENVIADO');
      assert.ok(captured?.html);
      const html = captured.html;

      assert.ok(
        html.includes('Ana &lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;Bob&#39;'),
      );
      assert.ok(html.includes('Terapia &quot;A&quot; &amp; &lt;B&gt; &#39;C&#39;'));
      assert.ok(html.includes('2030-11-01&lt;x&gt;'));
      assert.ok(html.includes('10:00 &quot;AM&quot;'));
      assert.ok(
        html.includes('href="https://meet.google.com/abc?a=1&amp;b=&quot;2&quot;&#39;&lt;3&gt;"'),
      );
      assert.equal(html.includes('<script>'), false);
    } finally {
      GmailService.sendMail = originalSendMail;
    }
  });

  it('escapes HTML in welcome email and does not include passwords', async () => {
    const originalSendMail = GmailService.sendMail;
    let captured: SendMailOptions | undefined;

    GmailService.sendMail = async (opts: SendMailOptions) => {
      captured = opts;
      return { success: true, status: 'ENVIADO', messageId: 'synthetic-id' };
    };

    try {
      const result = await GmailService.sendWelcomeEmail({
        to: 'tutor@example.test',
        name: 'Tutor <img src=x onerror="alert(1)">',
        role: 'Padre & "Tutor"',
        code: 'COD<1>&\'2\'',
      });

      assert.equal(result.status, 'ENVIADO');
      assert.ok(captured?.html);
      assert.ok(captured.text);

      assert.ok(
        captured.html.includes('Tutor &lt;img src=x onerror=&quot;alert(1)&quot;&gt;'),
      );
      assert.ok(captured.html.includes('Padre &amp; &quot;Tutor&quot;'));
      assert.ok(captured.html.includes('COD&lt;1&gt;&amp;&#39;2&#39;'));

      assert.equal(captured.html.includes('Contraseña temporal'), false);
      assert.equal(captured.text.includes('Contraseña provisional'), false);
    } finally {
      GmailService.sendMail = originalSendMail;
    }
  });

  it('escapes resetUrl in password reset email href', async () => {
    const originalSendMail = GmailService.sendMail;
    let captured: SendMailOptions | undefined;

    GmailService.sendMail = async (opts: SendMailOptions) => {
      captured = opts;
      return { success: true, status: 'ENVIADO', messageId: 'synthetic-id' };
    };

    try {
      const result = await GmailService.sendPasswordResetEmail({
        to: 'user@example.test',
        resetUrl: 'https://ashakids.life/login?reset=1&next="home"\'<x>',
      });

      assert.equal(result.status, 'ENVIADO');
      assert.ok(captured?.html);
      assert.ok(
        captured.html.includes(
          'href="https://ashakids.life/login?reset=1&amp;next=&quot;home&quot;&#39;&lt;x&gt;"',
        ),
      );
    } finally {
      GmailService.sendMail = originalSendMail;
    }
  });
});
