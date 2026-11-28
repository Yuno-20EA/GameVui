export interface KeyboardCaptureTarget {
  setEnabled(enabled: boolean): void;
}

const INTERACTIVE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/**
 * Determines whether a DOM element should pause Phaser keyboard capture.
 */
export function isInteractiveFocusElement(element: Element | null): boolean {
  if (element === null) {
    return false;
  }

  if (INTERACTIVE_TAGS.has(element.tagName)) {
    return true;
  }

  const htmlEl = element as HTMLElement;
  if (htmlEl.isContentEditable || element.getAttribute('contenteditable') === 'true') {
    return true;
  }

  return element.closest('.dom-overlay-interactive') !== null;
}

/**
 * Automatically disables Phaser WASD/hotkey capture whenever a DOM input,
 * textarea, or `.dom-overlay-interactive` region holds focus.
 */
export class InputFocusManager {
  private readonly doc: Document;
  private target: KeyboardCaptureTarget | null = null;
  private isPhaserKeyboardEnabled = true;

  private readonly handleFocusIn = (event: FocusEvent): void => {
    const active = (event.target as Element | null) ?? this.doc.activeElement;
    if (isInteractiveFocusElement(active)) {
      this.applyKeyboardState(false);
    }
  };

  private readonly handleFocusOut = (): void => {
    queueMicrotask(() => {
      const nextActive = this.doc.activeElement;
      if (!isInteractiveFocusElement(nextActive)) {
        this.applyKeyboardState(true);
      }
    });
  };

  public constructor(doc: Document = document) {
    this.doc = doc;
    this.doc.addEventListener('focusin', this.handleFocusIn);
    this.doc.addEventListener('focusout', this.handleFocusOut);
  }

  public attachKeyboardTarget(target: KeyboardCaptureTarget | null): void {
    this.target = target;
    if (target !== null) {
      const shouldEnable = !isInteractiveFocusElement(this.doc.activeElement);
      this.applyKeyboardState(shouldEnable);
    }
  }

  public isKeyboardEnabled(): boolean {
    return this.isPhaserKeyboardEnabled;
  }

  public destroy(): void {
    this.doc.removeEventListener('focusin', this.handleFocusIn);
    this.doc.removeEventListener('focusout', this.handleFocusOut);
    this.target = null;
  }

  private applyKeyboardState(enabled: boolean): void {
    this.isPhaserKeyboardEnabled = enabled;
    this.target?.setEnabled(enabled);
  }
}
