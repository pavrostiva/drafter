<p align="center"><img src="src-tauri/icons/icon.png" width="96" alt=""></p>

<h1 align="center">Drafter</h1>

<p align="center">A small notepad for Windows that saves as you type.</p>

<p align="center"><a href="../../releases/latest">Download</a></p>

---

Open it, type, close it. There is no Save button and no tabs. Every note is a plain text file in `Documents\Drafter`, named after the moment you created it, for example `2026-12-24_16-08-51.txt`. Only the note you are looking at is kept in memory.

You can drop older `.txt` files into that folder and they show up in the list. A name like `1224-1608-51.txt` is read as month, day and time, with the year taken from the file's modified date. Any other name uses the file's creation date.

The list of notes sits in a sidebar that you can hide. It shows the first lines of each note, grouped by date, with search. The check mark next to the search field switches to selection mode: pick several notes (Shift selects a range), then delete them after a confirmation. Deleted notes go to the Recycle Bin. The window follows the Windows light or dark theme and can be resized down to a small strip.

## Install

Download `Drafter-Setup-x.y.z.exe` from the [latest release](../../releases/latest) and run it. If you prefer not to install, `Drafter-x.y.z-portable.exe` runs on its own. New versions can be installed from the settings window.

## Shortcuts

| Keys | Action |
| --- | --- |
| Ctrl + T | New note |
| Ctrl + O | Show or hide the list |
| Ctrl + F | Find in the note |
| Ctrl + Shift + F | Search all notes |
| Ctrl + P | Keep the window on top of others |
| Ctrl + Tab | Next note |
| Ctrl + Shift + Tab | Previous note |
| Ctrl + `+` / `-` / `0` | Text size |
| Ctrl + `,` | Settings |

The first seven can be changed in settings. They are bound to physical keys, so they work with any keyboard layout.

## Settings

Notes folder, theme (auto, light or dark), text size and font, an optional character count in the header (shown as 842, 1.2K, 61K), shortcuts and updates.
