import type { ShortcutContext, ShortcutWorkflow } from '@ios-shortcuts/builder';
import {
  appendFile,
  comment,
  createShortcut,
  currentDate,
  exit,
  formatDate,
  getFile,
  getTextFromInput,
  ifContains,
  openApp,
  outputOf,
  setVariable,
  showNotification,
  text,
  textAction,
  variable,
  vibrate,
} from '@ios-shortcuts/shortcut';

const TODAY = variable('今天');
const FLAG = variable('标志');
// Save File resolves its destination inside the Shortcuts folder, while Get/Append resolve
// from the iCloud Drive root, so the flag written as shortcuts/work-flag.txt is read back here.
const FLAG_FILE = 'Shortcuts/shortcuts/work-flag.txt';
const TARGET_APP = 'com.weaver.emobile7';

/**
 * Weekday 08:28 deadline check, companion to arrive-at-work.
 *
 * If today's flag is missing, the arrival check never succeeded (not near the company, or the
 * phone stayed locked), so notify, vibrate, and try opening E-Mobile7 once more.
 */
export function shortcut({ version }: ShortcutContext): ShortcutWorkflow {
  const now = currentDate();
  const today = formatDate(outputOf(now), 'yyyy-MM-dd');
  const emptyText = textAction('');
  const ensureFlagFile = appendFile(FLAG_FILE, outputOf(emptyText));
  const flagFile = getFile(FLAG_FILE, { errorIfNotFound: false });
  const flagText = getTextFromInput(outputOf(flagFile));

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
      comment(`到公司截止提醒 v${version}：工作日 8:28 触发；今天还没成功打开 E-Mobile7 就提醒并再试一次。`),
      now,
      today,
      setVariable(TODAY, outputOf(today)),
      emptyText,
      ensureFlagFile,
      flagFile,
      flagText,
      setVariable(FLAG, outputOf(flagText)),
      ifContains(FLAG, text`${TODAY}`, [exit()]),
      showNotification({
        title: '还没打开 E-Mobile7',
        body: '8:28 了，今天的到公司检查还没成功，正在再试一次；若手机锁屏请解锁后手动打开。',
      }),
      vibrate(),
      openApp(TARGET_APP),
    ],
  );
}
