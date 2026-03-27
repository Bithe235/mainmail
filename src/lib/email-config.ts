export interface AccountConfig {
  id: number;
  user: string;
  pass: string;
  label: string;
  imap: { host: string; port: number; secure: boolean };
  smtp: { host: string; port: number; secure: boolean };
}

export function getAccounts(): AccountConfig[] {
  const imapHost = process.env.IMAP_HOST || 'imap.stackmail.com';
  const imapPort = parseInt(process.env.IMAP_PORT || '993');
  const smtpHost = process.env.SMTP_HOST || 'smtp.stackmail.com';
  const smtpPort = parseInt(process.env.SMTP_PORT || '465');

  const accounts: AccountConfig[] = [];

  for (let i = 1; i <= 3; i++) {
    const user = process.env[`EMAIL_${i}_USER`];
    const pass = process.env[`EMAIL_${i}_PASS`];
    const label = process.env[`EMAIL_${i}_LABEL`] || `Account ${i}`;

    if (user && pass) {
      accounts.push({
        id: i,
        user,
        pass,
        label,
        imap: { host: imapHost, port: imapPort, secure: imapPort === 993 },
        smtp: { host: smtpHost, port: smtpPort, secure: smtpPort === 465 },
      });
    }
  }

  return accounts;
}

export function getAccount(id: number): AccountConfig | undefined {
  return getAccounts().find(a => a.id === id);
}

// Map friendly folder names to IMAP paths
export const FOLDER_MAP: Record<string, string> = {
  inbox: 'INBOX',
  sent: 'Sent',
  drafts: 'Drafts',
  trash: 'Trash',
  spam: 'Spam',
};
