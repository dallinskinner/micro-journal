import type { TFile } from 'obsidian';

export type PostType = 'text' | 'photo' | 'link' | 'conversation';

/** How a photo entry's pictures are laid out: two across, or one per row at full width. */
export type PhotoLayout = 'grid' | 'single';

/** The linked page of a link entry. */
/** The name and avatar an entry was posted with. */
export interface Signature {
	name?: string;
	/** A `[[link]]` to an image in the vault. */
	avatar?: string;
}

export interface EntryLink {
	url: string;
	title?: string;
	description?: string;
	site?: string;
	/** A `[[link]]` to an image in the vault. */
	image?: string;
}

/** A note shown in the feed. */
export interface Entry extends EntrySortKey {
	file: TFile;
	type: PostType;
	tags: string[];
	/** Link entries with a valid URL only. */
	link?: EntryLink;
	/** Entries posted with a signature only. */
	signature?: Signature;
	/** Photo entries only. */
	layout: PhotoLayout;
}

/** Everything needed to write a new entry note. */
export interface NoteContent {
	type: PostType;
	created: Date;
	tags: string[];
	body: string;
	/** Link entries only. */
	link?: EntryLink;
	signature?: Signature;
	/** Photo entries: written only when it is not the default, a grid. */
	layout?: PhotoLayout;
	/** Conversation entries: the name of the model the other messages are from. */
	model?: string;
}

/** The values entries are ordered by. */
export interface EntrySortKey {
	/** Unix time in milliseconds. */
	created: number;
	/** Filename without the extension. */
	basename: string;
}
