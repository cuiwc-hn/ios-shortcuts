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
const FLAG_FILE = 'shortcuts/workday-flag.txt';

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
      comment(`标记今日工作日 v${version}：子模块，把今天日期追加到工作日标记文件，由工作日闹铃结束触发。`),
      now,
      today,
      setVariable(TODAY, outputOf(today)),
      todayText,
      appendFile(FLAG_FILE, outputOf(todayText)),
    ],
  );
}
