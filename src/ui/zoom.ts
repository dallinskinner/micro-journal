// Pure functions with no Obsidian imports, so they can be tested in Node.

export interface Point {
	x: number;
	y: number;
}

export interface Size {
	w: number;
	h: number;
}

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;
/** How far a double tap zooms in. */
export const DOUBLE_TAP_ZOOM = 2.5;
/** Two taps within this many milliseconds make a double tap. */
export const DOUBLE_TAP_MS = 300;
/** Two taps within this many pixels of each other make a double tap. */
export const DOUBLE_TAP_DISTANCE = 30;

export function clampZoom(scale: number): number {
	return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, scale));
}

export function distance(a: Point, b: Point): number {
	return Math.hypot(a.x - b.x, a.y - b.y);
}

export function midpoint(a: Point, b: Point): Point {
	return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

/**
 * The offset that keeps a point of the picture under the fingers while zooming.
 * The point that was at `anchor` when the offset was `startOffset` and the scale
 * was `startScale` ends up at `target` once the scale is `scale`. Offsets are
 * measured from `center`, the middle of the screen, which is where the picture
 * sits when it is not zoomed.
 */
export function zoomOffset(
	scale: number,
	startScale: number,
	startOffset: Point,
	anchor: Point,
	target: Point,
	center: Point,
): Point {
	const k = scale / startScale;
	return {
		x: target.x - center.x - k * (anchor.x - center.x - startOffset.x),
		y: target.y - center.y - k * (anchor.y - center.y - startOffset.y),
	};
}

/**
 * Keeps a zoomed picture from being dragged off the screen. An axis where the
 * picture still fits inside the screen stays centred.
 */
export function clampOffset(offset: Point, scale: number, content: Size, view: Size): Point {
	const maxX = Math.max(0, (content.w * scale - view.w) / 2);
	const maxY = Math.max(0, (content.h * scale - view.h) / 2);
	return {
		x: Math.min(maxX, Math.max(-maxX, offset.x)),
		y: Math.min(maxY, Math.max(-maxY, offset.y)),
	};
}

/**
 * How much one wheel event changes the zoom: above 1 zooms in, below 1 zooms out.
 * A trackpad pinch (which browsers report as a wheel event with ctrl held) sends
 * many small events, so it needs a stronger response than a mouse wheel notch.
 */
export function wheelFactor(deltaY: number, deltaMode: number, pinch: boolean): number {
	// Some wheels report lines or pages instead of pixels.
	const pixels = deltaMode === 1 ? deltaY * 16 : deltaMode === 2 ? deltaY * 400 : deltaY;
	return Math.exp(-pixels * (pinch ? 0.01 : 0.002));
}
