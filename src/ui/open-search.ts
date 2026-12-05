import { App, Notice } from 'obsidian';

/** The core search plugin. Not part of the public API, so every part is optional. */
interface SearchInternals {
	internalPlugins?: {
		getPluginById(id: string):
			| {
					enabled?: boolean;
					instance?: { openGlobalSearch?(query: string): void };
			  }
			| undefined;
	};
}

/** Opens Obsidian's search for a tag, given with or without `#`. */
export function searchForTag(app: App, tag: string) {
	const search = (app as unknown as SearchInternals).internalPlugins?.getPluginById(
		'global-search',
	);
	if (!search?.enabled || !search.instance?.openGlobalSearch) {
		new Notice('Turn on the search core plugin to search for tags.');
		return;
	}
	search.instance.openGlobalSearch(`tag:#${tag.replace(/^#/, '')}`);
}
