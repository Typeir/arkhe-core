/**
 * @fileoverview Where a delegated tip shows and what it says. An SVG mark
 * cannot be a CSS anchor, nor a popover's `source` (Chromium 156 accepts
 * only an HTML element there), so one invisible fixed proxy per layer takes
 * the mark's box on show and anchors the tip: CSS then places and flips it.
 * The tail is drawn by CSS on the tip's edge; once the tip is placed,
 * script says which side it ended on and where along the edge the mark's
 * centre falls. An anchored container query could turn the tail, but
 * Lightning CSS, which minifies CSS in Vite, rejects its prelude.
 *
 * @module packages/core/src/hint/tipPlace
 * @version 1.0.0
 * @author Typeir
 * @since 0.5.0
 */
import type { RootNode } from '../base/environment.js';
/**
 * Pixels kept between the tail's centre and a corner of the tip.
 *
 * @constant TAIL_INSET
 * @type {number}
 */
export declare const TAIL_INSET = 12;
/**
 * The tip target `node` sits in, if any.
 *
 * @function tipTargetOf
 * @param {unknown} node - Event target.
 * @returns {Element | null} Target.
 */
export declare function tipTargetOf(node: unknown): Element | null;
/**
 * Whether `node` is inside `element`.
 *
 * @function within
 * @param {Element | null} element - Container, if any.
 * @param {unknown} node - Node to look for.
 * @returns {boolean} Inside.
 */
export declare function within(element: Element | null, node: unknown): boolean;
/**
 * The rich tip element a target names; null for a plain target, or when
 * the element is missing or is no hint popover.
 *
 * @function richTipOf
 * @param {RootNode} root - Root node holding the element.
 * @param {Element} target - Tip target.
 * @returns {HTMLElement | null} Rich tip element.
 */
export declare function richTipOf(root: RootNode, target: Element): HTMLElement | null;
/**
 * A plain target's text; empty for a rich target or none.
 *
 * @function plainTextOf
 * @param {Element} target - Tip target.
 * @returns {string} Text.
 */
export declare function plainTextOf(target: Element): string;
/**
 * Writes a plain tip's text into the shared tip: a heading line, when
 * there are several, then the body, which keeps its line breaks.
 *
 * @function fillTip
 * @param {HTMLElement} tip - The shared tip element.
 * @param {string} text - Tip text.
 * @returns {void}
 */
export declare function fillTip(tip: HTMLElement, text: string): void;
/**
 * Gives the proxy the box of `target`, in viewport pixels.
 *
 * @function coverTarget
 * @param {HTMLElement} anchor - The layer's proxy anchor.
 * @param {Element} target - Tip target.
 * @returns {void}
 */
export declare function coverTarget(anchor: HTMLElement, target: Element): void;
/**
 * Side of the mark a placed tip ended on, after any flip.
 *
 * @typedef {'top' | 'bottom' | 'left' | 'right'} TipSide
 */
export type TipSide = 'top' | 'bottom' | 'left' | 'right';
/**
 * The side of `at` that `box` sits on.
 *
 * @function sideOf
 * @param {DOMRectReadOnly} box - The placed tip.
 * @param {DOMRectReadOnly} at - The proxy anchor.
 * @returns {TipSide} Side.
 */
export declare function sideOf(box: DOMRectReadOnly, at: DOMRectReadOnly): TipSide;
/**
 * Turns the placed tip's tail to the mark: `data-side` names the side the
 * tip ended on, flips included, `--tip-tail-x` and `--tip-tail-y` where
 * along the edge the proxy's centre falls, kept clear of the corners.
 *
 * @function aimTail
 * @param {HTMLElement} tip - The shown tip.
 * @param {HTMLElement} anchor - The layer's proxy anchor.
 * @returns {void}
 */
export declare function aimTail(tip: HTMLElement, anchor: HTMLElement): void;
