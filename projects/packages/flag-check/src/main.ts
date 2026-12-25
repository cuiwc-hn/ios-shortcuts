import type { ShortcutContext, ShortcutWorkflow } from '@ios-shortcuts/builder';
import {
  appendFile,
  comment,
  createShortcut,
  currentDate,
  formatDate,
  getFile,
  getTextFromInput,
  ifContains,
  outputOf,
  setVariable,
  stopAndOutput,
  text,
  textAction,
  variable,
} from '@ios-shortcuts/shortcut';

const TODAY = variable('今天');
const FLAG = variable('标志');
const FLAG_FILE = 'shortcuts/work-flag.txt';

/** Submodule: outputs 已执行 when today's date is in the flag file, otherwise 未执行. */
export function shortcut({ version }: ShortcutContext): ShortcutWorkflow {
  const now = currentDate();
  const today = formatDate(outputOf(now), 'yyyy-MM-dd');
  const emptyText = textAction('');
  const ensureFlagFile = appendFile(FLAG_FILE, outputOf(emptyText));
  const flagFile = getFile(FLAG_FILE, { errorIfNotFound: false });
  const flagText = getTextFromInput(outputOf(flagFile));
  const doneText = textAction('已执行');
  const notDoneText = textAction('未执行');

  return createShortcut(
    {
      WFWorkflowClientVersion: '2607.1.3',
      WFWorkflowMinimumClientVersion: 900,
      WFWorkflowMinimumClientVersionString: '900',
      WFWorkflowIcon: { WFWorkflowIconStartColor: 463140863, WFWorkflowIconGlyphNumber: 59511 },
      WFWorkflowTypes: [],
      WFWorkflowInputContentItemClasses: ['WFStringContentItem'],
      WFWorkflowOutputContentItemClasses: ['WFStringContentItem'],
      WFWorkflowImportQuestions: [],
      WFQuickActionSurfaces: [],
      WFWorkflowHasOutputFallback: false,
      WFWorkflowHasShortcutInputVariables: false,
    },
    [
      comment(`检查今日已执行 v${version}：子模块，输出「已执行」或「未执行」。`),
      now,
      today,
      setVariable(TODAY, outputOf(today)),
      emptyText,
      ensureFlagFile,
      flagFile,
      flagText,
      setVariable(FLAG, outputOf(flagText)),
      ifContains(FLAG, text`${TODAY}`, [doneText, stopAndOutput(outputOf(doneText))]),
      notDoneText,
      stopAndOutput(outputOf(notDoneText)),
    ],
  );
}
