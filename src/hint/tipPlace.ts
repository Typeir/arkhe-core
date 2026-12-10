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
import { isElement } from '../base/dom.js';
import { partAttrs } from '../base/parts.js';
import { RICH_TIP_ATTR, TIP_ATTR, TIP_TARGET, tipLines } from './tip.js';

/**
 * Pixels kept between the tail's centre and a corner of the tip.
 *
 * @constant TAIL_INSET
 * @type {number}
 */
export const TAIL_INSET = 12;

/**
 * The tip target `node` sits in, if any.
 *
 * @function tipTargetOf
 * @param {unknown} node - Event target.
 * @returns {Element | null} Target.
 */
export function tipTargetOf(node: unknown): Element | null {
  return isElement(node) ? node.closest(TIP_TARGET) : null;
}

/**
 * Whether `node` is inside `element`.
 *
 * @function within
 * @param {Element | null} element - Container, if any.
 * @param {unknown} node - Node to look for.
 * @returns {boolean} Inside.
 */
export function within(element: Element | null, node: unknown): boolean {
  return element !== null && isElement(node) && element.contains(node);
}

/**
 * The rich tip element a target names; null for a plain target, or when
 * the element is missing or is no hint popover.
 *
 * @function richTipOf
 * @param {RootNode} root - Root node holding the element.
 * @param {Element} target - Tip target.
 * @returns {HTMLElement | null} Rich tip element.
 */
export function richTipOf(root: RootNode, target: Element): HTMLElement | null {
  const id = target.getAttribute(RICH_TIP_ATTR);
  if (id === null || id === '') return null;
  const tip = root.getElementById(id);
  return tip?.getAttribute('popover') === 'hint' ? tip : null;
}

/**
 * A plain target's text; empty for a rich target or none.
 *
 * @function plainTextOf
 * @param {Element} target - Tip target.
 * @returns {string} Text.
 */
export function plainTextOf(target: Element): string {
  if (!target.hasAttribute(TIP_ATTR)) return '';
  return target.getAttribute('aria-description') ?? '';
}

/**
 * Writes a plain tip's text into the shared tip: a heading line, when
 * there are several, then the body, which keeps its line breaks.
 *
 * @function fillTip
 * @param {HTMLElement} tip - The shared tip element.
 * @param {string} text - Tip text.
 * @returns {void}
 */
export function fillTip(tip: HTMLElement, text: string): void {
  const { heading, body } = tipLines(text);
  const doc = tip.ownerDocument;
  const line = (part: string, value: string) => {
    const span = doc.createElement('span');
    for (const [name, attr] of Object.entries(partAttrs('hint-tip', part))) {
      span.setAttribute(name, attr);
    }
    span.textContent = value;
    return span;
  };
  tip.replaceChildren(
    ...(heading ? [line('heading', heading)] : []),
    line('body', body),
  );
}

/**
 * Gives the proxy the box of `target`, in viewport pixels.
 *
 * @function coverTarget
 * @param {HTMLElement} anchor - The layer's proxy anchor.
 * @param {Element} target - Tip target.
 * @returns {void}
 */
export function coverTarget(anchor: HTMLElement, target: Element): void {
  const box = target.getBoundingClientRect();
  anchor.style.setProperty('--tip-x', `${box.left}px`);
  anchor.style.setProperty('--tip-y', `${box.top}px`);
  anchor.style.setProperty('--tip-w', `${box.width}px`);
  anchor.style.setProperty('--tip-h', `${box.height}px`);
}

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
export function sideOf(box: DOMRectReadOnly, at: DOMRectReadOnly): TipSide {
  if (box.bottom <= at.top + 1) return 'top';
  if (box.top >= at.bottom - 1) return 'bottom';
  return box.right <= at.left + 1 ? 'left' : 'right';
}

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
export function aimTail(tip: HTMLElement, anchor: HTMLElement): void {
  const at = anchor.getBoundingClientRect();
  const box = tip.getBoundingClientRect();
  const clamp = (value: number, size: number) =>
    Math.max(TAIL_INSET, Math.min(value, size - TAIL_INSET));
  const x = clamp(at.left + at.width / 2 - box.left, box.width);
  const y = clamp(at.top + at.height / 2 - box.top, box.height);
  tip.setAttribute('data-side', sideOf(box, at));
  tip.style.setProperty('--tip-tail-x', `${x}px`);
  tip.style.setProperty('--tip-tail-y', `${y}px`);
}
