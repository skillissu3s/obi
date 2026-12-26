---
name: obi
description: Read, search and edit the user's Obi notes, tasks (to-dos) and project boards directly on this computer. Use when the user mentions Obi, their vault or their notes; asks what they have to do, what is due or overdue; or wants to add, change, complete, move or remove a task, a card, a daily note or a note ("add this to my todo", "note this down in Obi", "what's on my Doing list"). Opens only the notes the user asks for. Does not edit whiteboards or drawings.
---

# Obi

Obi is a note app. A vault is an ordinary folder of markdown files, and tasks are checkbox lines inside them. You work on the files directly: there is no API or command to run. If Obi is open, it picks up your changes within a second; if it is closed, it reads them when it next starts.

## Privacy: open only what you were asked to

**This rule is strict and comes before everything else here.** The notes are private. Don't read a note's contents unless the user's request is about that note.

- **Allowed without asking:** the note the user names or clearly means, a note they ask you to create, and notes you made for this request. Read and edit those freely.
- **Ask first, and wait for a yes:** opening any other note, even if it looks related or would help. Name the notes and say why. A yes covers those notes, for that request only.
- **Never** read the whole vault or a folder "for context", and don't search inside notes unless the user asks for a search. If they do, search only for what they asked, show the matching lines, and ask before opening the notes themselves.
- File and folder names are fine to list, to find the right note or a place for a new one. If a name fits more than one note, ask which instead of opening them to check. Don't follow a note's links or embeds into other notes.
- **Tasks are the exception.** To-dos and project boards (section 6) can be read, searched and edited without asking. To find tasks in ordinary notes, search for the task lines only (section 5) and use just those lines; that isn't permission to read the rest of the note.
- Whiteboards and drawings follow the same rule as notes.

## 1. Find the vault

Read `~/.obi/vaults.json` (on Windows `%USERPROFILE%\.obi\vaults.json`):

```json
{ "vaults": [{ "name": "Main Vault", "path": "C:\\Users\\me\\Main Vault", "daily": "Daily", "dailyFormat": "YYYY-MM-DD", "projects": "Projects", "attachments": "attachments" }] }
```

`daily`, `projects` and `attachments` are folders inside the vault. An empty value means the vault's top folder.

- One vault: use it. Several: use the one the user names, or whose name fits; otherwise ask.
- If the file is missing or the folder isn't there, ask the user where their vault is. Don't search the disk for it.

## 2. What you can work with

| In the vault | What it is | You may |
|---|---|---|
| `*.md` | Notes | read, create, edit, when asked to (see Privacy) |
| `- [ ]` lines in any note | Tasks | read, add, edit |
| `*.md` with `kanban-plugin: board` in the front matter | Projects: boards with lists and cards | read, add, edit |
| `*.board` | Whiteboards | not edit |
| `.obi/` | Drawings on notes, calendar pins | not edit |
| `.git/`, `.obsidian/`, other dot-folders | Not notes | leave alone |

**Whiteboards and drawings are the user's to edit, in Obi.** You can't create or change them. If asked, say so and offer a note or a project board instead. If the user asks what is written on one, you can read the `text` values in its `.board` file, and you can link to one from a note with `[[Name.board]]`.

A "board" in the user's words may be either kind. To-dos, lists and cards mean a project (`.md`); drawing and shapes mean a whiteboard (`.board`).

## 3. Edit safely

- Read the file right before you change it. The user may be typing in it.
- Change only the lines you need. Don't rewrite or reformat a whole note: drawings are pinned to its lines.
- Keep UTF-8 without a BOM, and the file's line endings. Task lines contain emoji, so use your file editing tools. Windows PowerShell's `Set-Content` and `>` can corrupt them.
- Keep Obi's own data out of notes, and don't add front matter unless asked.
- **Deleting a note:** only when asked. Move it to the vault's `.trash/` folder rather than erasing it (add a number if the name is taken), and tell the user it is there. It won't be listed in Obi's own Trash. If it has a drawings file (see below), move that there too, as `<name>.md.layer.json`.
- **Renaming or moving a note:** other notes may link to it. Ask the user whether you may search the vault for those links and fix them; without a yes, rename it and say that links to it may need fixing. With a yes, search only for the links (`[[Old name]]`, `[[Old name|text]]`, `[[Old name#Heading]]`, `![[Old name]]`, and links with its path) and change nothing else in those notes. If `.obi/layers/<note path>.json` exists (for `Notes/A.md` it is `.obi/layers/Notes/A.md.json`), move that file the same way without changing it: it holds the note's drawings.

## 4. Notes

Standard markdown, plus `[[Note]]` and `[[Note#Heading|text]]` links, `![[image.png]]` embeds, `#tags`, `==highlight==`, `> [!note]` callouts, `$math$` and mermaid code blocks. The file name is the note's title. File names can't contain `\ / : * ? " < > | # ^ [ ]`.

- Before making a new note, check the file names for one that already exists, and put a new one in the folder that fits.
- **Daily note:** `<daily>/<date in dailyFormat>.md`, for example `Daily/2026-12-26.md`. A new one starts with `# Saturday, 26 December 2026` and a blank line.

## 5. Tasks

A task is one line, in any note. After the title come its fields, all optional:

```
- [ ] Write the brief #design 🔼 🔁 every week 🛫 2026-12-28 ⏳ 2026-12-29 📅 2026-12-31
```

| Part | Meaning |
|---|---|
| `[ ]` `[/]` `[x]` `[-]` | to do, in progress, done, cancelled |
| `📅` `⏳` `🛫` | due, scheduled, start date, always `YYYY-MM-DD` |
| `🔺` `⏫` `🔼` `🔽` `⏬` | priority: highest, high, medium, low, lowest |
| `🔁` | repeats: `every day`, `every 2 weeks`, `every month`, `every weekday`, `every monday and friday`; add `when done` to count from the day it was finished |
| `✅` `❌` | the date it was done or cancelled |
| `#tag` | tag or label |

Lines indented under a task are its subtasks and notes. They belong to it: move or remove them along with it.

- **Add:** to the note or project the user names, otherwise to the Inbox, `<projects>/Inbox.md`. That is a project board: put the task in its first list. If it doesn't exist, make it from the template in section 6.
- **Complete:** set `[x]` and add ` ✅ <today>` at the end. **Reopen:** set `[ ]` and remove the `✅` date. **Cancel:** set `[-]` and add ` ❌ <today>`.
- **Complete a repeating task:** also add its next occurrence below the finished one and its subtasks: the same line with `[ ]`, no `✅`, and its dates moved on by the rule, with the subtasks copied and unticked. If it has no date, give it the next one as `📅`.
- **Find:** search `*.md` for just the lines matching `^\s*([-*+]|\d+[.)])\s+\[[ /]\]` (open and in progress), then filter by date, tag or project. Overdue means the `📅` date is before today. Ignore dot-folders, code blocks, and cards under a board's `## Archive`.
- Turn "tomorrow" or "Friday" into a real date, and say which date you used.

If the task is a card on a project board, follow section 6 as well.

## 6. Projects (boards)

A project is a note in `<projects>/`. Its lists are `##` headings and its cards are task lines:

````
---
kanban-plugin: board
---

## To do

- [ ] Write the brief #design 📅 2026-12-31
	A line of description, indented with a tab
	- [ ] A checklist item

## Doing

- [/] Build the level

## Done

- [x] Set up the repo ✅ 2026-12-20

***

## Archive

- [x] An old card ✅ 2026-11-02

%% kanban:settings
```
{"kanban-plugin":"board","obi":{"rules":[…]}}
```
%%
````

The `***`, Archive and settings parts may be missing.

- A card is a top-level `- [ ]` line plus everything indented under it. Always move, archive or delete the whole block.
- **Keep the list and the checkbox in step.** Obi's rules for this only run inside the app, so do it yourself:

  | Moved to | Checkbox | Date |
  |---|---|---|
  | To do | `[ ]` | remove `✅` |
  | Doing | `[/]` | remove `✅` |
  | Done | `[x]` | add `✅ <today>` |

  It works both ways: completing a card also moves it to the top of Done, and starting one moves it to the end of Doing. When a repeating card is completed, its next occurrence stays in the list the card was in.
- If the settings have `obi.rules`, those are the board's actual rules, and its lists may have other names. Read them and do what they say (`"on":"into","list":"Shipped","do":"status","value":"x"` means a card moved into Shipped is marked done). Skip rules with `"off":true`.
- **Archive** a card by moving it under `## Archive` (add `***` and the heading after the last list if missing, before the settings).
- **Don't touch the settings block**, with one exception: when you rename a list, change its name there too, in the rules, `colors` and `emojis`; when you rename a card, change its title in `covers` (kept in lower case).
- Don't put anything other than cards under a list heading.

**New project:** a file named after it in `<projects>/`, with exactly this. Obi gives lists with these names their usual rules.

```
---
kanban-plugin: board
---

## To do

## Doing

## Done
```

## 7. When you're done

Say briefly what you changed and in which note. Nothing else is needed: Obi takes care of the rest, syncing included.
