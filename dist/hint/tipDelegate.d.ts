/**
 * @fileoverview Delegated tips: one listener set on a root node shows a tip
 * for every element that carries the tip attributes, SVG marks included,
 * with no component or machine per target. The tip is a native `hint`
 * popover, so a press outside closes it natively, another hint replaces it,
 * and it never closes a menu or dialog. Script adds what the platform does
 * not give a mark that is no button or link: hover with the tooltip's
 * delays, keyboard focus, a tap that toggles, a pointer that may travel
 * into the tip, Escape even while a Zag layer is open (Zag cancels the key,
 * which stops the native close request), one tooltip at a time with Zag's,
 * and a place in the hint tree, so a hover card that holds the mark stays
 * open while its tip shows. Never moves focus. A scroll that moves the
 * target or a resize closes it, as Zag's tooltip does, and so does the
 * target leaving the document. The first delegate attached to a root node
 * serves it; one attached after it waits until the first has stopped.
 *
 * @module packages/core/src/hint/tipDelegate
 * @version 1.0.0
 * @author Typeir
 * @since 0.5.0
 */
import type { Placement } from '../overlay/floating.js';
import { type RootNode } from '../base/environment.js';
/**
 * What a port hands `TipDelegate`.
 *
 * @interface TipDelegateInput
 * @property {() => RootNode} getRootNode - Root node to listen on.
 * @property {() => HTMLElement | null} tip - The layer's shared plain tip; a hint popover with an id.
 * @property {() => HTMLElement | null} anchor - The layer's proxy anchor.
 * @property {Placement} placement - Side the tip prefers.
 * @property {number} openDelay - Milliseconds of hover before opening.
 * @property {number} closeDelay - Milliseconds after the pointer leaves before closing.
 */
export interface TipDelegateInput {
    readonly getRootNode: () => RootNode;
    readonly tip: () => HTMLElement | null;
    readonly anchor: () => HTMLElement | null;
    readonly placement: Placement;
    readonly openDelay: number;
    readonly closeDelay: number;
}
/**
 * Shows the tips of one root node.
 *
 * @class TipDelegate
 */
export declare class TipDelegate {
    #private;
    /**
     * @param {TipDelegateInput} input - Root, elements and timing.
     */
    constructor(input: TipDelegateInput);
    /**
     * Starts listening, behind any delegate already attached to the root.
     * Returns how to stop, which also closes the tip.
     *
     * @returns {() => void} Stops listening.
     */
    attach(): () => void;
    /**
     * Closes the tip, and drops one waiting to open.
     *
     * @returns {void}
     */
    readonly hide: () => void;
}
