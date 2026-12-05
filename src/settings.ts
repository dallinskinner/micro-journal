import { App, normalizePath, PluginSettingTab, Setting } from 'obsidian';
import type MicroJournalPlugin from './main';

export interface MicroJournalSettings {
	/** Vault folder that holds the entries. Subfolders are ignored. */
	feedFolder: string;
	/** Number of entries the feed loads at a time. */
	pageSize: number;
	/** Whether the user has allowed network requests for link previews. */
	fetchLinkPreviews: boolean;
	/** Whether the user has answered the prompt to enable link previews. */
	linkPreviewsAnswered: boolean;
}

export const DEFAULT_SETTINGS: MicroJournalSettings = {
	feedFolder: 'Feed',
	pageSize: 20,
	fetchLinkPreviews: false,
	linkPreviewsAnswered: false,
};

const MIN_PAGE_SIZE = 5;
const MAX_PAGE_SIZE = 100;

function parseFolder(value: unknown): string {
	if (typeof value !== 'string' || value.trim() === '') {
		return DEFAULT_SETTINGS.feedFolder;
	}
	const folder = normalizePath(value.trim());
	// The vault root is not allowed: every note in it would become an entry.
	return folder === '' || folder === '/' ? DEFAULT_SETTINGS.feedFolder : folder;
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
		fetchLinkPreviews: saved.fetchLinkPreviews === true,
		linkPreviewsAnswered: saved.linkPreviewsAnswered === true,
	};
}

export class MicroJournalSettingTab extends PluginSettingTab {
	constructor(
		app: App,
		private plugin: MicroJournalPlugin,
	) {
		super(app, plugin);
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName('Feed folder')
			.setDesc('Folder that holds your entries. Subfolders are ignored.')
			.addText((text) =>
				text
					.setPlaceholder(DEFAULT_SETTINGS.feedFolder)
					.setValue(this.plugin.settings.feedFolder)
					.onChange(async (value) => {
						this.plugin.settings.feedFolder = parseFolder(value);
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName('Entries per page')
			.setDesc(
				`Number of entries to load at a time, from ${MIN_PAGE_SIZE} to ${MAX_PAGE_SIZE}.`,
			)
			.addText((text) => {
				text.inputEl.type = 'number';
				text.setValue(String(this.plugin.settings.pageSize)).onChange(
					async (value) => {
						this.plugin.settings.pageSize = parsePageSize(value);
						await this.plugin.saveSettings();
					},
				);
			});

		new Setting(containerEl)
			.setName('Fetch link previews')
			.setDesc(
				'When you add a link, request the page and its preview image to fill in a title, description and image. The websites involved see requests from your device.',
			)
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.fetchLinkPreviews)
					.onChange(async (value) => {
						this.plugin.settings.fetchLinkPreviews = value;
						await this.plugin.saveSettings();
					}),
			);
	}
}
