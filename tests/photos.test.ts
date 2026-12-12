import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	detectImageExtension,
	imageExtension,
	isImageExtension,
	sniffImageExtension,
} from '../src/photos/image-types.ts';
import { pastedImages } from '../src/photos/paste.ts';
import { composePhotoBody, splitLeadingEmbeds } from '../src/photos/photo-body.ts';

void test('chooses an extension for displayable images only', () => {
	assert.equal(imageExtension('image/jpeg', 'IMG.JPEG'), 'jpg');
	assert.equal(imageExtension('', 'a.PNG'), 'png');
	assert.equal(imageExtension('', 'a.jpeg'), 'jpg');
	assert.equal(imageExtension('image/heic', 'a.heic'), null);
	assert.equal(imageExtension('image/heic', 'a.jpg'), null);
	assert.equal(imageExtension('', 'a.txt'), null);
	assert.equal(isImageExtension('JPEG'), true);
	assert.equal(isImageExtension('pdf'), false);
});

void test('puts images before the caption', () => {
	assert.equal(composePhotoBody(['![[a.jpg]]', '![[b.jpg]]'], '\nHi\n'), '![[a.jpg]]\n![[b.jpg]]\n\nHi');
	assert.equal(composePhotoBody(['![[a.jpg]]'], '  '), '![[a.jpg]]');
});

void test('separates leading embeds from the caption', () => {
	assert.deepEqual(splitLeadingEmbeds('![[a.jpg]]\r\n\n![b](x%20(1)/b.png)\n\nHi\n![[c.jpg]]'), {
		embeds: ['![[a.jpg]]', '![b](x%20(1)/b.png)'],
		rest: 'Hi\n![[c.jpg]]',
	});
	assert.deepEqual(splitLeadingEmbeds('Hi ![[a.jpg]]'), { embeds: [], rest: 'Hi ![[a.jpg]]' });
	assert.deepEqual(splitLeadingEmbeds('![[a.jpg]]'), { embeds: ['![[a.jpg]]'], rest: '' });
});

void test('takes images from a paste unless it is really text', () => {
	const image = { type: 'image/png', name: 'image.png' };
	const heic = { type: 'image/heic', name: 'a.heic' };
	const pdf = { type: 'application/pdf', name: 'a.pdf' };
	assert.deepEqual(pastedImages('', [image, pdf, heic]), [image, heic]);
	assert.deepEqual(pastedImages('image.png\n', [image]), [image]);
	assert.deepEqual(pastedImages('Copied cells', [image]), []);
	assert.deepEqual(pastedImages('https://example.com', []), []);
});

const bytes = (...values: (number | string)[]) =>
	Uint8Array.from(values.flatMap((value) => typeof value === 'number' ? [value] : Array.from(value, (c) => c.charCodeAt(0))));

void test('recognises images by their first bytes', () => {
	assert.equal(sniffImageExtension(bytes('GIF89a', 1, 2)), 'gif');
	assert.equal(sniffImageExtension(bytes('GIF87a')), 'gif');
	assert.equal(sniffImageExtension(bytes(0x89, 'PNG\r\n\x1a\n')), 'png');
	assert.equal(sniffImageExtension(bytes(0xff, 0xd8, 0xff, 0xe0)), 'jpg');
	assert.equal(sniffImageExtension(bytes('RIFF', 0, 0, 0, 0, 'WEBP')), 'webp');
	assert.equal(sniffImageExtension(bytes(0, 0, 0, 0x1c, 'ftypavif')), 'avif');
	assert.equal(sniffImageExtension(bytes(0, 0, 0, 0x18, 'ftypheic')), 'heic');
	assert.equal(sniffImageExtension(bytes('BM', 1, 2)), 'bmp');
	assert.equal(sniffImageExtension(bytes('hello world')), null);
	assert.equal(sniffImageExtension(bytes()), null);
});

void test('trusts the contents over the reported type', () => {
	const jpeg = bytes(0xff, 0xd8, 0xff, 0xe0);
	assert.equal(detectImageExtension(jpeg, 'image/png', 'pasted.png'), 'jpg');
	assert.equal(detectImageExtension(bytes('GIF89a'), '', 'x'), 'gif');
	// An iPhone photo that claims to be a JPEG can't be shown.
	assert.equal(detectImageExtension(bytes(0, 0, 0, 0x18, 'ftypheic'), 'image/jpeg', 'a.jpg'), null);
	// Unrecognised contents fall back to the type and name.
	assert.equal(detectImageExtension(bytes('????'), 'image/webp', 'a'), 'webp');
	assert.equal(detectImageExtension(bytes('????'), 'text/plain', 'a.txt'), null);
});
