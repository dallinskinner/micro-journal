// Pure functions with no Obsidian imports, so they can be tested in Node.

/** Who wrote a message: you (`me`), or the model (`llm`). */
export type Role = 'me' | 'llm';

export interface Message {
	role: Role;
	text: string;
}

function oneLine(text: string): string {
	return text.replace(/\s+/g, ' ').trim();
}

/** True if at least one message has text. */
export function hasMessages(messages: Message[]): boolean {
	return messages.some((message) => message.text.trim() !== '');
}

/** One message as a callout. Every line is quoted, so markdown inside it still works. */
function toCallout(message: Message, model: string): string {
	const header = message.role === 'me' ? '> [!me]' : `> [!llm] ${model}`;
	const lines = message.text
		.replace(/\r\n?/g, '\n')
		.replace(/^(?:[ \t]*\n)+/, '')
		.trimEnd()
		.split('\n')
		.map((line) => (line.trim() === '' ? '>' : `> ${line.trimEnd()}`));
	return [header, ...lines].join('\n');
}

/**
 * The body of a conversation entry: an optional title, then each message as a
 * callout. Callouts are Obsidian's way of marking a quote with a type, so
 * markdown inside a message, such as links, bold text, lists and code blocks,
 * keeps working, and the two sides can be styled differently.
 */
export function buildConversationBody(
	title: string,
	model: string,
	messages: Message[],
): string {
	const label = oneLine(model) || 'LLM';
	const callouts = messages
		.filter((message) => message.text.trim() !== '')
		.map((message) => toCallout(message, label));
	const heading = oneLine(title);
	return [heading ? `# ${heading}` : '', ...callouts].filter(Boolean).join('\n\n');
}
