import { Setting } from 'obsidian';
import type { PostType } from '../types';

const TYPE_LABELS: Record<PostType, string> = {
	text: 'Text',
	photo: 'Photo',
	link: 'Link',
	conversation: 'Chat',
};

/** A row of buttons for choosing the post type. Returns a function that chooses one. */
export function addTypeSwitch(
	parent: HTMLElement,
	initial: PostType,
	onChange: (type: PostType) => void,
): (type: PostType) => void {
	const row = parent.createDiv({ cls: 'micro-journal-type-switch' });
	const buttons = new Map<PostType, HTMLButtonElement>();
	const select = (type: PostType) => {
		for (const [other, button] of buttons) {
			button.toggleClass('mod-cta', other === type);
			button.setAttribute('aria-pressed', String(other === type));
		}
		onChange(type);
	};
	for (const type of Object.keys(TYPE_LABELS) as PostType[]) {
		const button = row.createEl('button', {
			text: TYPE_LABELS[type],
			attr: { type: 'button' },
		});
		button.addEventListener('click', () => select(type));
		buttons.set(type, button);
	}
	select(initial);
	return select;
}

export interface LinkDraft {
	url: string;
	title: string;
	description: string;
	site: string;
}

export interface LinkFields {
	draft: LinkDraft;
	container: HTMLElement;
	urlInput: HTMLInputElement;
	titleInput: HTMLInputElement;
}

/** The inputs only link posts have. Typing updates `draft`. */
export function addLinkFields(parent: HTMLElement, draft: LinkDraft): LinkFields {
	const container = parent.createDiv();
	let urlInput!: HTMLInputElement;
	let titleInput!: HTMLInputElement;
	new Setting(container).setName('URL').addText((text) => {
		urlInput = text.inputEl;
		// Obsidian doesn't style `url` inputs. This still gets the URL keyboard on mobile.
		urlInput.inputMode = 'url';
		urlInput.autocapitalize = 'off';
		urlInput.spellcheck = false;
		text.setPlaceholder('https://example.com').setValue(draft.url).onChange((value) => {
			draft.url = value;
		});
	});
	new Setting(container).setName('Title').addText((text) => {
		titleInput = text.inputEl;
		text.setPlaceholder('Optional').setValue(draft.title).onChange((value) => {
			draft.title = value;
		});
	});
	return { draft, container, urlInput, titleInput };
}
