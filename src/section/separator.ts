/**
 * @fileoverview Separator: a focusable bar between two panes that resizes
 * the one it controls, by pointer drag, arrow keys, Home, End, Enter and
 * double-click. Sizes are pixels of travel, so panes can stack. The host
 * owns the pane and applies the size; the bar only reports it.
 *
 * @todo Several bars that meet: a corner handle where a vertical and a
 * horizontal bar cross, one pointer-down starting both drags, as the
 * orthogonal sashes in VS Code do. A host may lay out more than one bar.
 *
 * @module packages/core/src/section/separator
 * @version 1.0.0
 * @author Typeir
 * @since 0.5.0
 */

/**
 * Way the bar lies: a vertical bar sits between columns and moves sideways.
 *
 * @typedef {'vertical' | 'horizontal'} SeparatorOrientation
 */
export type SeparatorOrientation = 'vertical' | 'horizontal';

/**
 * Pixels an arrow key moves the bar when the host names no step.
 *
 * @constant SEPARATOR_STEP
 * @type {number}
 */
export const SEPARATOR_STEP = 16;

/**
 * Times the step grows with Shift held.
 *
 * @constant SEPARATOR_SHIFT
 * @type {number}
 */
export const SEPARATOR_SHIFT = 4;

/**
 * Bounds and bearing of one separator.
 *
 * @interface SeparatorRules
 * @property {number} min - Smallest size, px.
 * @property {number} max - Largest size, px.
 * @property {number} defaultValue - Size a reset returns to, px.
 * @property {number} step - Arrow key step, px.
 * @property {SeparatorOrientation} orientation - Way the bar lies.
 * @property {boolean} reverse - The pane sits after the bar, so travel towards the start grows it.
 */
export interface SeparatorRules {
  readonly min: number;
  readonly max: number;
  readonly defaultValue: number;
  readonly step: number;
  readonly orientation: SeparatorOrientation;
  readonly reverse: boolean;
}

/**
 * A key press on the bar.
 *
 * @interface SeparatorKey
 * @property {string} key - `KeyboardEvent.key`.
 * @property {boolean} shift - Shift is held.
 * @property {1 | -1} sign - 1 when travel towards the right or bottom grows the pane.
 */
export interface SeparatorKey {
  readonly key: string;
  readonly shift: boolean;
  readonly sign: 1 | -1;
}

/**
 * Attributes of the bar that both ports spread.
 *
 * @interface SeparatorAttrs
 * @property {'separator'} role - Window splitter role.
 * @property {SeparatorOrientation} aria-orientation - Way the bar lies.
 * @property {number} aria-valuenow - Size now, px.
 * @property {number} aria-valuemin - Smallest size, px.
 * @property {number} aria-valuemax - Largest size, px.
 * @property {string} aria-label - Accessible name.
 * @property {string | undefined} aria-controls - Id of the pane resized.
 * @property {SeparatorOrientation} data-orientation - Way the bar lies, for styles.
 */
export interface SeparatorAttrs {
  readonly role: 'separator';
  readonly 'aria-orientation': SeparatorOrientation;
  readonly 'aria-valuenow': number;
  readonly 'aria-valuemin': number;
  readonly 'aria-valuemax': number;
  readonly 'aria-label': string;
  readonly 'aria-controls': string | undefined;
  readonly 'data-orientation': SeparatorOrientation;
}

/**
 * What a port hands SeparatorDrag, each read when needed.
 *
 * @interface SeparatorDragInput
 * @property {() => HTMLElement | null} bar - The separator element.
 * @property {() => number} value - Size now, px.
 * @property {() => SeparatorRules} rules - Bounds and bearing.
 * @property {(value: number) => void} change - The size changed.
 * @property {(value: number) => void} commit - A drag, key press or reset has ended at this size.
 */
export interface SeparatorDragInput {
  readonly bar: () => HTMLElement | null;
  readonly value: () => number;
  readonly rules: () => SeparatorRules;
  readonly change: (value: number) => void;
  readonly commit: (value: number) => void;
}

/**
 * Clamps `value` into `[min, max]` and rounds it to whole pixels.
 *
 * @function clampSize
 * @param {number} value - Size, px.
 * @param {number} min - Smallest size, px.
 * @param {number} max - Largest size, px.
 * @returns {number} Clamped size.
 */
export function clampSize(value: number, min: number, max: number): number {
  return Math.round(Math.min(max, Math.max(min, value)));
}

/**
 * Returns the attributes of a separator bar.
 *
 * @function separatorAttrs
 * @param {number} value - Size now, px.
 * @param {SeparatorRules} rules - Bounds and bearing.
 * @param {string} label - Accessible name.
 * @param {string} [controls] - Id of the pane resized.
 * @returns {SeparatorAttrs} Attributes to spread on the bar.
 */
export function separatorAttrs(
  value: number,
  rules: SeparatorRules,
  label: string,
  controls?: string,
): SeparatorAttrs {
  return {
    role: 'separator',
    'aria-orientation': rules.orientation,
    'aria-valuenow': value,
    'aria-valuemin': rules.min,
    'aria-valuemax': rules.max,
    'aria-label': label,
    'aria-controls': controls,
    'data-orientation': rules.orientation,
  };
}

/**
 * Returns the size a key press asks for, or `null` when the key is not the
 * bar's. Arrows along the bar's travel step it, Home and End go to the
 * bounds, Enter resets.
 *
 * @function separatorKey
 * @param {SeparatorKey} press - Key, Shift and bearing.
 * @param {number} value - Size now, px.
 * @param {SeparatorRules} rules - Bounds and bearing.
 * @returns {number | null} Clamped size, or `null`.
 */
export function separatorKey(
  press: SeparatorKey,
  value: number,
  rules: SeparatorRules,
): number | null {
  const vertical = rules.orientation === 'vertical';
  const by = rules.step * (press.shift ? SEPARATOR_SHIFT : 1) * press.sign;
  const targets: Readonly<Partial<Record<string, number>>> = {
    [vertical ? 'ArrowRight' : 'ArrowDown']: value + by,
    [vertical ? 'ArrowLeft' : 'ArrowUp']: value - by,
    Home: rules.min,
    End: rules.max,
    Enter: rules.defaultValue,
  };
  const target = targets[press.key];
  if (target === undefined) return null;
  return clampSize(target, rules.min, rules.max);
}

/**
 * Drags, steps and resets one separator.
 *
 * @class SeparatorDrag
 */
export class SeparatorDrag {
  /**
   * Element and port callbacks.
   *
   * @type {SeparatorDragInput}
   */
  readonly #input: SeparatorDragInput;

  /**
   * Id of the pressing pointer, `null` when none presses.
   *
   * @type {number | null}
   */
  #pointer: number | null = null;

  /**
   * Pointer coordinate along the travel when the press began.
   *
   * @type {number}
   */
  #start = 0;

  /**
   * Size when the press began, px.
   *
   * @type {number}
   */
  #from = 0;

  /**
   * Size last reported during the press, px.
   *
   * @type {number}
   */
  #last = 0;

  /**
   * @param {SeparatorDragInput} input - Element and port callbacks.
   */
  constructor(input: SeparatorDragInput) {
    this.#input = input;
  }

  /**
   * Starts listening on the bar. Returns how to stop.
   *
   * @returns {() => void} Stops listening.
   */
  attach(): () => void {
    const bar = this.#input.bar();
    if (!bar) return () => undefined;
    bar.addEventListener('pointerdown', this.#press);
    bar.addEventListener('pointermove', this.#move);
    bar.addEventListener('pointerup', this.#end);
    bar.addEventListener('pointercancel', this.#end);
    bar.addEventListener('lostpointercapture', this.#end);
    bar.addEventListener('keydown', this.#key);
    bar.addEventListener('dblclick', this.#reset);
    return () => {
      this.#end();
      bar.removeEventListener('pointerdown', this.#press);
      bar.removeEventListener('pointermove', this.#move);
      bar.removeEventListener('pointerup', this.#end);
      bar.removeEventListener('pointercancel', this.#end);
      bar.removeEventListener('lostpointercapture', this.#end);
      bar.removeEventListener('keydown', this.#key);
      bar.removeEventListener('dblclick', this.#reset);
    };
  }

  /**
   * 1 when travel towards the right or bottom grows the pane: flipped by
   * `reverse`, and for a vertical bar by a right-to-left line.
   *
   * @returns {1 | -1} Bearing.
   */
  #sign(): 1 | -1 {
    const bar = this.#input.bar();
    const rules = this.#input.rules();
    const view = bar?.ownerDocument.defaultView;
    const rtl =
      rules.orientation === 'vertical' &&
      bar !== null &&
      view?.getComputedStyle(bar).direction === 'rtl';
    return rules.reverse === rtl ? 1 : -1;
  }

  /**
   * Pointer coordinate along the bar's travel.
   *
   * @param {PointerEvent} event - Pointer event.
   * @returns {number} `clientX` for a vertical bar, else `clientY`.
   */
  #along(event: PointerEvent): number {
    return this.#input.rules().orientation === 'vertical'
      ? event.clientX
      : event.clientY;
  }

  /**
   * Reports `value` when it differs from the size now.
   *
   * @param {number} value - Clamped size, px.
   * @returns {void}
   */
  #change(value: number): void {
    if (value !== this.#input.value()) this.#input.change(value);
  }

  /**
   * Starts a drag on a primary press and captures the pointer.
   *
   * @param {PointerEvent} event - Press on the bar.
   * @returns {void}
   */
  readonly #press = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    const bar = this.#input.bar();
    if (!bar) return;
    this.#pointer = event.pointerId;
    this.#start = this.#along(event);
    this.#from = this.#input.value();
    this.#last = this.#from;
    bar.setPointerCapture?.(event.pointerId);
    bar.setAttribute('data-dragging', '');
    event.preventDefault();
  };

  /**
   * Follows the pressing pointer.
   *
   * @param {PointerEvent} event - Pointer move on the bar.
   * @returns {void}
   */
  readonly #move = (event: PointerEvent): void => {
    if (event.pointerId !== this.#pointer) return;
    const { min, max } = this.#input.rules();
    const travel = (this.#along(event) - this.#start) * this.#sign();
    const next = clampSize(this.#from + travel, min, max);
    if (next === this.#last) return;
    this.#last = next;
    this.#input.change(next);
  };

  /**
   * Ends the press, releases the pointer and reports the final size.
   *
   * @returns {void}
   */
  readonly #end = (): void => {
    const pointer = this.#pointer;
    if (pointer === null) return;
    this.#pointer = null;
    const bar = this.#input.bar();
    if (bar?.hasPointerCapture?.(pointer)) bar.releasePointerCapture(pointer);
    bar?.removeAttribute('data-dragging');
    this.#input.commit(this.#last);
  };

  /**
   * Steps, bounds or resets the size from the keyboard.
   *
   * @param {KeyboardEvent} event - Key press on the bar.
   * @returns {void}
   */
  readonly #key = (event: KeyboardEvent): void => {
    const target = separatorKey(
      { key: event.key, shift: event.shiftKey, sign: this.#sign() },
      this.#input.value(),
      this.#input.rules(),
    );
    if (target === null) return;
    event.preventDefault();
    this.#change(target);
    this.#input.commit(target);
  };

  /**
   * Returns the pane to its default size.
   *
   * @returns {void}
   */
  readonly #reset = (): void => {
    const { min, max, defaultValue } = this.#input.rules();
    const target = clampSize(defaultValue, min, max);
    this.#change(target);
    this.#input.commit(target);
  };
}
