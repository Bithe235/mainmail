import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { AccountConfig, FOLDER_MAP } from './email-config';
import { EmailMessage } from '@/types/email';

export async function createClient(account: AccountConfig): Promise<ImapFlow> {
  const client = new ImapFlow({
    host: account.imap.host,
    port: account.imap.port,
    secure: account.imap.secure,
    auth: {
      user: account.user,
      pass: account.pass,
    },
    logger: false,
  });
  await client.connect();
  return client;
}

export async function fetchEmails(
  account: AccountConfig,
  folder: string,
  page: number = 1,
  limit: number = 50
): Promise<{ messages: EmailMessage[]; total: number }> {
  const client = await createClient(account);
  const imapFolder = FOLDER_MAP[folder] || folder;

  try {
    const mailbox = await client.status(imapFolder, { messages: true, unseen: true });
    const total = mailbox.messages || 0;

    if (total === 0) {
      return { messages: [], total: 0 };
    }

    const lock = await client.getMailboxLock(imapFolder);
    try {
      const messages: EmailMessage[] = [];
      const start = Math.max(1, total - (page * limit) + 1);
      const end = Math.max(1, total - ((page - 1) * limit));
      const range = `${start}:${end}`;

      for await (const msg of client.fetch(range, {
        envelope: true,
        flags: true,
        bodyStructure: true,
      })) {
        const env = msg.envelope;
        messages.push({
          uid: msg.uid,
          messageId: env.messageId || '',
          subject: env.subject || '(No Subject)',
          from: (env.from || []).map(a => ({ name: a.name || '', address: a.address || '' })),
          to: (env.to || []).map(a => ({ name: a.name || '', address: a.address || '' })),
          cc: (env.cc || []).map(a => ({ name: a.name || '', address: a.address || '' })),
          date: env.date ? env.date.toISOString() : new Date().toISOString(),
          seen: msg.flags.has('\\Seen'),
          flagged: msg.flags.has('\\Flagged'),
          hasAttachments: false,
          snippet: '',
        });
      }

      messages.reverse();
      return { messages, total };
    } finally {
      lock.release();
    }
  } finally {
    await client.logout();
  }
}

export async function fetchEmailById(
  account: AccountConfig,
  folder: string,
  uid: number,
  markAsSeen: boolean = true
): Promise<EmailMessage | null> {
  const client = await createClient(account);
  const imapFolder = FOLDER_MAP[folder] || folder;

  try {
    const lock = await client.getMailboxLock(imapFolder);
    try {
      const msg = await client.fetchOne(String(uid), {
        source: true,
        envelope: true,
        flags: true,
        uid: true,
      }, { uid: true });

      if (!msg || !msg.source) return null;

      // Automatically mark as \Seen when fetched/opened
      if (markAsSeen && !msg.flags.has('\\Seen')) {
        try {
          await client.messageFlagsAdd(String(uid), ['\\Seen'], { uid: true });
        } catch (flagErr) {
          console.error('Failed to mark message as \\Seen:', flagErr);
        }
      }

      const parsed = await simpleParser(msg.source);
      const env = msg.envelope;

      return {
        uid: msg.uid,
        messageId: env.messageId || '',
        subject: env.subject || '(No Subject)',
        from: (env.from || []).map(a => ({ name: a.name || '', address: a.address || '' })),
        to: (env.to || []).map(a => ({ name: a.name || '', address: a.address || '' })),
        cc: (env.cc || []).map(a => ({ name: a.name || '', address: a.address || '' })),
        date: env.date ? env.date.toISOString() : new Date().toISOString(),
        seen: markAsSeen ? true : msg.flags.has('\\Seen'),
        flagged: msg.flags.has('\\Flagged'),
        hasAttachments: (parsed.attachments?.length || 0) > 0,
        snippet: parsed.text?.substring(0, 200) || '',
        body: parsed.text || '',
        bodyHtml: parsed.html || undefined,
      };
    } finally {
      lock.release();
    }
  } finally {
    await client.logout();
  }
}

export async function markEmailSeen(
  account: AccountConfig,
  folder: string,
  uid: number,
  seen: boolean
): Promise<boolean> {
  const client = await createClient(account);
  const imapFolder = FOLDER_MAP[folder] || folder;

  try {
    const lock = await client.getMailboxLock(imapFolder);
    try {
      if (seen) {
        await client.messageFlagsAdd(String(uid), ['\\Seen'], { uid: true });
      } else {
        await client.messageFlagsRemove(String(uid), ['\\Seen'], { uid: true });
      }
      return true;
    } finally {
      lock.release();
    }
  } catch (err) {
    console.error(`Failed to mark email ${uid} as seen=${seen}:`, err);
    return false;
  } finally {
    await client.logout();
  }
}

export async function markAllEmailsSeen(
  account: AccountConfig,
  folder: string,
  uids?: number[]
): Promise<boolean> {
  const client = await createClient(account);
  const imapFolder = FOLDER_MAP[folder] || folder;

  try {
    const mailbox = await client.status(imapFolder, { messages: true });
    if (!mailbox.messages || mailbox.messages === 0) {
      return true;
    }

    const lock = await client.getMailboxLock(imapFolder);
    try {
      if (uids && uids.length > 0) {
        await client.messageFlagsAdd(uids.join(','), ['\\Seen'], { uid: true });
      } else {
        await client.messageFlagsAdd('1:*', ['\\Seen']);
      }
      return true;
    } finally {
      lock.release();
    }
  } catch (err) {
    console.error(`Failed to mark all emails as seen in ${folder}:`, err);
    return false;
  } finally {
    await client.logout();
  }
}

export async function deleteEmail(
  account: AccountConfig,
  folder: string,
  uid: number
): Promise<boolean> {
  const client = await createClient(account);
  const imapFolder = FOLDER_MAP[folder] || folder;

  try {
    const lock = await client.getMailboxLock(imapFolder);
    try {
      if (folder === 'trash') {
        await client.messageDelete(String(uid), { uid: true });
      } else {
        const trashFolder = FOLDER_MAP['trash'] || 'Trash';
        await client.messageMove(String(uid), trashFolder, { uid: true });
      }
      return true;
    } finally {
      lock.release();
    }
  } finally {
    await client.logout();
  }
}

export async function saveToSentFolder(account: AccountConfig, rawMessage: Buffer | string): Promise<boolean> {
  const client = await createClient(account);
  const sentFolder = FOLDER_MAP['sent'] || 'Sent';

  try {
    const lock = await client.getMailboxLock(sentFolder);
    try {
      await client.append(sentFolder, rawMessage, ['\\Seen'], new Date());
      return true;
    } finally {
      lock.release();
    }
  } catch (error) {
    console.error('Failed to append to sent folder:', error);
    return false;
  } finally {
    await client.logout();
  }
}

export async function saveDraftToImap(
  account: AccountConfig,
  rawMessage: Buffer | string,
  previousUid?: number
): Promise<{ success: boolean; uid?: number }> {
  const client = await createClient(account);
  const draftsFolder = FOLDER_MAP['drafts'] || 'Drafts';

  try {
    const lock = await client.getMailboxLock(draftsFolder);
    try {
      if (previousUid) {
        try {
          await client.messageDelete(String(previousUid), { uid: true });
        } catch {
          // Ignore if previous draft already gone
        }
      }
      const res = await client.append(draftsFolder, rawMessage, ['\\Draft', '\\Seen'], new Date());
      const newUid = res && typeof res === 'object' && 'uid' in res && typeof (res as { uid?: unknown }).uid === 'number'
        ? (res as { uid: number }).uid
        : undefined;
      return { success: true, uid: newUid };
    } finally {
      lock.release();
    }
  } catch (error) {
    console.error('Failed to append draft to IMAP:', error);
    return { success: false };
  } finally {
    await client.logout();
  }
}

export async function deleteDraftFromImap(account: AccountConfig, uid: number): Promise<boolean> {
  const client = await createClient(account);
  const draftsFolder = FOLDER_MAP['drafts'] || 'Drafts';

  try {
    const lock = await client.getMailboxLock(draftsFolder);
    try {
      await client.messageDelete(String(uid), { uid: true });
      return true;
    } finally {
      lock.release();
    }
  } catch (error) {
    console.error('Failed to delete draft from IMAP:', error);
    return false;
  } finally {
    await client.logout();
  }
}

export async function getFolderCounts(account: AccountConfig): Promise<Record<string, { total: number; unseen: number }>> {
  const client = await createClient(account);
  const counts: Record<string, { total: number; unseen: number }> = {};

  try {
    for (const [key, path] of Object.entries(FOLDER_MAP)) {
      try {
        const status = await client.status(path, { messages: true, unseen: true });
        counts[key] = {
          total: status.messages || 0,
          unseen: status.unseen || 0,
        };
      } catch {
        counts[key] = { total: 0, unseen: 0 };
      }
    }
  } finally {
    await client.logout();
  }

  return counts;
}
