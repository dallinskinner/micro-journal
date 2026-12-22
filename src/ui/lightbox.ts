import { setIcon } from 'obsidian';
import { decideSwipe, stepIndex } from './swipe';
import {
	DOUBLE_TAP_DISTANCE,
	DOUBLE_TAP_MS,
	DOUBLE_TAP_ZOOM,
	clampOffset,
	clampZoom,
	distance,
	midpoint,
	wheelFactor,
	zoomOffset,
	type Point,
} from './zoom';

export interface LightboxHandle {
	close(): void;
}

/**
 * Shows pictures full-screen. Swipe up or down, press Escape, or use the close
 * button to leave. Swipe sideways, or use the arrow keys, to move between pictures.
 * Pinch or double tap to zoom, and drag to look around while zoomed in. All of its listeners are on its own elements, so they go when it does.
 */
export function openLightbox(doc: Document, sources: string[], start: number): LightboxHandle {
	let index = stepIndex(start, 0, sources.length);
	let closed = false;

	const overlay = doc.body.createDiv({ cls: 'micro-journal-lightbox' });
	overlay.tabIndex = -1;
	overlay.setAttribute('role', 'dialog');
	overlay.setAttribute('aria-label', 'Picture');
	const picture = overlay.createEl('img', { attr: { alt: '', draggable: 'false' } });
	const counter = overlay.createDiv({ cls: 'micro-journal-lightbox-counter' });
	const closeButton = overlay.createEl('button', {
		cls: 'micro-journal-lightbox-close clickable-icon',
		attr: { type: 'button', 'aria-label': 'Close' },
	});
	setIcon(closeButton, 'x');

	const show = () => {
		picture.src = sources[index] ?? '';
		counter.setText(`${index + 1} / ${sources.length}`);
		counter.toggle(sources.length > 1);
		resetOffsets();
		resetZoom();
	};

	const resetOffsets = () => {
		overlay.setCssProps({ '--lb-x': '0px', '--lb-y': '0px', '--lb-fade': '1' });
	};

	// Zoom state. The offset is how far the zoomed picture has moved from the middle.
	let scale = 1;
	let offset: Point = { x: 0, y: 0 };
	const applyZoom = () => {
		overlay.setCssProps({
			'--lb-zoom': String(scale),
			'--lb-px': `${offset.x}px`,
			'--lb-py': `${offset.y}px`,
		});
	};
	const resetZoom = () => {
		scale = 1;
		offset = { x: 0, y: 0 };
		applyZoom();
	};
	const center = (): Point => {
		const box = overlay.getBoundingClientRect();
		return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
	};
	const clamp = (value: Point): Point =>
		clampOffset(
			value,
			scale,
			{ w: picture.offsetWidth, h: picture.offsetHeight },
			{ w: overlay.clientWidth, h: overlay.clientHeight },
		);
	const zoomTo = (target: number, at: Point) => {
		const next = clampZoom(target);
		offset = zoomOffset(next, scale, offset, at, at, center());
		scale = next;
		offset = clamp(offset);
		applyZoom();
	};

	const close = (towards = 0) => {
		if (closed) return;
		closed = true;
		// Slides away the way it was thrown, then goes.
		overlay.removeClass('is-dragging');
		overlay.removeClass('is-open');
		overlay.setCssProps({ '--lb-y': `${towards * 160}px`, '--lb-fade': '0' });
		overlay.win.setTimeout(() => overlay.remove(), 220);
	};

	// What the fingers on the screen are doing right now.
	type Gesture =
		| { kind: 'none' }
		| { kind: 'swipe'; x: number; y: number }
		| { kind: 'pan'; from: Point; startOffset: Point }
		| { kind: 'pinch'; startDistance: number; startScale: number; startOffset: Point; startMid: Point };
	const pointers = new Map<number, Point>();
	let gesture: Gesture = { kind: 'none' };
	let dx = 0;
	let dy = 0;
	let lastTap: (Point & { time: number }) | undefined;

	const beginPinch = () => {
		const [a, b] = [...pointers.values()];
		if (!a || !b) return;
		gesture = {
			kind: 'pinch',
			startDistance: Math.max(1, distance(a, b)),
			startScale: scale,
			startOffset: offset,
			startMid: midpoint(a, b),
		};
		dx = dy = 0;
		resetOffsets();
	};
	const beginPan = (from: Point) => {
		gesture = { kind: 'pan', from: { ...from }, startOffset: offset };
	};

	overlay.addEventListener('pointerdown', (event) => {
		if ((event.target as HTMLElement).closest('button')) return;
		pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
		overlay.setPointerCapture(event.pointerId);
		overlay.addClass('is-dragging');
		if (pointers.size >= 2) beginPinch();
		else if (scale > 1) beginPan({ x: event.clientX, y: event.clientY });
		else {
			gesture = { kind: 'swipe', x: event.clientX, y: event.clientY };
			dx = dy = 0;
		}
	});
	overlay.addEventListener('pointermove', (event) => {
		const pointer = pointers.get(event.pointerId);
		if (!pointer) return;
		pointer.x = event.clientX;
		pointer.y = event.clientY;
		if (gesture.kind === 'pinch') {
			const [a, b] = [...pointers.values()];
			if (!a || !b) return;
			const next = clampZoom((gesture.startScale * distance(a, b)) / gesture.startDistance);
			const moved = zoomOffset(next, gesture.startScale, gesture.startOffset, gesture.startMid, midpoint(a, b), center());
			scale = next;
			offset = clamp(moved);
			applyZoom();
		} else if (gesture.kind === 'pan') {
			offset = clamp({
				x: gesture.startOffset.x + pointer.x - gesture.from.x,
				y: gesture.startOffset.y + pointer.y - gesture.from.y,
			});
			applyZoom();
		} else if (gesture.kind === 'swipe') {
			dx = event.clientX - gesture.x;
			dy = event.clientY - gesture.y;
			// The picture follows the finger, and the background fades as it gets further.
			overlay.setCssProps({
				'--lb-x': `${dx}px`,
				'--lb-y': `${dy}px`,
				'--lb-fade': String(Math.max(0.2, 1 - Math.abs(dy) / 400)),
			});
		}
	});

	// A tap on the empty background closes it. Two quick taps on the picture zoom it in or out.
	// The overlay holds the pointer, so where the tap landed is checked directly.
	const handleTap = (event: PointerEvent) => {
		const at = { x: event.clientX, y: event.clientY };
		const box = picture.getBoundingClientRect();
		const onPicture = at.x >= box.left && at.x <= box.right && at.y >= box.top && at.y <= box.bottom;
		if (!onPicture) {
			close();
			return;
		}
		const isDouble =
			lastTap !== undefined &&
			event.timeStamp - lastTap.time < DOUBLE_TAP_MS &&
			distance(lastTap, at) < DOUBLE_TAP_DISTANCE;
		lastTap = isDouble ? undefined : { ...at, time: event.timeStamp };
		if (isDouble) {
			if (scale > 1) {
				resetZoom();
			} else zoomTo(DOUBLE_TAP_ZOOM, at);
		}
	};

	const finish = (event: PointerEvent) => {
		if (!pointers.delete(event.pointerId)) return;
		const ended = gesture;
		if (ended.kind === 'pinch') {
			if (pointers.size >= 2) {
				beginPinch();
				return;
			}
			const rest = [...pointers.values()][0];
			if (scale < 1.02) {
				// Back to full size. A finger still down is ignored until it lifts.
				resetZoom();
				gesture = { kind: 'none' };
			} else if (rest) beginPan(rest);
			else gesture = { kind: 'none' };
			if (!rest) overlay.removeClass('is-dragging');
			return;
		}
		if (pointers.size > 0) return;
		gesture = { kind: 'none' };
		overlay.removeClass('is-dragging');
		if (ended.kind === 'pan') {
			const moved = decideSwipe(event.clientX - ended.from.x, event.clientY - ended.from.y, 1);
			if (moved === 'tap') handleTap(event);
		} else if (ended.kind === 'swipe') {
			const action = decideSwipe(dx, dy, sources.length);
			if (action === 'dismiss') close(Math.sign(dy));
			else if (action === 'next' || action === 'previous') {
				index = stepIndex(index, action === 'next' ? 1 : -1, sources.length);
				show();
			} else if (action === 'tap') {
				resetOffsets();
				handleTap(event);
			} else resetOffsets();
		}
	};
	// The mouse wheel and a trackpad pinch zoom around the cursor.
	overlay.addEventListener(
		'wheel',
		(event) => {
			event.preventDefault();
			if (pointers.size > 0) return;
			const factor = wheelFactor(event.deltaY, event.deltaMode, event.ctrlKey);
			zoomTo(scale * factor, { x: event.clientX, y: event.clientY });
		},
		{ passive: false },
	);
	overlay.addEventListener('pointerup', finish);
	overlay.addEventListener('pointercancel', finish);

	overlay.addEventListener('keydown', (event) => {
		if (event.key === 'Escape') close();
		else if (event.key === 'ArrowRight') {
			index = stepIndex(index, 1, sources.length);
			show();
		} else if (event.key === 'ArrowLeft') {
			index = stepIndex(index, -1, sources.length);
			show();
		} else return;
		event.preventDefault();
		event.stopPropagation();
	});
	closeButton.addEventListener('click', () => close());

	show();
	overlay.focus();
	// Added a moment later, so it fades in instead of appearing.
	overlay.win.requestAnimationFrame(() => overlay.addClass('is-open'));
	return { close: () => close() };
}
