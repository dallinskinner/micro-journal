import { App, normalizePath, TFile } from 'obsidian';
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

/** Saves a new entry note in the feed folder, named by its creation time. */
export async function createEntry(
	app: App,
	feedFolder: string,
	content: NoteContent,
): Promise<TFile> {
	const folder = normalizePath(feedFolder);
	await ensureFolder(app, folder);
	const pathFor = (name: string) => `${folder}/${name}.md`;
	const name = availableName(
		formatFileStamp(content.created),
		(candidate) => app.vault.getAbstractFileByPath(pathFor(candidate)) !== null,
	);
	return app.vault.create(pathFor(name), buildNote(content));
}
