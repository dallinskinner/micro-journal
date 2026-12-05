import assert from 'node:assert/strict';
import { test } from 'node:test';
import { imageExtension, isImageExtension } from '../src/photos/image-types.ts';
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
