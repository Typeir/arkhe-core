/**
 * @fileoverview Safe areas: the convex polygon that holds two boxes, such
 * as a trigger and the floating part it opened, and whether a pointer is
 * inside it. A pointer travelling from one box to the other stays within
 * the polygon, so a hint or menu need not close on the way.
 *
 * @module packages/core/src/hint/safeArea
 * @version 1.0.0
 * @author Typeir
 * @since 0.5.0
 */
import type { Point } from './cardPlace.js';
/**
 * A box in viewport pixels; a `DOMRect` fits. A box of no size is a point.
 *
 * @interface Box
 * @property {number} x - Left edge.
 * @property {number} y - Top edge.
 * @property {number} width - Width.
 * @property {number} height - Height.
 */
export interface Box {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}
/**
 * The four corners of a box, from the top left around.
 *
 * @function boxCorners
 * @param {Box} box - Box.
 * @returns {readonly Point[]} Top left, top right, bottom right, bottom left.
 */
export declare function boxCorners(box: Box): readonly Point[];
/**
 * The convex hull of points: its corners in order around it, with repeated
 * points and points on a straight edge left out. Fewer than three corners
 * come back when the points are one point or one line.
 *
 * @function convexHull
 * @param {readonly Point[]} points - Points, in any order.
 * @returns {readonly Point[]} Hull corners.
 */
export declare function convexHull(points: readonly Point[]): readonly Point[];
/**
 * The safe area of two boxes: the smallest convex polygon holding both. A
 * rectangle when they line up, a hexagon when they sit diagonally, up to an
 * octagon when they cross, a pentagon when one is a point.
 *
 * @function safePolygon
 * @param {Box} first - One box, such as the trigger.
 * @param {Box} second - The other, such as the floating part.
 * @returns {readonly Point[]} Polygon corners.
 */
export declare function safePolygon(first: Box, second: Box): readonly Point[];
/**
 * Whether a point is inside a convex polygon, its edges included. False for
 * fewer than three corners.
 *
 * @function withinPolygon
 * @param {readonly Point[]} polygon - Corners in order, as from `convexHull`.
 * @param {Point} point - Point to test.
 * @returns {boolean} Inside or on an edge.
 */
export declare function withinPolygon(polygon: readonly Point[], point: Point): boolean;
