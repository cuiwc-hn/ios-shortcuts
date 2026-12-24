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
  ifLessThan,
  openApp,
  outputOf,
  runShortcut,
  saveFile,
  setVariable,
  showNotification,
  text,
  textAction,
  variable,
  vibrate,
} from '@ios-shortcuts/shortcut';

const TODAY = variable('今天');
const FLAG = variable('标志');
const DISTANCE_SHORTCUT = variable('距离指令名');
const THRESHOLD_KM = variable('阈值公里');
const DISTANCE = variable('距离');
const FLAG_FILE = 'work-flag.txt';
const TARGET_APP = 'com.weaver.emobile7';

/**
 * Weekday arrival check, triggered every two minutes between 08:15 and 08:27 by automations.
 *
 * The company location never enters this file: distance comes from the user's own on-device
 * shortcut, referenced by name (an import question), so the file is safe to sign remotely.
 * The executed flag is written only after Open App, so a locked phone - where opening an app
 * fails and stops the shortcut - leaves the flag unwritten and the next trigger retries.
 */
export function shortcut({ version }: ShortcutContext): ShortcutWorkflow {
  const distanceShortcutName = textAction('获取离公司距离');
  const thresholdKm = textAction('0.8');
  const todayText = textAction(text`${TODAY}`);
  const now = currentDate();
  const today = formatDate(outputOf(now), 'yyyy-MM-dd');
  const emptyText = textAction('');
  const ensureFlagFile = appendFile(FLAG_FILE, outputOf(emptyText));
  const flagFile = getFile(FLAG_FILE, { errorIfNotFound: false });
  const flagText = getTextFromInput(outputOf(flagFile));
  const distance = runShortcut(text`${DISTANCE_SHORTCUT}`);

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
        {
          step: thresholdKm,
          Category: 'Parameter',
          DefaultValue: '0.8',
          ParameterKey: 'WFTextActionText',
          Text: '到达阈值（公里）：距离小于此值视为已到公司',
        },
      ],
      WFQuickActionSurfaces: [],
      WFWorkflowHasOutputFallback: false,
      WFWorkflowHasShortcutInputVariables: false,
    },
    [
      comment(`到公司检查 v${version}：工作日 8:15-8:27 每 2 分钟触发；到公司后打开 E-Mobile7，每天只成功一次。`),
      distanceShortcutName,
      thresholdKm,
      setVariable(DISTANCE_SHORTCUT, outputOf(distanceShortcutName)),
      setVariable(THRESHOLD_KM, outputOf(thresholdKm)),
      now,
      today,
      setVariable(TODAY, outputOf(today)),
      emptyText,
      ensureFlagFile,
      flagFile,
      flagText,
      setVariable(FLAG, outputOf(flagText)),
      ifContains(FLAG, text`${TODAY}`, [exit()]),
      distance,
      setVariable(DISTANCE, outputOf(distance)),
      ifLessThan(DISTANCE, text`${THRESHOLD_KM}`, [
        showNotification({
          title: '已到公司',
          body: '正在打开 E-Mobile7；若手机锁屏请解锁，2 分钟后自动重试。',
        }),
        vibrate(),
        openApp(TARGET_APP),
        todayText,
        saveFile(FLAG_FILE, outputOf(todayText)),
      ]),
    ],
  );
}
