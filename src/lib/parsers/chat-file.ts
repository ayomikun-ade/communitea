import { unzipSync } from 'fflate';

/**
 * Reads a WhatsApp export as the user picked it: the plain .txt (Android, or unzipped),
 * or the .zip iPhone hands you ("WhatsApp Chat - Group.zip" containing "_chat.txt").
 * Everything happens in the browser; nothing is uploaded.
 */

/** Refuse anything bigger than this once unzipped (a real 10-year chat is a few tens of MB). */
const MAX_CHAT_BYTES = 200 * 1024 * 1024;

export class ChatFileError extends Error {}

export interface ChatFile {
  text: string;
  /** Name used to guess the group name (the zip's name for iPhone's "_chat.txt"). */
  fileName: string;
}

export function isZipName(name: string): boolean {
  return /\.zip$/i.test(name);
}

/** Picks the chat transcript out of an unzipped export. */
export function chatFromZip(bytes: Uint8Array, zipName: string): ChatFile {
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(bytes, {
      // Only unpack text files of a sane size: skips any media and guards against zip bombs.
      filter: (f) =>
        /\.txt$/i.test(f.name) && !/(^|\/)__MACOSX\//.test(f.name) && f.originalSize <= MAX_CHAT_BYTES,
    });
  } catch {
    throw new ChatFileError("That .zip couldn't be opened. Try exporting the chat again.");
  }

  const names = Object.keys(entries);
  const pick =
    names.find((n) => /(^|\/)_chat\.txt$/i.test(n)) ??
    names.find((n) => /whatsapp chat/i.test(n)) ??
    names.sort((a, b) => entries[b].length - entries[a].length)[0];
  if (!pick) {
    throw new ChatFileError(
      'No chat .txt file was found in that .zip. Export the chat again and choose "Without Media".'
    );
  }

  const text = new TextDecoder('utf-8').decode(entries[pick]);
  const inner = pick.split('/').pop() ?? pick;
  // iPhone's inner file is always "_chat.txt", so the zip's own name carries the group name.
  const fileName = /^_chat\.txt$/i.test(inner) ? zipName.replace(/\.zip$/i, '.txt') : inner;
  return { text, fileName };
}

export async function readChatFile(file: File): Promise<ChatFile> {
  if (isZipName(file.name) || file.type === 'application/zip') {
    return chatFromZip(new Uint8Array(await file.arrayBuffer()), file.name);
  }
  if (/\.txt$/i.test(file.name) || file.type === 'text/plain') {
    if (file.size > MAX_CHAT_BYTES) throw new ChatFileError('That file is too big to be a chat export.');
    return { text: await file.text(), fileName: file.name };
  }
  throw new ChatFileError('Please upload a WhatsApp chat export: the .zip or the .txt file.');
}
