import type { PollSummary, RenameEvent } from '@/lib/schema/deck';
import type {
  ChatParser,
  DateOrder,
  MessageType,
  ParsedMessage,
  ParseResult,
  PrivacyOptions,
  SystemEvent,
} from './types';

// iOS: [10/04/2026, 14:22:05] Sender: Message  OR  [10/04/26, 2:22:05 PM] Sender: Message
const IOS_HEADER_RE =
  /^\[(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4}),\s+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*(AM|PM|am|pm))?\]\s+(.*)$/;

// Android: 10/04/2026, 2:22 pm - Sender: Message  OR  10.04.26, 14:22 - Sender: Message
const ANDROID_HEADER_RE =
  /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4}),\s+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*(AM|PM|am|pm))?\s+-\s+(.*)$/;

const STICKER_RE = /^(?:‎?\s*)?(?:sticker omitted|‎sticker omitted)$/i;
const MEDIA_RE =
  /^(?:‎?\s*)?(?:<Media omitted>|image omitted|video omitted|audio omitted|GIF omitted|document omitted|contact card omitted|Location: https:\/\/maps\.google\.com.*)$/i;
const DELETED_RE =
  /^(?:This message was deleted|You deleted this message|‎This message was deleted|‎You deleted this message)\.?$/i;

const ENCRYPTION_RE =
  /Messages and calls are end-to-end encrypted|end-to-end encrypted\. No one outside of this chat/i;

const RENAME_FROM_TO_RE =
  /^(.+?)\s+changed the (?:subject|group name) from\s+"([^"]+)"\s+to\s+"([^"]+)"/i;
const RENAME_TO_RE = /^(.+?)\s+changed the (?:subject|group name) to\s+"([^"]+)"/i;
const LEFT_RE = /^(.+?)\s+left$/i;
const REMOVED_RE = /^(.+?)\s+removed\s+(.+)$/i;
const JOINED_RE = /^(.+?)\s+(?:added|joined using this group's invite link)/i;

const URL_RE = /https?:\/\/[^\s]+|www\.[^\s]+/gi;
const PHONE_RE = /(?:\+?\d[\d\s\-().]{7,}\d)/g;

function normalizeLine(line: string): string {
  return line
    .replace(/^\ufeff/, '')
    .replace(/[\u200e\u200f\u202a-\u202e]/g, '')
    .replace(/[\u202f\u00a0]/g, ' ');
}

interface RawHeaderMatch {
  p1: number;
  p2: number;
  yearRaw: string;
  hour: number;
  minute: number;
  second: number;
  ampm?: string;
  rest: string;
}

function matchHeader(line: string): RawHeaderMatch | null {
  const m = IOS_HEADER_RE.exec(line) ?? ANDROID_HEADER_RE.exec(line);
  if (!m) return null;
  return {
    p1: parseInt(m[1], 10),
    p2: parseInt(m[2], 10),
    yearRaw: m[3],
    hour: parseInt(m[4], 10),
    minute: parseInt(m[5], 10),
    second: m[6] ? parseInt(m[6], 10) : 0,
    ampm: m[7],
    rest: m[8],
  };
}

function resolveDateOrder(
  headers: RawHeaderMatch[],
  requested: DateOrder
): { order: 'DMY' | 'MDY'; ambiguous: boolean } {
  let seenP1Over12 = false;
  let seenP2Over12 = false;

  for (const h of headers) {
    if (h.p1 > 12) seenP1Over12 = true;
    if (h.p2 > 12) seenP2Over12 = true;
    if (seenP1Over12 && seenP2Over12) break;
  }

  if (requested === 'DMY' || requested === 'MDY') {
    return { order: requested, ambiguous: false };
  }

  if (seenP1Over12 && !seenP2Over12) {
    return { order: 'DMY', ambiguous: false };
  }
  if (seenP2Over12 && !seenP1Over12) {
    return { order: 'MDY', ambiguous: false };
  }

  // Default to DMY (most global WhatsApp exports) and flag ambiguity
  return { order: 'DMY', ambiguous: headers.length > 0 };
}

function buildDate(h: RawHeaderMatch, order: 'DMY' | 'MDY'): Date {
  const yearNum =
    h.yearRaw.length === 2 ? 2000 + parseInt(h.yearRaw, 10) : parseInt(h.yearRaw, 10);
  const day = order === 'DMY' ? h.p1 : h.p2;
  const month = (order === 'DMY' ? h.p2 : h.p1) - 1;

  let hour = h.hour;
  if (h.ampm) {
    const upper = h.ampm.toUpperCase();
    if (upper === 'PM' && hour < 12) hour += 12;
    if (upper === 'AM' && hour === 12) hour = 0;
  }

  return new Date(yearNum, month, day, hour, h.minute, h.second);
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parsePollBlock(text: string, sender: string, isoDate: string): PollSummary | undefined {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return undefined;
  const first = lines[0];
  if (!/^POLL:/i.test(first)) return undefined;

  let question = first.replace(/^POLL:\s*/i, '').trim();
  const options: { label: string; votes: number }[] = [];
  let idx = 1;

  if (!question && lines[1] && !/^OPTION:/i.test(lines[1])) {
    question = lines[1];
    idx = 2;
  }

  for (let i = idx; i < lines.length; i++) {
    const optMatch = /^OPTION:\s*(.+?)\s*\((\d+)\s*votes?\)$/i.exec(lines[i]);
    if (optMatch) {
      options.push({
        label: optMatch[1].trim(),
        votes: parseInt(optMatch[2], 10),
      });
    }
  }

  if (!question || options.length === 0) return undefined;
  const totalVotes = options.reduce((acc, o) => acc + o.votes, 0);
  return { question, options, totalVotes, sender, date: isoDate };
}

function classifyMessage(text: string): MessageType {
  const trimmed = text.trim();
  if (STICKER_RE.test(trimmed)) return 'sticker';
  if (MEDIA_RE.test(trimmed)) return 'media';
  if (DELETED_RE.test(trimmed)) return 'deleted';
  if (/^POLL:/i.test(trimmed)) return 'poll';
  return 'text';
}

function inferGroupNameFromFilename(fileName?: string): string | undefined {
  if (!fileName) return undefined;
  const base = fileName.replace(/\.txt$/i, '');
  const waMatch = /^WhatsApp Chat (?:with|-)\s*(.+)$/i.exec(base);
  if (waMatch) return waMatch[1].trim();
  return base.trim() || undefined;
}

export function parseWhatsAppChat(
  rawText: string,
  options: { dateOrder?: DateOrder; fileName?: string } = {}
): ParseResult {
  const dateOrderOpt = options.dateOrder ?? 'auto';
  const rawLines = rawText.split(/\r?\n/);

  interface RawEntry {
    header: RawHeaderMatch;
    lines: string[];
  }

  const entries: RawEntry[] = [];
  for (const rawLine of rawLines) {
    const line = normalizeLine(rawLine);
    const header = matchHeader(line);
    if (header) {
      entries.push({ header, lines: [header.rest] });
    } else if (entries.length > 0) {
      entries[entries.length - 1].lines.push(line);
    }
  }

  const { order: detectedDateOrder, ambiguous: dateOrderAmbiguous } = resolveDateOrder(
    entries.map((e) => e.header),
    dateOrderOpt
  );

  const messages: ParsedMessage[] = [];
  const systemEvents: SystemEvent[] = [];
  const renames: RenameEvent[] = [];
  const polls: PollSummary[] = [];
  const departedSet = new Set<string>();

  let msgId = 1;

  for (const entry of entries) {
    const timestamp = buildDate(entry.header, detectedDateOrder);
    if (Number.isNaN(timestamp.getTime())) continue;
    const isoDate = toIsoDate(timestamp);
    const hour = timestamp.getHours();
    const fullRest = entry.lines.join('\n').trim();

    // Check if there is a "Sender: Text" separator
    const colonIdx = fullRest.indexOf(': ');
    const isSystemCandidate =
      colonIdx === -1 ||
      ENCRYPTION_RE.test(fullRest) ||
      RENAME_FROM_TO_RE.test(fullRest) ||
      RENAME_TO_RE.test(fullRest) ||
      LEFT_RE.test(fullRest) ||
      REMOVED_RE.test(fullRest) ||
      JOINED_RE.test(fullRest);

    if (isSystemCandidate && (colonIdx === -1 || !fullRest.slice(0, colonIdx).includes('"'))) {
      if (ENCRYPTION_RE.test(fullRest)) {
        systemEvents.push({ timestamp, isoDate, kind: 'encryption', raw: fullRest });
        continue;
      }

      const renameFromTo = RENAME_FROM_TO_RE.exec(fullRest);
      if (renameFromTo) {
        const actor = renameFromTo[1].trim();
        const from = renameFromTo[2].trim();
        const to = renameFromTo[3].trim();
        renames.push({ date: isoDate, actor, from, to });
        systemEvents.push({ timestamp, isoDate, kind: 'rename', actor, target: to, raw: fullRest });
        continue;
      }

      const renameTo = RENAME_TO_RE.exec(fullRest);
      if (renameTo) {
        const actor = renameTo[1].trim();
        const to = renameTo[2].trim();
        renames.push({ date: isoDate, actor, to });
        systemEvents.push({ timestamp, isoDate, kind: 'rename', actor, target: to, raw: fullRest });
        continue;
      }

      const leftMatch = LEFT_RE.exec(fullRest);
      if (leftMatch) {
        const who = leftMatch[1].trim();
        departedSet.add(who);
        systemEvents.push({ timestamp, isoDate, kind: 'leave', actor: who, raw: fullRest });
        continue;
      }

      const removedMatch = REMOVED_RE.exec(fullRest);
      if (removedMatch) {
        const actor = removedMatch[1].trim();
        const target = removedMatch[2].trim();
        departedSet.add(target);
        systemEvents.push({ timestamp, isoDate, kind: 'remove', actor, target, raw: fullRest });
        continue;
      }

      const joinedMatch = JOINED_RE.exec(fullRest);
      if (joinedMatch) {
        systemEvents.push({
          timestamp,
          isoDate,
          kind: 'join',
          actor: joinedMatch[1].trim(),
          raw: fullRest,
        });
        continue;
      }

      systemEvents.push({ timestamp, isoDate, kind: 'other', raw: fullRest });
      continue;
    }

    if (colonIdx === -1) continue;

    const sender = fullRest.slice(0, colonIdx).trim();
    const text = fullRest.slice(colonIdx + 2).trim();
    if (!sender) continue;

    // If a member posts again after leaving, remove from departedSet
    if (departedSet.has(sender)) {
      departedSet.delete(sender);
    }

    const type = classifyMessage(text);
    let poll: PollSummary | undefined;
    if (type === 'poll') {
      poll = parsePollBlock(text, sender, isoDate);
      if (poll) polls.push(poll);
    }

    messages.push({
      id: msgId++,
      timestamp,
      isoDate,
      hour,
      sender,
      text,
      type,
      poll,
    });
  }

  const latestRename = renames.length > 0 ? renames[renames.length - 1].to : undefined;
  const inferredGroupName = latestRename ?? inferGroupNameFromFilename(options.fileName) ?? 'GROUP CHAT';

  return {
    messages,
    systemEvents,
    renames,
    polls,
    departedMembers: Array.from(departedSet),
    meta: {
      platform: 'whatsapp',
      detectedDateOrder,
      dateOrderAmbiguous,
      totalLines: rawLines.length,
      parsedCount: messages.length,
      inferredGroupName,
    },
  };
}

/**
 * Applies the user's name choices (`names`: raw -> display, where two raw names with the
 * same display name are merged), then aliases and link/phone scrubbing. Runs before any
 * counting, so merged people are counted as one.
 */
export function applyPrivacyMask(
  result: ParseResult,
  options: PrivacyOptions & { names?: Record<string, string> }
): ParseResult {
  const names = options.names ?? {};
  const renaming = Object.keys(names).length > 0;
  if (!options.aliasNames && !options.stripPii && !renaming) {
    return result;
  }

  const aliasMap = new Map<string, string>();
  let aliasCounter = 1;

  const getAlias = (raw: string): string => {
    const name = names[raw] ?? raw;
    if (!options.aliasNames) return name;
    const existing = aliasMap.get(name);
    if (existing) return existing;
    const alias = `Tea Spiller #${aliasCounter++}`;
    aliasMap.set(name, alias);
    return alias;
  };

  const scrubText = (text: string): string => {
    if (!options.stripPii) return text;
    return text.replace(URL_RE, '[link]').replace(PHONE_RE, '[phone]');
  };

  const messages = result.messages.map((m) => ({
    ...m,
    sender: getAlias(m.sender),
    text: scrubText(m.text),
    poll: m.poll
      ? {
          ...m.poll,
          sender: getAlias(m.poll.sender),
          question: scrubText(m.poll.question),
        }
      : undefined,
  }));

  const renames = result.renames.map((r) => ({
    ...r,
    actor: getAlias(r.actor),
  }));

  const polls = result.polls.map((p) => ({
    ...p,
    sender: getAlias(p.sender),
    question: scrubText(p.question),
  }));

  const departedMembers = [...new Set(result.departedMembers.map((d) => getAlias(d)))];

  const systemEvents = result.systemEvents.map((e) => ({
    ...e,
    actor: e.actor === undefined ? undefined : getAlias(e.actor),
    target: e.target === undefined ? undefined : getAlias(e.target),
  }));

  return {
    ...result,
    messages,
    systemEvents,
    renames,
    polls,
    departedMembers,
  };
}

export const whatsappParser: ChatParser = {
  platform: 'whatsapp',
  parse: parseWhatsAppChat,
};
