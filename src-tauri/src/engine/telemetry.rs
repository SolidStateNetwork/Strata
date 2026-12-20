//! Typed `core/stats` telemetry deserialization and throttled event emission worker.
//!
//! Architecture reference: `architecture/02-rclone-engine-and-vfs-architecture.md`.

use crate::engine::controller::{EngineLifecycleState, SharedEngineController};
use crate::error::StrataError;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};
use std::thread::{self, JoinHandle};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

/// Tauri event channel carrying throttled `EngineTelemetrySnapshot` updates.
pub const TELEMETRY_EVENT_NAME: &str = "strata://telemetry";

/// Background `core/stats` poll cadence (`1000ms` per architecture specification).
pub const DEFAULT_TELEMETRY_POLL_INTERVAL: Duration = Duration::from_millis(1_000);

/// Minimum spacing between emitted UI telemetry events (`>= 250ms` anti-storm guard).
pub const MIN_TELEMETRY_EMIT_INTERVAL: Duration = Duration::from_millis(250);

/// Transfer direction inferred from `rclone`'s `core/stats` payload.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum TransferDirection {
    Upload,
    Download,
}

/// Active transfer item reported by `rclone rcd` `POST /core/stats`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ActiveRcTransfer {
    pub id: String,
    pub remote_id: String,
    pub file_name: String,
    pub direction: TransferDirection,
    pub progress_percent: f64,
    pub speed_bytes_per_sec: Option<f64>,
    pub eta_seconds: Option<f64>,
    pub bytes_transferred: u64,
    pub size_bytes: Option<u64>,
}

/// Typed telemetry snapshot emitted to the React frontend over `"strata://telemetry"`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EngineTelemetrySnapshot {
    pub timestamp_ms: u64,
    pub engine_state: EngineLifecycleState,
    pub speed_bytes_per_sec: f64,
    pub upload_speed_bytes_per_sec: f64,
    pub download_speed_bytes_per_sec: f64,
    pub bytes_transferred: u64,
    pub total_bytes: u64,
    pub eta_seconds: Option<f64>,
    pub error_count: u64,
    pub active_transfers: Vec<ActiveRcTransfer>,
}

#[derive(Debug, Default, Deserialize)]
struct RawCoreStats {
    #[serde(default)]
    bytes: u64,
    #[serde(default, rename = "totalBytes")]
    total_bytes: u64,
    #[serde(default)]
    speed: f64,
    #[serde(default)]
    eta: Option<f64>,
    #[serde(default)]
    errors: u64,
    #[serde(default)]
    transferring: Option<Vec<RawTransferringItem>>,
}

#[derive(Debug, Default, Deserialize)]
struct RawTransferringItem {
    #[serde(default)]
    name: String,
    #[serde(default)]
    bytes: u64,
    #[serde(default)]
    size: Option<i64>,
    #[serde(default)]
    percentage: Option<f64>,
    #[serde(default)]
    speed: Option<f64>,
    #[serde(default, rename = "speedAvg")]
    speed_avg: Option<f64>,
    #[serde(default)]
    eta: Option<f64>,
    #[serde(default, rename = "srcFs")]
    src_fs: Option<String>,
    #[serde(default, rename = "dstFs")]
    dst_fs: Option<String>,
    #[serde(default)]
    group: Option<String>,
}

/// Returns current UNIX epoch timestamp in milliseconds.
pub fn current_timestamp_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

/// Parses a `POST /core/stats` JSON object into a typed `EngineTelemetrySnapshot`.
pub fn parse_core_stats(
    value: &Value,
    engine_state: EngineLifecycleState,
    timestamp_ms: u64,
) -> Result<EngineTelemetrySnapshot, StrataError> {
    let raw: RawCoreStats = serde_json::from_value(value.clone()).map_err(|e| {
        StrataError::protocol_error(format!("failed to parse core/stats payload: {e}"))
    })?;

    let mut active_transfers = Vec::new();
    let mut upload_speed = 0.0_f64;
    let mut download_speed = 0.0_f64;

    if let Some(items) = raw.transferring {
        for (idx, item) in items.into_iter().enumerate() {
            let (direction, remote_id) = infer_direction_and_remote(
                item.src_fs.as_deref(),
                item.dst_fs.as_deref(),
                item.group.as_deref(),
            );
            let item_speed = sanitize_non_negative(item.speed_avg.or(item.speed));
            if let Some(s) = item_speed {
                match direction {
                    TransferDirection::Upload => upload_speed += s,
                    TransferDirection::Download => download_speed += s,
                }
            }
            let size_bytes = item.size.and_then(|sz| u64::try_from(sz).ok());
            let progress_percent =
                compute_progress_percent(item.percentage, item.bytes, size_bytes);
            let id = format!(
                "{}-{}-{idx}",
                remote_id,
                item.group.as_deref().unwrap_or("global")
            );
            active_transfers.push(ActiveRcTransfer {
                id,
                remote_id,
                file_name: item.name,
                direction,
                progress_percent,
                speed_bytes_per_sec: item_speed,
                eta_seconds: sanitize_non_negative(item.eta),
                bytes_transferred: item.bytes,
                size_bytes,
            });
        }
    }

    let raw_speed = if raw.speed.is_finite() && raw.speed > 0.0 {
        raw.speed
    } else {
        0.0
    };
    let speed_bytes_per_sec = if raw_speed > 0.0 {
        raw_speed
    } else {
        upload_speed + download_speed
    };

    Ok(EngineTelemetrySnapshot {
        timestamp_ms,
        engine_state,
        speed_bytes_per_sec,
        upload_speed_bytes_per_sec: upload_speed,
        download_speed_bytes_per_sec: download_speed,
        bytes_transferred: raw.bytes,
        total_bytes: raw.total_bytes,
        eta_seconds: sanitize_non_negative(raw.eta),
        error_count: raw.errors,
        active_transfers,
    })
}

fn sanitize_non_negative(val: Option<f64>) -> Option<f64> {
    val.filter(|v| v.is_finite() && *v >= 0.0)
}

fn compute_progress_percent(
    explicit: Option<f64>,
    transferred: u64,
    size_bytes: Option<u64>,
) -> f64 {
    if let Some(pct) = explicit.filter(|p| p.is_finite()) {
        return pct.clamp(0.0, 100.0);
    }
    if let Some(total) = size_bytes
        && total > 0
    {
        return ((transferred as f64 / total as f64) * 100.0).clamp(0.0, 100.0);
    }
    0.0
}

fn extract_remote_name(fs_spec: &str) -> Option<String> {
    let trimmed = fs_spec.trim();
    if trimmed.is_empty() {
        return None;
    }
    // Windows drive roots (e.g. `C:\...` or `Z:/...`) are local paths, not remote specs.
    let bytes = trimmed.as_bytes();
    if bytes.len() >= 2 && bytes[0].is_ascii_alphabetic() && bytes[1] == b':' {
        return None;
    }
    if trimmed.starts_with('/') || trimmed.starts_with('\\') || trimmed.starts_with('.') {
        return None;
    }
    let colon_idx = trimmed.find(':')?;
    if colon_idx < 2 {
        return None;
    }
    let candidate = &trimmed[..colon_idx];
    if candidate.contains('/') || candidate.contains('\\') {
        return None;
    }
    Some(candidate.to_string())
}

fn infer_direction_and_remote(
    src_fs: Option<&str>,
    dst_fs: Option<&str>,
    group: Option<&str>,
) -> (TransferDirection, String) {
    let src_remote = src_fs.and_then(extract_remote_name);
    let dst_remote = dst_fs.and_then(extract_remote_name);

    match (src_remote, dst_remote) {
        (None, Some(dst)) => (TransferDirection::Upload, dst),
        (Some(src), None) => (TransferDirection::Download, src),
        (Some(src), Some(dst)) => {
            if dst != src {
                (TransferDirection::Upload, dst)
            } else {
                (TransferDirection::Upload, src)
            }
        }
        (None, None) => {
            let fallback_id = group
                .filter(|g| !g.trim().is_empty())
                .unwrap_or("rclone")
                .to_string();
            (TransferDirection::Upload, fallback_id)
        }
    }
}

/// Time-window throttle preventing high-frequency telemetry event storms.
pub struct TelemetryThrottleGate {
    min_interval: Duration,
    last_emit: Option<Instant>,
}

impl TelemetryThrottleGate {
    pub fn new(min_interval: Duration) -> Self {
        Self {
            min_interval,
            last_emit: None,
        }
    }

    /// Returns `true` and records `now` if enough time elapsed since the last emission.
    pub fn should_emit(&mut self, now: Instant) -> bool {
        match self.last_emit {
            None => {
                self.last_emit = Some(now);
                true
            }
            Some(prev) if now.duration_since(prev) >= self.min_interval => {
                self.last_emit = Some(now);
                true
            }
            Some(_) => false,
        }
    }
}

/// Joinable handle for stopping the background `core/stats` polling thread cleanly.
pub struct TelemetryWorkerHandle {
    stop_flag: Arc<AtomicBool>,
    join_handle: Option<JoinHandle<()>>,
}

impl TelemetryWorkerHandle {
    /// Signals the polling thread to exit immediately and joins it.
    pub fn stop(&mut self) {
        self.stop_flag.store(true, Ordering::SeqCst);
        if let Some(handle) = self.join_handle.take() {
            handle.thread().unpark();
            let _ = handle.join();
        }
    }
}

impl Drop for TelemetryWorkerHandle {
    fn drop(&mut self) {
        self.stop();
    }
}

/// Spawns a background polling worker invoking `on_snapshot` with `>= min_emit_interval` throttling.
pub fn spawn_telemetry_worker<F>(
    controller: SharedEngineController,
    poll_interval: Duration,
    min_emit_interval: Duration,
    mut on_snapshot: F,
) -> TelemetryWorkerHandle
where
    F: FnMut(EngineTelemetrySnapshot) + Send + 'static,
{
    let stop_flag = Arc::new(AtomicBool::new(false));
    let worker_stop = stop_flag.clone();

    let join_handle = thread::spawn(move || {
        let mut gate = TelemetryThrottleGate::new(min_emit_interval);
        while !worker_stop.load(Ordering::SeqCst) {
            if controller.status().state == EngineLifecycleState::Running
                && let Ok(snapshot) = controller.poll_telemetry()
                && gate.should_emit(Instant::now())
            {
                on_snapshot(snapshot);
            }
            if worker_stop.load(Ordering::SeqCst) {
                break;
            }
            thread::park_timeout(poll_interval);
        }
    });

    TelemetryWorkerHandle {
        stop_flag,
        join_handle: Some(join_handle),
    }
}

/// Spawns the production Tauri telemetry worker emitting `"strata://telemetry"`.
pub fn spawn_tauri_telemetry_worker(
    app_handle: tauri::AppHandle,
    controller: SharedEngineController,
) -> TelemetryWorkerHandle {
    use tauri::Emitter;

    spawn_telemetry_worker(
        controller,
        DEFAULT_TELEMETRY_POLL_INTERVAL,
        MIN_TELEMETRY_EMIT_INTERVAL,
        move |snapshot| {
            let _ = app_handle.emit(TELEMETRY_EVENT_NAME, &snapshot);
        },
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn test_parse_core_stats_active_uploads_and_downloads() {
        let payload = json!({
            "bytes": 1_500_000,
            "totalBytes": 4_000_000,
            "speed": 750_000.0,
            "eta": 3.5,
            "errors": 1,
            "transferring": [
                {
                    "name": "docs/report.pdf",
                    "bytes": 500_000,
                    "size": 1_000_000,
                    "percentage": 50.0,
                    "speedAvg": 250_000.0,
                    "eta": 2.0,
                    "srcFs": "C:\\Strata\\Work",
                    "dstFs": "gdrive-work:/docs",
                    "group": "job/1"
                },
                {
                    "name": "media/clip.mov",
                    "bytes": 1_000_000,
                    "size": -1,
                    "speed": 500_000.0,
                    "srcFs": "s3-backup:/media",
                    "dstFs": "/mnt/local-nvme",
                    "group": "job/2"
                }
            ]
        });

        let snap = parse_core_stats(&payload, EngineLifecycleState::Running, 42_000)
            .expect("parse active core/stats");
        assert_eq!(snap.timestamp_ms, 42_000);
        assert_eq!(snap.engine_state, EngineLifecycleState::Running);
        assert_eq!(snap.speed_bytes_per_sec, 750_000.0);
        assert_eq!(snap.upload_speed_bytes_per_sec, 250_000.0);
        assert_eq!(snap.download_speed_bytes_per_sec, 500_000.0);
        assert_eq!(snap.error_count, 1);
        assert_eq!(snap.active_transfers.len(), 2);

        let up = &snap.active_transfers[0];
        assert_eq!(up.direction, TransferDirection::Upload);
        assert_eq!(up.remote_id, "gdrive-work");
        assert_eq!(up.progress_percent, 50.0);
        assert_eq!(up.size_bytes, Some(1_000_000));

        let dn = &snap.active_transfers[1];
        assert_eq!(dn.direction, TransferDirection::Download);
        assert_eq!(dn.remote_id, "s3-backup");
        assert_eq!(dn.size_bytes, None);
    }

    #[test]
    fn test_parse_core_stats_idle_null_transferring() {
        let payload = json!({
            "bytes": 0,
            "totalBytes": 0,
            "speed": 0,
            "eta": null,
            "errors": 0,
            "transferring": null
        });

        let snap = parse_core_stats(&payload, EngineLifecycleState::Running, 10)
            .expect("parse idle core/stats");
        assert!(snap.active_transfers.is_empty());
        assert_eq!(snap.eta_seconds, None);
        assert_eq!(snap.speed_bytes_per_sec, 0.0);
    }

    #[test]
    fn test_throttle_gate_enforces_min_interval() {
        let mut gate = TelemetryThrottleGate::new(MIN_TELEMETRY_EMIT_INTERVAL);
        let t0 = Instant::now();
        assert!(gate.should_emit(t0));
        assert!(!gate.should_emit(t0 + Duration::from_millis(100)));
        assert!(!gate.should_emit(t0 + Duration::from_millis(249)));
        assert!(gate.should_emit(t0 + Duration::from_millis(250)));
    }
}
