import {
  type Action,
  type Block,
  type Reference,
  type Step,
  type TextTemplate,
  type VariableReference,
  controlFlow,
  rawAction,
} from '../step';

export type MenuItem = [title: string, steps: Step[]];

/** Shortcuts' code for the "is" comparison, the only one AI Response uses. */
const CONDITION_IS = 4;
const CONDITION_IS_LESS_THAN = 0;
const CONDITION_CONTAINS = 99;

export function comment(message: string): Action {
  return rawAction('is.workflow.actions.comment', { WFCommentActionText: message });
}

export function setVariable(target: VariableReference, value: Reference): Action {
  return rawAction('is.workflow.actions.setvariable', { WFInput: value, WFVariableName: target.name });
}

export function ask({ prompt, inputType }: { prompt: string; inputType?: string }): Action {
  return rawAction(
    'is.workflow.actions.ask',
    { WFAskActionPrompt: prompt, ...(inputType === undefined ? {} : { WFInputType: inputType }) },
    { outputName: 'Ask for Input' },
  );
}

export function list(items: string[]): Action {
  return rawAction('is.workflow.actions.list', { WFItems: items }, { outputName: 'List' });
}

export function chooseFromList(input: Reference): Action {
  return rawAction('is.workflow.actions.choosefromlist', { WFInput: input }, { outputName: 'Selected Item' });
}

export function menu(prompt: string, items: MenuItem[]): Block {
  return controlFlow(
    'is.workflow.actions.choosefrommenu',
    { WFMenuItems: items.map(([title]) => title), WFMenuPrompt: prompt },
    items.map(([title, steps]) => ({ marker: { WFMenuItemTitle: title }, steps })),
  );
}

/** Shortcuts stores both bounds as strings. */
export function randomNumber({ minimum, maximum }: { minimum: number; maximum: number }): Action {
  return rawAction(
    'is.workflow.actions.number.random',
    { WFRandomNumberMaximum: String(maximum), WFRandomNumberMinimum: String(minimum) },
    { outputName: 'Random Number' },
  );
}

/**
 * A number is compared as a number and a string as text, each under the key Shortcuts uses for it. Shortcuts' Otherwise
 * action holds no parameters, so its marker is empty.
 */
export function ifEquals(
  input: Reference,
  value: string | number,
  steps: Step[],
  { otherwise }: { otherwise?: Step[] } = {},
): Block {
  return controlFlow(
    'is.workflow.actions.conditional',
    {
      WFCondition: CONDITION_IS,
      WFInput: { Type: 'Variable', Variable: input },
      ...(typeof value === 'number' ? { WFNumberValue: String(value) } : { WFConditionalActionString: value }),
    },
    [{ steps }, ...(otherwise === undefined ? [] : [{ marker: {}, steps: otherwise }])],
  );
}

export function exit(): Action {
  return rawAction('is.workflow.actions.exit', {});
}

/** Stop and Output: ends the shortcut, returning the value to a calling shortcut. */
export function stopAndOutput(value: TextTemplate): Action {
  return rawAction('is.workflow.actions.output', { WFOutput: value });
}

export function getDictionaryValue(
  input: Reference,
  key: string | TextTemplate,
  { valueType }: { valueType?: string } = {},
): Action {
  return rawAction(
    'is.workflow.actions.getvalueforkey',
    {
      WFDictionaryKey: key,
      ...(valueType === undefined ? {} : { WFGetDictionaryValueType: valueType }),
      WFInput: input,
    },
    { outputName: 'Dictionary Value' },
  );
}

/** If the input text contains the given text (which may embed variable references). */
export function ifContains(
  input: Reference,
  value: string | TextTemplate,
  steps: Step[],
  { otherwise }: { otherwise?: Step[] } = {},
): Block {
  return controlFlow(
    'is.workflow.actions.conditional',
    {
      WFCondition: CONDITION_CONTAINS,
      WFConditionalActionString: value,
      WFInput: { Type: 'Variable', Variable: input },
    },
    [{ steps }, ...(otherwise === undefined ? [] : [{ marker: {}, steps: otherwise }])],
  );
}

/** If the input number is less than the given number. */
export function ifLessThan(
  input: Reference,
  value: number | TextTemplate,
  steps: Step[],
  { otherwise }: { otherwise?: Step[] } = {},
): Block {
  return controlFlow(
    'is.workflow.actions.conditional',
    {
      WFCondition: CONDITION_IS_LESS_THAN,
      WFInput: { Type: 'Variable', Variable: input },
      // A variable threshold must ride in a text token; a bare attachment leaves the field empty on device.
      WFNumberValue: typeof value === 'number' ? String(value) : value,
    },
    [{ steps }, ...(otherwise === undefined ? [] : [{ marker: {}, steps: otherwise }])],
  );
}
