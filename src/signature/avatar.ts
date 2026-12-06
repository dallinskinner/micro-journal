import { App, TFile } from 'obsidian';
import { imageExtension } from '../photos/image-types';

/** Avatars are shown small, so a larger image is only a cost. */
const AVATAR_SIZE = 256;

export interface PreparedAvatar {
	data: ArrayBuffer;
	extension: string;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
	return new Promise((resolve, reject) =>
		canvas.toBlob(
			(blob) => (blob ? resolve(blob) : reject(new Error('Could not convert the image'))),
			type,
			quality,
		),
	);
}

/**
 * Crops an image to a centered square and shrinks it. Images that can have
 * transparency stay PNG, and photographs become JPEG.
 */
export async function prepareAvatar(file: File): Promise<PreparedAvatar> {
	if (!imageExtension(file.type, file.name)) {
		throw new Error(`"${file.name}" is not a supported image.`);
	}
	const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
	try {
		const side = Math.min(bitmap.width, bitmap.height);
		const size = Math.min(AVATAR_SIZE, side);
		// Not attached to anything: a canvas can't be a child of the document itself.
		const canvas = createEl('canvas');
		canvas.width = canvas.height = size;
		const context = canvas.getContext('2d');
		if (!context) throw new Error('Could not process the image');
		const keepsTransparency = /^image\/(png|gif|webp|avif)$/.test(file.type);
		if (!keepsTransparency) {
			context.fillStyle = '#fff';
			context.fillRect(0, 0, size, size);
		}
		const left = (bitmap.width - side) / 2;
		const top = (bitmap.height - side) / 2;
		context.drawImage(bitmap, left, top, side, side, 0, 0, size, size);
		const blob = keepsTransparency
			? await toBlob(canvas, 'image/png')
			: await toBlob(canvas, 'image/jpeg', 0.9);
		return {
			data: await blob.arrayBuffer(),
			extension: keepsTransparency ? 'png' : 'jpg',
		};
	} finally {
		bitmap.close();
	}
}

/** A short fingerprint of the image, so the same image always gets the same name. */
async function fingerprint(data: ArrayBuffer): Promise<string> {
	const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
	return Array.from(hash.slice(0, 5), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Saves an avatar in the vault's attachment location. It is named after its
 * contents, so choosing the same image again reuses the file, and changing the
 * avatar never changes a file that earlier posts refer to.
 */
export async function saveAvatar(
	app: App,
	avatar: PreparedAvatar,
	sourcePath: string,
): Promise<TFile> {
	const name = `avatar-${await fingerprint(avatar.data)}.${avatar.extension}`;
	const existing = app.vault.getFiles().find((file) => file.name === name);
	if (existing) return existing;
	const path = await app.fileManager.getAvailablePathForAttachment(name, sourcePath);
	return app.vault.createBinary(path, avatar.data);
}
