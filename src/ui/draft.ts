import type { PreviewImage } from '../links/fetch-preview';
import type { Message } from '../conversation/format';
import type { PhotoLayout, PostType } from '../types';
import type { LinkDraft } from './compose-fields';

export interface ConversationDraft {
	title: string;
	model: string;
	messages: Message[];
}

export interface LinkPreviewState {
	/** The URL the preview belongs to. */
	url?: string;
	image?: PreviewImage;
	/** The title the preview filled in, so it can be taken out again. */
	autoTitle: string;
	/** Whether loading finished. */
	complete: boolean;
	/** Whether the page had anything to show. */
	found: boolean;
}

/**
 * What has been entered but not posted. It is kept in memory, so closing the
 * compose window doesn't lose it. Quitting Obsidian does.
 */
export interface ComposeDraft {
	type: PostType;
	body: string;
	tags: string;
	link: LinkDraft;
	conversation: ConversationDraft;
	photos: File[];
	photoLayout: PhotoLayout;
	preview: LinkPreviewState;
	/** True while posting, and from then on if it worked. */
	saving: boolean;
}

export function createDraft(): ComposeDraft {
	return {
		type: 'text',
		body: '',
		tags: '',
		link: { url: '', title: '', description: '', site: '' },
		conversation: { title: '', model: '', messages: [{ role: 'me', text: '' }] },
		photos: [],
		photoLayout: 'grid',
		preview: { autoTitle: '', complete: false, found: false },
		saving: false,
	};
}
