# Micro Journal

A feed of short text, photo and link entries, stored as markdown notes in your Obsidian vault.

Micro Journal is in early development. So far you can post text entries and read them in the feed; paging, live updates, photo posts and link posts are not built yet.

## Posting

Select the **New entry** ribbon icon, or run **Micro Journal: New entry** from the command palette. Write your text, add tags if you like, and select **Post** (or press Ctrl+Enter, Cmd+Enter on Apple devices).

## Feed

Select the **Open feed** ribbon icon, or run **Micro Journal: Open feed** from the command palette, to see your entries newest first. Run it again to refresh the feed. Each card can open its note or delete it, after asking, and selecting a tag searches for it.

## Settings

- **Feed folder:** the folder that holds your entries (default `Feed`). Subfolders are ignored.
- **Entries per page:** how many entries the feed loads at a time.
- **Fetch link previews:** off by default. Link previews are not built yet. Once they are, turning this on lets the plugin request a linked page from its website to get a title, description and image.

## Development

- `npm install` to install dependencies.
- `npm run dev` to build in watch mode.
- `npm run dev:vault` to build into a vault. First copy `.env.example` to `.env` and set your vault's plugin folder.
- `npm run build` for a production build.
- `npm test` and `npm run lint` to check changes.
