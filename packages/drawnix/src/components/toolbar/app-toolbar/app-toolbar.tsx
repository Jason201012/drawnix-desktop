import { useBoard } from '@plait-board/react-board';
import Stack from '../../stack';
import { ToolButton } from '../../tool-button';
import { DuplicateIcon, MenuIcon, RedoIcon, TrashIcon, UndoIcon } from '../../icons';
import classNames from 'classnames';
import {
  ATTACHED_ELEMENT_CLASS_NAME,
  deleteFragment,
  duplicateElements,
  getSelectedElements,
  PlaitBoard,
} from '@plait/core';
import { Island } from '../../island';
import { Popover, PopoverContent, PopoverTrigger } from '../../popover/popover';
import { useState } from 'react';
import {
  CleanBoard,
  ExportXMind,
  NewMindMap,
  OpenFile,
  RecentFiles,
  SaveAsFile,
  SaveAsImage,
  SaveToFile,
  ShortcutHelp,
  Socials,
} from './app-menu-items';
import { LanguageSwitcherMenu } from './language-switcher-menu';
import Menu from '../../menu/menu';
import MenuSeparator from '../../menu/menu-separator';
import { useI18n } from '../../../i18n';
import { getShortcutKey } from '../../../utils/common';

export const AppToolbar = () => {
  const board = useBoard();
  const { t } = useI18n();
  const container = PlaitBoard.getBoardContainer(board);
  const selectedElements = getSelectedElements(board);
  const [appMenuOpen, setAppMenuOpen] = useState(false);
  const isUndoDisabled = board.history.undos.length <= 0;
  const isRedoDisabled = board.history.redos.length <= 0;
  return (
    <Island padding={1} className={classNames('app-toolbar', ATTACHED_ELEMENT_CLASS_NAME)}>
      <Stack.Row gap={1}>
        <Popover
          key={0}
          sideOffset={12}
          open={appMenuOpen}
          onOpenChange={(open) => {
            setAppMenuOpen(open);
          }}
          placement="bottom-start"
        >
          <PopoverTrigger asChild>
            <ToolButton
              type="icon"
              visible={true}
              selected={appMenuOpen}
              icon={MenuIcon}
              title={t('general.menu')}
              aria-label={t('general.menu')}
              onClick={() => {
                setAppMenuOpen(!appMenuOpen);
              }}
            />
          </PopoverTrigger>
          <PopoverContent container={container}>
            <Menu
              container={container}
              onSelect={() => {
                setAppMenuOpen(false);
              }}
            >
              <NewMindMap></NewMindMap>
              <OpenFile></OpenFile>
              <RecentFiles></RecentFiles>
              <SaveToFile></SaveToFile>
              <SaveAsFile></SaveAsFile>
              <SaveAsImage></SaveAsImage>
              <ExportXMind></ExportXMind>
              <ShortcutHelp></ShortcutHelp>
              <CleanBoard></CleanBoard>
              <MenuSeparator />
              <LanguageSwitcherMenu />
              <Socials />
            </Menu>
          </PopoverContent>
        </Popover>
        <ToolButton
          key={1}
          type="icon"
          icon={UndoIcon}
          visible={true}
          title={t('general.undo')}
          aria-label={t('general.undo')}
          aria-keyshortcuts="CtrlOrCmd+Z"
          keyBindingLabel={getShortcutKey('CtrlOrCmd+Z')}
          onClick={() => {
            board.undo();
          }}
          disabled={isUndoDisabled}
        />
        <ToolButton
          key={2}
          type="icon"
          icon={RedoIcon}
          visible={true}
          title={t('general.redo')}
          aria-label={t('general.redo')}
          aria-keyshortcuts="CtrlOrCmd+Shift+Z"
          keyBindingLabel={getShortcutKey('CtrlOrCmd+Shift+Z')}
          onClick={() => {
            board.redo();
          }}
          disabled={isRedoDisabled}
        />
        {selectedElements.length > 0 && (
          <ToolButton
            className="duplicate"
            key={3}
            type="icon"
            icon={DuplicateIcon}
            visible={true}
            title={t('general.duplicate')}
            aria-label={t('general.duplicate')}
            aria-keyshortcuts="CtrlOrCmd+D"
            keyBindingLabel={getShortcutKey('CtrlOrCmd+D')}
            onClick={() => {
              duplicateElements(board);
            }}
          />
        )}
        {selectedElements.length > 0 && (
          <ToolButton
            className="trash"
            key={4}
            type="icon"
            icon={TrashIcon}
            visible={true}
            title={t('general.delete')}
            aria-label={t('general.delete')}
            aria-keyshortcuts="Delete Backspace"
            keyBindingLabel="Del"
            onClick={() => {
              deleteFragment(board);
            }}
          />
        )}
      </Stack.Row>
    </Island>
  );
};
