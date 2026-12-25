import type { ShortcutContext, ShortcutWorkflow } from '@ios-shortcuts/builder';
import {
  appendFile,
  comment,
  createShortcut,
  currentDate,
  formatDate,
  outputOf,
  setVariable,
  text,
  textAction,
  variable,
} from '@ios-shortcuts/shortcut';

const TODAY = variable('今天');
const FLAG_FILE = 'shortcuts/work-flag.txt';

/** Submodule: appends today's date to the flag file. Call before opening the target app. */
export function shortcut({ version }: ShortcutContext): ShortcutWorkflow {
  const now = currentDate();
  const today = formatDate(outputOf(now), 'yyyy-MM-dd');
  const todayText = textAction(text`${TODAY}\n`);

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
      comment(`标记今日已执行 v${version}：子模块，把今天日期追加到标记文件。`),
      now,
      today,
      setVariable(TODAY, outputOf(today)),
      todayText,
      appendFile(FLAG_FILE, outputOf(todayText)),
    ],
  );
}
