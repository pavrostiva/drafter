mod store;

use serde_json::{json, Map, Value};
use std::path::PathBuf;
use std::sync::{Mutex, RwLock};
use std::time::Duration;
use store::{NoteInfo, Store};
use tauri::{AppHandle, Emitter, Manager, State, WindowEvent};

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
        (0x1e | 0x21 << 8 | 0x1f << 16, 0xe4 | 0xe8 << 8 | 0xe5 << 16)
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
                #[cfg(windows)]
                paint_frame(&w.as_ref().window());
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
            init, set_state, set_notes_dir, note_created, list_notes, read_note, create_note, save_note, note_exists,
            drop_if_empty, trash_note, open_folder, ready, quit
        ])
        .run(tauri::generate_context!())
        .expect("failed to run Drafter");
}
