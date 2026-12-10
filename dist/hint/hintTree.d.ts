/**
 * @fileoverview Parent links between hints. Hints portal into the
 * environment's container, so a card opened from inside another card is
 * not inside it in the DOM: the pointer leaves the parent on its way in,
 * and a tap in the nested card lands outside the parent. Each hint holds a
 * node, linked to the node of the hint it renders in through framework
 * context, which follows the component tree. A parent refuses to close
 * while a nested hint is open and closes once the last one does, unless
 * the pointer came back to it. Closing a parent closes what it holds.
 *
 * @module packages/core/src/hint/hintTree
 * @version 1.0.0
 * @author Typeir
 * @since 0.1.0
 */
import type { RootNode } from '../base/environment.js';
/**
 * What a node asks of the hint that owns it.
 *
 * @interface HintHandle
 * @property {() => void} close - Closes the hint.
 * @property {() => boolean} leaving - Whether Zag still waits to close it after the pointer left.
 * @property {() => readonly string[]} ids - Ids of its trigger and positioner.
 */
export interface HintHandle {
    readonly close: () => void;
    readonly leaving: () => boolean;
    readonly ids: () => readonly string[];
}
/**
 * One hint's place in the tree of open hints.
 *
 * @class HintNode
 */
export declare class HintNode {
    #private;
    /**
     * Node of the hint this one renders in, `undefined` at the top.
     *
     * @type {HintNode | undefined}
     */
    readonly parent: HintNode | undefined;
    /**
     * @param {HintNode} [parent] - Node of the hint this one renders in.
     */
    constructor(parent?: HintNode);
    /**
     * The innermost attached hint whose own trigger or positioner holds
     * `target`: the parent a hint shown for `target` renders in.
     *
     * @param {RootNode} root - Root node holding the elements.
     * @param {EventTarget | null} target - Element a hint is shown for.
     * @returns {HintNode | undefined} Innermost node, if any.
     */
    static around(root: RootNode, target: EventTarget | null): HintNode | undefined;
    /**
     * Binds the owning hint and joins the parent.
     *
     * @param {HintHandle} handle - Close, leave check, ids.
     * @returns {() => void} Leaves the tree.
     */
    attach(handle: HintHandle): () => void;
    /**
     * Whether an open-state request from Zag may go through. A close while a
     * nested hint is open is refused and remembered.
     *
     * @param {boolean} open - Requested state.
     * @returns {boolean} True to apply it.
     */
    request(open: boolean): boolean;
    /**
     * Records the hint's open state. A close closes the hints it holds and
     * lets the parent finish a close it refused.
     *
     * @param {boolean} open - Whether the hint shows.
     * @returns {void}
     */
    report(open: boolean): void;
    /**
     * Ids of this hint's trigger and positioner and of every hint it holds.
     *
     * @returns {readonly string[]} Element ids.
     */
    ids(): readonly string[];
    /**
     * Whether `target` sits in this hint's trigger or positioner, or in
     * those of a hint it holds.
     *
     * @param {RootNode} root - Root node holding the elements.
     * @param {EventTarget | null} target - Element to look for.
     * @returns {boolean} True when inside.
     */
    holds(root: RootNode, target: EventTarget | null): boolean;
    /**
     * Whether a hint nested in this one is open.
     *
     * @returns {boolean} True while one shows.
     */
    nested(): boolean;
}
