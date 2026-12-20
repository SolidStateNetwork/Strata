//! Thread-safe `rclone rcd` process lifecycle controller, readiness probe, and crash recovery.
//!
//! Architecture reference: `architecture/02-rclone-engine-and-vfs-architecture.md`.

use crate::engine::telemetry::{
    EngineTelemetrySnapshot, TelemetryWorkerHandle, current_timestamp_ms, parse_core_stats,
};
use crate::engine::transport::{EphemeralRcCredentials, RcdTransport};
use crate::engine::{background_command, describe_rc_transport, resolve_rc_endpoint_path};
use crate::error::{StrataError, StrataErrorCode};
use crate::security::redact::redact_secrets;
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::collections::VecDeque;
use std::io::{BufRead, BufReader};
use std::process::{Child, Stdio};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

const MIN_RCLONE_VERSION: (u32, u32, u32) = (1, 68, 0);
const READINESS_TIMEOUT: Duration = Duration::from_secs(4);
const READINESS_INITIAL_BACKOFF: Duration = Duration::from_millis(25);
const READINESS_MAX_BACKOFF: Duration = Duration::from_millis(200);
const GRACEFUL_QUIT_TIMEOUT: Duration = Duration::from_millis(1_500);
const QUIT_POLL_INTERVAL: Duration = Duration::from_millis(25);
const MAX_CRASH_RESTARTS: u8 = 2;
const MAX_STDERR_LINES: usize = 3;

/// Lifecycle state of the managed `rclone rcd` daemon process.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum EngineLifecycleState {
    Stopped,
    Starting,
    Running,
    Degraded,
    Stopping,
}

/// Serializable status snapshot exposed to the React UI via IPC.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EngineStatusSnapshot {
    pub state: EngineLifecycleState,
    pub rclone_available: bool,
    pub rclone_version: String,
    pub rc_endpoint_type: String,
    pub rc_endpoint: String,
    pub pid: Option<u32>,
    pub last_healthcheck_iso: Option<String>,
    pub last_error: Option<StrataError>,
}

/// Shared, thread-safe handle managed in Tauri application state.
pub type SharedEngineController = Arc<RcdEngineController>;

fn parse_semver_token(token: &str) -> Option<(u32, u32, u32)> {
    let stripped = token.strip_prefix('v').unwrap_or(token);
    let mut parts = stripped.split('.');
    let major = parts.next()?.parse::<u32>().ok()?;
    let minor = parts.next()?.parse::<u32>().ok()?;
    let patch_raw = parts.next()?;
    let patch_digits: String = patch_raw
        .chars()
        .take_while(|c| c.is_ascii_digit())
        .collect();
    if patch_digits.is_empty() {
        return None;
    }
    let patch = patch_digits.parse::<u32>().ok()?;
    Some((major, minor, patch))
}

/// Parses `rclone --version` output into `(major, minor, patch)`.
pub fn parse_rclone_version(output: &str) -> Option<(u32, u32, u32)> {
    let first_line = output.lines().next()?.trim();
    first_line.split_whitespace().find_map(parse_semver_token)
}

/// Returns `true` when the detected version satisfies Strata's minimum `>= 1.68.0` contract.
pub fn is_supported_rclone_version(version: (u32, u32, u32)) -> bool {
    version >= MIN_RCLONE_VERSION
}

/// Formats the current UTC wall-clock timestamp as RFC 3339 / ISO 8601 (`YYYY-MM-DDTHH:MM:SSZ`).
pub fn current_utc_iso8601() -> String {
    let total_secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let days = (total_secs / 86_400) as i64;
    let secs_of_day = total_secs % 86_400;
    let hour = secs_of_day / 3_600;
    let minute = (secs_of_day % 3_600) / 60;
    let second = secs_of_day % 60;

    // Howard Hinnant civil-from-days conversion (proleptic Gregorian calendar).
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let mut year = yoe as i64 + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = doy - (153 * mp + 2) / 5 + 1;
    let month = if mp < 10 { mp + 3 } else { mp - 9 };
    if month <= 2 {
        year += 1;
    }

    format!("{year:04}-{month:02}-{day:02}T{hour:02}:{minute:02}:{second:02}Z")
}

#[derive(Debug, Clone)]
pub(crate) struct BinaryProbeResult {
    pub(crate) available: bool,
    pub(crate) version_line: String,
    pub(crate) parsed_version: Option<(u32, u32, u32)>,
}

pub(crate) trait ManagedDaemonProcess: Send {
    fn pid(&self) -> Option<u32>;
    fn try_exited(&mut self) -> bool;
    fn kill_and_wait(&mut self);
    fn after_spawn_hook(&self) -> Result<(), StrataError> {
        Ok(())
    }
    fn redacted_stderr_tail(&self) -> String {
        String::new()
    }
    fn cleanup(&mut self) {}
}

pub(crate) type SpawnedDaemon = (Box<dyn ManagedDaemonProcess>, Arc<dyn RcdTransport>);

pub(crate) trait RcdDaemonRuntime: Send + Sync {
    fn probe_binary(&self) -> BinaryProbeResult;
    fn spawn(&self, credentials: EphemeralRcCredentials) -> Result<SpawnedDaemon, StrataError>;
}

struct RealRcloneRuntime;

struct RealManagedChild {
    child: Child,
    exited: bool,
    stderr_tail: Arc<Mutex<VecDeque<String>>>,
    #[cfg(target_os = "linux")]
    unix_transport: Arc<crate::engine::transport::UnixSocketTransport>,
}

impl ManagedDaemonProcess for RealManagedChild {
    fn pid(&self) -> Option<u32> {
        Some(self.child.id())
    }

    fn try_exited(&mut self) -> bool {
        if self.exited {
            return true;
        }
        match self.child.try_wait() {
            Ok(Some(_)) => {
                self.exited = true;
                true
            }
            Ok(None) => false,
            Err(_) => {
                self.exited = true;
                true
            }
        }
    }

    fn kill_and_wait(&mut self) {
        if !self.exited {
            let _ = self.child.kill();
            let _ = self.child.wait();
            self.exited = true;
        }
    }

    fn after_spawn_hook(&self) -> Result<(), StrataError> {
        #[cfg(target_os = "linux")]
        {
            self.unix_transport.enforce_socket_permissions()?;
        }
        Ok(())
    }

    fn redacted_stderr_tail(&self) -> String {
        let Ok(lines) = self.stderr_tail.lock() else {
            return String::new();
        };
        lines.iter().cloned().collect::<Vec<_>>().join(" | ")
    }

    fn cleanup(&mut self) {
        #[cfg(target_os = "linux")]
        {
            self.unix_transport.unlink_socket();
        }
    }
}

impl Drop for RealManagedChild {
    fn drop(&mut self) {
        self.kill_and_wait();
        self.cleanup();
    }
}

impl RcdDaemonRuntime for RealRcloneRuntime {
    fn probe_binary(&self) -> BinaryProbeResult {
        match background_command("rclone").arg("--version").output() {
            Ok(out) if out.status.success() => {
                let stdout = String::from_utf8_lossy(&out.stdout);
                let version_line = stdout
                    .lines()
                    .next()
                    .unwrap_or("rclone (detected)")
                    .trim()
                    .to_string();
                let parsed_version = parse_rclone_version(&version_line);
                BinaryProbeResult {
                    available: true,
                    version_line,
                    parsed_version,
                }
            }
            _ => BinaryProbeResult {
                available: false,
                version_line: "rclone not found in PATH".to_string(),
                parsed_version: None,
            },
        }
    }

    fn spawn(&self, credentials: EphemeralRcCredentials) -> Result<SpawnedDaemon, StrataError> {
        #[cfg(target_os = "linux")]
        let (rc_addr, transport, unix_transport) = {
            let unix = Arc::new(
                crate::engine::transport::UnixSocketTransport::prepare_default(
                    credentials.clone(),
                )?,
            );
            let addr = unix.rc_addr_arg();
            let dyn_transport: Arc<dyn RcdTransport> = unix.clone();
            (addr, dyn_transport, unix)
        };

        #[cfg(not(target_os = "linux"))]
        let (rc_addr, transport) = {
            let (tcp, addr) = crate::engine::transport::LoopbackTcpTransport::allocate_ephemeral(
                credentials.clone(),
            )?;
            let dyn_transport: Arc<dyn RcdTransport> = Arc::new(tcp);
            (addr, dyn_transport)
        };

        // Zero-CLI-Secret invariant: pass RC credentials strictly via child env vars.
        let mut cmd = background_command("rclone");
        cmd.args([
            "rcd",
            "--rc-addr",
            &rc_addr,
            "--rc-server-read-timeout",
            "30s",
            "--rc-server-write-timeout",
            "30s",
        ])
        .env("RCLONE_RC_USER", credentials.user())
        .env("RCLONE_RC_PASS", credentials.password())
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::piped());

        let mut child = cmd.spawn().map_err(|e| {
            StrataError::spawn_failed(format!("failed to spawn rclone rcd process: {e}"))
        })?;

        let stderr_tail = Arc::new(Mutex::new(VecDeque::with_capacity(MAX_STDERR_LINES)));
        if let Some(stderr) = child.stderr.take() {
            let tail_clone = stderr_tail.clone();
            thread::spawn(move || {
                let reader = BufReader::new(stderr);
                for line in reader.lines().map_while(Result::ok) {
                    let scrubbed = redact_secrets(line.trim());
                    if scrubbed.is_empty() {
                        continue;
                    }
                    if let Ok(mut queue) = tail_clone.lock() {
                        if queue.len() >= MAX_STDERR_LINES {
                            queue.pop_front();
                        }
                        queue.push_back(scrubbed);
                    }
                }
            });
        }

        let managed = RealManagedChild {
            child,
            exited: false,
            stderr_tail,
            #[cfg(target_os = "linux")]
            unix_transport,
        };

        Ok((Box::new(managed), transport))
    }
}

struct ActiveDaemon {
    process: Box<dyn ManagedDaemonProcess>,
    transport: Arc<dyn RcdTransport>,
}

impl Drop for ActiveDaemon {
    fn drop(&mut self) {
        self.process.kill_and_wait();
        self.process.cleanup();
    }
}

struct ControllerInner {
    state: EngineLifecycleState,
    rclone_available: bool,
    rclone_version: String,
    rc_endpoint_type: String,
    rc_endpoint: String,
    pid: Option<u32>,
    last_healthcheck_iso: Option<String>,
    last_error: Option<StrataError>,
    crash_retries: u8,
    daemon: Option<ActiveDaemon>,
}

impl ControllerInner {
    fn snapshot(&self) -> EngineStatusSnapshot {
        EngineStatusSnapshot {
            state: self.state,
            rclone_available: self.rclone_available,
            rclone_version: self.rclone_version.clone(),
            rc_endpoint_type: self.rc_endpoint_type.clone(),
            rc_endpoint: self.rc_endpoint.clone(),
            pid: self.pid,
            last_healthcheck_iso: self.last_healthcheck_iso.clone(),
            last_error: self.last_error.clone(),
        }
    }

    fn set_degraded(&mut self, error: StrataError) {
        self.state = EngineLifecycleState::Degraded;
        self.pid = None;
        self.last_error = Some(error);
    }
}

/// Manages the lifecycle, auth transport, healthchecks, and telemetry polling of `rclone rcd`.
pub struct RcdEngineController {
    runtime: Arc<dyn RcdDaemonRuntime>,
    lifecycle_lock: Mutex<()>,
    inner: Mutex<ControllerInner>,
    telemetry_worker: Mutex<Option<TelemetryWorkerHandle>>,
    readiness_timeout: Duration,
    quit_timeout: Duration,
}

impl RcdEngineController {
    /// Creates a new shared controller backed by the real host `rclone` binary.
    pub fn new_shared() -> SharedEngineController {
        Arc::new(Self::with_runtime(
            Arc::new(RealRcloneRuntime),
            READINESS_TIMEOUT,
            GRACEFUL_QUIT_TIMEOUT,
        ))
    }

    pub(crate) fn with_runtime(
        runtime: Arc<dyn RcdDaemonRuntime>,
        readiness_timeout: Duration,
        quit_timeout: Duration,
    ) -> Self {
        let endpoint = resolve_rc_endpoint_path().display().to_string();
        let inner = ControllerInner {
            state: EngineLifecycleState::Stopped,
            rclone_available: false,
            rclone_version: "probing...".to_string(),
            rc_endpoint_type: describe_rc_transport().to_string(),
            rc_endpoint: endpoint,
            pid: None,
            last_healthcheck_iso: None,
            last_error: None,
            crash_retries: 0,
            daemon: None,
        };
        Self {
            runtime,
            lifecycle_lock: Mutex::new(()),
            inner: Mutex::new(inner),
            telemetry_worker: Mutex::new(None),
            readiness_timeout,
            quit_timeout,
        }
    }

    /// Registers the background telemetry polling handle so `stop()` can join it cleanly.
    pub fn attach_telemetry_worker(&self, handle: TelemetryWorkerHandle) {
        let previous = if let Ok(mut slot) = self.telemetry_worker.lock() {
            slot.replace(handle)
        } else {
            None
        };
        if let Some(mut old) = previous {
            old.stop();
        }
    }

    /// Returns a fast, non-blocking snapshot of the engine state.
    pub fn status(&self) -> EngineStatusSnapshot {
        match self.inner.lock() {
            Ok(guard) => guard.snapshot(),
            Err(_) => EngineStatusSnapshot {
                state: EngineLifecycleState::Degraded,
                rclone_available: false,
                rclone_version: "unknown".to_string(),
                rc_endpoint_type: describe_rc_transport().to_string(),
                rc_endpoint: resolve_rc_endpoint_path().display().to_string(),
                pid: None,
                last_healthcheck_iso: None,
                last_error: Some(StrataError::internal("engine state lock poisoned")),
            },
        }
    }

    /// Starts `rclone rcd`, or degrades gracefully if `rclone` is missing/unsupported.
    pub fn start(&self) -> Result<EngineStatusSnapshot, StrataError> {
        let _life = self
            .lifecycle_lock
            .lock()
            .map_err(|_| StrataError::internal("engine lifecycle lock poisoned"))?;
        self.start_locked(true)
    }

    fn start_locked(&self, reset_retries: bool) -> Result<EngineStatusSnapshot, StrataError> {
        // Return immediately if an existing daemon is alive and healthy.
        let already_running = {
            let mut guard = self
                .inner
                .lock()
                .map_err(|_| StrataError::internal("engine state lock poisoned"))?;
            if let Some(active) = guard.daemon.as_mut() {
                if !active.process.try_exited() && guard.state == EngineLifecycleState::Running {
                    true
                } else {
                    if let Some(mut dead) = guard.daemon.take() {
                        dead.process.kill_and_wait();
                        dead.process.cleanup();
                    }
                    guard.pid = None;
                    false
                }
            } else {
                false
            }
        };

        if already_running {
            return Ok(self.status());
        }

        {
            let mut guard = self
                .inner
                .lock()
                .map_err(|_| StrataError::internal("engine state lock poisoned"))?;
            guard.state = EngineLifecycleState::Starting;
            guard.last_error = None;
            if reset_retries {
                guard.crash_retries = 0;
            }
        }

        let probe = self.runtime.probe_binary();
        if !probe.available {
            let err = StrataError::rclone_missing("rclone binary not found in PATH");
            let mut guard = self
                .inner
                .lock()
                .map_err(|_| StrataError::internal("engine state lock poisoned"))?;
            guard.rclone_available = false;
            guard.rclone_version = probe.version_line;
            guard.set_degraded(err);
            return Ok(guard.snapshot());
        }

        match probe.parsed_version {
            Some(ver) if is_supported_rclone_version(ver) => {}
            Some(_) => {
                let err = StrataError::version_unsupported(format!(
                    "unsupported rclone version detected: {} (minimum required: v1.68.0)",
                    probe.version_line
                ));
                let mut guard = self
                    .inner
                    .lock()
                    .map_err(|_| StrataError::internal("engine state lock poisoned"))?;
                guard.rclone_available = true;
                guard.rclone_version = probe.version_line;
                guard.set_degraded(err);
                return Ok(guard.snapshot());
            }
            None => {
                let err = StrataError::version_unsupported(format!(
                    "could not parse rclone version from: {}",
                    probe.version_line
                ));
                let mut guard = self
                    .inner
                    .lock()
                    .map_err(|_| StrataError::internal("engine state lock poisoned"))?;
                guard.rclone_available = true;
                guard.rclone_version = probe.version_line;
                guard.set_degraded(err);
                return Ok(guard.snapshot());
            }
        }

        let credentials = EphemeralRcCredentials::generate()?;
        let (mut process, transport) = match self.runtime.spawn(credentials) {
            Ok(pair) => pair,
            Err(err) => {
                let mut guard = self
                    .inner
                    .lock()
                    .map_err(|_| StrataError::internal("engine state lock poisoned"))?;
                guard.rclone_available = true;
                guard.rclone_version = probe.version_line;
                guard.set_degraded(err.clone());
                return Err(err);
            }
        };

        let endpoint_display = transport.endpoint_display();
        let pid = process.pid();

        if let Err(err) = wait_for_readiness(&mut *process, &*transport, self.readiness_timeout) {
            let tail = process.redacted_stderr_tail();
            process.kill_and_wait();
            process.cleanup();
            let enriched = if tail.is_empty() {
                err
            } else {
                StrataError::new(
                    err.code,
                    format!("{} ({tail})", err.message),
                    err.recoverable,
                    err.remediation,
                )
            };
            let mut guard = self
                .inner
                .lock()
                .map_err(|_| StrataError::internal("engine state lock poisoned"))?;
            guard.rclone_available = true;
            guard.rclone_version = probe.version_line;
            guard.rc_endpoint = endpoint_display;
            guard.set_degraded(enriched.clone());
            return Err(enriched);
        }

        let mut guard = self
            .inner
            .lock()
            .map_err(|_| StrataError::internal("engine state lock poisoned"))?;
        guard.rclone_available = true;
        guard.rclone_version = probe.version_line;
        guard.rc_endpoint = endpoint_display;
        guard.pid = pid;
        guard.state = EngineLifecycleState::Running;
        guard.last_healthcheck_iso = Some(current_utc_iso8601());
        guard.last_error = None;
        guard.daemon = Some(ActiveDaemon { process, transport });
        Ok(guard.snapshot())
    }

    /// Queries `POST /core/stats`, performing bounded crash recovery (max 2 retries).
    pub fn poll_telemetry(&self) -> Result<EngineTelemetrySnapshot, StrataError> {
        let initial_attempt = self.try_poll_once();
        match initial_attempt {
            Ok(snapshot) => {
                if let Ok(mut guard) = self.inner.lock() {
                    guard.crash_retries = 0;
                    guard.last_healthcheck_iso = Some(current_utc_iso8601());
                }
                Ok(snapshot)
            }
            Err(first_err) if first_err.code == StrataErrorCode::RcdUnreachable => {
                self.recover_and_poll(first_err)
            }
            Err(other_err) => Err(other_err),
        }
    }

    fn try_poll_once(&self) -> Result<EngineTelemetrySnapshot, StrataError> {
        let (transport, state) = {
            let mut guard = self
                .inner
                .lock()
                .map_err(|_| StrataError::internal("engine state lock poisoned"))?;
            let Some(active) = guard.daemon.as_mut() else {
                let err = StrataError::unreachable("rclone rcd is not running");
                return Err(err);
            };
            if active.process.try_exited() {
                if let Some(mut dead) = guard.daemon.take() {
                    dead.process.kill_and_wait();
                    dead.process.cleanup();
                }
                guard.pid = None;
                return Err(StrataError::unreachable("rclone rcd exited unexpectedly"));
            }
            (active.transport.clone(), guard.state)
        };

        let raw_stats = transport.send_json_rpc("core/stats", &json!({}))?;
        parse_core_stats(&raw_stats, state, current_timestamp_ms())
    }

    fn recover_and_poll(
        &self,
        initial_error: StrataError,
    ) -> Result<EngineTelemetrySnapshot, StrataError> {
        let _life = self
            .lifecycle_lock
            .lock()
            .map_err(|_| StrataError::internal("engine lifecycle lock poisoned"))?;

        let mut last_err = initial_error;
        loop {
            let can_retry = {
                let mut guard = self
                    .inner
                    .lock()
                    .map_err(|_| StrataError::internal("engine state lock poisoned"))?;
                if guard.state == EngineLifecycleState::Stopped
                    || guard.state == EngineLifecycleState::Stopping
                {
                    return Err(last_err);
                }
                if guard.crash_retries >= MAX_CRASH_RESTARTS {
                    if let Some(mut dead) = guard.daemon.take() {
                        dead.process.kill_and_wait();
                        dead.process.cleanup();
                    }
                    let exhausted = StrataError::unreachable(format!(
                        "rclone rcd unreachable after {MAX_CRASH_RESTARTS} restart attempts: {}",
                        last_err.message
                    ));
                    guard.set_degraded(exhausted.clone());
                    return Err(exhausted);
                }
                guard.crash_retries += 1;
                if let Some(mut dead) = guard.daemon.take() {
                    dead.process.kill_and_wait();
                    dead.process.cleanup();
                }
                guard.pid = None;
                true
            };

            if !can_retry {
                return Err(last_err);
            }

            match self.start_locked(false) {
                Ok(snap) if snap.state == EngineLifecycleState::Running => {
                    match self.try_poll_once() {
                        Ok(telemetry) => {
                            if let Ok(mut guard) = self.inner.lock() {
                                guard.crash_retries = 0;
                                guard.last_healthcheck_iso = Some(current_utc_iso8601());
                            }
                            return Ok(telemetry);
                        }
                        Err(err) => last_err = err,
                    }
                }
                Ok(snap) => {
                    return Err(snap.last_error.unwrap_or(last_err));
                }
                Err(err) => {
                    last_err = err;
                }
            }
        }
    }

    /// Gracefully stops the telemetry worker and terminates `rclone rcd` (`core/quit` -> kill).
    pub fn stop(&self) -> Result<EngineStatusSnapshot, StrataError> {
        let worker = self
            .telemetry_worker
            .lock()
            .ok()
            .and_then(|mut slot| slot.take());
        if let Some(mut handle) = worker {
            handle.stop();
        }

        let _life = self
            .lifecycle_lock
            .lock()
            .map_err(|_| StrataError::internal("engine lifecycle lock poisoned"))?;

        let active = {
            let mut guard = self
                .inner
                .lock()
                .map_err(|_| StrataError::internal("engine state lock poisoned"))?;
            guard.state = EngineLifecycleState::Stopping;
            guard.daemon.take()
        };

        if let Some(mut daemon) = active {
            let _ = daemon.transport.send_json_rpc("core/quit", &json!({}));
            let deadline = Instant::now() + self.quit_timeout;
            while !daemon.process.try_exited() && Instant::now() < deadline {
                thread::sleep(QUIT_POLL_INTERVAL);
            }
            daemon.process.kill_and_wait();
            daemon.process.cleanup();
        }

        let mut guard = self
            .inner
            .lock()
            .map_err(|_| StrataError::internal("engine state lock poisoned"))?;
        guard.state = EngineLifecycleState::Stopped;
        guard.pid = None;
        guard.crash_retries = 0;
        Ok(guard.snapshot())
    }
}

fn wait_for_readiness(
    process: &mut dyn ManagedDaemonProcess,
    transport: &dyn RcdTransport,
    timeout: Duration,
) -> Result<(), StrataError> {
    let deadline = Instant::now() + timeout;
    let mut backoff = READINESS_INITIAL_BACKOFF;

    loop {
        if process.try_exited() {
            return Err(StrataError::unreachable(
                "rclone rcd exited before readiness check completed",
            ));
        }

        let last_error = match process.after_spawn_hook() {
            Ok(()) => match transport.send_json_rpc("rc/noop", &json!({})) {
                Ok(_) => match transport.send_json_rpc("core/version", &json!({})) {
                    Ok(_) => return Ok(()),
                    Err(err) if err.code == StrataErrorCode::RcdAuthFailed => return Err(err),
                    Err(err) => err,
                },
                Err(err) if err.code == StrataErrorCode::RcdAuthFailed => return Err(err),
                Err(err) => err,
            },
            Err(err) if err.code == StrataErrorCode::RcdSocketSecurityViolation => {
                return Err(err);
            }
            Err(err) => err,
        };

        if Instant::now() >= deadline {
            return Err(last_error);
        }
        thread::sleep(backoff);
        backoff = (backoff * 2).min(READINESS_MAX_BACKOFF);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::engine::transport::LoopbackTcpTransport;
    use proptest::prelude::*;
    use std::io::{Read, Write};
    use std::net::TcpListener;
    use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};

    struct StubMissingRuntime;
    impl RcdDaemonRuntime for StubMissingRuntime {
        fn probe_binary(&self) -> BinaryProbeResult {
            BinaryProbeResult {
                available: false,
                version_line: "rclone not found in PATH".to_string(),
                parsed_version: None,
            }
        }

        fn spawn(
            &self,
            _credentials: EphemeralRcCredentials,
        ) -> Result<SpawnedDaemon, StrataError> {
            unreachable!("spawn must not be called when rclone is missing")
        }
    }

    struct StubOldVersionRuntime;
    impl RcdDaemonRuntime for StubOldVersionRuntime {
        fn probe_binary(&self) -> BinaryProbeResult {
            BinaryProbeResult {
                available: true,
                version_line: "rclone v1.67.9".to_string(),
                parsed_version: parse_rclone_version("rclone v1.67.9"),
            }
        }

        fn spawn(
            &self,
            _credentials: EphemeralRcCredentials,
        ) -> Result<SpawnedDaemon, StrataError> {
            unreachable!("spawn must not be called for unsupported version")
        }
    }

    struct MockDaemonProcess {
        pid: u32,
        stop_flag: Arc<AtomicBool>,
        cleaned: Arc<AtomicBool>,
        killed: Arc<AtomicBool>,
        thread: Option<thread::JoinHandle<()>>,
    }

    impl ManagedDaemonProcess for MockDaemonProcess {
        fn pid(&self) -> Option<u32> {
            Some(self.pid)
        }

        fn try_exited(&mut self) -> bool {
            self.stop_flag.load(Ordering::SeqCst)
        }

        fn kill_and_wait(&mut self) {
            self.killed.store(true, Ordering::SeqCst);
            self.stop_flag.store(true, Ordering::SeqCst);
            if let Some(handle) = self.thread.take() {
                let _ = handle.join();
            }
        }

        fn cleanup(&mut self) {
            self.cleaned.store(true, Ordering::SeqCst);
        }
    }

    struct MockLoopbackRuntime {
        spawn_count: Arc<AtomicUsize>,
        stats_calls: Arc<AtomicUsize>,
        fail_stats_from_call: Arc<AtomicUsize>,
        fail_always_after_crash: Arc<AtomicBool>,
        quit_seen: Arc<AtomicBool>,
        cleaned_flags: Arc<Mutex<Vec<Arc<AtomicBool>>>>,
    }

    impl RcdDaemonRuntime for MockLoopbackRuntime {
        fn probe_binary(&self) -> BinaryProbeResult {
            BinaryProbeResult {
                available: true,
                version_line: "rclone v1.68.2".to_string(),
                parsed_version: Some((1, 68, 2)),
            }
        }

        fn spawn(&self, credentials: EphemeralRcCredentials) -> Result<SpawnedDaemon, StrataError> {
            let spawn_id = self.spawn_count.fetch_add(1, Ordering::SeqCst) + 1;
            let listener = TcpListener::bind(("127.0.0.1", 0)).expect("mock bind");
            listener.set_nonblocking(true).expect("nonblocking");
            let addr = listener.local_addr().expect("local addr");
            let expected_auth = credentials.basic_auth_header().to_string();
            let stop_flag = Arc::new(AtomicBool::new(false));
            let worker_stop = stop_flag.clone();
            let stats_calls = self.stats_calls.clone();
            let fail_from = self.fail_stats_from_call.clone();
            let fail_always = self.fail_always_after_crash.clone();
            let quit_seen = self.quit_seen.clone();

            let handle = thread::spawn(move || {
                while !worker_stop.load(Ordering::SeqCst) {
                    match listener.accept() {
                        Ok((mut stream, _)) => {
                            let _ = stream.set_read_timeout(Some(Duration::from_millis(500)));
                            let mut buf = [0u8; 2048];
                            let Ok(n) = stream.read(&mut buf) else {
                                continue;
                            };
                            if n == 0 {
                                continue;
                            }
                            let req = String::from_utf8_lossy(&buf[..n]);
                            if !req.contains(&format!("Authorization: {expected_auth}")) {
                                let _ = stream.write_all(
                                    b"HTTP/1.1 401 Unauthorized\r\nContent-Length: 2\r\nConnection: close\r\n\r\n{}",
                                );
                                continue;
                            }
                            if req.starts_with("POST /rc/noop ") {
                                let body = b"{}";
                                let _ = stream.write_all(
                                    format!(
                                        "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                                        body.len()
                                    )
                                    .as_bytes(),
                                );
                                let _ = stream.write_all(body);
                            } else if req.starts_with("POST /core/version ") {
                                let body = br#"{"version":"v1.68.2"}"#;
                                let _ = stream.write_all(
                                    format!(
                                        "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                                        body.len()
                                    )
                                    .as_bytes(),
                                );
                                let _ = stream.write_all(body);
                            } else if req.starts_with("POST /core/stats ") {
                                let idx = stats_calls.fetch_add(1, Ordering::SeqCst);
                                let threshold = fail_from.load(Ordering::SeqCst);
                                if idx == threshold
                                    || (fail_always.load(Ordering::SeqCst) && idx > threshold)
                                {
                                    // Simulate sudden daemon crash by closing socket without HTTP response.
                                    worker_stop.store(true, Ordering::SeqCst);
                                    break;
                                }
                                let body = br#"{"bytes":1024,"totalBytes":4096,"speed":2048.0,"eta":1.5,"errors":0,"transferring":[{"name":"test.bin","bytes":1024,"size":4096,"percentage":25.0,"speedAvg":2048.0,"eta":1.5,"dstFs":"gdrive-work:/"}]}"#;
                                let _ = stream.write_all(
                                    format!(
                                        "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                                        body.len()
                                    )
                                    .as_bytes(),
                                );
                                let _ = stream.write_all(body);
                            } else if req.starts_with("POST /core/quit ") {
                                quit_seen.store(true, Ordering::SeqCst);
                                let body = b"{}";
                                let _ = stream.write_all(
                                    format!(
                                        "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                                        body.len()
                                    )
                                    .as_bytes(),
                                );
                                let _ = stream.write_all(body);
                                worker_stop.store(true, Ordering::SeqCst);
                            }
                        }
                        Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                            thread::sleep(Duration::from_millis(5));
                        }
                        Err(_) => break,
                    }
                }
            });

            let cleaned = Arc::new(AtomicBool::new(false));
            self.cleaned_flags
                .lock()
                .expect("flags")
                .push(cleaned.clone());
            let proc_handle = MockDaemonProcess {
                pid: 40_000 + spawn_id as u32,
                stop_flag,
                cleaned,
                killed: Arc::new(AtomicBool::new(false)),
                thread: Some(handle),
            };
            let transport = LoopbackTcpTransport::new(addr, credentials)?;
            Ok((Box::new(proc_handle), Arc::new(transport)))
        }
    }

    #[test]
    fn test_missing_rclone_degrades_gracefully_without_panic() {
        let controller = RcdEngineController::with_runtime(
            Arc::new(StubMissingRuntime),
            Duration::from_millis(500),
            Duration::from_millis(200),
        );
        let snap = controller.start().expect("must degrade cleanly");
        assert_eq!(snap.state, EngineLifecycleState::Degraded);
        assert!(!snap.rclone_available);
        assert_eq!(
            snap.last_error.as_ref().map(|e| e.code),
            Some(StrataErrorCode::RcloneBinaryMissing)
        );
    }

    #[test]
    fn test_unsupported_rclone_version_degrades_gracefully() {
        let controller = RcdEngineController::with_runtime(
            Arc::new(StubOldVersionRuntime),
            Duration::from_millis(500),
            Duration::from_millis(200),
        );
        let snap = controller.start().expect("must degrade cleanly");
        assert_eq!(snap.state, EngineLifecycleState::Degraded);
        assert!(snap.rclone_available);
        assert_eq!(
            snap.last_error.as_ref().map(|e| e.code),
            Some(StrataErrorCode::RcloneVersionUnsupported)
        );
    }

    #[test]
    fn test_full_lifecycle_auto_restart_and_bounded_failure() {
        let spawn_count = Arc::new(AtomicUsize::new(0));
        let stats_calls = Arc::new(AtomicUsize::new(0));
        let fail_from = Arc::new(AtomicUsize::new(1));
        let fail_always = Arc::new(AtomicBool::new(false));
        let quit_seen = Arc::new(AtomicBool::new(false));
        let cleaned_flags = Arc::new(Mutex::new(Vec::new()));

        let runtime = Arc::new(MockLoopbackRuntime {
            spawn_count: spawn_count.clone(),
            stats_calls: stats_calls.clone(),
            fail_stats_from_call: fail_from.clone(),
            fail_always_after_crash: fail_always.clone(),
            quit_seen: quit_seen.clone(),
            cleaned_flags: cleaned_flags.clone(),
        });

        let controller = RcdEngineController::with_runtime(
            runtime,
            Duration::from_secs(2),
            Duration::from_millis(500),
        );

        let started = controller.start().expect("start mock engine");
        assert_eq!(started.state, EngineLifecycleState::Running);
        assert!(started.last_healthcheck_iso.is_some());
        assert_eq!(spawn_count.load(Ordering::SeqCst), 1);

        // Poll #0 succeeds.
        let tel = controller.poll_telemetry().expect("initial telemetry");
        assert_eq!(tel.speed_bytes_per_sec, 2_048.0);
        assert_eq!(tel.active_transfers.len(), 1);

        // Poll #1 crashes once -> auto-restarts and succeeds on retry.
        let recovered = controller
            .poll_telemetry()
            .expect("auto-recovered telemetry");
        assert_eq!(recovered.speed_bytes_per_sec, 2_048.0);
        assert_eq!(spawn_count.load(Ordering::SeqCst), 2);

        // Persistent crash -> stops after MAX_CRASH_RESTARTS (2) retries and marks Degraded.
        fail_always.store(true, Ordering::SeqCst);
        fail_from.store(stats_calls.load(Ordering::SeqCst), Ordering::SeqCst);
        let err = controller
            .poll_telemetry()
            .expect_err("persistent crash must surface error");
        assert_eq!(err.code, StrataErrorCode::RcdUnreachable);
        assert_eq!(controller.status().state, EngineLifecycleState::Degraded);
        assert_eq!(spawn_count.load(Ordering::SeqCst), 4);

        // Restart cleanly and stop via core/quit.
        fail_always.store(false, Ordering::SeqCst);
        fail_from.store(usize::MAX, Ordering::SeqCst);
        let restarted = controller.start().expect("restart after degraded");
        assert_eq!(restarted.state, EngineLifecycleState::Running);
        let stopped = controller.stop().expect("graceful stop");
        assert_eq!(stopped.state, EngineLifecycleState::Stopped);
        assert_eq!(stopped.pid, None);
        assert!(quit_seen.load(Ordering::SeqCst));
        assert!(
            cleaned_flags
                .lock()
                .expect("flags")
                .iter()
                .all(|f| f.load(Ordering::SeqCst))
        );
    }

    #[test]
    fn test_version_parser_and_threshold() {
        assert_eq!(parse_rclone_version("rclone v1.68.0"), Some((1, 68, 0)));
        assert_eq!(
            parse_rclone_version("rclone v1.69.1-beta.12\n- os/version: linux"),
            Some((1, 69, 1))
        );
        assert!(!is_supported_rclone_version((1, 67, 9)));
        assert!(is_supported_rclone_version((1, 68, 0)));
        assert!(is_supported_rclone_version((1, 70, 3)));
        assert_eq!(parse_rclone_version("invalid output"), None);
    }

    proptest! {
        #[test]
        fn prop_parse_rclone_version_roundtrip(
            major in 0u32..10,
            minor in 0u32..100,
            patch in 0u32..100,
        ) {
            let line = format!("rclone v{major}.{minor}.{patch}");
            prop_assert_eq!(parse_rclone_version(&line), Some((major, minor, patch)));
            prop_assert_eq!(
                is_supported_rclone_version((major, minor, patch)),
                (major, minor, patch) >= (1, 68, 0)
            );
        }
    }
}
