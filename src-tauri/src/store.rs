//! Notes live as `.md` (and legacy `.txt`) files, one folder per month:
//! `2026-12/2026-12-24_16-08-51.md`. Images sit next to the notes in `assets/`.
//! Nothing is cached in memory: every call touches the disk and returns only what it needs.

use chrono::{Datelike, Local, NaiveDate, NaiveDateTime, TimeZone};
use serde::Serialize;
use std::collections::{HashMap, HashSet};
use std::fs::{self, File};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::UNIX_EPOCH;

const PREVIEW_BYTES: usize = 800;
const NAME_FORMAT: &str = "%Y-%m-%d_%H-%M-%S";
const NOTE_EXTS: [&str; 2] = ["md", "txt"];
const IMAGE_EXTS: [&str; 8] = ["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg", "avif"];
const ASSETS: &str = "assets";
const MAX_DEPTH: usize = 3;

#[derive(Serialize, Debug, Clone, PartialEq)]
pub struct NoteInfo {
    /// Path relative to the notes folder, always with `/` separators.
    pub name: String,
    pub preview: String,
    /// Last modification, ms since epoch.
    pub mtime: i64,
    /// Creation time (parsed from the file name when possible), ms since epoch.
    pub created: i64,
}

#[derive(Serialize, Debug, Default, PartialEq)]
pub struct ImageStats {
    pub count: usize,
    pub bytes: u64,
    pub unused_count: usize,
    pub unused_bytes: u64,
    #[serde(skip)]
    pub unused: Vec<PathBuf>,
}

/// Previews already read, keyed by path; valid while the file's modified time and size are unchanged.
type PreviewCache = Mutex<HashMap<PathBuf, (i64, u64, String)>>;

pub struct Store {
    dir: PathBuf,
    previews: PreviewCache,
}

fn strip_bom(s: &str) -> &str {
    s.strip_prefix('\u{feff}').unwrap_or(s)
}

/// Removes the most common markdown markup so a preview reads like plain text.
fn clean_line(line: &str) -> String {
    let mut out = String::new();
    let mut rest = line.trim_start_matches(['#', '>', ' ', '\t']);
    while let Some(i) = rest.find("![") {
        out.push_str(&rest[..i]);
        match rest[i..].find(')') {
            Some(j) => rest = &rest[i + j + 1..],
            None => {
                rest = "";
                break;
            }
        }
    }
    out.push_str(rest);
    out.replace(['*', '`'], "").split_whitespace().collect::<Vec<_>>().join(" ")
}

/// Body text for the sidebar: the first few non-empty lines joined by spaces.
/// Notes usually have no title, so the text itself acts as the preview.
fn first_line(text: &str) -> String {
    let joined = text
        .lines()
        .filter(|l| !l.trim().starts_with("```"))
        .map(clean_line)
        .filter(|l| !l.is_empty())
        .take(4)
        .collect::<Vec<_>>()
        .join(" ");
    joined.chars().take(160).collect()
}

fn ext_of(name: &str) -> String {
    Path::new(name)
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default()
}

fn is_note(name: &str) -> bool {
    NOTE_EXTS.contains(&ext_of(name).as_str())
}

fn is_image(name: &str) -> bool {
    IMAGE_EXTS.contains(&ext_of(name).as_str())
}

fn ms(t: std::time::SystemTime) -> i64 {
    t.duration_since(UNIX_EPOCH).map(|d| d.as_millis() as i64).unwrap_or(0)
}

fn local_ms(naive: NaiveDateTime) -> Option<i64> {
    Local.from_local_datetime(&naive).earliest().map(|d| d.timestamp_millis())
}

fn base_name(name: &str) -> &str {
    name.rsplit('/').next().unwrap_or(name)
}

/// Creation time encoded in a file name, in ms since epoch. Understands
/// `2026-12-24_16-08-51.md` (also with a space instead of `_`, and a `-2` suffix)
/// and the older `1224-1608-51.txt` style (MMDD-HHMMSS, the year is taken from `mtime_ms`).
fn created_from_name(name: &str, mtime_ms: i64) -> Option<i64> {
    let file = base_name(name);
    let stem = file.rsplit_once('.')?.0;
    let head: String = stem.chars().take(19).collect();
    let normalized: String = head
        .chars()
        .enumerate()
        .map(|(i, c)| if i == 10 && c == ' ' { '_' } else { c })
        .collect();
    if let Ok(naive) = NaiveDateTime::parse_from_str(&normalized, NAME_FORMAT) {
        return local_ms(naive);
    }
    let parts: Vec<&str> = stem.split('-').collect();
    let digits = |p: &str, n: usize| p.len() == n && p.bytes().all(|b| b.is_ascii_digit());
    if parts.len() >= 3 && digits(parts[0], 4) && digits(parts[1], 4) && digits(parts[2], 2) {
        let n = |s: &str| s.parse::<u32>().ok();
        let (mo, d) = (n(&parts[0][..2])?, n(&parts[0][2..])?);
        let (h, mi, sec) = (n(&parts[1][..2])?, n(&parts[1][2..])?, n(parts[2])?);
        let mtime = Local.timestamp_millis_opt(mtime_ms).single()?;
        let build = |year: i32| NaiveDate::from_ymd_opt(year, mo, d)?.and_hms_opt(h, mi, sec);
        let mut ms = local_ms(build(mtime.year())?)?;
        if ms > mtime_ms + 86_400_000 {
            ms = local_ms(build(mtime.year() - 1)?)?;
        }
        return Some(ms);
    }
    None
}

/// Moves a file to the Recycle Bin.
#[cfg(windows)]
pub fn recycle(file: &Path) -> Result<(), String> {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::UI::Shell::{SHFileOperationW, FOF_ALLOWUNDO, FOF_NOCONFIRMATION, FOF_NOERRORUI, FOF_SILENT, FO_DELETE, SHFILEOPSTRUCTW};
    // The path list must end with two NUL characters.
    let mut from: Vec<u16> = file.as_os_str().encode_wide().collect();
    from.extend([0, 0]);
    let mut op: SHFILEOPSTRUCTW = unsafe { std::mem::zeroed() };
    op.wFunc = FO_DELETE as _;
    op.pFrom = from.as_ptr();
    op.fFlags = (FOF_ALLOWUNDO | FOF_NOCONFIRMATION | FOF_NOERRORUI | FOF_SILENT) as _;
    let code = unsafe { SHFileOperationW(&mut op) };
    if code != 0 || op.fAnyOperationsAborted != 0 {
        return Err(format!("could not move the file to the Recycle Bin (code {code})"));
    }
    Ok(())
}

#[cfg(not(windows))]
pub fn recycle(file: &Path) -> Result<(), String> {
    trash::delete(file).map_err(|e| e.to_string())
}

/// Validates a relative path made of plain components (no `..`, no drive letters).
fn safe_components(rel: &str) -> Result<Vec<&str>, String> {
    let parts: Vec<&str> = rel.split('/').collect();
    let bad = parts.iter().any(|p| p.is_empty() || *p == "." || *p == ".." || p.contains(['\\', ':']));
    if bad || parts.len() > MAX_DEPTH + 1 {
        return Err("invalid path".into());
    }
    Ok(parts)
}

fn sanitize_stem(raw: &str) -> String {
    let stem = Path::new(raw).file_stem().map(|s| s.to_string_lossy().to_string()).unwrap_or_default();
    let cleaned: String = stem
        .chars()
        .map(|c| if c.is_alphanumeric() || c == '-' || c == '_' { c } else { '-' })
        .collect();
    cleaned.trim_matches('-').chars().take(60).collect()
}

impl Store {
    pub fn new(dir: PathBuf) -> std::io::Result<Self> {
        fs::create_dir_all(&dir)?;
        Ok(Self { dir, previews: Mutex::new(HashMap::new()) })
    }

    pub fn dir(&self) -> &Path {
        &self.dir
    }

    pub fn path(&self, name: &str) -> Result<PathBuf, String> {
        let parts = safe_components(name)?;
        if !is_note(name) {
            return Err("invalid note name".into());
        }
        Ok(parts.iter().fold(self.dir.clone(), |p, c| p.join(c)))
    }

    pub fn exists(&self, name: &str) -> Result<bool, String> {
        Ok(self.path(name)?.exists())
    }

    /// Reserves a unique name inside the current month's folder.
    /// The file (and the folder) appear on the first non-empty save.
    pub fn create(&self) -> String {
        let now = Local::now();
        let (month, base) = (now.format("%Y-%m").to_string(), now.format(NAME_FORMAT).to_string());
        let mut name = format!("{month}/{base}.md");
        let mut i = 2;
        while self.dir.join(&name).exists() {
            name = format!("{month}/{base}-{i}.md");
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
        if let Some(parent) = file.parent() {
            fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        // Write next to the target and rename, so a crash never leaves a half-written note.
        let tmp = file.with_extension("tmp");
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
            recycle(&file)?;
        }
        Ok(())
    }

    /// Creation time in ms: parsed from the name, else the file's birth time.
    pub fn created(&self, name: &str) -> Result<i64, String> {
        let file = self.path(name)?;
        let meta = fs::metadata(&file).map_err(|e| e.to_string())?;
        let mtime = meta.modified().map(ms).unwrap_or(0);
        Ok(created_from_name(name, mtime).or_else(|| meta.created().ok().map(ms)).unwrap_or(mtime))
    }

    /// Moves every note and asset folder into `to` (rename, falling back to copy + delete).
    pub fn move_notes_to(&self, to: &Path) -> Result<(), String> {
        fn walk(from: &Path, to: &Path, depth: usize) -> Result<(), String> {
            fs::create_dir_all(to).map_err(|e| e.to_string())?;
            for ent in fs::read_dir(from).map_err(|e| e.to_string())?.flatten() {
                let name = ent.file_name().to_string_lossy().to_string();
                let Ok(meta) = ent.metadata() else { continue };
                let target = to.join(&name);
                if meta.is_dir() {
                    if depth < MAX_DEPTH && !name.starts_with('.') {
                        walk(&ent.path(), &target, depth + 1)?;
                        let _ = fs::remove_dir(ent.path());
                    }
                } else if (is_note(&name) || is_image(&name)) && !target.exists() {
                    if fs::rename(ent.path(), &target).is_err() {
                        fs::copy(ent.path(), &target).map_err(|e| e.to_string())?;
                        fs::remove_file(ent.path()).map_err(|e| e.to_string())?;
                    }
                }
            }
            Ok(())
        }
        walk(&self.dir, to, 0)
    }

    /// All notes below the folder (assets folders are skipped).
    fn collect_notes(&self) -> Vec<(String, PathBuf, fs::Metadata)> {
        fn walk(dir: &Path, rel: &str, depth: usize, out: &mut Vec<(String, PathBuf, fs::Metadata)>) {
            let Ok(rd) = fs::read_dir(dir) else { return };
            for ent in rd.flatten() {
                let name = ent.file_name().to_string_lossy().to_string();
                let Ok(meta) = ent.metadata() else { continue };
                let rel_name = if rel.is_empty() { name.clone() } else { format!("{rel}/{name}") };
                if meta.is_dir() {
                    if depth < MAX_DEPTH && name != ASSETS && !name.starts_with('.') {
                        walk(&ent.path(), &rel_name, depth + 1, out);
                    }
                } else if meta.is_file() && is_note(&name) {
                    out.push((rel_name, ent.path(), meta));
                }
            }
        }
        let mut out = Vec::new();
        walk(&self.dir, "", 0, &mut out);
        out
    }

    /// Newest first (by creation date). Without a query only the head of each file is read.
    pub fn list(&self, query: &str) -> Result<Vec<NoteInfo>, String> {
        let q = query.trim().to_lowercase();
        let mut out = Vec::new();
        let mut live = HashSet::new();
        for (name, path, meta) in self.collect_notes() {
            if q.is_empty() { live.insert(path.clone()); }
            let mtime = meta.modified().map(ms).unwrap_or(0);
            let created = created_from_name(&name, mtime)
                .or_else(|| meta.created().ok().map(ms))
                .unwrap_or(mtime);

            let preview = if q.is_empty() {
                let len = meta.len();
                let cached = self.previews.lock().unwrap().get(&path).filter(|c| c.0 == mtime && c.1 == len).map(|c| c.2.clone());
                match cached {
                    Some(p) => p,
                    None => {
                        let mut buf = Vec::with_capacity(PREVIEW_BYTES);
                        if let Ok(f) = File::open(&path) {
                            let _ = f.take(PREVIEW_BYTES as u64).read_to_end(&mut buf);
                        }
                        let p = first_line(strip_bom(&String::from_utf8_lossy(&buf)));
                        self.previews.lock().unwrap().insert(path.clone(), (mtime, len, p.clone()));
                        p
                    }
                }
            } else {
                let Ok(bytes) = fs::read(&path) else { continue };
                let text = String::from_utf8_lossy(&bytes);
                let text = strip_bom(&text);
                match text.lines().find(|l| l.to_lowercase().contains(&q)) {
                    Some(line) => clean_line(line).chars().take(140).collect(),
                    None if name.to_lowercase().contains(&q) => first_line(text),
                    None => continue,
                }
            };
            out.push(NoteInfo { name, preview, mtime, created });
        }
        if q.is_empty() {
            self.previews.lock().unwrap().retain(|k, _| live.contains(k));
        }
        out.sort_by(|a, b| b.created.cmp(&a.created).then(b.mtime.cmp(&a.mtime)));
        Ok(out)
    }

    /// Stores image bytes untouched next to the note and returns the path to use in markdown.
    pub fn save_image(&self, note: &str, file_name: &str, ext: &str, data: &[u8]) -> Result<String, String> {
        let parts = safe_components(note)?;
        let ext = ext.trim_start_matches('.').to_lowercase();
        if !IMAGE_EXTS.contains(&ext.as_str()) {
            return Err("unsupported image type".into());
        }
        let dir = parts[..parts.len() - 1].iter().fold(self.dir.clone(), |p, c| p.join(c)).join(ASSETS);
        fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
        let stem = sanitize_stem(file_name);
        let base = if stem.is_empty() { format!("image-{}", Local::now().format("%Y%m%d-%H%M%S")) } else { stem };
        let mut name = format!("{base}.{ext}");
        let mut i = 2;
        while dir.join(&name).exists() {
            name = format!("{base}-{i}.{ext}");
            i += 1;
        }
        fs::write(dir.join(&name), data).map_err(|e| e.to_string())?;
        Ok(format!("{ASSETS}/{name}"))
    }

    /// Reads an image below the notes folder (used by the `drafter://` protocol).
    pub fn image_file(&self, rel: &str) -> Option<(Vec<u8>, &'static str)> {
        let parts = safe_components(rel).ok()?;
        if !parts.contains(&ASSETS) || !is_image(rel) {
            return None;
        }
        let mime = match ext_of(rel).as_str() {
            "png" => "image/png",
            "jpg" | "jpeg" => "image/jpeg",
            "gif" => "image/gif",
            "webp" => "image/webp",
            "bmp" => "image/bmp",
            "svg" => "image/svg+xml",
            "avif" => "image/avif",
            _ => return None,
        };
        let path = parts.iter().fold(self.dir.clone(), |p, c| p.join(c));
        fs::read(path).ok().map(|b| (b, mime))
    }

    /// Absolute path of a note or an image, for "show in folder".
    pub fn absolute(&self, rel: &str) -> Result<PathBuf, String> {
        let parts = safe_components(rel)?;
        Ok(parts.iter().fold(self.dir.clone(), |p, c| p.join(c)))
    }

    /// Counts images and finds those no note refers to.
    pub fn image_stats(&self) -> ImageStats {
        let notes = self.collect_notes();
        // Text of every note, grouped by its folder.
        let mut texts: HashMap<PathBuf, Vec<String>> = HashMap::new();
        for (_, path, _) in &notes {
            if let (Some(parent), Ok(bytes)) = (path.parent(), fs::read(path)) {
                texts.entry(parent.to_path_buf()).or_default().push(String::from_utf8_lossy(&bytes).to_string());
            }
        }
        let mut folders: HashSet<PathBuf> = texts.keys().cloned().collect();
        folders.insert(self.dir.clone());
        let mut stats = ImageStats::default();
        for folder in folders {
            let assets = folder.join(ASSETS);
            let Ok(rd) = fs::read_dir(&assets) else { continue };
            for ent in rd.flatten() {
                let name = ent.file_name().to_string_lossy().to_string();
                let Ok(meta) = ent.metadata() else { continue };
                if !meta.is_file() || !is_image(&name) {
                    continue;
                }
                stats.count += 1;
                stats.bytes += meta.len();
                let needle = format!("{ASSETS}/{name}");
                let used = texts.get(&folder).map(|v| v.iter().any(|t| t.contains(&needle))).unwrap_or(false);
                if !used {
                    stats.unused_count += 1;
                    stats.unused_bytes += meta.len();
                    stats.unused.push(ent.path());
                }
            }
        }
        stats
    }

    /// Sends every unused image to the Recycle Bin and returns how many were removed.
    pub fn clean_images(&self) -> Result<usize, String> {
        let stats = self.image_stats();
        for file in &stats.unused {
            recycle(file)?;
        }
        Ok(stats.unused.len())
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
    fn file_is_created_lazily_inside_a_month_folder() {
        let (d, s) = store();
        let n = s.create();
        assert!(n.contains('/') && n.ends_with(".md"));
        s.save(&n, "").unwrap();
        assert!(!s.exists(&n).unwrap());
        s.save(&n, "\n  Привет мир\nвторая").unwrap();
        assert_eq!(s.read(&n).unwrap(), "\n  Привет мир\nвторая");
        assert!(d.path().join(&n).exists());
    }

    #[test]
    fn names_are_unique_and_parsable() {
        let (_d, s) = store();
        let a = s.create();
        s.save(&a, "x").unwrap();
        let b = s.create();
        assert_ne!(a, b);
        assert!(created_from_name(&a, 0).is_some());
        assert!(created_from_name(&b, 0).is_some());
    }

    #[test]
    fn list_walks_folders_and_cleans_previews() {
        let (d, s) = store();
        let a = s.create();
        s.save(&a, "# Заголовок\n**жирный** ![x](assets/a.png) текст\n```\ncode\n```").unwrap();
        fs::write(d.path().join("1224-1608-51.txt"), "\u{feff}комментарии").unwrap();
        let l = s.list("").unwrap();
        assert_eq!(l.len(), 2);
        assert_eq!(l.iter().find(|n| n.name == a).unwrap().preview, "Заголовок жирный текст code");
        assert_eq!(l.iter().find(|n| n.name.starts_with("1224")).unwrap().preview, "комментарии");
        let f = s.list("КОММЕНТ").unwrap();
        assert_eq!(f.len(), 1);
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
    fn moves_notes_and_assets_without_overwriting() {
        let (_d, s) = store();
        let target = tempfile::tempdir().unwrap();
        let a = s.create();
        s.save(&a, "one").unwrap();
        let img = s.save_image(&a, "pic.png", "png", b"123").unwrap();
        fs::write(target.path().join("keep.txt"), "x").unwrap();
        fs::write(s.dir().join("keep.txt"), "y").unwrap();
        s.move_notes_to(target.path()).unwrap();
        assert_eq!(fs::read_to_string(target.path().join(&a)).unwrap(), "one");
        assert!(target.path().join(a.split('/').next().unwrap()).join(&img).exists());
        assert_eq!(fs::read_to_string(target.path().join("keep.txt")).unwrap(), "x");
        assert!(!s.exists(&a).unwrap());
    }

    #[test]
    fn previews_follow_edits_through_the_cache() {
        let dir = std::env::temp_dir().join(format!("drafter-cache-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        let store = Store::new(dir.clone()).unwrap();
        fs::write(dir.join("2026-12-24_10-00-00.md"), "first text").unwrap();
        assert_eq!(store.list("").unwrap()[0].preview, "first text");
        assert_eq!(store.list("").unwrap()[0].preview, "first text");
        fs::write(dir.join("2026-12-24_10-00-00.md"), "changed and longer").unwrap();
        assert_eq!(store.list("").unwrap()[0].preview, "changed and longer");
        fs::remove_file(dir.join("2026-12-24_10-00-00.md")).unwrap();
        assert!(store.list("").unwrap().is_empty());
        assert!(store.previews.lock().unwrap().is_empty());
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn created_comes_from_the_name_and_sorts_the_list() {
        let (d, s) = store();
        fs::create_dir_all(d.path().join("2026-01")).unwrap();
        fs::write(d.path().join("2026-01/2026-01-02_10-00-00.md"), "newer").unwrap();
        fs::write(d.path().join("2026-01-01 10-00-00.txt"), "older").unwrap();
        let l = s.list("").unwrap();
        assert_eq!(l[0].preview, "newer");
        assert_eq!(s.created("2026-01-01 10-00-00.txt").unwrap(), l[1].created);
    }

    #[test]
    fn legacy_names_get_their_date_from_the_name() {
        let now = Local::now();
        let ms_now = now.timestamp_millis();
        let name = format!("{}-1608-51.txt", now.format("%m%d"));
        let got = created_from_name(&name, ms_now).unwrap();
        let want = now.date_naive().and_hms_opt(16, 8, 51).unwrap();
        assert_eq!(got, local_ms(want).unwrap());
        let past = now.timestamp_millis() - 400 * 86_400_000;
        let old = Local.timestamp_millis_opt(past).single().unwrap();
        let name2 = format!("{}-0101-00.txt", old.format("%m%d"));
        let got2 = created_from_name(&name2, past).unwrap();
        assert!(got2 <= past + 86_400_000);
        assert!(created_from_name("notes.txt", 0).is_none());
    }

    #[test]
    fn images_are_stored_untouched_and_unused_ones_are_found() {
        let (d, s) = store();
        let n = s.create();
        let used = s.save_image(&n, "My Photo.JPG", "jpg", &[1, 2, 3]).unwrap();
        let spare = s.save_image(&n, "", "png", &[9; 10]).unwrap();
        assert_eq!(used, "assets/My-Photo.jpg");
        assert_eq!(fs::read(d.path().join(n.split('/').next().unwrap()).join(&used)).unwrap(), vec![1, 2, 3]);
        assert!(spare.starts_with("assets/image-"));
        s.save(&n, &format!("![]({used})")).unwrap();
        let st = s.image_stats();
        assert_eq!((st.count, st.unused_count, st.unused_bytes, st.bytes), (2, 1, 10, 13));
        let rel = format!("{}/{}", n.split('/').next().unwrap(), used);
        assert_eq!(s.image_file(&rel).unwrap().1, "image/jpeg");
        assert!(s.save_image(&n, "x", "exe", &[1]).is_err());
    }

    #[test]
    fn rejects_bad_names() {
        let (_d, s) = store();
        for bad in ["../x.md", "a.exe", "", "a//b.md", "a\\b.md", "C:x.md", "/abs.md", "a/../b.md"] {
            assert!(s.read(bad).is_err(), "{bad}");
        }
        assert!(s.image_file("../secret.png").is_none());
        assert!(s.image_file("2026-12/notes.png").is_none());
    }
}
