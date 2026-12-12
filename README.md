# Micro Journal

A Tumblr-style feed over your Obsidian vault. Post short text, photos and links, and scroll back through them newest first. Every entry is an ordinary markdown note.

Developed and tried on Windows. It has not been tested on iPhone or iPad yet.

## Posting

Open the compose form with the **New entry** ribbon icon, the **Micro Journal: New entry** command, or the button at the top of the feed. On a computer it opens in a window. On a phone or tablet it opens as a full-screen tab, with **Discard** and **Post** as icons in the header. Choose a type:

- **Text:** write your text.
- **Photo:** select **Add photos** or paste images, and write a caption if you like. Pasting an image while writing another type of post switches to **Photo**.
- **Link:** enter a web address and, if you like, a title and a comment.
- **Chat:** save a conversation with an AI model. Give it an optional title and the model's name, then add the messages one at a time, choosing for each whether it is yours or the model's. Paste the model's replies as they are, since formatting such as links, bold text, lists and code survives. When you copy text from a web page, such as a reply selected in Gemini or ChatGPT, the plugin pastes its formatting as markdown, so lists, links and headings come through instead of being flattened. Text that is already markdown, such as what an app's own **Copy** button gives, is pasted as it is. To paste plain text on purpose, use **Paste as plain text** (Ctrl+Shift+V, or Cmd+Shift+V on Apple devices).

Add tags if you like, and select **Post** (or press Ctrl+Enter, Cmd+Enter on Apple devices).

If you close the form before posting, your draft is kept until you post it, select **Discard**, or quit Obsidian.

## Signature

In the settings you can set a **Signature name** and an **Avatar**. Each new entry is stamped with the name and avatar you have at that moment, and shows them at the top of its card, like a username and picture on a blog. Entries keep the signature they were posted with, so changing it later only affects entries you post afterwards, and your feed shows who you were at the time. Entries without a name or avatar, such as those posted before you set a signature, are shown as **Anonymous** with a generic avatar. Nothing is written into those notes.

The avatar is cropped to a square and shrunk, and the copy is saved in your vault's attachment location under a name made from its contents. Choosing the same image again reuses the file. Avatars are never offered for deletion when you delete an entry, since other entries share them.

The name and avatar are stored in each note's `signature` and `avatar` properties, so you can also edit them by hand.

## Feed

Open it with the **Open feed** ribbon icon or the **Micro Journal: Open feed** command. Entries load a page at a time as you scroll, and the feed updates itself when notes in the feed folder change.

Tap a picture in an entry to see it full-screen. Swipe up or down, or press Escape, to close it, and swipe sideways, or use the arrow keys, to move between an entry's pictures. When you have opened a long text with **Show more**, **Show less** stays at the bottom of the screen while you read, so you don't have to scroll to the end to fold it. Each card can open its note or delete it. Deleting asks first, and offers to delete the entry's images that no other note or canvas uses. References kept elsewhere, such as in other plugins' data, are not detected. Selecting a tag searches for it, using a part of Obsidian's search that plugins are not officially offered, so a future update could break it.

## Entry format

Entries are notes directly in the feed folder (subfolders are ignored), named by local time, such as `2026-12-05-145812.md`:

```markdown
---
type: link
created: 2026-12-05T14:58:12
tags:
  - reading
url: "https://example.com/article"
title: "An article"
description: "A short summary"
site: "Example"
image: "[[2026-12-05-145812-preview.jpg]]"
signature: "Your name"
avatar: "[[avatar-3f9a1c0d2e.jpg]]"
---
Your comment.
```

`type` is `text`, `photo`, `link` or `conversation`. Photo entries have their image embeds at the top, followed by the caption. Notes you add by hand without these properties show as text.

A conversation has a `model` property and its body is a series of callouts, one per message, such as `> [!me]` for yours and `> [!llm] Claude` for the model's, with every line of the message quoted. They are written for you when you post. Callouts are an Obsidian feature on top of ordinary quotes, so in other apps they appear as plain quotes. In the feed they are drawn as chat bubbles, yours on the right and the model's on the left, and in your notes they look the way your theme draws callouts. You can also write them by hand in any note, and the feed will style them the same way.

## Link previews

With previews enabled, pasting a web address into a link post (or leaving the URL field) fills in a title, description, site name and image, which you can edit before posting.

**Network use:** your device requests the linked page, and then the preview image it names, which may be on another server. Those websites see the requests, including your IP address. No third-party preview service is used, and the plugin makes no other network requests of its own. The image is saved in your vault as an attachment, so viewing the feed makes no preview requests. Content you put in an entry yourself, such as a web image in markdown, loads as it would in any note.

Some sites block these requests or provide no preview information. You can always post the plain link.

## Settings

- **Feed folder:** the folder that holds your entries (default `Feed`).
- **Entries per page:** how many entries the feed loads at a time (5 to 100, default 20).
- **Preview length:** a long text is cut off after this many lines (default 12), with its end faded out and a **Show more** button under it. Select it again to fold the text back with **Show less**. Use 0 to always show entries in full. It applies the next time the feed is opened. Photos are never cut off, only a photo entry's caption.
- **Signature name** and **Avatar:** see [Signature](#signature).
- **Fetch link previews:** off until you enable it, here or in the prompt shown the first time you add a link.

## Install

Requires Obsidian 1.7.2 or later. Run `npm install` and `npm run build`, then copy `main.js`, `manifest.json` and `styles.css` to `<vault>/.obsidian/plugins/micro-journal/` and enable the plugin under **Settings → Community plugins**.

## Development

- `npm run dev` to build in watch mode.
- `npm run dev:vault` to build into a vault. First copy `.env.example` to `.env` and set your vault's plugin folder.
- `npm run deploy` to build for production and copy the result to the vault set as `OBSIDIAN_DEPLOY_DIR` in `.env`.
- `npm test` and `npm run lint` to check changes. Tests need Node 22.18 or later.
- `npm run seed` to add 200 dummy entries to the vault in `.env`, and `npm run seed -- --clean` to delete them.

## License

[0BSD](LICENSE). Started from the [Obsidian sample plugin](https://github.com/obsidianmd/obsidian-sample-plugin).
