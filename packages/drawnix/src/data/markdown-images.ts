import { MindElement } from '@plait/mind';
import type { DataURL } from '../types';
import { getDataURL } from './blob';
import { buildImage, loadHTMLImageElement } from './image';

const MAX_IMAGE_COUNT = 20;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_TOTAL_BYTES = 20 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 40_000_000;
const DOWNLOAD_TIMEOUT_MS = 20_000;
const IMAGE_PATTERN = /!\[([^\]]*)\]\(\s*(https?:\/\/[^\s)]+)(?:\s+["'][^"']*["'])?\s*\)/gi;

type ImageAsset = {
  url: DataURL;
  width: number;
  height: number;
};

export type MarkdownImage = {
  token: string;
  alt: string;
  sourceUrl: string;
  asset?: ImageAsset;
  failed?: boolean;
};

export type MarkdownImageCache = Map<string, ImageAsset>;

export type MarkdownImageProgress = {
  completed: number;
  total: number;
};

const isBlockedHost = (hostname: string) => {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.home.arpa') ||
    host === 'metadata.google.internal'
  ) {
    return true;
  }
  if (host.includes(':')) {
    return (
      host === '::1' ||
      host === '::' ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('fe8') ||
      host.startsWith('fe9') ||
      host.startsWith('fea') ||
      host.startsWith('feb') ||
      host.startsWith('::ffff:')
    );
  }
  const parts = host.split('.').map(Number);
  if (
    parts.length !== 4 ||
    parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)
  ) {
    return false;
  }
  const [a, b] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 198 && (b === 18 || b === 19))
  );
};

const isAllowedImageUrl = (value: string) => {
  try {
    const url = new URL(value);
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      !url.username &&
      !url.password &&
      (url.port === '' || url.port === '80' || url.port === '443') &&
      !isBlockedHost(url.hostname)
    );
  } catch {
    return false;
  }
};

const detectImageMime = (bytes: Uint8Array) => {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47)
    return 'image/png';
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38)
    return 'image/gif';
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
};

const fetchImage = async (sourceUrl: string, signal: AbortSignal) => {
  let currentUrl = sourceUrl;
  for (let redirects = 0; redirects < 5; redirects += 1) {
    const response = await fetch(currentUrl, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'manual',
      signal,
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        throw new Error('Image redirect is missing a location');
      }
      currentUrl = new URL(location, currentUrl).toString();
      if (!isAllowedImageUrl(currentUrl)) {
        throw new Error('Blocked image redirect');
      }
      continue;
    }
    if (!response.ok) {
      throw new Error(`Image request failed with ${response.status}`);
    }
    const contentLength = Number(response.headers.get('content-length') ?? 0);
    if (contentLength > MAX_IMAGE_BYTES) {
      throw new Error('Image is too large');
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > MAX_IMAGE_BYTES) {
      throw new Error('Image is too large');
    }
    const mime = detectImageMime(bytes);
    if (!mime || !response.headers.get('content-type')?.toLowerCase().startsWith('image/')) {
      throw new Error('Unsupported image response');
    }
    return { bytes, mime };
  }
  throw new Error('Too many image redirects');
};

const downloadAsset = async (
  sourceUrl: string,
  signal: AbortSignal
): Promise<{ asset: ImageAsset; size: number }> => {
  const { bytes, mime } = await fetchImage(sourceUrl, signal);
  const dataUrl = await getDataURL(new Blob([bytes], { type: mime }));
  const image = await loadHTMLImageElement(dataUrl);
  if (!image.width || !image.height || image.width * image.height > MAX_IMAGE_PIXELS) {
    throw new Error('Image dimensions are not supported');
  }
  return { asset: buildImage(image, dataUrl, 240), size: bytes.byteLength };
};

const extractImages = (markdown: string) => {
  const images: MarkdownImage[] = [];
  let index = 0;
  const prepared = markdown.replace(IMAGE_PATTERN, (_match, alt: string, sourceUrl: string) => {
    const token = `DRAWNIXIMAGE${index}TOKEN`;
    images.push({
      token,
      alt: alt.trim(),
      sourceUrl,
      failed: index >= MAX_IMAGE_COUNT || !isAllowedImageUrl(sourceUrl),
    });
    index += 1;
    return token;
  });
  return { prepared, images };
};

export const prepareMarkdownImages = async (
  markdown: string,
  options: {
    cache?: MarkdownImageCache;
    signal?: AbortSignal;
    fallbackLabel?: string;
    onProgress?: (progress: MarkdownImageProgress) => void;
  } = {}
) => {
  const { prepared, images } = extractImages(markdown);
  const cache = options.cache ?? new Map<string, ImageAsset>();
  const controller = new AbortController();
  const abort = () => controller.abort();
  options.signal?.addEventListener('abort', abort, { once: true });
  const timeout = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
  let downloadedBytes = 0;
  let completed = 0;
  let nextIndex = 0;

  const worker = async () => {
    while (nextIndex < images.length) {
      const image = images[nextIndex++];
      try {
        if (image.failed) {
          throw new Error('Image download is not allowed');
        }
        const cached = cache.get(image.sourceUrl);
        if (cached) {
          image.asset = cached;
        } else {
          const { asset, size } = await downloadAsset(image.sourceUrl, controller.signal);
          if (downloadedBytes + size > MAX_TOTAL_BYTES) {
            throw new Error('Total image size is too large');
          }
          downloadedBytes += size;
          cache.set(image.sourceUrl, asset);
          image.asset = asset;
        }
      } catch {
        if (controller.signal.aborted) {
          throw new DOMException('Image import aborted', 'AbortError');
        }
        image.failed = true;
      } finally {
        completed += 1;
        options.onProgress?.({ completed, total: images.length });
      }
    }
  };

  try {
    await Promise.all(Array.from({ length: Math.min(4, images.length) }, () => worker()));
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener('abort', abort);
  }

  return { markdown: prepared, images, fallbackLabel: options.fallbackLabel ?? 'Image' };
};

const replaceTokens = (value: string, images: MarkdownImage[], fallbackLabel: string) => {
  let next = value;
  const found: MarkdownImage[] = [];
  for (const image of images) {
    if (next.includes(image.token)) {
      found.push(image);
      next = next.split(image.token).join(image.alt || fallbackLabel);
    }
  }
  return { value: next, found };
};

const applyToSlateNode = (
  node: Record<string, unknown>,
  images: MarkdownImage[],
  fallbackLabel: string,
  found: MarkdownImage[]
) => {
  if (typeof node.text === 'string') {
    const replaced = replaceTokens(node.text, images, fallbackLabel);
    node.text = replaced.value;
    found.push(...replaced.found);
  }
  if (Array.isArray(node.children)) {
    node.children.forEach((child) => {
      if (child && typeof child === 'object') {
        applyToSlateNode(child as Record<string, unknown>, images, fallbackLabel, found);
      }
    });
  }
};

export const applyMarkdownImages = (
  mind: MindElement,
  images: MarkdownImage[],
  fallbackLabel = 'Image'
) => {
  const imageMap = new Map(images.map((image) => [image.token, image]));
  const visit = (element: MindElement) => {
    const found: MarkdownImage[] = [];
    applyToSlateNode(
      element.data.topic as unknown as Record<string, unknown>,
      [...imageMap.values()],
      fallbackLabel,
      found
    );
    const image = found.find((item) => item.asset);
    if (image?.asset && !element.data.image) {
      element.data.image = image.asset;
    }
    element.children.forEach(visit);
  };
  visit(mind);
  return mind;
};
