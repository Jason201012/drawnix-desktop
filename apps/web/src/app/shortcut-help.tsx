import { useEffect, useMemo, useRef, useState } from 'react';
import { formatShortcut, getShortcutGroups } from './shortcuts';
import { uiCopy } from './i18n';
import './shortcut-help.scss';

export const ShortcutHelpDialog = ({
  open,
  language,
  onClose,
}: {
  open: boolean;
  language: string;
  onClose: () => void;
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const t = uiCopy(language);
  const groups = useMemo(() => getShortcutGroups(language), [language]);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filteredGroups = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        `${item.label} ${formatShortcut(item.shortcut)}`
          .toLocaleLowerCase()
          .includes(normalizedQuery)
      ),
    }))
    .filter((group) => group.items.length > 0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => searchRef.current?.focus());
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      setQuery('');
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="shortcut-help"
      aria-labelledby="shortcut-help-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="shortcut-help__body">
        <header className="shortcut-help__header">
          <div>
            <h1 id="shortcut-help-title">{t.shortcutHelpTitle}</h1>
            <p>{t.shortcutHelpSub}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={t.dismiss}>
            ×
          </button>
        </header>
        <label className="shortcut-help__search-label" htmlFor="shortcut-help-search">
          {t.shortcutSearch}
        </label>
        <input
          id="shortcut-help-search"
          className="shortcut-help__search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t.shortcutSearch}
          ref={searchRef}
          autoFocus
        />
        <div className="shortcut-help__groups">
          {filteredGroups.map((group) => (
            <section key={group.id} className="shortcut-help__group">
              <h2>{group.title}</h2>
              <ul>
                {group.items.map((item) => (
                  <li key={item.id}>
                    <span>{item.label}</span>
                    <kbd>{formatShortcut(item.shortcut)}</kbd>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {filteredGroups.length === 0 && (
            <p className="shortcut-help__empty" role="status">
              {t.shortcutNoResults}
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
};
