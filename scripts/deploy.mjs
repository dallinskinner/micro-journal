// Copies a production build into the vault named by OBSIDIAN_DEPLOY_DIR.
// Run through `npm run deploy`, which builds first.
import { copyFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const target = process.env.OBSIDIAN_DEPLOY_DIR;
if (!target) throw new Error('Set OBSIDIAN_DEPLOY_DIR in .env first.');

mkdirSync(target, { recursive: true });
for (const file of ['main.js', 'manifest.json', 'styles.css']) {
	copyFileSync(file, path.join(target, file));
	console.log(`Copied ${file}`);
}
console.log(`Deployed to ${target}`);
