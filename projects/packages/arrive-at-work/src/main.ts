import type { ShortcutContext, ShortcutWorkflow } from '@ios-shortcuts/builder';
import {
  appendFile,
  comment,
  createShortcut,
  currentDate,
  exit,
  formatDate,
  getNumbersFromInput,
  getFile,
  getTextFromInput,
  ifEquals,
  ifLessThan,
  openApp,
  outputOf,
  runShortcut,
  setVariable,
  showNotification,
  text,
  textAction,
  variable,
  vibrate,
} from '@ios-shortcuts/shortcut';

const FLAG_STATE = variable('今日状态');
const WORKDAY_STATE = variable('工作日状态');
const DISTANCE_SHORTCUT = variable('距离指令名');
const DISTANCE = variable('距离');
const TARGET_APP = 'com.weaver.emobile7';

/**
 * Weekday arrival check, triggered every two minutes between 08:15 and 08:27 by automations.
 *
 * The company location never enters this file: distance comes from the user's own on-device
 * shortcut, referenced by name (an import question), so the file is safe to sign remotely.
 * The flag is appended before Open App: switching to the app can suspend the shortcut, so a
 * write after it may never run (observed 2026-12-25). A locked phone then still has the flag,
 * and the 08:28 deadline reminder is the safety net for that case.
 */
export function shortcut({ version }: ShortcutContext): ShortcutWorkflow {
  const distanceShortcutName = textAction('获取离公司距离');
  const workdayCheck = runShortcut('检查今日工作日');
  const flagCheck = runShortcut('检查今日已执行');
  const distance = runShortcut(text`${DISTANCE_SHORTCUT}`);
  const distanceNumber = getNumbersFromInput(outputOf(distance));

  return createShortcut(
    {
      WFWorkflowClientVersion: '2607.1.3',
      WFWorkflowMinimumClientVersion: 900,
      WFWorkflowMinimumClientVersionString: '900',
      WFWorkflowIcon: { WFWorkflowIconStartColor: 463140863, WFWorkflowIconGlyphNumber: 59511 },
      WFWorkflowTypes: [],
      WFWorkflowInputContentItemClasses: ['WFStringContentItem'],
      WFWorkflowOutputContentItemClasses: [],
      WFWorkflowImportQuestions: [
        {
          step: distanceShortcutName,
          Category: 'Parameter',
          DefaultValue: '获取离公司距离',
          ParameterKey: 'WFTextActionText',
          Text: '你手机上获取离公司距离的快捷指令名称',
        },
      ],
      WFQuickActionSurfaces: [],
      WFWorkflowHasOutputFallback: false,
      WFWorkflowHasShortcutInputVariables: false,
    },
    [
      comment(`到公司检查 v${version}：工作日 8:15-8:27 每 2 分钟触发；到公司后打开 E-Mobile7，每天只成功一次。`),
      distanceShortcutName,
      setVariable(DISTANCE_SHORTCUT, outputOf(distanceShortcutName)),
      workdayCheck,
      setVariable(WORKDAY_STATE, outputOf(workdayCheck)),
      ifEquals(WORKDAY_STATE, '非工作日', [exit()]),
      flagCheck,
      setVariable(FLAG_STATE, outputOf(flagCheck)),
      ifEquals(FLAG_STATE, '已执行', [exit()]),
      distance,
      distanceNumber,
      setVariable(DISTANCE, outputOf(distanceNumber)),
      ifLessThan(DISTANCE, 0.8, [
        showNotification({
          title: '已到公司',
          body: '正在打开 E-Mobile7；若手机锁屏请解锁，2 分钟后自动重试。',
        }),
        vibrate(),
        runShortcut('标记今日已执行'),
        openApp(TARGET_APP),
      ]),
    ],
  );
}
