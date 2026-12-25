import { TOKEN, type Action, type Reference, type TextTemplate, rawAction } from '../step';

/** Open an app by bundle identifier, e.g. `com.weaver.emobile7`. Fails while the device is locked. */
export function openApp(bundleId: string): Action {
  return rawAction('is.workflow.actions.openapp', { WFAppIdentifier: bundleId });
}

/**
 * Run another shortcut already in the user's library, by name. Referencing a personal shortcut
 * (such as one holding a private location) keeps that data out of this shortcut's file.
 */
export function runShortcut(name: string | TextTemplate): Action {
  return rawAction(
    'is.workflow.actions.runworkflow',
    {
      WFWorkflowName: name,
      // On-device Shortcuts also stores a WFWorkflow reference alongside the name.
      ...(typeof name === 'string' ? { WFWorkflow: { workflowName: name, isSelf: false } } : {}),
    },
    { outputName: 'Shortcut Result' },
  );
}

export function vibrate(): Action {
  return rawAction('is.workflow.actions.vibrate', {});
}

export function currentDate(): Action {
  return rawAction('is.workflow.actions.date', { WFDateActionMode: 'Current Date' }, { outputName: 'Date' });
}

/** Format a date with a custom pattern such as `yyyy-MM-dd`. */
export function formatDate(input: Reference, pattern: string): Action {
  return rawAction(
    'is.workflow.actions.format.date',
    {
      // WFDate is a text-token string, not a bare attachment, and the custom pattern
      // lives in WFDateFormatString with WFDateFormat set to the literal 'Custom'.
      WFDate: { [TOKEN]: 'text', segments: [input] },
      WFDateFormat: pattern,
      WFDateFormatString: pattern,
      WFDateFormatStyle: 'Custom',
    },
    { outputName: 'Formatted Date' },
  );
}

/**
 * Read a file from the Shortcuts folder in iCloud Drive. With `errorIfNotFound: false` a missing
 * file yields no output instead of stopping the shortcut - what a first-run flag check needs.
 */
export function getFile(path: string, { errorIfNotFound = true }: { errorIfNotFound?: boolean } = {}): Action {
  return rawAction(
    'is.workflow.actions.documentpicker.open',
    { WFFileErrorIfNotFound: errorIfNotFound, WFFileStorageService: 'iCloud Drive', WFGetFilePath: path, WFShowFilePicker: false },
    { outputName: 'File' },
  );
}

/** Save content to a path in the Shortcuts folder in iCloud Drive, without asking where. */
export function saveFile(path: string, content: Reference, { overwrite = true }: { overwrite?: boolean } = {}): Action {
  return rawAction('is.workflow.actions.documentpicker.save', {
    WFAskWhereToSave: false,
    WFFileDestinationPath: path,
    WFInput: content,
    WFFileStorageService: 'iCloud Drive',
    WFSaveFileOverwrite: overwrite,
  });
}

/**
 * Append text to a file in the Shortcuts folder in iCloud Drive, creating it when missing.
 * Appending nothing is the reliable way to ensure a flag file exists before reading it:
 * Get File still errors on a missing file even with "Error If Not Found" switched off.
 */
export function appendFile(path: string, content: Reference): Action {
  return rawAction(
    'is.workflow.actions.file.append',
    {
      WFAppendFileWriteMode: 'Append',
      WFAppendOnNewLine: true,
      WFFilePath: path,
      WFFileStorageService: 'iCloud Drive',
      WFInput: content,
    },
    { outputName: 'Appended File' },
  );
}

/** Extract numbers from input, e.g. turn a measurement distance into a plain number for comparison. */
export function getNumbersFromInput(input: Reference): Action {
  return rawAction('is.workflow.actions.detect.number', { WFInput: input }, { outputName: 'Numbers' });
}
