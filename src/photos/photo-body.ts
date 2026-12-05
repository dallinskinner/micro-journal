// Pure functions with no Obsidian imports, so they can be tested in Node.

/** A line that is a single `![[embed]]` or `![](embed)`. */
const EMBED_LINE = /^(?:!\[\[[^\]]+\]\]|!\[[^\]]*\]\(.+\))$/;

/** The body of a photo entry: the images first, then the caption. */
export function composePhotoBody(embeds: string[], caption: string): string {
	const text = caption.replace(/^(?:[ \t]*\r?\n)+/, '').trimEnd();
	return [embeds.join('\n'), text].filter(Boolean).join('\n\n');
}

/** Separates the embeds at the top of a body from what follows them. */
export function splitLeadingEmbeds(markdown: string): {
	embeds: string[];
	rest: string;
} {
	const lines = markdown.split('\n');
	const embeds: string[] = [];
	let index = 0;
	for (; index < lines.length; index++) {
		const line = (lines[index] ?? '').trim();
		if (EMBED_LINE.test(line)) embeds.push(line);
		else if (line !== '') break;
	}
	return { embeds, rest: lines.slice(index).join('\n') };
}
