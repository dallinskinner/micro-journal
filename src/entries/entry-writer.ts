import { App, normalizePath, TFile } from 'obsidian';
import type { PreviewImage } from '../links/fetch-preview';
import type { NoteContent } from '../types';
import { availableName, buildNote, formatFileStamp } from './format';

/** Creates the folder and any missing parents. */
async function ensureFolder(app: App, folder: string): Promise<void> {
	let path = '';
	for (const segment of folder.split('/')) {
		path = path ? `${path}/${segment}` : segment;
		if (app.vault.getFolderByPath(path)) continue;
		if (app.vault.getAbstractFileByPath(path)) {
			throw new Error(`"${path}" is a file, not a folder.`);
		}
		await app.vault.createFolder(path);
	}
}

/** Saves an image where the vault keeps attachments for the note. */
async function saveImage(
	app: App,
	name: string,
	notePath: string,
	image: PreviewImage,
): Promise<TFile> {
	const path = await app.fileManager.getAvailablePathForAttachment(
		`${name}-preview.${image.extension}`,
		notePath,
	);
	return app.vault.createBinary(path, image.data);
}

/** Saves a new entry note in the feed folder, named by its creation time. */
export async function createEntry(
	app: App,
	feedFolder: string,
	content: NoteContent,
	previewImage?: PreviewImage,
): Promise<TFile> {
	const folder = normalizePath(feedFolder);
	await ensureFolder(app, folder);
	const pathFor = (name: string) => `${folder}/${name}.md`;
	const name = availableName(
		formatFileStamp(content.created),
		(candidate) => app.vault.getAbstractFileByPath(pathFor(candidate)) !== null,
	);
	const notePath = pathFor(name);
	if (!previewImage || !content.link) {
		return app.vault.create(notePath, buildNote(content));
	}
	// The image goes first, so it exists by the time the feed shows the note.
	const image = await saveImage(app, name, notePath, previewImage);
	try {
		const target = app.metadataCache.fileToLinktext(image, notePath, false);
		const link = { ...content.link, image: `[[${target}]]` };
		return await app.vault.create(notePath, buildNote({ ...content, link }));
	} catch (error) {
		// Don't leave an image behind without its note.
		await app.fileManager.trashFile(image);
		throw error;
	}
}
