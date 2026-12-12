// Pure functions with no Obsidian imports, so they can be tested in Node.

/**
 * Whether copied text is already markdown: headings, lists, quotes, code,
 * bold text or a link. Text copied with an app's own Copy button usually is,
 * and it should be kept as it is, since converting the rich version of it
 * would escape the markdown characters instead.
 */
export function looksLikeMarkdown(text: string): boolean {
	return /(^|\n)[ \t]{0,3}(#{1,6} |[-*+] |\d+[.)] |> |```|\|.+\|)|\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]\n]+\]\(https?:\/\//.test(
		text,
	);
}

/**
 * Cleans up markdown made from pasted web text: invisible and non-breaking
 * spaces, trailing spaces, long runs of blank lines, text that was bold twice
 * (`****x****`), a highlight that came through as stray `**==**` markers, and
 * bold that opens with a space (`** x**`), which markdown doesn't treat as bold.
 */
export function tidyPasted(markdown: string): string {
	return markdown
		.replace(/\r\n?/g, '\n')
		.replace(/\u00a0|\u202f/g, ' ')
		.replace(/\u200b|\u200c|\u200d|\u2060|\ufeff/g, '')
		.replace(/[ \t]+$/gm, '')
		.replace(/\*\*==\*\*([^\n]+?)\*\*==\*\*/g, '**$1**')
		.replace(/\*{4}([^*\n]+?)\*{4}/g, '**$1**')
		// Only where a closing ** follows on the line, so `2 ** 3` is left alone.
		.replace(/(^|[\s>(])\*\*[ \t]+(?=\S[^\n]*?\S\*\*)/gm, '$1**')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}
