import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decideSwipe, stepIndex } from '../src/ui/swipe.ts';

void test('a swipe up or down dismisses', () => {
	assert.equal(decideSwipe(0, 120, 1), 'dismiss');
	assert.equal(decideSwipe(10, -150, 3), 'dismiss');
	// Mostly sideways wins over a little vertical drift.
	assert.equal(decideSwipe(-100, 40, 3), 'next');
});

void test('a swipe sideways moves between pictures, when there are several', () => {
	assert.equal(decideSwipe(-80, 5, 3), 'next');
	assert.equal(decideSwipe(80, -5, 3), 'previous');
	assert.equal(decideSwipe(-80, 5, 1), 'reset');
});

void test('short drags spring back and tiny ones are taps', () => {
	assert.equal(decideSwipe(0, 50, 3), 'reset');
	assert.equal(decideSwipe(40, 40, 3), 'reset');
	assert.equal(decideSwipe(3, -4, 3), 'tap');
	assert.equal(decideSwipe(0, 0, 1), 'tap');
});

void test('stays within the pictures', () => {
	assert.equal(stepIndex(0, -1, 3), 0);
	assert.equal(stepIndex(2, 1, 3), 2);
	assert.equal(stepIndex(1, 1, 3), 2);
	assert.equal(stepIndex(5, 0, 3), 2);
});
