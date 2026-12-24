mod store;

use serde_json::{json, Map, Value};
use std::path::PathBuf;
use std::sync::Mutex;
use std::time::Duration;
use store::{NoteInfo, Store};
use tauri::{AppHandle, Emitter, Manager, State, WindowEvent};

struct App {
    store: Store,
    state_path: PathBuf,
    state: Mutex<Map<String, Value>>,
}

fn notes_dir(app: &AppHandle) -> PathBuf {
    if let Ok(p) = std::env::var("DRAFTER_DIR") {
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
        "dir": app.store.dir().to_string_lossy(),
    })
}

#[tauri::command]
fn set_state(app: State<App>, patch: Map<String, Value>) {
    let mut st = app.state.lock().unwrap();
    st.extend(patch);
    let _ = std::fs::write(&app.state_path, Value::Object(st.clone()).to_string());
}

#[tauri::command]
async fn list_notes(app: State<'_, App>, query: String) -> Result<Vec<NoteInfo>, String> {
    app.store.list(&query)
}

#[tauri::command]
async fn read_note(app: State<'_, App>, name: String) -> Result<String, String> {
    app.store.read(&name)
}

#[tauri::command]
fn create_note(app: State<App>) -> String {
    app.store.create()
}

#[tauri::command]
async fn save_note(app: State<'_, App>, name: String, text: String) -> Result<(), String> {
    app.store.save(&name, &text)
}

#[tauri::command]
fn note_exists(app: State<App>, name: String) -> Result<bool, String> {
    app.store.exists(&name)
}

#[tauri::command]
fn drop_if_empty(app: State<App>, name: String) -> Result<(), String> {
    app.store.drop_if_empty(&name)
}

#[tauri::command]
async fn trash_note(app: State<'_, App>, name: String) -> Result<(), String> {
    app.store.trash(&name)
}

#[tauri::command]
fn open_folder(app: State<App>) {
    #[cfg(windows)]
    {
        let _ = std::process::Command::new("explorer").arg(app.store.dir()).spawn();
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

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.set_focus();
            }
        }))
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .setup(|app| {
            let handle = app.handle();
            let store = Store::new(notes_dir(handle))?;
            let cfg = handle.path().app_config_dir()?;
            std::fs::create_dir_all(&cfg)?;
            let state_path = cfg.join("state.json");
            let state = std::fs::read_to_string(&state_path)
                .ok()
                .and_then(|s| serde_json::from_str::<Map<String, Value>>(&s).ok())
                .unwrap_or_default();
            app.manage(App { store, state_path, state: Mutex::new(state) });
            Ok(())
        })
        .on_window_event(|window, event| {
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
            init, set_state, list_notes, read_note, create_note, save_note, note_exists,
            drop_if_empty, trash_note, open_folder, ready, quit
        ])
        .run(tauri::generate_context!())
        .expect("failed to run Drafter");
}
