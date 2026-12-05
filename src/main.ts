import { Plugin } from 'obsidian';
import { registerCommands } from './commands';
import { EntryStore } from './entries/entry-store';
import {
	MicroJournalSettings,
	MicroJournalSettingTab,
	parseSettings,
} from './settings';
import { FEED_VIEW_TYPE, FeedView } from './ui/feed-view';

export default class MicroJournalPlugin extends Plugin {
	settings!: MicroJournalSettings;
	private store!: EntryStore;

	async onload() {
		await this.loadSettings();
		const store = (this.store = this.addChild(
			new EntryStore(this.app, () => this.settings.feedFolder),
		));
		this.registerView(FEED_VIEW_TYPE, (leaf) =>
			new FeedView(leaf, store, () => this.settings.pageSize),
		);
		registerCommands(this);
		this.addSettingTab(new MicroJournalSettingTab(this.app, this));
	}

	async loadSettings() {
		this.settings = parseSettings(await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
		this.store.settingsChanged();
	}
}
