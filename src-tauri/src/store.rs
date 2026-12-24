//! Flat folder of plain `.txt` notes. Nothing is cached in memory:
//! every call touches the disk and returns only what it needs.

use chrono::{Local, NaiveDateTime, TimeZone};
use serde::Serialize;
use std::fs::{self, File};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

const PREVIEW_BYTES: usize = 600;
const NAME_FORMAT: &str = "%Y-%m-%d %H-%M-%S";

#[derive(Serialize, Debug, Clone, PartialEq)]
pub struct NoteInfo {
    pub name: String,
    pub preview: String,
    /// Last modification, ms since epoch.
    pub mtime: i64,
    /// Creation time (parsed from the file name when possible), ms since epoch.
    pub created: i64,
}

pub struct Store {
    dir: PathBuf,
}

fn strip_bom(s: &str) -> &str {
    s.strip_prefix('\u{feff}').unwrap_or(s)
}

/// Body text for the sidebar: the first few non-empty lines joined by spaces.
/// Notes usually have no title, so the text itself acts as the preview.
fn first_line(text: &str) -> String {
    let joined = text
        .lines()
        .map(str::trim)
        .filter(|l| !l.is_empty())
        .take(4)
        .collect::<Vec<_>>()
        .join(" ");
    joined.chars().take(160).collect()
}

fn is_txt(name: &str) -> bool {
    name.to_lowercase().ends_with(".txt")
}

fn ms(t: std::time::SystemTime) -> i64 {
    t.duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

/// Parses names like `2026-12-24 16-08-51.txt` or `2026-12-24 16-08-51-2.txt`.
fn created_from_name(name: &str) -> Option<i64> {
    let stem = name.strip_suffix(".txt")?;
    let head: String = stem.chars().take(19).collect();
    let naive = NaiveDateTime::parse_from_str(&head, NAME_FORMAT).ok()?;
    Local.from_local_datetime(&naive).earliest().map(|d| d.timestamp_millis())
}

impl Store {
    pub fn new(dir: PathBuf) -> std::io::Result<Self> {
        fs::create_dir_all(&dir)?;
        Ok(Self { dir })
    }

    pub fn dir(&self) -> &Path {
        &self.dir
    }

    fn path(&self, name: &str) -> Result<PathBuf, String> {
        let bad = name.is_empty()
            || !is_txt(name)
            || name.contains(['/', '\\', ':'])
            || name.contains("..");
        if bad {
            return Err("invalid note name".into());
        }
        Ok(self.dir.join(name))
    }

    pub fn exists(&self, name: &str) -> Result<bool, String> {
        Ok(self.path(name)?.exists())
    }

    /// Reserves a unique name. The file appears on the first non-empty save.
    pub fn create(&self) -> String {
        let base = Local::now().format(NAME_FORMAT).to_string();
        let mut name = format!("{base}.txt");
        let mut i = 2;
        while self.dir.join(&name).exists() {
            name = format!("{base}-{i}.txt");
            i += 1;
        }
        name
    }

    pub fn read(&self, name: &str) -> Result<String, String> {
        match fs::read(self.path(name)?) {
            Ok(bytes) => Ok(strip_bom(&String::from_utf8_lossy(&bytes)).to_string()),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(String::new()),
            Err(e) => Err(e.to_string()),
        }
    }

    pub fn save(&self, name: &str, text: &str) -> Result<(), String> {
        let file = self.path(name)?;
        if text.is_empty() && !file.exists() {
            return Ok(());
        }
        // Write next to the target and rename, so a crash never leaves a half-written note.
        let tmp = self.dir.join(format!("{name}.tmp"));
        let atomic = fs::write(&tmp, text).and_then(|_| fs::rename(&tmp, &file));
        if atomic.is_err() {
            let _ = fs::remove_file(&tmp);
            fs::write(&file, text).map_err(|e| e.to_string())?;
        }
        Ok(())
    }

    /// Deletes the note when it holds nothing but whitespace.
    pub fn drop_if_empty(&self, name: &str) -> Result<(), String> {
        let file = self.path(name)?;
        if let Ok(bytes) = fs::read(&file) {
            if String::from_utf8_lossy(&bytes).trim().is_empty() {
                fs::remove_file(&file).map_err(|e| e.to_string())?;
            }
        }
        Ok(())
    }

    /// Moves the note to the Recycle Bin.
    pub fn trash(&self, name: &str) -> Result<(), String> {
        let file = self.path(name)?;
        if file.exists() {
            trash::delete(&file).map_err(|e| e.to_string())?;
        }
        Ok(())
    }

    /// Creation time in ms: parsed from the name, else the file's birth time.
    pub fn created(&self, name: &str) -> Result<i64, String> {
        let file = self.path(name)?;
        if let Some(c) = created_from_name(name) {
            return Ok(c);
        }
        let meta = fs::metadata(&file).map_err(|e| e.to_string())?;
        Ok(meta.created().or_else(|_| meta.modified()).map(ms).unwrap_or(0))
    }

    /// Moves every `.txt` note into `to` (rename, falling back to copy + delete).
    pub fn move_notes_to(&self, to: &Path) -> Result<(), String> {
        fs::create_dir_all(to).map_err(|e| e.to_string())?;
        for ent in fs::read_dir(&self.dir).map_err(|e| e.to_string())?.flatten() {
            let name = ent.file_name().to_string_lossy().to_string();
            if !ent.metadata().map(|m| m.is_file()).unwrap_or(false) || !is_txt(&name) {
                continue;
            }
            let target = to.join(&name);
            if target.exists() {
                continue; // never overwrite a note that is already there
            }
            if fs::rename(ent.path(), &target).is_err() {
                fs::copy(ent.path(), &target).map_err(|e| e.to_string())?;
                fs::remove_file(ent.path()).map_err(|e| e.to_string())?;
            }
        }
        Ok(())
    }

    /// Newest first (by creation date). Without a query only the head of each file is read.
    pub fn list(&self, query: &str) -> Result<Vec<NoteInfo>, String> {
        let q = query.trim().to_lowercase();
        let mut out = Vec::new();
        for ent in fs::read_dir(&self.dir).map_err(|e| e.to_string())?.flatten() {
            let name = ent.file_name().to_string_lossy().to_string();
            let Ok(meta) = ent.metadata() else { continue };
            if !meta.is_file() || !is_txt(&name) {
                continue;
            }
            let mtime = meta.modified().map(ms).unwrap_or(0);
            let created = created_from_name(&name)
                .or_else(|| meta.created().ok().map(ms))
                .unwrap_or(mtime);
            let path = ent.path();

            let preview = if q.is_empty() {
                let mut buf = Vec::with_capacity(PREVIEW_BYTES);
                if let Ok(f) = File::open(&path) {
                    let _ = f.take(PREVIEW_BYTES as u64).read_to_end(&mut buf);
                }
                first_line(strip_bom(&String::from_utf8_lossy(&buf)))
            } else {
                let Ok(bytes) = fs::read(&path) else { continue };
                let text = String::from_utf8_lossy(&bytes);
                let text = strip_bom(&text);
                match text.lines().find(|l| l.to_lowercase().contains(&q)) {
                    Some(line) => line.trim().chars().take(140).collect(),
                    None if name.to_lowercase().contains(&q) => first_line(text),
                    None => continue,
                }
            };
            out.push(NoteInfo { name, preview, mtime, created });
        }
        out.sort_by(|a, b| b.created.cmp(&a.created).then(b.mtime.cmp(&a.mtime)));
        Ok(out)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn store() -> (tempfile::TempDir, Store) {
        let d = tempfile::tempdir().unwrap();
        let s = Store::new(d.path().to_path_buf()).unwrap();
        (d, s)
    }

    #[test]
    fn file_is_created_lazily() {
        let (_d, s) = store();
        let n = s.create();
        s.save(&n, "").unwrap();
        assert!(!s.exists(&n).unwrap());
        s.save(&n, "\n  Привет мир\nвторая").unwrap();
        assert_eq!(s.read(&n).unwrap(), "\n  Привет мир\nвторая");
    }

    #[test]
    fn names_are_unique_and_parsable() {
        let (_d, s) = store();
        let a = s.create();
        s.save(&a, "x").unwrap();
        let b = s.create();
        assert_ne!(a, b);
        assert!(created_from_name(&a).is_some());
        assert!(created_from_name(&b).is_some());
    }

    #[test]
    fn list_preview_search_and_bom() {
        let (d, s) = store();
        let a = s.create();
        s.save(&a, "\n  Привет мир\nвторая строка").unwrap();
        fs::write(d.path().join("1224-1608-51.txt"), "\u{feff}комментарии").unwrap();
        let l = s.list("").unwrap();
        assert_eq!(l.len(), 2);
        assert_eq!(l.iter().find(|n| n.name == a).unwrap().preview, "Привет мир вторая строка");
        assert_eq!(l.iter().find(|n| n.name.starts_with("1224")).unwrap().preview, "комментарии");
        let f = s.list("ВТОРАЯ").unwrap();
        assert_eq!(f.len(), 1);
        assert_eq!(f[0].preview, "вторая строка");
    }

    #[test]
    fn empty_notes_are_dropped() {
        let (_d, s) = store();
        let n = s.create();
        s.save(&n, "abc").unwrap();
        s.save(&n, "  \n").unwrap();
        s.drop_if_empty(&n).unwrap();
        assert!(!s.exists(&n).unwrap());
    }

    #[test]
    fn moves_notes_without_overwriting() {
        let (_d, s) = store();
        let target = tempfile::tempdir().unwrap();
        let a = s.create();
        s.save(&a, "one").unwrap();
        fs::write(target.path().join("keep.txt"), "x").unwrap();
        fs::write(s.dir().join("keep.txt"), "y").unwrap();
        s.move_notes_to(target.path()).unwrap();
        assert_eq!(fs::read_to_string(target.path().join(&a)).unwrap(), "one");
        assert_eq!(fs::read_to_string(target.path().join("keep.txt")).unwrap(), "x");
        assert!(!s.exists(&a).unwrap());
    }

    #[test]
    fn created_comes_from_the_name_and_sorts_the_list() {
        let (d, s) = store();
        fs::write(d.path().join("2026-01-02 10-00-00.txt"), "newer").unwrap();
        fs::write(d.path().join("2026-01-01 10-00-00.txt"), "older").unwrap();
        let l = s.list("").unwrap();
        assert_eq!(l[0].preview, "newer");
        assert_eq!(s.created("2026-01-01 10-00-00.txt").unwrap(), l[1].created);
    }

    #[test]
    fn rejects_bad_names() {
        let (_d, s) = store();
        for bad in ["../x.txt", "a.exe", "", "a/b.txt", "a\\b.txt", "C:x.txt"] {
            assert!(s.read(bad).is_err(), "{bad}");
        }
    }
}
