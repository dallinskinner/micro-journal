import { setIcon, Setting } from 'obsidian';
import type { Message, Role } from '../conversation/format';
import type { ConversationDraft } from './draft';

/**
 * The inputs for a conversation entry: a title, the model's name, and a list
 * of messages. Typing updates `draft`.
 */
export function addConversationFields(
	parent: HTMLElement,
	draft: ConversationDraft,
	defaultModel: string,
) {
	const container = parent.createDiv();
	if (!draft.model) draft.model = defaultModel;
	if (draft.messages.length === 0) draft.messages.push({ role: 'me', text: '' });
	const modelLabel = () => draft.model.trim() || 'Model';

	new Setting(container).setName('Title').addText((text) =>
		text
			.setPlaceholder('Optional')
			.setValue(draft.title)
			.onChange((value) => {
				draft.title = value;
			}),
	);
	new Setting(container)
		.setName('Model')
		.setDesc('Who the other messages are from.')
		.addText((text) =>
			text
				.setPlaceholder('Name of the model')
				.setValue(draft.model)
				.onChange((value) => {
					draft.model = value;
					for (const option of modelOptions) option.setText(modelLabel());
				}),
		);

	const list = container.createDiv({ cls: 'micro-journal-messages' });
	let modelOptions: HTMLOptionElement[] = [];
	let boxes: HTMLTextAreaElement[] = [];

	const render = () => {
		list.empty();
		modelOptions = [];
		boxes = [];
		for (const message of draft.messages) addRow(message);
	};

	const addRow = (message: Message) => {
		const row = list.createDiv({ cls: 'micro-journal-message' });
		const head = row.createDiv({ cls: 'micro-journal-message-head' });
		const select = head.createEl('select', { cls: 'dropdown', attr: { 'aria-label': 'Written by' } });
		select.createEl('option', { value: 'me', text: 'Me' });
		modelOptions.push(select.createEl('option', { value: 'llm', text: modelLabel() }));
		select.value = message.role;
		select.addEventListener('change', () => {
			message.role = select.value === 'llm' ? 'llm' : 'me';
		});

		const remove = head.createEl('button', {
			cls: 'clickable-icon',
			attr: { type: 'button', 'aria-label': 'Remove message' },
		});
		setIcon(remove, 'x');
		remove.toggle(draft.messages.length > 1);
		remove.addEventListener('click', () => {
			draft.messages.splice(draft.messages.indexOf(message), 1);
			render();
		});

		const box = row.createEl('textarea', {
			cls: 'micro-journal-message-text',
			attr: { rows: '4', placeholder: 'Paste or write the message…', 'aria-label': 'Message' },
		});
		box.value = message.text;
		box.addEventListener('input', () => {
			message.text = box.value;
		});
		boxes.push(box);
	};

	const add = container.createEl('button', { text: 'Add message', attr: { type: 'button' } });
	add.addEventListener('click', () => {
		// The next message is from the other side.
		const last: Role = draft.messages[draft.messages.length - 1]?.role ?? 'llm';
		draft.messages.push({ role: last === 'me' ? 'llm' : 'me', text: '' });
		render();
		boxes[boxes.length - 1]?.focus();
	});

	render();
	return {
		container,
		/** Focuses the first message that is still empty, else the last. */
		focus: () => {
			const index = draft.messages.findIndex((message) => message.text.trim() === '');
			(boxes[index === -1 ? boxes.length - 1 : index] ?? boxes[0])?.focus();
		},
	};
}
