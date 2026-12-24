<div align="center">

<img src="src-tauri/icons/icon.png" width="128" alt="Drafter logo">

# Drafter

**A calm, instant notepad for Windows 11 — you type, it saves.**

[![Download](https://img.shields.io/github/v/release/pavrostiva/drafter?label=download&style=for-the-badge&color=3f9b78)](../../releases/latest)
[![Platform](https://img.shields.io/badge/Windows-10%20%7C%2011-2f8466?style=for-the-badge&logo=windows11&logoColor=white)](../../releases/latest)
[![Size](https://img.shields.io/badge/RAM-~50%20MB-8fd1ad?style=for-the-badge)](#-why-its-light)

</div>

---

## ✨ Highlights

| | |
| --- | --- |
| 💾 **Autosave** | No Save button, no `Ctrl+S` ritual. Every keystroke lands on disk within a quarter of a second. |
| 🗂️ **Plain `.txt` files** | Notes live in `Documents\Drafter`, named by date and time: `2026-12-24 16-08-51.txt`. |
| 🪟 **No tabs** | One note on screen. Everything else sits on disk and costs no memory. |
| 🍎 **Notes-style sidebar** | Text previews, groups by day and month, search. Hide it completely whenever you like. |
| 🔍 **Smart find** | `Ctrl+F` searches inside the note. One click widens it to all notes. |
| 🌗 **Follows Windows** | Light and dark theme, one seamless surface with no borders, soft rounded corners, quick smooth animations. Shrinks to a tiny window. |
| ⚙️ **Settings** | Pick your notes folder, rebind any shortcut, change text size and font, show a compact character count (`842`, `1.2K`, `61K`) — handy for LLM context. |
| 🗑️ **Safe delete** | Removed notes go to the Recycle Bin. Empty notes disappear on their own. |

## ⌨️ Shortcuts

Defaults — every one of them can be changed in **Settings** (`Ctrl` + `,`). Shortcuts follow the physical key, so they work on any keyboard layout.

| Keys | Action |
| --- | --- |
| `Ctrl` + `T` | New note |
| `Ctrl` + `O` | Show / hide the notes list |
| `Ctrl` + `F` | Find in this note |
| `Ctrl` + `Shift` + `F` | Search all notes |
| `Ctrl` + `Tab` / `Ctrl` + `Shift` + `Tab` | Next / previous note |
| `Ctrl` + `+` / `-` / `0`, `Ctrl` + wheel | Text size |
| `Esc` | Close find, the list or settings |

No menu bar, no stray browser shortcuts getting in the way.

## ⚡ Why it's light

Drafter is built with Tauri and Rust on top of the WebView2 that ships with Windows, so there is no bundled browser.
It opens instantly, uses roughly 50 MB of RAM and the whole app is a few megabytes.

## 📦 Download

Grab the latest build from **[Releases](../../releases/latest)**:

- `Drafter-Setup-x.y.z.exe` — installer, no admin rights needed
- `Drafter-x.y.z-portable.exe` — just run it

Every push to `main` publishes a new release automatically, starting at `1.0.0`.
