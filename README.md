<p align="center"><img src="src-tauri/icons/icon.png" width="96" alt=""></p>

<h1 align="center">Drafter</h1>

<p align="center">A small Markdown notepad for Windows that saves as you type.</p>

<p align="center"><a href="../../releases/latest">Download</a></p>

---

Open it, type, close it. There is no Save button and no tabs. Notes are plain Markdown files in `Documents\Drafter`, one folder per month:

```
Drafter/
  2026-12/
    2026-12-24_16-08-51.md
    assets/
      image-20261224-160910.png
```

Only the note you are looking at is kept in memory.

## Writing

You write in the same place you read. Headings, bold text, lists, quotes, code blocks, checkboxes and images appear formatted as you type. The Markdown marks (`#`, `**`, backticks) show up only on the line where the caret is, so you can still edit them. The file on disk is ordinary Markdown.

Lists continue when you press Enter, Tab nests an item, and `- [ ]` makes a checkbox you can click. Ctrl+click opens a link.

`Ctrl+E` switches to a read-only view of the whole note, for when you want to scroll through a long answer.

Pasting a page or an answer copied from a website converts it to Markdown, so headings, lists, code and tables survive. `Ctrl+Shift+V` pastes plain text instead.

## Images

Paste an image or drop a file into a note. The original file is stored unchanged in the `assets` folder next to the note and linked from the text. Right-click an image to copy it to the clipboard or show it in Explorer. Ctrl+C copies the image on the caret line or the one you clicked in the reading view.

Images stay on disk when you delete the note that used them. Settings shows how many images there are, how much space they take and how many are no longer used, and can send the unused ones to the Recycle Bin.

## Notes list

The sidebar shows the first lines of each note, grouped by date, with search. The check mark next to the search field switches to selection mode: pick several notes (Shift selects a range), then delete them after a confirmation. Right-click a note for the same actions on one note. Deleted notes go to the Recycle Bin.

Older `.txt` files can be dropped into the notes folder and show up in the list. A name like `1224-1608-51.txt` is read as month, day and time, with the year taken from the file's modified date. Any other name uses the file's creation date.

## Install

Download `Drafter-Setup-x.y.z.exe` from the [latest release](../../releases/latest) and run it. If you prefer not to install, `Drafter-x.y.z-portable.exe` runs on its own. New versions can be installed from the settings window.

## Shortcuts

| Keys | Action |
| --- | --- |
| Ctrl + T | New note |
| Ctrl + E | Reading mode |
| Ctrl + O | Show or hide the list |
| Ctrl + F | Find in the note |
| Ctrl + Shift + F | Search all notes |
| Ctrl + P | Keep the window on top of others |
| Ctrl + Tab | Next note |
| Ctrl + Shift + Tab | Previous note |
| Ctrl + `+` / `-` / `0` | Text size |
| Ctrl + `,` | Settings |

The first eight can be changed in settings. They are bound to physical keys, so they work with any keyboard layout.

## Settings

Notes folder, theme (auto, light or dark), text size and font, an optional character count in the header (shown as 842, 1.2K, 61K), Markdown conversion on paste, image cleanup, shortcuts and updates.
