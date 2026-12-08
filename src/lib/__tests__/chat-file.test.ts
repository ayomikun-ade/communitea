import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { ChatFileError, chatFromZip } from '@/lib/parsers/chat-file';

const CHAT = '[12/03/2026, 10:15:02] Simi: nobody move\n';

describe('chatFromZip', () => {
  it("reads iPhone's _chat.txt and takes the group name from the zip's name", () => {
    const zip = zipSync({ '_chat.txt': strToU8(CHAT), 'IMG-0001.jpg': new Uint8Array([1, 2, 3]) });
    const chat = chatFromZip(zip, 'WhatsApp Chat - The Backchannel.zip');
    expect(chat.text).toBe(CHAT);
    expect(chat.fileName).toBe('WhatsApp Chat - The Backchannel.txt');
  });

  it('keeps the inner name when it already names the chat', () => {
    const zip = zipSync({ 'WhatsApp Chat with Lagos Crew.txt': strToU8(CHAT) });
    expect(chatFromZip(zip, 'export.zip').fileName).toBe('WhatsApp Chat with Lagos Crew.txt');
  });

  it('explains when there is no chat inside, or the file is not a zip', () => {
    const noChat = zipSync({ 'photo.jpg': new Uint8Array([1]) });
    expect(() => chatFromZip(noChat, 'x.zip')).toThrow(ChatFileError);
    expect(() => chatFromZip(strToU8('not a zip'), 'x.zip')).toThrow(ChatFileError);
  });
});
