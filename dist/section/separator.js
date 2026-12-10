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
 * Clamps `value` into `[min, max]` and rounds it to whole pixels.
 *
 * @function clampSize
 * @param {number} value - Size, px.
 * @param {number} min - Smallest size, px.
 * @param {number} max - Largest size, px.
 * @returns {number} Clamped size.
 */
export function clampSize(value, min, max) {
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
export function separatorAttrs(value, rules, label, controls) {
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
export function separatorKey(press, value, rules) {
    const vertical = rules.orientation === 'vertical';
    const by = rules.step * (press.shift ? SEPARATOR_SHIFT : 1) * press.sign;
    const targets = {
        [vertical ? 'ArrowRight' : 'ArrowDown']: value + by,
        [vertical ? 'ArrowLeft' : 'ArrowUp']: value - by,
        Home: rules.min,
        End: rules.max,
        Enter: rules.defaultValue,
    };
    const target = targets[press.key];
    if (target === undefined)
        return null;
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
    #input;
    /**
     * Id of the pressing pointer, `null` when none presses.
     *
     * @type {number | null}
     */
    #pointer = null;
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
    constructor(input) {
        this.#input = input;
    }
    /**
     * Starts listening on the bar. Returns how to stop.
     *
     * @returns {() => void} Stops listening.
     */
    attach() {
        const bar = this.#input.bar();
        if (!bar)
            return () => undefined;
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
    #sign() {
        const bar = this.#input.bar();
        const rules = this.#input.rules();
        const view = bar?.ownerDocument.defaultView;
        const rtl = rules.orientation === 'vertical' &&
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
    #along(event) {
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
    #change(value) {
        if (value !== this.#input.value())
            this.#input.change(value);
    }
    /**
     * Starts a drag on a primary press and captures the pointer.
     *
     * @param {PointerEvent} event - Press on the bar.
     * @returns {void}
     */
    #press = (event) => {
        if (event.button !== 0)
            return;
        const bar = this.#input.bar();
        if (!bar)
            return;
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
    #move = (event) => {
        if (event.pointerId !== this.#pointer)
            return;
        const { min, max } = this.#input.rules();
        const travel = (this.#along(event) - this.#start) * this.#sign();
        const next = clampSize(this.#from + travel, min, max);
        if (next === this.#last)
            return;
        this.#last = next;
        this.#input.change(next);
    };
    /**
     * Ends the press, releases the pointer and reports the final size.
     *
     * @returns {void}
     */
    #end = () => {
        const pointer = this.#pointer;
        if (pointer === null)
            return;
        this.#pointer = null;
        const bar = this.#input.bar();
        if (bar?.hasPointerCapture?.(pointer))
            bar.releasePointerCapture(pointer);
        bar?.removeAttribute('data-dragging');
        this.#input.commit(this.#last);
    };
    /**
     * Steps, bounds or resets the size from the keyboard.
     *
     * @param {KeyboardEvent} event - Key press on the bar.
     * @returns {void}
     */
    #key = (event) => {
        const target = separatorKey({ key: event.key, shift: event.shiftKey, sign: this.#sign() }, this.#input.value(), this.#input.rules());
        if (target === null)
            return;
        event.preventDefault();
        this.#change(target);
        this.#input.commit(target);
    };
    /**
     * Returns the pane to its default size.
     *
     * @returns {void}
     */
    #reset = () => {
        const { min, max, defaultValue } = this.#input.rules();
        const target = clampSize(defaultValue, min, max);
        this.#change(target);
        this.#input.commit(target);
    };
}
