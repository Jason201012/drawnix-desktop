import { describe, expect, it } from 'vitest';
import { formatShortcut, getShortcutGroups, matchesShortcut } from './shortcuts';

const keyEvent = (key: string, options: Partial<KeyboardEvent> = {}) =>
  ({
    key,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    ...options,
  }) as KeyboardEvent;

describe('app shortcuts', () => {
  it('matches Ctrl+Tab without lowercasing the Tab key', () => {
    expect(matchesShortcut(keyEvent('Tab', { ctrlKey: true }), 'CtrlOrCmd+Tab')).toBe(true);
    expect(
      matchesShortcut(keyEvent('Tab', { ctrlKey: true, shiftKey: true }), 'CtrlOrCmd+Shift+Tab')
    ).toBe(true);
  });

  it('keeps Ctrl+Shift+T separate from Ctrl+T', () => {
    const event = keyEvent('t', { ctrlKey: true, shiftKey: true });
    expect(matchesShortcut(event, 'CtrlOrCmd+Shift+T')).toBe(true);
    expect(matchesShortcut(event, 'CtrlOrCmd+T')).toBe(false);
  });

  it('exposes a searchable help registry with F1', () => {
    const groups = getShortcutGroups('zh');
    expect(groups.flatMap((group) => group.items).some((item) => item.shortcut === 'F1')).toBe(
      true
    );
    expect(formatShortcut('CtrlOrCmd+1…9')).toContain('Ctrl+1…9');
  });
});
