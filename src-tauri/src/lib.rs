pub mod engine;
pub mod error;
pub mod ipc;
pub mod mount;
pub mod security;
pub mod sync;
pub mod watcher;

use crate::engine::{RcdEngineController, telemetry};
use std::thread;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let engine_controller = RcdEngineController::new_shared();
    let setup_controller = engine_controller.clone();
    let exit_controller = engine_controller.clone();

    let app = tauri::Builder::default()
        .manage(engine_controller)
        .setup(move |app| {
            let app_handle = app.handle().clone();
            let controller = setup_controller.clone();
            thread::spawn(move || {
                let _ = controller.start();
                let worker =
                    telemetry::spawn_tauri_telemetry_worker(app_handle, controller.clone());
                controller.attach_telemetry_worker(worker);
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            ipc::get_system_capabilities,
            ipc::get_default_watcher_config,
            ipc::build_sync_policy,
            ipc::get_engine_status,
            ipc::start_rclone_engine,
            ipc::stop_rclone_engine,
            ipc::poll_engine_telemetry,
        ])
        .build(tauri::generate_context!())
        .expect("error while building Strata Tauri application");

    app.run(move |_app_handle, event| {
        if matches!(event, tauri::RunEvent::Exit) {
            let _ = exit_controller.stop();
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::error::StrataErrorCode;
    use crate::sync::{MirrorDirection, StorageMode};

    #[test]
    fn test_system_capabilities_probe() {
        let caps = ipc::collect_system_capabilities(None);
        assert!(!caps.platform.is_empty());
        assert!(!caps.mount_driver_name.is_empty());
        assert!(!caps.keyring_backend.is_empty());
        assert!(!caps.rc_endpoint_type.is_empty());
    }

    #[test]
    fn test_default_watcher_config() {
        let cfg = ipc::get_default_watcher_config().expect("watcher config");
        assert_eq!(cfg.debounce_window_ms, 1_500);
        assert!(cfg.ignore_patterns.contains(&"node_modules/".to_string()));
    }

    #[test]
    fn test_build_sync_policy() {
        let policy = ipc::build_sync_policy(
            "gdrive-work".to_string(),
            StorageMode::Hybrid,
            MirrorDirection::Bidirectional,
            true,
        )
        .expect("valid sync policy");
        assert_eq!(policy.remote_id, "gdrive-work");
        assert_eq!(policy.mode, StorageMode::Hybrid);
        assert_eq!(policy.direction, MirrorDirection::Bidirectional);
        assert!(policy.soft_delete_archive);
        assert_eq!(policy.archive_folder_name, ".strata-archive");
    }

    #[test]
    fn test_build_sync_policy_rejects_invalid_remote_id() {
        let err = ipc::build_sync_policy(
            "../evil".to_string(),
            StorageMode::Stream,
            MirrorDirection::Bidirectional,
            false,
        )
        .expect_err("traversal remote_id must fail");
        assert_eq!(err.code, StrataErrorCode::InvalidInput);
    }
}
