import { getSelectedElements, PlaitBoard } from '@plait/core';
import { MindElement, PlaitMind } from '@plait/mind';
import { strToU8, zipSync } from 'fflate';
import { Node as SlateNode } from 'slate';
import { MIME_TYPES } from '../constants';
import { fileSave } from './filesystem';
import { getDefaultName } from './json';

type XMindTopic = {
  id: string;
  class: 'topic';
  title: string;
  structureClass?: string;
  children?: { attached: XMindTopic[] };
};

type XMindSheet = {
  id: string;
  class: 'sheet';
  title: string;
  rootTopic: XMindTopic;
};

const getTopicTitle = (element: MindElement) =>
  SlateNode.string(element.data.topic).trim() || 'Untitled';

const toXMindTopic = (element: MindElement, isRoot = false): XMindTopic => {
  const topic: XMindTopic = {
    id: element.id,
    class: 'topic',
    title: getTopicTitle(element),
  };
  if (isRoot) {
    topic.structureClass = 'org.xmind.ui.map.clockwise';
  }
  if (element.children.length > 0) {
    topic.children = {
      attached: element.children.map((child) => toXMindTopic(child)),
    };
  }
  return topic;
};

const escapeXml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const topicToXml = (topic: XMindTopic): string => {
  const children: string = topic.children?.attached.length
    ? `<children><topics type="attached">${topic.children.attached.map(topicToXml).join('')}</topics></children>`
    : '';
  return `<topic id="${escapeXml(topic.id)}"><title>${escapeXml(topic.title)}</title>${children}</topic>`;
};

const getExportRoots = (board: PlaitBoard) => {
  const selected = getSelectedElements(board);
  if (selected.length === 1 && MindElement.isMindElement(board, selected[0])) {
    return [selected[0]];
  }
  return board.children.filter(PlaitMind.isMind);
};

export const createXMindBlob = (board: PlaitBoard) => {
  const roots = getExportRoots(board);
  if (roots.length === 0) {
    return null;
  }
  const sheets: XMindSheet[] = roots.map((root, index) => {
    const rootTopic = toXMindTopic(root, true);
    return {
      id: `sheet-${index + 1}`,
      class: 'sheet',
      title: rootTopic.title,
      rootTopic,
    };
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?><xmap-content xmlns="urn:xmind:xmap:xmlns:content:2.0">${sheets
    .map((sheet) => `<sheet id="${sheet.id}">${topicToXml(sheet.rootTopic)}</sheet>`)
    .join('')}</xmap-content>`;
  const zipped = zipSync({
    'content.json': strToU8(JSON.stringify(sheets)),
    'content.xml': strToU8(xml),
  });
  return new Blob([new Uint8Array(zipped).buffer], { type: MIME_TYPES.xmind });
};

export const saveAsXMind = async (board: PlaitBoard, name = getDefaultName()) => {
  const blob = createXMindBlob(board);
  if (!blob) {
    return null;
  }
  const fileHandle = await fileSave(blob, {
    name,
    extension: 'xmind',
    description: 'XMind file',
    fileHandle: null,
  });
  return { fileHandle };
};
