/**
 * @fileoverview The attribute contract of delegated tips: what a server
 * spreads on a mark, SVG included, so the one tip layer of the page shows a
 * tip for it. A plain tip carries its text as the mark's static accessible
 * description; its first line is a heading once there are more. A rich tip
 * is an element the server already rendered as a hint popover, which the
 * mark names by id and describes itself with. Nothing here touches the DOM,
 * so server components call it with no client boundary.
 *
 * @module packages/core/src/hint/tip
 * @version 1.0.0
 * @author Typeir
 * @since 0.5.0
 */
import { partAttrs } from '../base/parts.js';
/**
 * Attribute that marks an element as a plain tip target.
 *
 * @constant TIP_ATTR
 * @type {string}
 */
export const TIP_ATTR = 'data-arkhe-tip';
/**
 * Attribute that names the rich tip of a target.
 *
 * @constant RICH_TIP_ATTR
 * @type {string}
 */
export const RICH_TIP_ATTR = 'data-arkhe-tip-id';
/**
 * Selector of every tip target.
 *
 * @constant TIP_TARGET
 * @type {string}
 */
export const TIP_TARGET = `[${TIP_ATTR}], [${RICH_TIP_ATTR}]`;
/**
 * Attributes a server spreads on a mark to give it a plain tip. Lines are
 * separated by `\n`; with more than one, the first is the heading.
 *
 * @function tipAttrs
 * @param {string} text - Tip text, phrasing only.
 * @returns {TipAttrs} Attributes.
 */
export function tipAttrs(text) {
    return { 'data-arkhe-tip': '', 'aria-description': text };
}
/**
 * Attributes a server spreads on a mark whose tip is the rich tip element
 * with id `id`.
 *
 * @function richTipAttrs
 * @param {string} id - Id of the rich tip element.
 * @returns {RichTipAttrs} Attributes.
 */
export function richTipAttrs(id) {
    return { 'data-arkhe-tip-id': id, 'aria-describedby': id };
}
/**
 * Attributes of the element that holds a rich tip's rendered content.
 *
 * @function richTipElementAttrs
 * @param {string} id - Id the target names.
 * @returns {RichTipElementAttrs} Attributes; the port adds the Arkhé class.
 */
export function richTipElementAttrs(id) {
    return {
        id,
        popover: 'hint',
        role: 'tooltip',
        ...partAttrs('hint-tip', 'content'),
    };
}
/**
 * Splits a plain tip's text: with more than one line, the first is the
 * heading and the rest the body.
 *
 * @function tipLines
 * @param {string} text - Tip text.
 * @returns {TipLines} Heading and body.
 */
export function tipLines(text) {
    const at = text.indexOf('\n');
    if (at < 0)
        return { heading: '', body: text };
    return { heading: text.slice(0, at), body: text.slice(at + 1) };
}
