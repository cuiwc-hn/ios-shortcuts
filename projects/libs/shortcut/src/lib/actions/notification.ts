import { type Action, type TextTemplate, rawAction } from '../step';

export function alert({ title, message }: { title: string | TextTemplate; message: string | TextTemplate }): Action {
  return rawAction('is.workflow.actions.alert', { WFAlertActionMessage: message, WFAlertActionTitle: title });
}

/** A notification banner. It cannot open an app on tap; use it to prompt the user to unlock. */
export function showNotification({
  title,
  body,
  playSound = true,
}: {
  title: string | TextTemplate;
  body: string | TextTemplate;
  playSound?: boolean;
}): Action {
  return rawAction('is.workflow.actions.notification', {
    WFNotificationActionBody: body,
    WFNotificationActionSound: playSound,
    WFNotificationActionTitle: title,
  });
}
