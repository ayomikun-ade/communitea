import { buildDeckFromWhatsAppText, type BuildDeckOptions } from '@/lib/pipeline/build-deck';

self.onmessage = (event: MessageEvent<BuildDeckOptions>) => {
  try {
    const result = buildDeckFromWhatsAppText(event.data, (stage) => {
      self.postMessage({ type: 'progress', stage });
    });
    self.postMessage({ type: 'done', result });
  } catch (err) {
    self.postMessage({
      type: 'error',
      message: err instanceof Error ? err.message : 'Failed to parse chat file.',
    });
  }
};
