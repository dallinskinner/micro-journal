import { setIcon } from 'obsidian';
import { decideSwipe, stepIndex } from './swipe';

export interface LightboxHandle {
	close(): void;
}

/**
 * Shows pictures full-screen. Swipe up or down, press Escape, or use the close
 * button to leave. Swipe sideways, or use the arrow keys, to move between pictures.
 * All of its listeners are on its own elements, so they go when it does.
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
		overlay.setCssProps({ '--lb-x': '0px', '--lb-y': '0px', '--lb-fade': '1' });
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

	let dragging: { x: number; y: number; id: number } | undefined;
	let dx = 0;
	let dy = 0;

	overlay.addEventListener('pointerdown', (event) => {
		if ((event.target as HTMLElement).closest('button')) return;
		dragging = { x: event.clientX, y: event.clientY, id: event.pointerId };
		dx = dy = 0;
		overlay.setPointerCapture(event.pointerId);
		overlay.addClass('is-dragging');
	});
	overlay.addEventListener('pointermove', (event) => {
		if (!dragging || event.pointerId !== dragging.id) return;
		dx = event.clientX - dragging.x;
		dy = event.clientY - dragging.y;
		// The picture follows the finger, and the background fades as it gets further.
		overlay.setCssProps({
			'--lb-x': `${dx}px`,
			'--lb-y': `${dy}px`,
			'--lb-fade': String(Math.max(0.2, 1 - Math.abs(dy) / 400)),
		});
	});
	const finish = (event: PointerEvent) => {
		if (!dragging || event.pointerId !== dragging.id) return;
		dragging = undefined;
		overlay.removeClass('is-dragging');
		const action = decideSwipe(dx, dy, sources.length);
		if (action === 'dismiss') close(Math.sign(dy));
		else if (action === 'next' || action === 'previous') {
			index = stepIndex(index, action === 'next' ? 1 : -1, sources.length);
			show();
		} else if (action === 'tap') {
			// A tap on the empty background closes it, and a tap on the picture does nothing.
			// The overlay holds the pointer, so where the tap landed is checked directly.
			const box = picture.getBoundingClientRect();
			const onPicture =
				event.clientX >= box.left &&
				event.clientX <= box.right &&
				event.clientY >= box.top &&
				event.clientY <= box.bottom;
			if (onPicture) show();
			else close();
		} else show();
	};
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
