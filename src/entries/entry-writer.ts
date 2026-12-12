import { App, normalizePath, TFile } from 'obsidian';
import type { PreviewImage } from '../links/fetch-preview';
import { detectImageExtension } from '../photos/image-types';
import { composePhotoBody } from '../photos/photo-body';
import type { NoteContent } from '../types';
import { availableName, buildNote, formatFileStamp } from './format';

/** Files saved along with a new entry. */
export interface Attachments {
	/** Photo entries: the images, in the order they are shown. */
	photos?: File[];
	/** Link entries: the downloaded preview image. */
	preview?: PreviewImage;
	/** The signature's avatar, which many entries share, so it is never removed. */
	avatar?: TFile;
}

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

/** Saves a file where the vault keeps attachments for the note. */
async function saveAttachment(
	app: App,
	filename: string,
	notePath: string,
	data: ArrayBuffer,
): Promise<TFile> {
	const path = await app.fileManager.getAvailablePathForAttachment(filename, notePath);
	return app.vault.createBinary(path, data);
}

/** Saves the attachments and returns the note content that refers to them. */
async function addAttachments(
	app: App,
	name: string,
	notePath: string,
	content: NoteContent,
	{ photos = [], preview, avatar }: Attachments,
	saved: TFile[],
): Promise<NoteContent> {
	const embeds: string[] = [];
	for (const [index, photo] of photos.entries()) {
		const data = await photo.arrayBuffer();
		const extension = detectImageExtension(new Uint8Array(data), photo.type, photo.name);
		if (!extension) throw new Error(`"${photo.name}" is not a supported image.`);
		const file = await saveAttachment(
			app,
			`${name}-photo-${index + 1}.${extension}`,
			notePath,
			data,
		);
		saved.push(file);
		// Follows the user's link format settings.
		const link = app.fileManager.generateMarkdownLink(file, notePath);
		embeds.push(link.startsWith('!') ? link : `!${link}`);
	}
	if (embeds.length > 0) {
		content = { ...content, body: composePhotoBody(embeds, content.body) };
	}
	if (avatar) {
		const target = app.metadataCache.fileToLinktext(avatar, notePath, false);
		content = { ...content, signature: { ...content.signature, avatar: `[[${target}]]` } };
	}
	if (preview && content.link) {
		const file = await saveAttachment(
			app,
			`${name}-preview.${detectImageExtension(new Uint8Array(preview.data), preview.mimeType, '') ?? preview.extension}`,
			notePath,
			preview.data,
		);
		saved.push(file);
		// Properties only hold `[[links]]`, whatever the format settings say.
		const target = app.metadataCache.fileToLinktext(file, notePath, false);
		content = { ...content, link: { ...content.link, image: `[[${target}]]` } };
	}
	return content;
}

/** Saves a new entry note in the feed folder, named by its creation time. */
export async function createEntry(
	app: App,
	feedFolder: string,
	content: NoteContent,
	attachments: Attachments = {},
): Promise<TFile> {
	const folder = normalizePath(feedFolder);
	await ensureFolder(app, folder);
	const pathFor = (name: string) => `${folder}/${name}.md`;
	const name = availableName(
		formatFileStamp(content.created),
		(candidate) => app.vault.getAbstractFileByPath(pathFor(candidate)) !== null,
	);
	const notePath = pathFor(name);
	const saved: TFile[] = [];
	try {
		// Attachments go first, so they exist by the time the feed shows the note.
		const complete = await addAttachments(
			app,
			name,
			notePath,
			content,
			attachments,
			saved,
		);
		return await app.vault.create(notePath, buildNote(complete));
	} catch (error) {
		// Don't leave attachments behind without their note.
		for (const file of saved) await app.fileManager.trashFile(file);
		throw error;
	}
}
