//! Typed Tauri IPC Command Handlers exposed to the React Frontend.
//!
//! Architecture reference: `architecture/01-tech-stack-and-monorepo.md`.

use crate::engine::{
    EngineStatusSnapshot, EngineTelemetrySnapshot, SharedEngineController, probe_rclone_binary,
};
use crate::error::StrataError;
use crate::mount::detect_mount_driver;
use crate::security::detect_keyring_backend;
use crate::sync::{MirrorDirection, StorageMode, SyncMappingPolicy};
use crate::watcher::WatcherConfig;
use serde::{Deserialize, Serialize};
use tauri::State;

/// System capabilities snapshot returned to the React UI on startup.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemCapabilities {
    pub platform: String,
    pub rclone_available: bool,
    pub rclone_version: String,
    pub mount_driver_name: String,
    pub mount_driver_ready: bool,
    pub keyring_backend: String,
    pub rc_endpoint_type: String,
}

/// Collects OS capabilities, reusing an existing engine snapshot when already probed.
pub fn collect_system_capabilities(snapshot: Option<&EngineStatusSnapshot>) -> SystemCapabilities {
    let mount_driver = detect_mount_driver();
    let vault = detect_keyring_backend();

    let (rclone_available, rclone_version, rc_endpoint_type) = match snapshot {
        Some(snap) if snap.rclone_version != "probing..." => (
            snap.rclone_available,
            snap.rclone_version.clone(),
            snap.rc_endpoint_type.clone(),
        ),
        _ => {
            let engine = probe_rclone_binary();
            (
                engine.rclone_available,
                engine.rclone_version,
                engine.rc_endpoint_type,
            )
        }
    };

    SystemCapabilities {
        platform: std::env::consts::OS.to_string(),
        rclone_available,
        rclone_version,
        mount_driver_name: mount_driver.driver_name,
        mount_driver_ready: mount_driver.ready,
        keyring_backend: vault.keyring_backend,
        rc_endpoint_type,
    }
}

#[tauri::command]
pub fn get_system_capabilities(
    controller: State<'_, SharedEngineController>,
) -> Result<SystemCapabilities, StrataError> {
    let snapshot = controller.status();
    Ok(collect_system_capabilities(Some(&snapshot)))
}

#[tauri::command]
pub fn get_default_watcher_config() -> Result<WatcherConfig, StrataError> {
    Ok(WatcherConfig::default())
}

#[tauri::command]
pub fn build_sync_policy(
    remote_id: String,
    mode: StorageMode,
    direction: MirrorDirection,
    soft_delete_archive: bool,
) -> Result<SyncMappingPolicy, StrataError> {
    let trimmed = remote_id.trim();
    if trimmed.is_empty() || trimmed.contains('\0') || trimmed.contains("..") {
        return Err(StrataError::invalid_input(
            "remoteId must be a non-empty identifier without traversal segments",
        ));
    }

    Ok(SyncMappingPolicy {
        remote_id: trimmed.to_string(),
        mode,
        direction,
        soft_delete_archive,
        archive_folder_name: ".strata-archive".to_string(),
    })
}

#[tauri::command]
pub fn get_engine_status(
    controller: State<'_, SharedEngineController>,
) -> Result<EngineStatusSnapshot, StrataError> {
    Ok(controller.status())
}

#[tauri::command]
pub async fn start_rclone_engine(
    controller: State<'_, SharedEngineController>,
) -> Result<EngineStatusSnapshot, StrataError> {
    let ctrl = controller.inner().clone();
    tauri::async_runtime::spawn_blocking(move || ctrl.start())
        .await
        .map_err(|e| StrataError::internal(format!("engine start task panicked: {e}")))?
}

#[tauri::command]
pub async fn stop_rclone_engine(
    controller: State<'_, SharedEngineController>,
) -> Result<EngineStatusSnapshot, StrataError> {
    let ctrl = controller.inner().clone();
    tauri::async_runtime::spawn_blocking(move || ctrl.stop())
        .await
        .map_err(|e| StrataError::internal(format!("engine stop task panicked: {e}")))?
}

#[tauri::command]
pub async fn poll_engine_telemetry(
    controller: State<'_, SharedEngineController>,
) -> Result<EngineTelemetrySnapshot, StrataError> {
    let ctrl = controller.inner().clone();
    tauri::async_runtime::spawn_blocking(move || ctrl.poll_telemetry())
        .await
        .map_err(|e| StrataError::internal(format!("telemetry poll task panicked: {e}")))?
}
