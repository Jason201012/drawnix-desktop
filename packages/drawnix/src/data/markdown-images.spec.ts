// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MindElement } from '@plait/mind';
import { applyMarkdownImages, prepareMarkdownImages } from './markdown-images';

vi.mock('./image', () => ({
  loadHTMLImageElement: vi.fn(async () => ({ width: 400, height: 200 })),
  buildImage: vi.fn((image: { width: number; height: number }, url: string, maxWidth: number) => ({
    url,
    width: Math.min(image.width, maxWidth),
    height: (Math.min(image.width, maxWidth) / image.width) * image.height,
  })),
}));

vi.mock('./blob', () => ({
  getDataURL: vi.fn(async (blob: Blob) => `data:${blob.type};base64,bW9jaw==`),
}));

const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const imageResponse = () =>
  new Response(jpegBytes, {
    status: 200,
    headers: { 'content-type': 'image/jpeg', 'content-length': String(jpegBytes.length) },
  });

const topicText = (element: MindElement) => {
  const read = (node: unknown): string => {
    if (!node || typeof node !== 'object') return '';
    const value = node as { text?: string; children?: unknown[] };
    return value.text ?? (value.children ?? []).map(read).join('');
  };
  return read(element.data.topic);
};

const mindWithText = (text: string): MindElement =>
  ({
    id: 'root',
    type: 'mindmap',
    points: [[0, 0]],
    data: { topic: { type: 'paragraph', children: [{ text }] } },
    children: [],
  }) as MindElement;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('Markdown remote images', () => {
  it('replaces image syntax with a token and attaches the downloaded data URL', async () => {
    const fetchMock = vi.fn(async () => imageResponse());
    vi.stubGlobal('fetch', fetchMock);

    const localized = await prepareMarkdownImages(
      '# Root\n- before ![Diagram](https://cdn.example.com/diagram.jpg) after',
      { fallbackLabel: '图片' }
    );
    const mind = mindWithText(`before ${localized.images[0].token} after`);
    applyMarkdownImages(mind, localized.images, localized.fallbackLabel);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://cdn.example.com/diagram.jpg',
      expect.objectContaining({ credentials: 'omit', referrerPolicy: 'no-referrer' })
    );
    expect(topicText(mind)).toBe('before Diagram after');
    expect(mind.data.image?.url).toBe('data:image/jpeg;base64,bW9jaw==');
    expect(mind.data.image?.width).toBe(240);
  });

  it('keeps alt text and continues when an image fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('missing', { status: 404 }))
    );

    const localized = await prepareMarkdownImages(
      '- ![Fallback](https://cdn.example.com/missing.jpg)',
      {
        fallbackLabel: '图片',
      }
    );
    const mind = mindWithText(localized.images[0].token);
    applyMarkdownImages(mind, localized.images, localized.fallbackLabel);

    expect(localized.images[0].failed).toBe(true);
    expect(topicText(mind)).toBe('Fallback');
    expect(mind.data.image).toBeUndefined();
  });

  it('blocks local and private image URLs without fetching', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const localized = await prepareMarkdownImages(
      '- ![Local](http://127.0.0.1/image.jpg)\n- ![LAN](http://192.168.1.2/image.png)'
    );

    expect(localized.images.every((image) => image.failed)).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('preserves images through the real Markdown converter', async () => {
    const { parseMarkdownToDrawnix } = await import('@plait-board/markdown-to-drawnix');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => imageResponse())
    );

    const localized = await prepareMarkdownImages(
      '# Root\n- ![Diagram](https://cdn.example.com/diagram.jpg)',
      { fallbackLabel: '图片' }
    );
    const mind = parseMarkdownToDrawnix(localized.markdown);
    applyMarkdownImages(mind, localized.images, localized.fallbackLabel);

    expect(topicText(mind.children[0])).toBe('Diagram');
    expect(mind.children[0].data.image?.url).toBe('data:image/jpeg;base64,bW9jaw==');
  });

  it('reuses cached images across repeated conversions', async () => {
    const fetchMock = vi.fn(async () => imageResponse());
    vi.stubGlobal('fetch', fetchMock);
    const cache = new Map();
    const markdown = '- ![Cached](https://cdn.example.com/cached.jpg)';

    await prepareMarkdownImages(markdown, { cache });
    await prepareMarkdownImages(markdown, { cache });

    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
