export type ExportAspectRatio = 'story' | 'square' | 'wide';

export const ASPECT_RATIO_DIMENSIONS: Record<
  ExportAspectRatio,
  { label: string; width: number; height: number }
> = {
  story: { label: 'Story (1080×1920)', width: 1080, height: 1920 },
  square: { label: 'Square (1080×1080)', width: 1080, height: 1080 },
  wide: { label: 'Wide (1200×630)', width: 1200, height: 630 },
};

export async function exportNodeToPng(
  node: HTMLElement,
  fileName: string,
  ratio: ExportAspectRatio = 'story'
): Promise<void> {
  const { toPng } = await import('html-to-image');
  const dims = ASPECT_RATIO_DIMENSIONS[ratio];
  const rect = node.getBoundingClientRect();
  const scale = Math.max(1, dims.width / Math.max(1, rect.width));

  const dataUrl = await toPng(node, {
    cacheBust: true,
    pixelRatio: scale,
    width: rect.width,
    height: rect.height,
  });

  const link = document.createElement('a');
  link.download = `${fileName}-${ratio}.png`;
  link.href = dataUrl;
  link.click();
}
