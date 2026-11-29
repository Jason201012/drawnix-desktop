import {
  arTranslations,
  enTranslations,
  getShortcutKey,
  ruTranslations,
  viTranslations,
  zhTranslations,
  type Translations,
} from '@drawnix/drawnix';
import { uiCopy } from './i18n';

export type ShortcutItem = {
  id: string;
  label: string;
  shortcut: string;
};

export type ShortcutGroup = {
  id: string;
  title: string;
  items: ShortcutItem[];
};

const translations: Record<string, Translations> = {
  zh: zhTranslations,
  en: enTranslations,
  ru: ruTranslations,
  ar: arTranslations,
  vi: viTranslations,
};

const label = (language: string, key: keyof Translations) =>
  translations[language]?.[key] ?? enTranslations[key] ?? key;

export const getShortcutGroups = (language: string): ShortcutGroup[] => {
  const t = uiCopy(language);
  return [
    {
      id: 'workspace',
      title: t.workspaceCategory,
      items: [
        { id: 'new-map', label: t.newTab, shortcut: 'CtrlOrCmd+T' },
        { id: 'open-file', label: t.openFile, shortcut: 'CtrlOrCmd+O' },
        { id: 'save', label: label(language, 'menu.saveFile'), shortcut: 'CtrlOrCmd+S' },
        { id: 'save-as', label: label(language, 'menu.saveAsFile'), shortcut: 'CtrlOrCmd+Shift+S' },
        {
          id: 'export-svg',
          label: label(language, 'menu.exportImage.svg'),
          shortcut: 'CtrlOrCmd+Shift+E',
        },
        {
          id: 'export-xmind',
          label: label(language, 'menu.exportXMind'),
          shortcut: 'CtrlOrCmd+Shift+X',
        },
        { id: 'close-tab', label: t.closeTabLabel, shortcut: 'CtrlOrCmd+W' },
        { id: 'reopen-tab', label: t.reopenTab, shortcut: 'CtrlOrCmd+Shift+T' },
        { id: 'next-tab', label: t.nextTab, shortcut: 'CtrlOrCmd+Tab' },
        { id: 'previous-tab', label: t.previousTab, shortcut: 'CtrlOrCmd+Shift+Tab' },
        { id: 'switch-tab', label: t.switchTab, shortcut: 'CtrlOrCmd+1…9' },
        { id: 'home', label: t.home, shortcut: 'CtrlOrCmd+Shift+H' },
        { id: 'history', label: t.history, shortcut: 'CtrlOrCmd+Shift+Y' },
        { id: 'help', label: t.shortcutHelp, shortcut: 'F1' },
      ],
    },
    {
      id: 'canvas',
      title: t.canvasCategory,
      items: [
        { id: 'hand', label: label(language, 'toolbar.hand'), shortcut: 'H' },
        { id: 'selection', label: label(language, 'toolbar.selection'), shortcut: 'V' },
        { id: 'mind', label: label(language, 'toolbar.mind'), shortcut: 'M' },
        { id: 'text', label: label(language, 'toolbar.text'), shortcut: 'T' },
        { id: 'pen', label: label(language, 'toolbar.pen'), shortcut: 'P' },
        { id: 'eraser', label: label(language, 'toolbar.eraser'), shortcut: 'E' },
        { id: 'arrow', label: label(language, 'toolbar.arrow'), shortcut: 'A' },
        {
          id: 'rectangle',
          label: label(language, 'toolbar.shape.rectangle'),
          shortcut: 'R',
        },
        { id: 'ellipse', label: label(language, 'toolbar.shape.ellipse'), shortcut: 'O' },
        { id: 'image', label: label(language, 'toolbar.image'), shortcut: 'CtrlOrCmd+U' },
      ],
    },
    {
      id: 'editing',
      title: t.editingCategory,
      items: [
        { id: 'undo', label: label(language, 'general.undo'), shortcut: 'CtrlOrCmd+Z' },
        {
          id: 'redo',
          label: label(language, 'general.redo'),
          shortcut: 'CtrlOrCmd+Shift+Z / CtrlOrCmd+Y',
        },
        { id: 'duplicate', label: label(language, 'general.duplicate'), shortcut: 'CtrlOrCmd+D' },
        { id: 'delete', label: label(language, 'general.delete'), shortcut: 'Delete / Backspace' },
        { id: 'select-all', label: t.selectAll, shortcut: 'CtrlOrCmd+A' },
      ],
    },
    {
      id: 'view',
      title: t.viewCategory,
      items: [
        { id: 'zoom-in', label: label(language, 'zoom.in'), shortcut: 'CtrlOrCmd+=' },
        { id: 'zoom-out', label: label(language, 'zoom.out'), shortcut: 'CtrlOrCmd+-' },
        { id: 'fit', label: label(language, 'zoom.fit'), shortcut: 'CtrlOrCmd+Shift+=' },
        { id: 'zoom-100', label: label(language, 'zoom.100'), shortcut: 'CtrlOrCmd+0' },
      ],
    },
  ];
};

export const formatShortcut = (shortcut: string) =>
  shortcut
    .split(' / ')
    .map((part) =>
      part.includes('…')
        ? part.replace('CtrlOrCmd', getShortcutKey('CtrlOrCmd'))
        : getShortcutKey(part)
    )
    .join(' / ');

export const matchesShortcut = (event: KeyboardEvent, shortcut: string) => {
  const parts = shortcut.split('+');
  const key = parts.pop()?.toLowerCase();
  if (!key) {
    return false;
  }
  const needsMod = parts.includes('CtrlOrCmd');
  const needsShift = parts.includes('Shift');
  const needsAlt = parts.includes('Alt');
  return (
    (event.ctrlKey || event.metaKey) === needsMod &&
    event.shiftKey === needsShift &&
    event.altKey === needsAlt &&
    event.key.toLowerCase() === key
  );
};
