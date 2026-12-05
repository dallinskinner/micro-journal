// Adds dummy entries to the dev vault, or deletes them with --clean.
import { mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const COUNT = 200;
// Only files that start like this are ever deleted.
const MARKER = '---\nseed: true\n';

const pluginDir = process.env.OBSIDIAN_PLUGIN_DIR;
if (!pluginDir) throw new Error('Set OBSIDIAN_PLUGIN_DIR in .env first.');
// The plugin folder is <vault>/.obsidian/plugins/<id>.
const vault = path.resolve(pluginDir, '../../..');

let feedFolder = 'Feed';
try {
	const data = JSON.parse(readFileSync(path.join(pluginDir, 'data.json'), 'utf8'));
	feedFolder = data.feedFolder || feedFolder;
} catch (error) {
	if (error.code !== 'ENOENT') throw error;
}
const folder = path.join(vault, feedFolder);

if (process.argv.includes('--clean')) {
	let removed = 0;
	for (const name of readdirSync(folder)) {
		const file = path.join(folder, name);
		if (name.endsWith('.md') && readFileSync(file, 'utf8').startsWith(MARKER)) {
			unlinkSync(file);
			removed++;
		}
	}
	console.log(`Deleted ${removed} dummy entries from ${folder}`);
} else {
	mkdirSync(folder, { recursive: true });
	const pad = (value) => String(value).padStart(2, '0');
	let added = 0;
	for (let number = 1; number <= COUNT; number++) {
		// One per hour going back from 2020, so real entries stay on top.
		const date = new Date(Date.UTC(2020, 0, 1) - number * 3_600_000);
		const day = `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
		const hour = pad(date.getUTCHours());
		const extra = '\n\nSome more text to vary the height.'.repeat(number % 4);
		const note = `${MARKER}type: text\ncreated: ${day}T${hour}:00:00\ntags:\n  - dummy\n---\nDummy entry **${number}** of ${COUNT}.${extra}\n`;
		try {
			writeFileSync(path.join(folder, `${day}-${hour}0000.md`), note, { flag: 'wx' });
			added++;
		} catch (error) {
			if (error.code !== 'EEXIST') throw error;
		}
	}
	console.log(`Added ${added} dummy entries to ${folder}`);
}
