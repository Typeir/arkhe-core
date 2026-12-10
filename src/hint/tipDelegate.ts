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
import { isElement } from '../base/dom.js';
import { documentOf, type RootNode } from '../base/environment.js';
import { HintNode } from './hintTree.js';
import { claimTooltipLane } from './lane.js';
import {
  aimTail,
  coverTarget,
  fillTip,
  plainTextOf,
  richTipOf,
  tipTargetOf,
  within,
} from './tipPlace.js';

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
export class TipDelegate {
  /**
   * Delegates attached to each root node, in order; the first serves it.
   *
   * @type {WeakMap<RootNode, TipDelegate[]>}
   */
  static readonly #queues = new WeakMap<RootNode, TipDelegate[]>();

  /**
   * Root, elements and timing from the port.
   *
   * @type {TipDelegateInput}
   */
  readonly #input: TipDelegateInput;

  /**
   * Target of the tip showing, or of the one waiting to open.
   *
   * @type {Element | null}
   */
  #target: Element | null = null;

  /**
   * The tip element showing; null while none does.
   *
   * @type {HTMLElement | null}
   */
  #shown: HTMLElement | null = null;

  /**
   * Why the tip shows: a pointer over target or tip, keyboard focus on the
   * target, a tap.
   *
   * @type {{ hover: boolean, focus: boolean, tap: boolean }}
   */
  #why = { hover: false, focus: false, tap: false };

  /**
   * Pending open or close.
   *
   * @type {ReturnType<typeof setTimeout> | null}
   */
  #timer: ReturnType<typeof setTimeout> | null = null;

  /**
   * Target whose tip was dismissed while pointer or focus stayed on it; it
   * opens again only once they have left.
   *
   * @type {Element | null}
   */
  #muted: Element | null = null;

  /**
   * Pointer kind of the last press, and the target whose tip showed then.
   *
   * @type {{ pointer: string, shown: Element | null } | null}
   */
  #pressed: { pointer: string; shown: Element | null } | null = null;

  /**
   * Leaves the hint tree and the tooltip lane; null while none is joined.
   *
   * @type {(() => void) | null}
   */
  #leave: (() => void) | null = null;

  /**
   * @param {TipDelegateInput} input - Root, elements and timing.
   */
  constructor(input: TipDelegateInput) {
    this.#input = input;
  }

  /**
   * Starts listening, behind any delegate already attached to the root.
   * Returns how to stop, which also closes the tip.
   *
   * @returns {() => void} Stops listening.
   */
  attach(): () => void {
    const root = this.#input.getRootNode();
    const doc = documentOf(root);
    const view = doc.defaultView;
    const queue = TipDelegate.#queues.get(root) ?? [];
    TipDelegate.#queues.set(root, queue);
    queue.push(this);
    const serve =
      (listener: (event: never) => void): EventListener =>
      (event) => {
        if (queue[0] === this) (listener as EventListener)(event);
      };
    const listeners: readonly [string, EventListener, boolean][] = [
      ['pointerover', serve(this.#over), false],
      ['pointerout', serve(this.#out), false],
      ['focusin', serve(this.#focusIn), false],
      ['focusout', serve(this.#focusOut), false],
      ['pointerdown', serve(this.#down), true],
      ['click', serve(this.#click), true],
      ['beforetoggle', serve(this.#toggle), true],
    ];
    const scroll = serve(this.#scroll);
    const resize = serve(this.hide);
    const key = serve(this.#key);
    for (const [type, listener, capture] of listeners) {
      root.addEventListener(type, listener, capture);
    }
    doc.addEventListener('scroll', scroll, true);
    view?.addEventListener('resize', resize);
    view?.addEventListener('keydown', key, true);
    return () => {
      for (const [type, listener, capture] of listeners) {
        root.removeEventListener(type, listener, capture);
      }
      doc.removeEventListener('scroll', scroll, true);
      view?.removeEventListener('resize', resize);
      view?.removeEventListener('keydown', key, true);
      queue.splice(queue.indexOf(this), 1);
      this.hide();
    };
  }

  /**
   * Closes the tip, and drops one waiting to open.
   *
   * @returns {void}
   */
  readonly hide = (): void => {
    const tip = this.#shown;
    this.#reset();
    if (tip?.isConnected) tip.hidePopover();
  };

  /**
   * Forgets the tip showing or waiting, and leaves the tree and the lane.
   *
   * @returns {void}
   */
  #reset(): void {
    this.#stop();
    this.#shown = null;
    this.#target = null;
    this.#why = { hover: false, focus: false, tap: false };
    const leave = this.#leave;
    this.#leave = null;
    leave?.();
  }

  /**
   * Cancels a pending open or close.
   *
   * @returns {void}
   */
  #stop(): void {
    if (this.#timer !== null) clearTimeout(this.#timer);
    this.#timer = null;
  }

  /**
   * Runs `then` after `delay` milliseconds, in place of anything pending.
   *
   * @param {number} delay - Milliseconds.
   * @param {() => void} then - What to run.
   * @returns {void}
   */
  #later(delay: number, then: () => void): void {
    this.#stop();
    this.#timer = setTimeout(() => {
      this.#timer = null;
      then();
    }, delay);
  }

  /**
   * Shows the tip of `target` at once, in place of any other: the rich tip
   * it names, else the shared tip filled with its text. Does nothing for a
   * target with neither, or one no longer in the document.
   *
   * @param {Element} target - Tip target.
   * @param {'hover' | 'focus' | 'tap'} why - What opens it.
   * @returns {void}
   */
  #show(target: Element, why: 'hover' | 'focus' | 'tap'): void {
    const root = this.#input.getRootNode();
    const anchor = this.#input.anchor();
    const rich = richTipOf(root, target);
    const text = rich ? '' : plainTextOf(target);
    const tip = rich ?? (text ? this.#input.tip() : null);
    if (!anchor || !tip || !target.isConnected) return;
    const showing = this.#shown === tip;
    if (showing) this.#reset();
    else this.hide();
    coverTarget(anchor, target);
    if (!rich) fillTip(tip, text);
    tip.setAttribute('data-placement', this.#input.placement);
    this.#target = target;
    this.#shown = tip;
    this.#why = {
      hover: why === 'hover',
      focus: why === 'focus',
      tap: why === 'tap',
    };
    if (!showing) tip.showPopover({ source: anchor });
    aimTail(tip, anchor);
    this.#join(root, target, tip);
  }

  /**
   * Joins the hint tree under the hint that holds `target`, and claims the
   * tooltip lane.
   *
   * @param {RootNode} root - Root node.
   * @param {Element} target - Tip target.
   * @param {HTMLElement} tip - The tip showing.
   * @returns {void}
   */
  #join(root: RootNode, target: Element, tip: HTMLElement): void {
    const node = new HintNode(HintNode.around(root, target));
    const detach = node.attach({
      close: this.hide,
      leaving: () => this.#timer !== null,
      ids: () => [tip.id],
    });
    node.report(true);
    const release = claimTooltipLane(this.hide);
    this.#leave = () => {
      release();
      node.report(false);
      detach();
    };
  }

  /**
   * Whether `node` is in the target or the tip showing.
   *
   * @param {unknown} node - Event target.
   * @returns {boolean} Inside.
   */
  #inside(node: unknown): boolean {
    return within(this.#target, node) || within(this.#shown, node);
  }

  /**
   * A pointer, not touch, entering a target or the tip: opens after the
   * delay, at once when another tip shows, and keeps a closing tip open.
   * A tip whose target has left the document closes first.
   *
   * @param {PointerEvent} event - Pointer over.
   * @returns {void}
   */
  readonly #over = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') return;
    if (this.#target?.isConnected === false) this.hide();
    if (within(this.#shown, event.target)) {
      this.#why.hover = true;
      this.#stop();
      return;
    }
    const target = tipTargetOf(event.target);
    if (!target || target === this.#muted) return;
    if (target === this.#target) {
      this.#why.hover = true;
      if (this.#shown) this.#stop();
      return;
    }
    if (this.#shown) {
      this.#show(target, 'hover');
      return;
    }
    this.#target = target;
    this.#later(this.#input.openDelay, () => {
      this.#show(target, 'hover');
    });
  };

  /**
   * A pointer, not touch, leaving target and tip: drops a tip waiting to
   * open, and closes one held by nothing else after the delay.
   *
   * @param {PointerEvent} event - Pointer out.
   * @returns {void}
   */
  readonly #out = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') return;
    const to = event.relatedTarget;
    if (within(this.#muted, event.target) && !within(this.#muted, to)) {
      this.#muted = null;
    }
    if (!this.#inside(event.target) || this.#inside(to)) return;
    this.#why.hover = false;
    if (!this.#shown) {
      this.#stop();
      this.#target = null;
      return;
    }
    if (this.#why.focus || this.#why.tap) return;
    this.#later(this.#input.closeDelay, this.hide);
  };

  /**
   * Keyboard focus on a target opens its tip at once.
   *
   * @param {FocusEvent} event - Focus in.
   * @returns {void}
   */
  readonly #focusIn = (event: FocusEvent): void => {
    const target = tipTargetOf(event.target);
    if (!target || target === this.#muted) return;
    if (!target.matches(':focus-visible')) return;
    this.#show(target, 'focus');
  };

  /**
   * Focus leaving the target, not for the tip, closes a tip it held.
   *
   * @param {FocusEvent} event - Focus out.
   * @returns {void}
   */
  readonly #focusOut = (event: FocusEvent): void => {
    const to = event.relatedTarget;
    if (within(this.#muted, event.target) && !within(this.#muted, to)) {
      this.#muted = null;
    }
    if (!this.#why.focus || !within(this.#target, event.target)) return;
    if (this.#inside(to)) return;
    this.#why.focus = false;
    if (!this.#why.hover && !this.#why.tap) this.hide();
  };

  /**
   * Remembers each press; a touch press outside target and tip closes it.
   *
   * @param {PointerEvent} event - Pointer down, captured.
   * @returns {void}
   */
  readonly #down = (event: PointerEvent): void => {
    this.#pressed = {
      pointer: event.pointerType,
      shown: this.#shown ? this.#target : null,
    };
    if (event.pointerType !== 'touch' || !this.#shown) return;
    if (!this.#inside(event.target)) this.hide();
  };

  /**
   * The click after a touch press on a target toggles its tip.
   *
   * @param {Event} event - Click, captured.
   * @returns {void}
   */
  readonly #click = (event: Event): void => {
    const pressed = this.#pressed;
    this.#pressed = null;
    if (pressed?.pointer !== 'touch') return;
    if (within(this.#shown, event.target)) return;
    const target = tipTargetOf(event.target);
    if (!target) return;
    if (target === pressed.shown) {
      this.hide();
      return;
    }
    this.#show(target, 'tap');
  };

  /**
   * The tip closing natively, by Escape, a press outside or another hint:
   * forgets it, and mutes its target while pointer or focus stays there.
   *
   * @param {Event} event - Before toggle, captured.
   * @returns {void}
   */
  readonly #toggle = (event: Event): void => {
    if (event.target !== this.#shown) return;
    if ((event as ToggleEvent).newState !== 'closed') return;
    this.#dismiss(false);
  };

  /**
   * Escape closes the tip first: heard on the window before anything else,
   * its default is prevented, so no Zag layer and no native close watcher
   * closes as well, and the tip closes once the event has passed, so hover
   * cards that hold it still see it open.
   *
   * @param {KeyboardEvent} event - Key down, captured on the window.
   * @returns {void}
   */
  readonly #key = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.isComposing || !this.#shown) return;
    event.preventDefault();
    const shown = this.#shown;
    queueMicrotask(() => {
      if (this.#shown === shown) this.#dismiss(true);
    });
  };

  /**
   * Closes the tip on the user's word, and mutes its target while pointer
   * or focus stays there.
   *
   * @param {boolean} hide - Hides the popover too; false once it is closing.
   * @returns {void}
   */
  #dismiss(hide: boolean): void {
    const target = this.#target;
    const stays = this.#why.hover || this.#why.focus;
    if (hide) this.hide();
    else this.#reset();
    if (stays) this.#muted = target;
  }

  /**
   * A scroll of the page, or of a scroller that holds the target, closes
   * the tip; one inside the tip or in a scroller elsewhere does not.
   *
   * @param {Event} event - Scroll, captured.
   * @returns {void}
   */
  readonly #scroll = (event: Event): void => {
    const scroller = event.target;
    if (within(this.#shown, scroller)) return;
    if (isElement(scroller) && !scroller.contains(this.#target)) return;
    this.hide();
  };
}
