declare module 'imapflow' {
  interface ImapFlowOptions {
    host: string;
    port: number;
    secure: boolean;
    auth: { user: string; pass: string };
    logger?: false | object;
  }

  interface MailboxStatus {
    messages?: number;
    unseen?: number;
    recent?: number;
  }

  interface EnvelopeAddress {
    name?: string;
    address?: string;
  }

  interface MessageEnvelope {
    from?: EnvelopeAddress[];
    to?: EnvelopeAddress[];
    cc?: EnvelopeAddress[];
    bcc?: EnvelopeAddress[];
    subject?: string;
    date?: Date;
    messageId?: string;
  }

  interface FetchedMessage {
    uid: number;
    seq: number;
    flags: Set<string>;
    envelope: MessageEnvelope;
    bodyStructure?: object;
    source?: Buffer;
  }

  interface MailboxLock {
    release: () => void;
  }

  class ImapFlow {
    constructor(options: ImapFlowOptions);
    connect(): Promise<void>;
    logout(): Promise<void>;
    status(path: string, query: { messages?: boolean; unseen?: boolean }): Promise<MailboxStatus>;
    getMailboxLock(path: string): Promise<MailboxLock>;
    fetch(
      range: string,
      query: {
        envelope?: boolean;
        flags?: boolean;
        bodyStructure?: boolean;
        headers?: string[];
        source?: boolean;
        uid?: boolean;
      }
    ): AsyncIterable<FetchedMessage>;
    fetchOne(
      range: string,
      query: {
        envelope?: boolean;
        flags?: boolean;
        source?: boolean;
        uid?: boolean;
      },
      options?: { uid?: boolean }
    ): Promise<FetchedMessage>;
    messageDelete(range: string, options?: { uid?: boolean }): Promise<boolean>;
    messageMove(range: string, destination: string, options?: { uid?: boolean }): Promise<object>;
    messageFlagsAdd(range: string, flags: string[], options?: { uid?: boolean }): Promise<boolean>;
    messageFlagsRemove(range: string, flags: string[], options?: { uid?: boolean }): Promise<boolean>;
    messageFlagsSet(range: string, flags: string[], options?: { uid?: boolean }): Promise<boolean>;
    append(path: string, content: string | Buffer, flags?: string[], idate?: Date): Promise<{ uid?: number; seq?: number } | unknown>;
  }
}
