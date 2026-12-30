<p align="center"><img src="src-tauri/icons/icon.png" width="96" alt=""></p>

<h1 align="center">Drafter</h1>

<p align="center">A small Markdown notepad for Windows that saves as you type.</p>

<p align="center"><a href="../../releases/latest"><b>Download</b></a></p>

<p align="center">
  <img src="docs/screenshot-light.png" width="49%" alt="Light theme">
  <img src="docs/screenshot-dark.png" width="49%" alt="Dark theme">
</p>

Open it, type, close it. There is no Save button and no tabs, and only the note on screen is kept in memory, so it starts fast and stays light. The window follows the Windows theme and can shrink to a narrow strip.

## Notes

Notes are plain Markdown files in `Documents\Drafter`, one folder per month. The file name is the creation time, and that time is also what the list shows and sorts by.

```
Drafter/
  2026-12/
    2026-12-24_16-08-51.md
    assets/
      image-20261224-160910.png
```

The sidebar lists the first lines of each note, grouped by date. It can be searched and hidden. Select several notes with the check mark next to the search field, or right-click one. Deleted notes go to the Recycle Bin.

## Writing

You write and read in the same place. Headings, bold text, lists, quotes, code blocks, checkboxes and images are formatted as you type. The Markdown marks appear only on the line where the caret is, so they stay editable. Lists continue on Enter, Tab nests an item, and `- [ ]` makes a checkbox you can click. Ctrl+click opens a link.

Tables are drawn as tables in a smaller font. A wide table shrinks to fit the window. Click a cell to edit the table as Markdown, move the caret out and it is drawn again.

Text copied from a web page or a chat answer is converted to Markdown on paste. `Ctrl+Shift+V` pastes it as plain text. `Ctrl+E` switches to a read-only view of the whole note.

## Images

Paste an image or drop a file into a note. It is stored unchanged in the `assets` folder next to the note. Click an image to select it, then press Ctrl+C to copy it, or right-click for Copy and Show in folder.

Images that no note refers to any more are moved to the Recycle Bin a few seconds after the app starts, so they do not pile up. Settings shows how much space images take and can run the same cleanup right away.

## Switching notes

Drafter remembers where you stopped in each note, both the scroll position and the caret, so coming back to a note puts you in the same place, also after a restart. A note you have not opened before starts at its end.

Hold Ctrl and press Tab to step through the notes. A list shows the date, time and first line of each one, and the selected note opens when Ctrl is released. Seconds appear in the label only when two notes were created in the same minute.

## Shortcuts

| Keys | Action |
| --- | --- |
| Ctrl + T | New note |
| Ctrl + Tab, Ctrl + Shift + Tab | Switch to a newer or an older note |
| Ctrl + O | Show or hide the list |
| Ctrl + E | Reading mode |
| Ctrl + F | Find in the note |
| Ctrl + Shift + F | Search all notes |
| Ctrl + P | Keep the window on top of others |
| Ctrl + B, Ctrl + I, Ctrl + Shift + X | Bold, italic, strikethrough for the selection |
| Ctrl + `+` / `-` / `0` | Text size |
| Ctrl + `,` | Settings |

Every shortcut except text size can be changed in settings. If you hide the settings button, press Ctrl + `,` to open them again. Shortcuts are bound to physical keys, so they work on any keyboard layout.

## Settings

- **General:** notes folder, theme (auto, light, dark), note order (by creation time, which is the default, or by last change), updates.
- **Help:** a short list of the formatting marks.
- **Editor:** which header items to show (settings button, list button, date, reading mode, pin, new note, character count; the reading mode button is off by default, Ctrl + E still works), text size and font, paste as Markdown, image cleanup.
- **Shortcuts:** remap any of the keys above.

## Install

Download `Drafter-Setup-x.y.z.exe` from the [latest release](../../releases/latest) and run it. `Drafter-x.y.z-portable.exe` runs without installing. New versions can be installed from the settings window.
