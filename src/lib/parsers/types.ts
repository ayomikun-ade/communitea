import type { PollSummary, RenameEvent } from '@/lib/schema/deck';

export type MessageType = 'text' | 'media' | 'sticker' | 'deleted' | 'poll' | 'system';

export type DateOrder = 'auto' | 'DMY' | 'MDY';

export interface PrivacyOptions {
  aliasNames: boolean;
  stripPii: boolean;
}

export interface ParsedMessage {
  id: number;
  timestamp: Date;
  isoDate: string;
  hour: number;
  sender: string;
  text: string;
  type: MessageType;
  poll?: PollSummary;
}

export interface SystemEvent {
  timestamp: Date;
  isoDate: string;
  kind: 'rename' | 'join' | 'leave' | 'remove' | 'encryption' | 'other';
  actor?: string;
  target?: string;
  raw: string;
}

export interface ParseMeta {
  platform: 'whatsapp';
  detectedDateOrder: 'DMY' | 'MDY';
  dateOrderAmbiguous: boolean;
  totalLines: number;
  parsedCount: number;
  inferredGroupName?: string;
}

export interface ParseResult {
  messages: ParsedMessage[];
  systemEvents: SystemEvent[];
  renames: RenameEvent[];
  polls: PollSummary[];
  departedMembers: string[];
  meta: ParseMeta;
}

export interface ChatParser {
  readonly platform: 'whatsapp';
  parse(rawText: string, options?: { dateOrder?: DateOrder; fileName?: string }): ParseResult;
}
