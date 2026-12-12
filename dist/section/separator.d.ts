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
export declare const SEPARATOR_STEP = 16;
/**
 * Times the step grows with Shift held.
 *
 * @constant SEPARATOR_SHIFT
 * @type {number}
 */
export declare const SEPARATOR_SHIFT = 4;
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
export declare function clampSize(value: number, min: number, max: number): number;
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
export declare function separatorAttrs(value: number, rules: SeparatorRules, label: string, controls?: string): SeparatorAttrs;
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
export declare function separatorKey(press: SeparatorKey, value: number, rules: SeparatorRules): number | null;
/**
 * Drags, steps and resets one separator.
 *
 * @class SeparatorDrag
 */
export declare class SeparatorDrag {
    #private;
    /**
     * @param {SeparatorDragInput} input - Element and port callbacks.
     */
    constructor(input: SeparatorDragInput);
    /**
     * Starts listening on the bar. Returns how to stop.
     *
     * @returns {() => void} Stops listening.
     */
    attach(): () => void;
}
