import type { ShortcutContext, ShortcutWorkflow } from '@ios-shortcuts/builder';
import { comment, createShortcut, runShortcut } from '@ios-shortcuts/shortcut';

/**
 * Stable launcher for the weekday automations. Automations reference a shortcut by identity,
 * so replacing 到公司检查 would break all of them; they point here instead, and this runs
 * 到公司检查 by name, resolving whichever version is currently installed.
 */
export function shortcut({ version }: ShortcutContext): ShortcutWorkflow {
  return createShortcut(
    {
      WFWorkflowClientVersion: '2607.1.3',
      WFWorkflowMinimumClientVersion: 900,
      WFWorkflowMinimumClientVersionString: '900',
      WFWorkflowIcon: { WFWorkflowIconStartColor: 463140863, WFWorkflowIconGlyphNumber: 59511 },
      WFWorkflowTypes: [],
      WFWorkflowInputContentItemClasses: ['WFStringContentItem'],
      WFWorkflowOutputContentItemClasses: [],
      WFWorkflowImportQuestions: [],
      WFQuickActionSurfaces: [],
      WFWorkflowHasOutputFallback: false,
      WFWorkflowHasShortcutInputVariables: false,
    },
    [
      comment(`到公司检查启动器 v${version}：自动化固定指向这里，按名称运行「到公司检查」，换版本不用改自动化。`),
      runShortcut('到公司检查'),
    ],
  );
}
