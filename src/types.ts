import type { TFile } from 'obsidian';

export type PostType = 'text' | 'photo' | 'link';

/** The linked page of a link entry. */
export interface EntryLink {
	url: string;
	title?: string;
}

/** A note shown in the feed. */
export interface Entry extends EntrySortKey {
	file: TFile;
	type: PostType;
	tags: string[];
	/** Link entries with a valid URL only. */
	link?: EntryLink;
}

/** Everything needed to write a new entry note. */
export interface NoteContent {
	type: PostType;
	created: Date;
	tags: string[];
	body: string;
	/** Link entries only. */
	link?: {
		url: string;
		title?: string;
		description?: string;
		site?: string;
		image?: string;
	};
}

/** The values entries are ordered by. */
export interface EntrySortKey {
	/** Unix time in milliseconds. */
	created: number;
	/** Filename without the extension. */
	basename: string;
}
