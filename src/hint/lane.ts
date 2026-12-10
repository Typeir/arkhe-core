/**
 * @fileoverview One tooltip at a time across Zag tooltips and delegated
 * tips. Zag keeps its own tooltips to one through a store it does not
 * export, and delegated tips are no Zag machine, so both claim this lane as
 * they open: whoever claims it closes whoever held it. Hover cards stay out
 * of it, as they stay out of Zag's store.
 *
 * @module packages/core/src/hint/lane
 * @version 1.0.0
 * @author Typeir
 * @since 0.5.0
 */

/**
 * Closes whatever holds the lane now; null when nothing does.
 *
 * @type {(() => void) | null}
 */
let holder: (() => void) | null = null;

/**
 * Takes the lane for a tooltip that opened, closing the one that held it.
 *
 * @function claimTooltipLane
 * @param {() => void} close - Closes the tooltip that claims.
 * @returns {() => void} Gives the lane back, if this claim still holds it.
 */
export function claimTooltipLane(close: () => void): () => void {
  const previous = holder;
  holder = close;
  if (previous && previous !== close) previous();
  return () => {
    if (holder === close) holder = null;
  };
}
