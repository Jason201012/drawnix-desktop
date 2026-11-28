import { useEffect, useRef } from 'react';
import { getShortcutKey } from '@drawnix/drawnix';
import { uiCopy } from './i18n';
import './tab-strip.scss';

export type TabView = {
  id: string;
  title: string;
  bound: boolean;
  dirty: boolean;
  active: boolean;
};

type TabStripProps = {
  tabs: TabView[];
  language: string;
  historyEnabled: boolean;
  homeActive: boolean;
  onActivate: (id: string) => void;
  onClose: (id: string) => void;
  onNew: () => void;
  onHome: () => void;
  onHistory: () => void;
  onShortcutHelp: () => void;
};

const MindGlyph = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <rect x="1.5" y="6" width="5" height="4" rx="1.2" fill="currentColor" />
    <rect x="10" y="1.8" width="4.5" height="3.4" rx="1.1" fill="currentColor" opacity="0.75" />
    <rect x="10" y="10.8" width="4.5" height="3.4" rx="1.1" fill="currentColor" opacity="0.75" />
    <path d="M6.5 8h2.2m0 0V3.5h1.3m-1.3 4.5v4.5h1.3" stroke="currentColor" strokeWidth="1.1" />
  </svg>
);

const FileGlyph = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M4 1.8h5.2L12.5 5v9.2H4V1.8Z"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <path d="M9.2 1.8V5h3.3" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

const PlusGlyph = () => (
  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const CloseGlyph = () => (
  <svg width="10" height="10" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const HomeGlyph = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M2.5 7.5 8 2.5l5.5 5M4 6.5v7h8v-7"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const HistoryGlyph = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.4" />
    <path d="M8 5v3l2.2 1.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const TabStrip = ({
  tabs,
  language,
  historyEnabled,
  homeActive,
  onActivate,
  onClose,
  onNew,
  onHome,
  onHistory,
  onShortcutHelp,
}: TabStripProps) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const t = uiCopy(language);
  const activeId = tabs.find((tab) => tab.active)?.id;

  useEffect(() => {
    const active = scrollerRef.current?.querySelector('[aria-selected="true"]');
    active?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }, [activeId]);

  return (
    <div className="tab-strip">
      <div className="tab-strip__brand">
        <button
          type="button"
          className={`tab-strip__icon-button${homeActive ? ' tab-strip__icon-button--active' : ''}`}
          onClick={onHome}
          aria-label={t.home}
          title={t.home}
        >
          <HomeGlyph />
        </button>
      </div>
      <div
        className="tab-strip__tabs"
        ref={scrollerRef}
        role="tablist"
        aria-label={t.tabs}
        aria-orientation="horizontal"
      >
        {tabs.map((tab) => (
          <div
            key={tab.id}
            role="tab"
            data-tab-id={tab.id}
            aria-selected={tab.active}
            tabIndex={0}
            aria-label={`${tab.title}${tab.dirty ? `, ${t.unsaved}` : ''}`}
            title={tab.title}
            className={`tab-strip__tab${tab.active ? ' tab-strip__tab--active' : ''}`}
            onClick={() => onActivate(tab.id)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onActivate(tab.id);
              }
              if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                event.preventDefault();
                const index = tabs.findIndex((item) => item.id === tab.id);
                const nextIndex =
                  event.key === 'ArrowRight'
                    ? (index + 1) % tabs.length
                    : (index - 1 + tabs.length) % tabs.length;
                const next = tabs[nextIndex];
                if (next) {
                  onActivate(next.id);
                  requestAnimationFrame(() => {
                    scrollerRef.current
                      ?.querySelector<HTMLElement>(`[data-tab-id="${next.id}"]`)
                      ?.focus();
                  });
                }
              }
            }}
            onMouseDown={(event) => {
              if (event.button === 1) {
                event.preventDefault();
                onClose(tab.id);
              }
            }}
          >
            <span className="tab-strip__tab-icon">{tab.bound ? <FileGlyph /> : <MindGlyph />}</span>
            <span className="tab-strip__tab-title">{tab.title}</span>
            {tab.dirty && (
              <span className="tab-strip__dot" title={t.unsaved} aria-label={t.unsaved} />
            )}
            <button
              type="button"
              className="tab-strip__close"
              aria-label={t.closeTab(tab.title)}
              onClick={(event) => {
                event.stopPropagation();
                onClose(tab.id);
              }}
            >
              <CloseGlyph />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="tab-strip__icon-button"
        onClick={onHistory}
        disabled={!historyEnabled}
        aria-label={t.history}
        title={t.history}
      >
        <HistoryGlyph />
      </button>
      <button
        type="button"
        className="tab-strip__icon-button tab-strip__help"
        onClick={onShortcutHelp}
        aria-label={t.shortcutHelp}
        aria-keyshortcuts="F1"
        title={`${t.shortcutHelp} (F1)`}
      >
        ?
      </button>
      <button type="button" className="tab-strip__new" onClick={onNew}>
        <PlusGlyph />
        <span>{t.newTab}</span>
        <kbd>{getShortcutKey('CtrlOrCmd+T')}</kbd>
      </button>
    </div>
  );
};

export const DiscardDialog = ({
  title,
  language,
  onCancel,
  onConfirm,
}: {
  title: string;
  language: string;
  onCancel: () => void;
  onConfirm: () => void;
}) => {
  const t = uiCopy(language);
  return (
    <div className="discard-dialog__scrim" role="presentation" onMouseDown={onCancel}>
      <div
        className="discard-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-label={t.discardTitle(title)}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="discard-dialog__mark" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 16 16" fill="none">
            <path
              d="M8 2.2 14.4 13H1.6L8 2.2Z"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <path d="M8 6.4v3.1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="8" cy="11.4" r="0.8" fill="currentColor" />
          </svg>
        </div>
        <h2 className="discard-dialog__title">{t.discardTitle(title)}</h2>
        <p className="discard-dialog__body">{t.discardBody}</p>
        <div className="discard-dialog__actions">
          <button type="button" className="discard-dialog__cancel" autoFocus onClick={onCancel}>
            {t.cancel}
          </button>
          <button type="button" className="discard-dialog__confirm" onClick={onConfirm}>
            {t.discard}
          </button>
        </div>
      </div>
    </div>
  );
};
