import nodemailer from 'nodemailer';
import { AccountConfig } from './email-config';
import MailComposer from 'nodemailer/lib/mail-composer';

export async function compileEmailMessage(
  account: AccountConfig,
  to: string,
  subject: string,
  body: string,
  cc?: string,
  bcc?: string,
  attachments?: { filename: string; content: Buffer }[]
): Promise<Buffer> {
  const mailOptions = {
    from: account.user,
    to: to || undefined,
    cc: cc || undefined,
    bcc: bcc || undefined,
    subject: subject || '(No Subject)',
    text: body.includes('<') ? body.replace(/<[^>]+>/g, ' ') : body,
    html: body.includes('<') ? body : undefined,
    attachments: attachments || undefined,
  };

  const mail = new MailComposer(mailOptions);
  return await new Promise((resolve, reject) => {
    mail.compile().build((err: Error | null, message: Buffer) => {
      if (err) reject(err);
      else resolve(message);
    });
  });
}

export async function sendEmail(
  account: AccountConfig,
  to: string,
  subject: string,
  body: string,
  cc?: string,
  bcc?: string,
  attachments?: { filename: string; content: Buffer }[]
): Promise<{ messageId: string; rawMessage: Buffer }> {
  const transporter = nodemailer.createTransport({
    host: account.smtp.host,
    port: account.smtp.port,
    secure: account.smtp.secure,
    auth: {
      user: account.user,
      pass: account.pass,
    },
  });

  const mailOptions = {
    from: account.user,
    to,
    cc: cc || undefined,
    bcc: bcc || undefined,
    subject,
    text: body.includes('<') ? body.replace(/<[^>]+>/g, ' ') : body,
    html: body.includes('<') ? body : undefined,
    attachments: attachments || undefined,
  };

  const rawMessage = await compileEmailMessage(account, to, subject, body, cc, bcc, attachments);
  const info = await transporter.sendMail(mailOptions);

  return { messageId: info.messageId, rawMessage };
}
