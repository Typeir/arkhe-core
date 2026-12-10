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
import { isNode } from '../base/dom.js';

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
export class HintNode {
  /**
   * Every attached node, for hints that join the tree by DOM position.
   *
   * @type {Set<HintNode>}
   */
  static readonly #live = new Set<HintNode>();

  /**
   * Node of the hint this one renders in, `undefined` at the top.
   *
   * @type {HintNode | undefined}
   */
  readonly parent: HintNode | undefined;

  /**
   * Nodes of the hints rendered in this one.
   *
   * @type {Set<HintNode>}
   */
  readonly #children = new Set<HintNode>();

  /**
   * The owning hint, `null` while detached.
   *
   * @type {HintHandle | null}
   */
  #handle: HintHandle | null = null;

  /**
   * Whether the hint shows, as last reported.
   *
   * @type {boolean}
   */
  #open = false;

  /**
   * A refused close waiting for nested hints: after a pointer leave
   * (`hover`), after a dismissal (`hard`), or none.
   *
   * @type {'none' | 'hover' | 'hard'}
   */
  #pending: 'none' | 'hover' | 'hard' = 'none';

  /**
   * @param {HintNode} [parent] - Node of the hint this one renders in.
   */
  constructor(parent?: HintNode) {
    this.parent = parent;
  }

  /**
   * The innermost attached hint whose own trigger or positioner holds
   * `target`: the parent a hint shown for `target` renders in.
   *
   * @param {RootNode} root - Root node holding the elements.
   * @param {EventTarget | null} target - Element a hint is shown for.
   * @returns {HintNode | undefined} Innermost node, if any.
   */
  static around(
    root: RootNode,
    target: EventTarget | null,
  ): HintNode | undefined {
    if (!isNode(target)) return undefined;
    let found: HintNode | undefined;
    for (const node of HintNode.#live) {
      const own = node.#handle?.ids() ?? [];
      const inside = own.some(
        (id) => root.getElementById(id)?.contains(target) ?? false,
      );
      if (inside && (!found || node.#depth() > found.#depth())) found = node;
    }
    return found;
  }

  /**
   * Binds the owning hint and joins the parent.
   *
   * @param {HintHandle} handle - Close, leave check, ids.
   * @returns {() => void} Leaves the tree.
   */
  attach(handle: HintHandle): () => void {
    const { parent } = this;
    this.#handle = handle;
    HintNode.#live.add(this);
    if (parent) parent.#children.add(this);
    return () => {
      this.#handle = null;
      HintNode.#live.delete(this);
      if (!parent) return;
      parent.#children.delete(this);
      parent.#settle();
    };
  }

  /**
   * Whether an open-state request from Zag may go through. A close while a
   * nested hint is open is refused and remembered.
   *
   * @param {boolean} open - Requested state.
   * @returns {boolean} True to apply it.
   */
  request(open: boolean): boolean {
    if (open) {
      this.#pending = 'none';
      return true;
    }
    if (!this.#holding()) return true;
    this.#pending = this.#handle?.leaving() ? 'hover' : 'hard';
    return false;
  }

  /**
   * Records the hint's open state. A close closes the hints it holds and
   * lets the parent finish a close it refused.
   *
   * @param {boolean} open - Whether the hint shows.
   * @returns {void}
   */
  report(open: boolean): void {
    if (open === this.#open) return;
    this.#open = open;
    if (open) return;
    this.#pending = 'none';
    for (const child of this.#children) {
      if (child.#open) child.#handle?.close();
    }
    if (this.parent) this.parent.#settle();
  }

  /**
   * Ids of this hint's trigger and positioner and of every hint it holds.
   *
   * @returns {readonly string[]} Element ids.
   */
  ids(): readonly string[] {
    return [
      ...(this.#handle?.ids() ?? []),
      ...[...this.#children].flatMap((child) => child.ids()),
    ];
  }

  /**
   * Whether `target` sits in this hint's trigger or positioner, or in
   * those of a hint it holds.
   *
   * @param {RootNode} root - Root node holding the elements.
   * @param {EventTarget | null} target - Element to look for.
   * @returns {boolean} True when inside.
   */
  holds(root: RootNode, target: EventTarget | null): boolean {
    if (!isNode(target)) return false;
    return this.ids().some(
      (id) => root.getElementById(id)?.contains(target) ?? false,
    );
  }

  /**
   * Whether a hint nested in this one is open.
   *
   * @returns {boolean} True while one shows.
   */
  nested(): boolean {
    return this.#holding();
  }

  /**
   * How many hints this one renders in.
   *
   * @returns {number} Ancestor count.
   */
  #depth(): number {
    return this.parent ? this.parent.#depth() + 1 : 0;
  }

  /**
   * Whether a nested hint is open.
   *
   * @returns {boolean} True while one shows.
   */
  #holding(): boolean {
    return [...this.#children].some((child) => child.#open);
  }

  /**
   * Finishes a refused close once nothing nested is open: always after a
   * dismissal, and after a pointer leave only if the pointer stayed away.
   *
   * @returns {void}
   */
  #settle(): void {
    if (this.#pending === 'none' || this.#holding()) return;
    const hard = this.#pending === 'hard';
    this.#pending = 'none';
    if (hard || this.#handle?.leaving()) this.#handle?.close();
  }
}
