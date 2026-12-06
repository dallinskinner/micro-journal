import {
	App,
	normalizePath,
	PluginSettingTab,
	Setting,
	SettingDefinitionItem,
} from 'obsidian';
import { buildAvatarSetting } from './ui/avatar-setting';
import type MicroJournalPlugin from './main';

export interface MicroJournalSettings {
	/** Vault folder that holds the entries. Subfolders are ignored. */
	feedFolder: string;
	/** Number of entries the feed loads at a time. */
	pageSize: number;
	/** Lines of a long entry shown before the rest is folded away. 0 shows entries in full. */
	previewLines: number;
	/** Whether the user has allowed network requests for link previews. */
	fetchLinkPreviews: boolean;
	/** Whether the user has answered the prompt to enable link previews. */
	linkPreviewsAnswered: boolean;
	/** The name new entries are posted with. */
	signatureName: string;
	/** Vault path of the avatar new entries are posted with, or empty. */
	signatureAvatar: string;
	/** The model named in the last conversation, offered for the next one. */
	conversationModel: string;
}

export const DEFAULT_SETTINGS: MicroJournalSettings = {
	feedFolder: 'Feed',
	pageSize: 20,
	previewLines: 12,
	fetchLinkPreviews: false,
	linkPreviewsAnswered: false,
	signatureName: '',
	signatureAvatar: '',
	conversationModel: '',
};

const MIN_PAGE_SIZE = 5;
const MAX_PAGE_SIZE = 100;
const MAX_PREVIEW_LINES = 100;

function parseFolder(value: unknown): string {
	if (typeof value !== 'string' || value.trim() === '') {
		return DEFAULT_SETTINGS.feedFolder;
	}
	const folder = normalizePath(value.trim());
	// The vault root is not allowed: every note in it would become an entry.
	return folder === '' || folder === '/' ? DEFAULT_SETTINGS.feedFolder : folder;
}

const MAX_NAME_LENGTH = 60;

function parseName(value: unknown): string {
	return typeof value === 'string'
		? value.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH)
		: '';
}

function parsePreviewLines(value: unknown): number {
	const lines = typeof value === 'string' ? Number(value.trim() || NaN) : value;
	if (typeof lines !== 'number' || !Number.isFinite(lines)) {
		return DEFAULT_SETTINGS.previewLines;
	}
	return Math.min(MAX_PREVIEW_LINES, Math.max(0, Math.round(lines)));
}

function parsePageSize(value: unknown): number {
	const size = typeof value === 'string' ? Number(value.trim() || NaN) : value;
	if (typeof size !== 'number' || !Number.isFinite(size)) {
		return DEFAULT_SETTINGS.pageSize;
	}
	return Math.min(MAX_PAGE_SIZE, Math.max(MIN_PAGE_SIZE, Math.round(size)));
}

/** Turns saved data, which may be missing or edited by hand, into valid settings. */
export function parseSettings(data: unknown): MicroJournalSettings {
	const saved = (data ?? {}) as Partial<Record<keyof MicroJournalSettings, unknown>>;
	return {
		feedFolder: parseFolder(saved.feedFolder),
		pageSize: parsePageSize(saved.pageSize),
		previewLines: parsePreviewLines(saved.previewLines),
		fetchLinkPreviews: saved.fetchLinkPreviews === true,
		linkPreviewsAnswered: saved.linkPreviewsAnswered === true,
		signatureName: parseName(saved.signatureName),
		conversationModel: parseName(saved.conversationModel),
		signatureAvatar: typeof saved.signatureAvatar === 'string' ? normalizePath(saved.signatureAvatar.trim()) : '',
	};
}

const TEXT = {
	feedFolder: {
		name: 'Feed folder',
		desc: 'Folder that holds your entries. Subfolders are ignored.',
	},
	pageSize: {
		name: 'Entries per page',
		desc: `Number of entries to load at a time, from ${MIN_PAGE_SIZE} to ${MAX_PAGE_SIZE}.`,
	},
	previewLines: {
		name: 'Preview length',
		desc: `Long entries are cut off after this many lines, with a button to show the rest. Use 0 to always show entries in full. From 0 to ${MAX_PREVIEW_LINES}, and it applies the next time the feed is opened.`,
	},
	signatureName: {
		name: 'Signature name',
		desc: 'Shown with each new entry. Entries keep the name they were posted with, so changing it only affects entries you post afterwards.',
	},
	fetchLinkPreviews: {
		name: 'Fetch link previews',
		desc: 'When you add a link, request the page and its preview image to fill in a title, description and image. The websites involved see requests from your device.',
	},
};

export class MicroJournalSettingTab extends PluginSettingTab {
	constructor(
		app: App,
		private plugin: MicroJournalPlugin,
	) {
		super(app, plugin);
	}

	/** Obsidian 1.13 and later builds the tab, and settings search, from this. */
	getSettingDefinitions(): SettingDefinitionItem[] {
		return [
			{
				...TEXT.feedFolder,
				control: {
					type: 'folder',
					key: 'feedFolder',
					placeholder: DEFAULT_SETTINGS.feedFolder,
				},
			},
			{
				...TEXT.pageSize,
				control: {
					type: 'number',
					key: 'pageSize',
					min: MIN_PAGE_SIZE,
					max: MAX_PAGE_SIZE,
				},
			},
			{
				...TEXT.previewLines,
				control: { type: 'number', key: 'previewLines', min: 0, max: MAX_PREVIEW_LINES },
			},
			{
				...TEXT.signatureName,
				control: { type: 'text', key: 'signatureName', placeholder: 'Your name' },
			},
			{
				name: 'Avatar',
				render: (setting) => buildAvatarSetting(setting, this.plugin),
			},
			{
				...TEXT.fetchLinkPreviews,
				control: { type: 'toggle', key: 'fetchLinkPreviews' },
			},
		];
	}

	getControlValue(key: string): unknown {
		return this.plugin.settings[key as keyof MicroJournalSettings];
	}

	async setControlValue(key: string, value: unknown) {
		await this.save(key as keyof MicroJournalSettings, value);
	}

	/** Builds the tab on Obsidian versions older than 1.13. */
	display(): void {
		const { containerEl } = this;
		const { settings } = this.plugin;
		containerEl.empty();

		new Setting(containerEl)
			.setName(TEXT.feedFolder.name)
			.setDesc(TEXT.feedFolder.desc)
			.addText((text) =>
				text
					.setPlaceholder(DEFAULT_SETTINGS.feedFolder)
					.setValue(settings.feedFolder)
					.onChange((value) => this.save('feedFolder', value)),
			);

		new Setting(containerEl)
			.setName(TEXT.pageSize.name)
			.setDesc(TEXT.pageSize.desc)
			.addText((text) => {
				text.inputEl.type = 'number';
				text
					.setValue(String(settings.pageSize))
					.onChange((value) => this.save('pageSize', value));
			});

		new Setting(containerEl)
			.setName(TEXT.previewLines.name)
			.setDesc(TEXT.previewLines.desc)
			.addText((text) => {
				text.inputEl.type = 'number';
				text
					.setValue(String(settings.previewLines))
					.onChange((value) => this.save('previewLines', value));
			});

		new Setting(containerEl)
			.setName(TEXT.signatureName.name)
			.setDesc(TEXT.signatureName.desc)
			.addText((text) =>
				text
					.setPlaceholder('Your name')
					.setValue(settings.signatureName)
					.onChange((value) => this.save('signatureName', value)),
			);

		buildAvatarSetting(new Setting(containerEl), this.plugin);

		new Setting(containerEl)
			.setName(TEXT.fetchLinkPreviews.name)
			.setDesc(TEXT.fetchLinkPreviews.desc)
			.addToggle((toggle) =>
				toggle
					.setValue(settings.fetchLinkPreviews)
					.onChange((value) => this.save('fetchLinkPreviews', value)),
			);
	}

	/** Validates a new value before saving it. */
	private async save(key: keyof MicroJournalSettings, value: unknown) {
		Object.assign(
			this.plugin.settings,
			parseSettings({ ...this.plugin.settings, [key]: value }),
		);
		await this.plugin.saveSettings();
	}
}
