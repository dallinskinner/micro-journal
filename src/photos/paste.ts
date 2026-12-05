// Pure functions with no Obsidian imports, so they can be tested in Node.
import { imageExtension } from './image-types.ts';

/**
 * The images to take from a paste, or none if it should paste as usual.
 * Some apps put a picture of copied text on the clipboard too, so text wins,
 * unless it is only the names of the copied files.
 */
export function pastedImages<T extends { type: string; name: string }>(
	text: string,
	files: T[],
): T[] {
	const images = files.filter(
		(file) => file.type.startsWith('image/') || imageExtension(file.type, file.name),
	);
	const isOnlyNames = text
		.split(/\r?\n/)
		.every((line) => !line.trim() || files.some((file) => file.name === line.trim()));
	return isOnlyNames ? images : [];
}
