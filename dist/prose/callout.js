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
 * Every callout tone, neutral first.
 *
 * @constant CALLOUT_TONES
 * @type {readonly CalloutTone[]}
 */
export const CALLOUT_TONES = [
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
export const CALLOUT_TAGS = {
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
export function calloutTag(tone, tag) {
    return tag ?? CALLOUT_TAGS[tone];
}
/**
 * Returns the attributes of a callout root.
 *
 * @function calloutAttrs
 * @param {CalloutTone} [tone] - Colour. Defaults to `neutral`.
 * @param {CalloutSize} [size] - Weight. Defaults to `m`.
 * @returns {CalloutAttrs} Attributes to spread on the root.
 */
export function calloutAttrs(tone = 'neutral', size = 'm') {
    return { role: 'note', 'data-tone': tone, 'data-size': size };
}
