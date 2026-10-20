export interface Recipient {
  email: string;
  name?: string;
  isValid: boolean;
}

export interface AttachmentItem {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
}

export interface EmailSignature {
  id: string;
  name: string;
  contentHtml: string;
  isDefaultNew: boolean;
  isDefaultReply: boolean;
}

export interface EmailTemplate {
  id: string;
  title: string;
  subject: string;
  bodyHtml: string;
  updatedAt: string;
}

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface ComposeWindowState {
  id: string;
  accountId: number;
  to: Recipient[];
  cc: Recipient[];
  bcc: Recipient[];
  subject: string;
  bodyHtml: string;
  attachments: AttachmentItem[];
  isMinimized: boolean;
  isMaximized: boolean;
  draftUid?: number;
  lastSaved?: string;
  saveStatus: SaveStatus;
  showCc: boolean;
  showBcc: boolean;
  showFormatting: boolean;
  activeSignatureId?: string;
}

export interface UndoSendState {
  active: boolean;
  secondsRemaining: number;
  draft: ComposeWindowState;
  onSend: () => Promise<void>;
  cancel: () => void;
}

