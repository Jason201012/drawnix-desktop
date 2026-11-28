import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ShortcutHelpDialog } from './shortcut-help';

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open');
  };
});

afterEach(() => {
  cleanup();
});

describe('ShortcutHelpDialog', () => {
  it('opens as a native dialog and filters shortcuts by label', () => {
    render(<ShortcutHelpDialog open language="zh" onClose={vi.fn()} />);

    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.change(screen.getByRole('searchbox', { name: '搜索快捷键' }), {
      target: { value: '撤销' },
    });

    expect(screen.getByText('撤销')).toBeTruthy();
    expect(screen.queryByText('新建思维导图')).toBeNull();
  });

  it('shows an empty result message', () => {
    render(<ShortcutHelpDialog open language="zh" onClose={vi.fn()} />);

    fireEvent.change(screen.getByRole('searchbox', { name: '搜索快捷键' }), {
      target: { value: '不存在的快捷键' },
    });

    expect(screen.getByRole('status').textContent).toBe('没有匹配的快捷键');
  });
});
