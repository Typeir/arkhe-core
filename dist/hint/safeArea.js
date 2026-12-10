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
/**
 * Which way the path `from`, `via`, `to` turns: positive one way, negative
 * the other, zero on a straight line.
 *
 * @function turn
 * @param {Point} from - First point.
 * @param {Point} via - Second point.
 * @param {Point} to - Third point.
 * @returns {number} Cross product of the two legs.
 */
function turn(from, via, to) {
    return ((via.x - from.x) * (to.y - from.y) - (via.y - from.y) * (to.x - from.x));
}
/**
 * Walks sorted points and keeps those on one side of the hull, without the
 * last, which starts the other side.
 *
 * @function halfHull
 * @param {readonly Point[]} points - Points sorted along the walk.
 * @returns {readonly Point[]} One side of the hull.
 */
function halfHull(points) {
    const kept = [];
    for (const point of points) {
        const bends = () => {
            const from = kept.at(-2);
            const via = kept.at(-1);
            return (from !== undefined && via !== undefined && turn(from, via, point) <= 0);
        };
        while (bends())
            kept.pop();
        kept.push(point);
    }
    kept.pop();
    return kept;
}
/**
 * The four corners of a box, from the top left around.
 *
 * @function boxCorners
 * @param {Box} box - Box.
 * @returns {readonly Point[]} Top left, top right, bottom right, bottom left.
 */
export function boxCorners(box) {
    const right = box.x + box.width;
    const bottom = box.y + box.height;
    return [
        { x: box.x, y: box.y },
        { x: right, y: box.y },
        { x: right, y: bottom },
        { x: box.x, y: bottom },
    ];
}
/**
 * The convex hull of points: its corners in order around it, with repeated
 * points and points on a straight edge left out. Fewer than three corners
 * come back when the points are one point or one line.
 *
 * @function convexHull
 * @param {readonly Point[]} points - Points, in any order.
 * @returns {readonly Point[]} Hull corners.
 */
export function convexHull(points) {
    const sorted = [...points]
        .sort((first, second) => first.x - second.x || first.y - second.y)
        .filter((point, index, all) => {
        const before = all[index - 1];
        return (before === undefined || before.x !== point.x || before.y !== point.y);
    });
    if (sorted.length < 3)
        return sorted;
    return [...halfHull(sorted), ...halfHull([...sorted].reverse())];
}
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
export function safePolygon(first, second) {
    return convexHull([...boxCorners(first), ...boxCorners(second)]);
}
/**
 * Whether a point is inside a convex polygon, its edges included. False for
 * fewer than three corners.
 *
 * @function withinPolygon
 * @param {readonly Point[]} polygon - Corners in order, as from `convexHull`.
 * @param {Point} point - Point to test.
 * @returns {boolean} Inside or on an edge.
 */
export function withinPolygon(polygon, point) {
    if (polygon.length < 3)
        return false;
    const sides = polygon.map((from, index) => turn(from, polygon[(index + 1) % polygon.length] ?? from, point));
    return sides.every((side) => side >= 0) || sides.every((side) => side <= 0);
}
