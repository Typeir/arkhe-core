/**
 * @fileoverview Callout: a side note in running text with a ruled edge, a
 * tone and a size. The tone is a closed set; the tag is its text label, and
 * a toned callout has a default one, so no tone rests on colour alone.
 *
 * @module packages/core/src/prose/callout
 * @version 1.0.0
 * @author Typeir
 * @since 0.6.0
 */

/**
 * Colour of a callout's rule and tag.
 *
 * @typedef {'neutral' | 'accent' | 'warning'} CalloutTone
 */
export type CalloutTone = 'neutral' | 'accent' | 'warning';

/**
 * Weight of a callout: `s` is a margin annotation in small text on a thin
 * rule, `m` a block note in the text's own size on a thick one.
 *
 * @typedef {'s' | 'm'} CalloutSize
 */
export type CalloutSize = 's' | 'm';

/**
 * Every callout tone, neutral first.
 *
 * @constant CALLOUT_TONES
 * @type {readonly CalloutTone[]}
 */
export const CALLOUT_TONES: readonly CalloutTone[] = [
  'neutral',
  'accent',
  'warning',
];

/**
 * Default tag of each tone, in English; the neutral tone has none. Prose
 * renders on a server and reads no label context, so a host translates by
 * passing `tag`.
 *
 * @constant CALLOUT_TAGS
 * @type {Readonly<Record<CalloutTone, string>>}
 */
export const CALLOUT_TAGS: Readonly<Record<CalloutTone, string>> = {
  neutral: '',
  accent: 'Note',
  warning: 'Warning',
};

/**
 * Returns the tag a callout shows: the host's, else the tone's default. An
 * empty `tag` shows none.
 *
 * @function calloutTag
 * @param {CalloutTone} tone - Colour.
 * @param {string} [tag] - Host's tag.
 * @returns {string} Tag text; empty for none.
 */
export function calloutTag(tone: CalloutTone, tag?: string): string {
  return tag ?? CALLOUT_TAGS[tone];
}

/**
 * Attributes of a callout root that both ports spread.
 *
 * @interface CalloutAttrs
 * @property {'note'} role - Parenthetic content.
 * @property {CalloutTone} data-tone - Colour, for styles.
 * @property {CalloutSize} data-size - Weight, for styles.
 */
export interface CalloutAttrs {
  readonly role: 'note';
  readonly 'data-tone': CalloutTone;
  readonly 'data-size': CalloutSize;
}

/**
 * Returns the attributes of a callout root.
 *
 * @function calloutAttrs
 * @param {CalloutTone} [tone] - Colour. Defaults to `neutral`.
 * @param {CalloutSize} [size] - Weight. Defaults to `m`.
 * @returns {CalloutAttrs} Attributes to spread on the root.
 */
export function calloutAttrs(
  tone: CalloutTone = 'neutral',
  size: CalloutSize = 'm',
): CalloutAttrs {
  return { role: 'note', 'data-tone': tone, 'data-size': size };
}
