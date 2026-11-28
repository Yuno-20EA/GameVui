// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  InputFocusManager,
  isInteractiveFocusElement,
} from '../InputFocusManager.js';

describe('InputFocusManager', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('identifies interactive focus elements correctly', () => {
    const input = document.createElement('input');
    const textarea = document.createElement('textarea');
    const plainDiv = document.createElement('div');
    const wrapper = document.createElement('div');
    wrapper.className = 'dom-overlay-interactive';
    const childBtn = document.createElement('button');
    wrapper.appendChild(childBtn);

    expect(isInteractiveFocusElement(input)).toBe(true);
    expect(isInteractiveFocusElement(textarea)).toBe(true);
    expect(isInteractiveFocusElement(childBtn)).toBe(true);
    expect(isInteractiveFocusElement(plainDiv)).toBe(false);
    expect(isInteractiveFocusElement(null)).toBe(false);
  });

  it('disables Phaser keyboard capture on focusin and restores it on focusout', async () => {
    const manager = new InputFocusManager(document);
    const setEnabled = vi.fn<(enabled: boolean) => void>();
    manager.attachKeyboardTarget({ setEnabled });

    const input = document.createElement('input');
    document.body.appendChild(input);

    input.focus();
    input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(setEnabled).toHaveBeenLastCalledWith(false);
    expect(manager.isKeyboardEnabled()).toBe(false);

    input.blur();
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await Promise.resolve();
    expect(setEnabled).toHaveBeenLastCalledWith(true);
    expect(manager.isKeyboardEnabled()).toBe(true);

    manager.destroy();
  });
});
