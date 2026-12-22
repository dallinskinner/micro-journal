import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_ZOOM, clampOffset, clampZoom, distance, midpoint, wheelFactor, zoomOffset } from '../src/ui/zoom.ts';

const center = { x: 200, y: 400 };

void test('zoom is kept between full size and the maximum', () => {
	assert.equal(clampZoom(0.4), 1);
	assert.equal(clampZoom(2), 2);
	assert.equal(clampZoom(99), MAX_ZOOM);
});

void test('distance and midpoint of two fingers', () => {
	assert.equal(distance({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
	assert.deepEqual(midpoint({ x: 0, y: 10 }, { x: 10, y: 30 }), { x: 5, y: 20 });
});

void test('zooming on the centre does not move the picture', () => {
	assert.deepEqual(zoomOffset(2, 1, { x: 0, y: 0 }, center, center, center), { x: 0, y: 0 });
});

void test('zooming keeps the point under the fingers in place', () => {
	// A point 100px right of centre, zoomed 2x without the fingers moving,
	// has to shift the picture 100px left so that point stays put.
	const at = { x: 300, y: 400 };
	assert.deepEqual(zoomOffset(2, 1, { x: 0, y: 0 }, at, at, center), { x: -100, y: 0 });
	// Moving both fingers pans the picture along with them.
	assert.deepEqual(zoomOffset(1, 1, { x: 0, y: 0 }, at, { x: 330, y: 380 }, center), { x: 30, y: -20 });
});

void test('a zoomed picture cannot be dragged past its edges', () => {
	const content = { w: 400, h: 300 };
	const view = { w: 400, h: 800 };
	// At 2x it is 800 wide, so it can move 200 either way sideways.
	assert.deepEqual(clampOffset({ x: 999, y: 0 }, 2, content, view), { x: 200, y: 0 });
	assert.deepEqual(clampOffset({ x: -999, y: 0 }, 2, content, view), { x: -200, y: 0 });
	// It is still shorter than the screen, so it stays centred up and down.
	assert.deepEqual(clampOffset({ x: 0, y: 150 }, 2, content, view), { x: 0, y: 0 });
});

void test('scrolling up zooms in and scrolling down zooms out', () => {
	assert.ok(wheelFactor(-100, 0, false) > 1);
	assert.ok(wheelFactor(100, 0, false) < 1);
	assert.equal(wheelFactor(0, 0, false), 1);
	// A pinch reacts more strongly than a wheel for the same movement.
	assert.ok(wheelFactor(-5, 0, true) > wheelFactor(-5, 0, false));
	// Lines are scaled up to match pixels.
	assert.ok(wheelFactor(-3, 1, false) > wheelFactor(-3, 0, false));
});
