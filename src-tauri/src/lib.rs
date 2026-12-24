mod store;

use serde_json::{json, Map, Value};
use std::path::PathBuf;
use std::sync::{Mutex, RwLock};
use std::time::Duration;
use std::sync::OnceLock;
use percent_encoding::percent_decode_str;
use store::{ImageStats, NoteInfo, Store};
use tauri::{AppHandle, Emitter, Manager, State, Theme, WindowEvent};

struct App {
    store: RwLock<Store>,
    state_path: PathBuf,
    state: Mutex<Map<String, Value>>,
}

fn notes_dir(app: &AppHandle, saved: Option<&str>) -> PathBuf {
    if let Ok(p) = std::env::var("DRAFTER_DIR") {
        return PathBuf::from(p);
    }
    if let Some(p) = saved.filter(|p| !p.trim().is_empty()) {
        return PathBuf::from(p);
    }
    app.path()
        .document_dir()
        .unwrap_or_else(|_| PathBuf::from("."))
        .join("Drafter")
}

#[tauri::command]
fn init(app: State<App>) -> Value {
    json!({
        "state": *app.state.lock().unwrap(),
        "version": env!("CARGO_PKG_VERSION"),
        "dir": app.store.read().unwrap().dir().to_string_lossy(),
    })
}

fn write_state(app: &App, patch: Map<String, Value>) {
    let mut st = app.state.lock().unwrap();
    st.extend(patch);
    let _ = std::fs::write(&app.state_path, Value::Object(st.clone()).to_string());
}

#[tauri::command]
fn set_state(app: State<App>, patch: Map<String, Value>) {
    write_state(&app, patch);
}

/// Switches the notes folder, optionally moving the existing notes along.
#[tauri::command]
fn set_notes_dir(app: State<App>, path: String, move_existing: bool) -> Result<String, String> {
    let new_store = Store::new(PathBuf::from(&path)).map_err(|e| e.to_string())?;
    {
        let mut guard = app.store.write().unwrap();
        if move_existing && guard.dir() != new_store.dir() {
            guard.move_notes_to(new_store.dir())?;
        }
        *guard = new_store;
    }
    let mut patch = Map::new();
    patch.insert("notesDir".into(), Value::String(path.clone()));
    write_state(&app, patch);
    Ok(path)
}

#[tauri::command]
fn note_created(app: State<App>, name: String) -> Result<i64, String> {
    app.store.read().unwrap().created(&name)
}

#[tauri::command]
async fn list_notes(app: State<'_, App>, query: String) -> Result<Vec<NoteInfo>, String> {
    app.store.read().unwrap().list(&query)
}

#[tauri::command]
async fn read_note(app: State<'_, App>, name: String) -> Result<String, String> {
    app.store.read().unwrap().read(&name)
}

#[tauri::command]
fn create_note(app: State<App>) -> String {
    app.store.read().unwrap().create()
}

#[tauri::command]
async fn save_note(app: State<'_, App>, name: String, text: String) -> Result<(), String> {
    app.store.read().unwrap().save(&name, &text)
}

#[tauri::command]
fn note_exists(app: State<App>, name: String) -> Result<bool, String> {
    app.store.read().unwrap().exists(&name)
}

#[tauri::command]
fn drop_if_empty(app: State<App>, name: String) -> Result<(), String> {
    app.store.read().unwrap().drop_if_empty(&name)
}

#[tauri::command]
async fn trash_note(app: State<'_, App>, name: String) -> Result<(), String> {
    app.store.read().unwrap().trash(&name)
}

#[tauri::command]
fn open_folder(app: State<App>) {
    #[cfg(windows)]
    {
        let _ = std::process::Command::new("explorer").arg(app.store.read().unwrap().dir()).spawn();
    }
    #[cfg(not(windows))]
    {
        let _ = &app;
    }
}

static FONTS: OnceLock<Vec<String>> = OnceLock::new();

/// Installed font families, scanned once on first request.
#[tauri::command]
async fn list_fonts() -> Vec<String> {
    tauri::async_runtime::spawn_blocking(|| {
        FONTS
            .get_or_init(|| {
                let mut db = fontdb::Database::new();
                db.load_system_fonts();
                let mut names: Vec<String> = db
                    .faces()
                    .filter_map(|f| f.families.first().map(|(n, _)| n.clone()))
                    .filter(|n| !n.starts_with(['.', '@']))
                    .collect();
                names.sort_by_key(|n| n.to_lowercase());
                names.dedup();
                names
            })
            .clone()
    })
    .await
    .unwrap_or_default()
}

const REPO: &str = "pavrostiva/drafter";

#[derive(serde::Serialize)]
struct UpdateInfo {
    current: String,
    latest: String,
    available: bool,
    url: Option<String>,
}

fn version_parts(v: &str) -> Vec<u64> {
    v.trim_start_matches('v').split('.').map(|p| p.parse().unwrap_or(0)).collect()
}

/// Looks up the latest GitHub release and compares it with the running version.
#[tauri::command]
async fn check_update() -> Result<UpdateInfo, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let api = format!("https://api.github.com/repos/{REPO}/releases/latest");
        let release: Value = ureq::get(&api)
            .set("User-Agent", "Drafter")
            .set("Accept", "application/vnd.github+json")
            .timeout(Duration::from_secs(10))
            .call()
            .map_err(|e| e.to_string())?
            .into_json()
            .map_err(|e| e.to_string())?;
        let latest = release["tag_name"].as_str().unwrap_or_default().trim_start_matches('v').to_string();
        let url = release["assets"]
            .as_array()
            .and_then(|a| {
                a.iter().find(|x| {
                    let n = x["name"].as_str().unwrap_or_default();
                    n.starts_with("Drafter-Setup-") && n.ends_with(".exe")
                })
            })
            .and_then(|x| x["browser_download_url"].as_str())
            .map(String::from);
        let current = env!("CARGO_PKG_VERSION").to_string();
        let available = !latest.is_empty() && url.is_some() && version_parts(&latest) > version_parts(&current);
        Ok(UpdateInfo { current, latest, available, url })
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Downloads the installer from this repository's releases, starts it and quits.
#[tauri::command]
async fn install_update(app: AppHandle, url: String) -> Result<(), String> {
    let prefix = format!("https://github.com/{REPO}/releases/download/");
    if !url.starts_with(&prefix) || !url.ends_with(".exe") {
        return Err("unexpected download address".into());
    }
    let file = tauri::async_runtime::spawn_blocking(move || -> Result<PathBuf, String> {
        let path = std::env::temp_dir().join("Drafter-update.exe");
        let resp = ureq::get(&url)
            .set("User-Agent", "Drafter")
            .timeout(Duration::from_secs(300))
            .call()
            .map_err(|e| e.to_string())?;
        let mut out = std::fs::File::create(&path).map_err(|e| e.to_string())?;
        std::io::copy(&mut resp.into_reader(), &mut out).map_err(|e| e.to_string())?;
        Ok(path)
    })
    .await
    .map_err(|e| e.to_string())??;
    // /P: progress only, /UPDATE: skip the "already installed" page, /R: start the app afterwards.
    std::process::Command::new(file)
        .args(["/P", "/UPDATE", "/R"])
        .spawn()
        .map_err(|e| e.to_string())?;
    app.exit(0);
    Ok(())
}

/// Applies the chosen color theme to the window frame ("light", "dark", anything else follows Windows).
#[tauri::command]
fn set_theme(window: tauri::WebviewWindow, theme: String) {
    let _ = window.set_theme(theme_from(&theme));
    #[cfg(windows)]
    paint_frame(&window.as_ref().window());
}

fn theme_from(name: &str) -> Option<Theme> {
    match name {
        "dark" => Some(Theme::Dark),
        "light" => Some(Theme::Light),
        _ => None,
    }
}

/// Stores a pasted or dropped image. The body is the raw file; name and type travel in headers.
#[tauri::command]
async fn save_image(app: State<'_, App>, request: tauri::ipc::Request<'_>) -> Result<String, String> {
    let tauri::ipc::InvokeBody::Raw(data) = request.body() else {
        return Err("expected a binary body".into());
    };
    let header = |key: &str| {
        request
            .headers()
            .get(key)
            .and_then(|v| v.to_str().ok())
            .map(|v| percent_decode_str(v).decode_utf8_lossy().to_string())
            .unwrap_or_default()
    };
    let (note, name, mime) = (header("x-note"), header("x-name"), header("x-type"));
    let ext = match mime.as_str() {
        "image/png" => "png".to_string(),
        "image/jpeg" => "jpg".to_string(),
        "image/gif" => "gif".to_string(),
        "image/webp" => "webp".to_string(),
        "image/bmp" => "bmp".to_string(),
        "image/svg+xml" => "svg".to_string(),
        "image/avif" => "avif".to_string(),
        _ => std::path::Path::new(&name).extension().map(|e| e.to_string_lossy().to_string()).unwrap_or_default(),
    };
    app.store.read().unwrap().save_image(&note, &name, &ext, data)
}

#[tauri::command]
async fn image_stats(app: State<'_, App>) -> Result<ImageStats, String> {
    Ok(app.store.read().unwrap().image_stats())
}

#[tauri::command]
async fn clean_images(app: State<'_, App>) -> Result<usize, String> {
    app.store.read().unwrap().clean_images()
}

/// Opens Explorer with the note or image selected.
#[tauri::command]
fn reveal(app: State<App>, path: String) -> Result<(), String> {
    let _abs = app.store.read().unwrap().absolute(&path)?;
    #[cfg(windows)]
    {
        let _ = std::process::Command::new("explorer").arg("/select,").arg(&_abs).spawn();
    }
    Ok(())
}

/// Puts an image file on the system clipboard as a bitmap.
#[tauri::command]
async fn copy_image(app: State<'_, App>, path: String) -> Result<(), String> {
    let _abs = app.store.read().unwrap().absolute(&path)?;
    #[cfg(windows)]
    {
        let img = image::open(&_abs).map_err(|e| e.to_string())?.to_rgba8();
        let (w, h) = img.dimensions();
        arboard::Clipboard::new()
            .and_then(|mut c| c.set_image(arboard::ImageData { width: w as usize, height: h as usize, bytes: std::borrow::Cow::Owned(img.into_raw()) }))
            .map_err(|e| e.to_string())
    }
    #[cfg(not(windows))]
    Err("unsupported".into())
}

/// Opens a web or mail link in the default application.
#[tauri::command]
fn open_url(url: String) -> Result<(), String> {
    let ok = url.starts_with("https://") || url.starts_with("http://") || url.starts_with("mailto:");
    if !ok {
        return Err("unsupported link".into());
    }
    #[cfg(windows)]
    {
        let _ = std::process::Command::new("rundll32").arg("url.dll,FileProtocolHandler").arg(&url).spawn();
    }
    Ok(())
}

/// Keeps the window above all others (the pin button).
#[tauri::command]
fn set_pinned(window: tauri::WebviewWindow, pinned: bool) {
    let _ = window.set_always_on_top(pinned);
}

/// Called by the page once the first note is on screen: avoids a blank white flash.
#[tauri::command]
fn ready(window: tauri::WebviewWindow) {
    let _ = window.show();
    let _ = window.set_focus();
}

/// Called by the page after it flushed pending text on close.
#[tauri::command]
fn quit(app: AppHandle) {
    app.exit(0);
}

/// Colors the title bar and window border like the page, so the whole window is one surface.
/// Keep these values in sync with `--bg` / `--fg` in ui/style.css.
#[cfg(windows)]
fn paint_frame(window: &tauri::Window) {
    use windows_sys::Win32::Graphics::Dwm::{
        DwmSetWindowAttribute, DWMWA_BORDER_COLOR, DWMWA_CAPTION_COLOR, DWMWA_TEXT_COLOR,
    };
    let Ok(hwnd) = window.hwnd() else { return };
    let dark = matches!(window.theme(), Ok(tauri::Theme::Dark));
    let (bg, fg): (u32, u32) = if dark {
        (0x1f | 0x1f << 8 | 0x1f << 16, 0xe6 | 0xe6 << 8 | 0xe6 << 16)
    } else {
        (0xf7 | 0xf8 << 8 | 0xf6 << 16, 0x1f | 0x24 << 8 | 0x21 << 16)
    };
    for (attr, color) in [(DWMWA_CAPTION_COLOR, bg), (DWMWA_BORDER_COLOR, bg), (DWMWA_TEXT_COLOR, fg)] {
        // Only Windows 11 knows these attributes; elsewhere the call just fails, which is fine.
        unsafe {
            DwmSetWindowAttribute(hwnd.0 as _, attr as u32, &color as *const u32 as *const _, 4);
        }
    }
}

/// Removes the small app icon from the title bar (the taskbar icon stays).
#[cfg(windows)]
fn hide_title_icon(window: &tauri::Window) {
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        CreateIcon, GetWindowLongPtrW, SendMessageW, SetWindowLongPtrW, SetWindowPos, GWL_EXSTYLE, ICON_SMALL,
        SWP_FRAMECHANGED, SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOSIZE, SWP_NOZORDER, WM_SETICON, WS_EX_DLGMODALFRAME,
    };
    let Ok(hwnd) = window.hwnd() else { return };
    unsafe {
        let h = hwnd.0 as _;
        let ex = GetWindowLongPtrW(h, GWL_EXSTYLE);
        SetWindowLongPtrW(h, GWL_EXSTYLE, ex | WS_EX_DLGMODALFRAME as isize);
        SetWindowPos(
            h,
            std::ptr::null_mut(),
            0,
            0,
            0,
            0,
            SWP_FRAMECHANGED | SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE,
        );
        // Also give the title bar a fully transparent small icon (the taskbar uses the large one).
        let and_mask = [0xffu8; 32];
        let xor_bits = [0u8; 32];
        let blank = CreateIcon(std::ptr::null_mut(), 16, 16, 1, 1, and_mask.as_ptr(), xor_bits.as_ptr());
        if !blank.is_null() {
            SendMessageW(h, WM_SETICON, ICON_SMALL as usize, blank as isize);
        }
    }
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.set_focus();
            }
        }))
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_dialog::init())
        // drafter://localhost/<note folder>/assets/<image> serves images from the notes folder.
        .register_uri_scheme_protocol("drafter", |ctx, request| {
            let app = ctx.app_handle();
            let rel = percent_decode_str(request.uri().path().trim_start_matches('/')).decode_utf8_lossy().to_string();
            let found = app.state::<App>().store.read().unwrap().image_file(&rel);
            match found {
                Some((bytes, mime)) => tauri::http::Response::builder()
                    .header("Content-Type", mime)
                    .header("Cache-Control", "no-cache")
                    .header("Access-Control-Allow-Origin", "*")
                    .body(bytes)
                    .unwrap(),
                None => tauri::http::Response::builder().status(404).body(Vec::new()).unwrap(),
            }
        })
        .setup(|app| {
            let handle = app.handle();
            let cfg = handle.path().app_config_dir()?;
            std::fs::create_dir_all(&cfg)?;
            let state_path = cfg.join("state.json");
            let state = std::fs::read_to_string(&state_path)
                .ok()
                .and_then(|s| serde_json::from_str::<Map<String, Value>>(&s).ok())
                .unwrap_or_default();
            let saved_dir = state.get("notesDir").and_then(Value::as_str);
            let store = Store::new(notes_dir(handle, saved_dir))?;
            app.manage(App { store: RwLock::new(store), state_path, state: Mutex::new(state) });
            if let Some(w) = app.get_webview_window("main") {
                let saved_theme = {
                    let st = app.state::<App>();
                    let guard = st.state.lock().unwrap();
                    guard.get("theme").and_then(Value::as_str).map(String::from)
                };
                let _ = w.set_theme(saved_theme.as_deref().and_then(theme_from));
                #[cfg(windows)]
                {
                    paint_frame(&w.as_ref().window());
                    hide_title_icon(&w.as_ref().window());
                }
                let _ = w;
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            #[cfg(windows)]
            if let WindowEvent::ThemeChanged(_) = event {
                paint_frame(window);
            }
            if let WindowEvent::CloseRequested { api, .. } = event {
                // Let the page save first; exit anyway if it does not answer in time.
                api.prevent_close();
                let _ = window.emit("flush-and-quit", ());
                let app = window.app_handle().clone();
                std::thread::spawn(move || {
                    std::thread::sleep(Duration::from_millis(1500));
                    app.exit(0);
                });
            }
        })
        .invoke_handler(tauri::generate_handler![
            init, set_state, set_theme, set_pinned, save_image, image_stats, clean_images, reveal, copy_image, open_url, list_fonts, check_update, install_update, set_notes_dir, note_created, list_notes, read_note, create_note, save_note, note_exists,
            drop_if_empty, trash_note, open_folder, ready, quit
        ])
        .run(tauri::generate_context!())
        .expect("failed to run Drafter");
}
