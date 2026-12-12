// Pure functions with no Obsidian imports, so they can be tested in Node.

/** What a finished touch or drag on the lightbox means. */
export type SwipeAction = 'dismiss' | 'next' | 'previous' | 'tap' | 'reset';

/** How far a finger must travel, in pixels, to count as a swipe. */
export const DISMISS_DISTANCE = 90;
export const NAVIGATE_DISTANCE = 60;
/** Movement smaller than this is a tap, not a drag. */
export const TAP_SLOP = 8;

/**
 * Decides what a drag from its total movement means. Up or down dismisses.
 * Left or right moves to the next or previous picture, when there is more than
 * one. Anything shorter springs back, and almost no movement is a tap.
 */
export function decideSwipe(dx: number, dy: number, pictureCount: number): SwipeAction {
	const x = Math.abs(dx);
	const y = Math.abs(dy);
	if (x < TAP_SLOP && y < TAP_SLOP) return 'tap';
	if (y >= DISMISS_DISTANCE && y >= x) return 'dismiss';
	if (x >= NAVIGATE_DISTANCE && x > y && pictureCount > 1) {
		return dx < 0 ? 'next' : 'previous';
	}
	return 'reset';
}

/** The index after moving by `step`, stopping at either end. */
export function stepIndex(index: number, step: number, count: number): number {
	return Math.min(count - 1, Math.max(0, index + step));
}
