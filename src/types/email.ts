export interface EmailAccount {
  id: number;
  user: string;
  label: string;
}

export interface EmailAddress {
  name: string;
  address: string;
}

export interface EmailMessage {
  uid: number;
  messageId: string;
  subject: string;
  from: EmailAddress[];
  to: EmailAddress[];
  cc?: EmailAddress[];
  date: string;
  seen: boolean;
  flagged: boolean;
  hasAttachments: boolean;
  snippet: string;
  body?: string;
  bodyHtml?: string;
}

export interface EmailFolder {
  name: string;
  path: string;
  icon: string;
  count?: number;
  unseen?: number;
}

export interface ComposeData {
  to: string;
  cc?: string;
  bcc?: string;
  subject: string;
  body: string;
  replyTo?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
