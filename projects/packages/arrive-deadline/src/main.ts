import type { ShortcutContext, ShortcutWorkflow } from '@ios-shortcuts/builder';
import {
  comment,
  createShortcut,
  exit,
  ifEquals,
  openApp,
  outputOf,
  runShortcut,
  setVariable,
  showNotification,
  variable,
  vibrate,
} from '@ios-shortcuts/shortcut';

const FLAG_STATE = variable('今日状态');
const WORKDAY_STATE = variable('工作日状态');
const TARGET_APP = 'com.weaver.emobile7';

/**
 * Weekday 08:28 deadline check, companion to arrive-at-work.
 *
 * Asks the 检查今日已执行 submodule; if today is not marked yet, the arrival check never
 * succeeded (not near the company, or the phone stayed locked), so notify, vibrate, and
 * try opening E-Mobile7 once more.
 */
export function shortcut({ version }: ShortcutContext): ShortcutWorkflow {
  const workdayCheck = runShortcut('检查今日工作日');
  const flagCheck = runShortcut('检查今日已执行');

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
      comment(`到公司截止提醒 v${version}：工作日 8:28 触发；调用检查今日已执行，今天还没成功就提醒并再试一次。`),
      workdayCheck,
      setVariable(WORKDAY_STATE, outputOf(workdayCheck)),
      ifEquals(WORKDAY_STATE, '非工作日', [exit()]),
      flagCheck,
      setVariable(FLAG_STATE, outputOf(flagCheck)),
      ifEquals(FLAG_STATE, '已执行', [exit()]),
      showNotification({
        title: '还没打开 E-Mobile7',
        body: '8:28 了，今天的到公司检查还没成功，正在再试一次；若手机锁屏请解锁后手动打开。',
      }),
      vibrate(),
      openApp(TARGET_APP),
    ],
  );
}
