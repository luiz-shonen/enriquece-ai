/** `danger` for actions that delete, remove or cancel something; `default` otherwise. */
export type EnrConfirmDialogTone = 'default' | 'danger';

/** Icons the confirm dialog can show in its badge (a subset of the Enr icon map). */
export type EnrConfirmDialogIcon =
  | 'delete_outline'
  | 'block'
  | 'cancel'
  | 'logout'
  | 'info'
  | 'error';

export interface EnrConfirmDialogData {
  readonly title: string;
  readonly message: string;
  readonly confirmLabel?: string;
  /** Label of the button that keeps things as they are, e.g. "Manter evento". */
  readonly cancelLabel?: string;
  readonly tone?: EnrConfirmDialogTone;
  /** Defaults to `delete_outline` for danger and `info` otherwise. */
  readonly icon?: EnrConfirmDialogIcon;
  /**
   * A second way forward beside the main one ("Adicionar mesmo assim" next to "Substituir"):
   * shown between "cancel" and the main button; `choose()` tells which was pressed.
   */
  readonly extraLabel?: string;
}

/** What `choose()` returns: the main button, the extra one, or neither (closed, cancelled). */
export type EnrDialogChoice = 'confirm' | 'extra' | 'cancel';

export type ConfirmDialogData = EnrConfirmDialogData;
