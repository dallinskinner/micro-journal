import { Setting } from 'obsidian';
import type { PostType } from '../types';

/** The post types the compose window can create. */
export type ComposeType = Extract<PostType, 'text' | 'link'>;

const TYPE_LABELS: Record<ComposeType, string> = { text: 'Text', link: 'Link' };

/** A row of buttons for choosing the post type. */
export function addTypeSwitch(
	parent: HTMLElement,
	initial: ComposeType,
	onChange: (type: ComposeType) => void,
) {
	const row = parent.createDiv({ cls: 'micro-journal-type-switch' });
	const buttons = new Map<ComposeType, HTMLButtonElement>();
	const select = (type: ComposeType) => {
		for (const [other, button] of buttons) {
			button.toggleClass('mod-cta', other === type);
			button.setAttribute('aria-pressed', String(other === type));
		}
		onChange(type);
	};
	for (const type of Object.keys(TYPE_LABELS) as ComposeType[]) {
		const button = row.createEl('button', {
			text: TYPE_LABELS[type],
			attr: { type: 'button' },
		});
		button.addEventListener('click', () => select(type));
		buttons.set(type, button);
	}
	select(initial);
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
		text.setPlaceholder('https://example.com').onChange((value) => {
			draft.url = value;
		});
	});
	new Setting(container).setName('Title').addText((text) => {
		titleInput = text.inputEl;
		text.setPlaceholder('Optional').onChange((value) => {
			draft.title = value;
		});
	});
	return { draft, container, urlInput, titleInput };
}
