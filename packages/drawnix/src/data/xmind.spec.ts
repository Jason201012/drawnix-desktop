// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getSelectedElements, type PlaitBoard } from '@plait/core';
import type { MindElement } from '@plait/mind';
import { strFromU8, unzipSync } from 'fflate';
import { readImportFile } from './import';
import { createXMindBlob } from './xmind';

vi.mock('@plait/core', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@plait/core')>()),
  getSelectedElements: vi.fn(),
}));

const topic = (text: string) => ({
  type: 'paragraph' as const,
  children: [{ text }],
});

const mind = (
  id: string,
  title: string,
  children: MindElement[] = [],
  type: MindElement['type'] = 'mind_child'
): MindElement =>
  ({
    id,
    type,
    data: { topic: topic(title) },
    children,
    ...(type === 'mindmap' ? { points: [[0, 0]] } : {}),
  }) as MindElement;

const readSheets = async (blob: Blob) => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const files = unzipSync(bytes);
  return JSON.parse(strFromU8(files['content.json']));
};

beforeEach(() => {
  vi.mocked(getSelectedElements).mockReturnValue([]);
});

describe('XMind export', () => {
  it('exports rich text and nested topics as compatible XMind JSON', async () => {
    const root = mind('root', 'Root', [mind('child', 'Child', [mind('leaf', 'Leaf')])], 'mindmap');
    root.data.topic.children = [{ text: 'Rich ' }, { text: 'text', bold: true }];
    const blob = createXMindBlob({ children: [root] } as unknown as PlaitBoard);

    expect(blob).not.toBeNull();
    const sheets = await readSheets(blob!);
    expect(sheets).toHaveLength(1);
    expect(sheets[0].rootTopic.title).toBe('Rich text');
    expect(sheets[0].rootTopic.children.attached[0].children.attached[0].title).toBe('Leaf');

    const file = new File([await blob!.arrayBuffer()], 'roundtrip.xmind');
    await expect(readImportFile(file)).resolves.toBe('# Rich text\n## Child\n### Leaf');
  });

  it('exports only the selected subtree when one mind node is selected', async () => {
    const child = mind('child', 'Selected', [mind('leaf', 'Leaf')]);
    const root = mind('root', 'Root', [child], 'mindmap');
    vi.mocked(getSelectedElements).mockReturnValue([child]);

    const blob = createXMindBlob({ children: [root] } as unknown as PlaitBoard);
    const sheets = await readSheets(blob!);

    expect(sheets[0].rootTopic.title).toBe('Selected');
    expect(sheets[0].rootTopic.children.attached[0].title).toBe('Leaf');
  });

  it('creates one sheet per root and ignores non-mind elements', async () => {
    const first = mind('first', 'First', [], 'mindmap');
    const second = mind('second', 'Second', [], 'mind');
    const blob = createXMindBlob({
      children: [first, { id: 'shape', type: 'rectangle' }, second],
    } as unknown as PlaitBoard);

    const sheets = await readSheets(blob!);
    expect(sheets.map((sheet: { rootTopic: { title: string } }) => sheet.rootTopic.title)).toEqual([
      'First',
      'Second',
    ]);
  });

  it('returns null when the board has no mind map', () => {
    expect(
      createXMindBlob({ children: [{ id: 'shape', type: 'rectangle' }] } as unknown as PlaitBoard)
    ).toBeNull();
  });
});
