import type { ReactNode } from "react";
import styles from "./Editor.module.css";

type EditorProps = {
  title: ReactNode;
  note?: ReactNode;
  /** The buttons in the bar. */
  actions?: ReactNode;
  /** What lies on the canvas. */
  children: ReactNode;
  /** The card that floats over the lower edge of the canvas. */
  strip?: ReactNode;
  /** The settings on the right, and the one number at their foot. */
  panel: ReactNode;
  footer?: ReactNode;
  panelLabel: string;
};

/** Every office page is an editor: a bar, the canvas with its dots, the settings on the right. */
export function Editor({ title, note, actions, children, strip, panel, footer, panelLabel }: EditorProps) {
  return (
    <div className={styles.editor}>
      <header className={styles.bar}>
        <h1>{title}</h1>
        {note && <p>{note}</p>}
        {actions && <div className={styles.actions}>{actions}</div>}
      </header>
      <div className={`dots ${styles.canvas}`}>
        <div className={styles.work}>{children}</div>
        {strip && <div className={styles.strip}>{strip}</div>}
      </div>
      <aside className={styles.panel} aria-label={panelLabel}>
        {panel}
        {footer && <footer>{footer}</footer>}
      </aside>
    </div>
  );
}
