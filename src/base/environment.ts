/**
 * @fileoverview Where Arkhé components live: the root node Zag queries and
 * the element portals mount into. Lets a component work inside a shadow root
 * or a detached window, such as a pop-out panel.
 *
 * @module packages/core/src/base/environment
 * @version 1.0.0
 * @author Typeir
 * @since 0.1.0
 */

import { mainDocument } from './dom.js';

/**
 * A node Zag can query for its parts.
 *
 * @typedef {Document | ShadowRoot} RootNode
 */
export type RootNode = Document | ShadowRoot;

/**
 * What an app may set. Both default to the main document.
 *
 * @interface EnvironmentInput
 * @property {() => RootNode} [rootNode] - Returns the root node.
 * @property {HTMLElement} [container] - Portal target.
 */
export interface EnvironmentInput {
  readonly rootNode?: () => RootNode;
  readonly container?: HTMLElement;
}

/**
 * What components read.
 *
 * @interface ArkheEnvironmentValue
 * @property {() => RootNode} getRootNode - Returns the root node.
 * @property {() => HTMLElement} container - Returns the portal target.
 */
export interface ArkheEnvironmentValue {
  readonly getRootNode: () => RootNode;
  readonly container: () => HTMLElement;
}

/**
 * Returns the document that owns `root`.
 *
 * @function documentOf
 * @param {RootNode} root - Document or shadow root.
 * @returns {Document} Owning document.
 */
export function documentOf(root: RootNode): Document {
  return root.nodeType === 9
    ? (root as Document)
    : (root as ShadowRoot).host.ownerDocument;
}

/**
 * Message thrown when the root node is read where there is no document.
 *
 * @constant NO_DOCUMENT
 * @type {string}
 */
const NO_DOCUMENT =
  'Arkhé: getRootNode() ran with no document, as in server rendering. ' +
  'Read the root node in an effect or an event handler, never while rendering.';

/**
 * The root outside any `ArkheEnvironment`: the main window's document.
 *
 * @function mainRoot
 * @returns {RootNode} Main document.
 * @throws {ReferenceError} Where there is no document, as in server rendering.
 */
function mainRoot(): RootNode {
  const doc = mainDocument();
  if (!doc) throw new ReferenceError(NO_DOCUMENT);
  return doc;
}

/**
 * Builds an environment. Without a container, portals mount into the body
 * of the root node's own document, not the main window's: Zag's portal
 * would otherwise fall back to the main window.
 *
 * @function createEnvironment
 * @param {EnvironmentInput} [input] - App settings.
 * @returns {ArkheEnvironmentValue} Environment.
 */
export function createEnvironment(
  input: EnvironmentInput = {},
): ArkheEnvironmentValue {
  const getRootNode = input.rootNode ?? mainRoot;
  const { container } = input;
  return {
    getRootNode,
    container: () => container ?? documentOf(getRootNode()).body,
  };
}

/**
 * The main document, used outside any `ArkheEnvironment`.
 *
 * @constant DEFAULT_ENVIRONMENT
 * @type {ArkheEnvironmentValue}
 */
export const DEFAULT_ENVIRONMENT: ArkheEnvironmentValue = createEnvironment();
