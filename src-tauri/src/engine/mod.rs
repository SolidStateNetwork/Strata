//! Rclone RC Daemon (`rclone rcd`) Process Manager & JSON-RPC Transport Metadata.
//!
//! Architecture reference: `architecture/02-rclone-engine-and-vfs-architecture.md`.

pub mod controller;
pub mod telemetry;
pub mod transport;

pub use controller::{
    EngineLifecycleState, EngineStatusSnapshot, RcdEngineController, SharedEngineController,
    is_supported_rclone_version, parse_rclone_version,
};
pub use telemetry::{ActiveRcTransfer, EngineTelemetrySnapshot};
pub use transport::RcdTransport;

use serde::{Deserialize, Serialize};
use std::ffi::OsStr;
use std::path::PathBuf;
use std::process::Command;

/// Describes how the local Rust daemon communicates with `rclone rcd`.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RcloneEngineInfo {
    pub rclone_available: bool,
    pub rclone_version: String,
    pub rc_endpoint_type: String,
    pub socket_or_loopback_path: PathBuf,
}

/// Resolves the cross-platform IPC endpoint path for `rclone rcd`.
pub fn resolve_rc_endpoint_path() -> PathBuf {
    #[cfg(target_os = "linux")]
    {
        if let Ok(dir) = transport::UnixSocketTransport::resolve_runtime_dir() {
            return dir.join("rc.sock");
        }
        std::env::temp_dir().join("strata-rc.sock")
    }

    #[cfg(target_os = "windows")]
    {
        PathBuf::from("127.0.0.1:0")
    }

    #[cfg(not(any(target_os = "linux", target_os = "windows")))]
    {
        std::env::temp_dir().join("strata-rc.sock")
    }
}

/// Returns human-readable transport description for the current OS.
pub fn describe_rc_transport() -> &'static str {
    #[cfg(target_os = "linux")]
    {
        "Unix Domain Socket ($XDG_RUNTIME_DIR/strata/rc.sock, chmod 0600)"
    }

    #[cfg(target_os = "windows")]
    {
        "Authenticated Loopback (127.0.0.1:0 ephemeral + 256-bit CSPRNG Basic Auth)"
    }

    #[cfg(not(any(target_os = "linux", target_os = "windows")))]
    {
        "Local IPC Socket"
    }
}

/// Creates a subprocess command with `CREATE_NO_WINDOW` applied on Windows.
pub(crate) fn background_command<S: AsRef<OsStr>>(program: S) -> Command {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        let mut cmd = Command::new(program);
        cmd.creation_flags(CREATE_NO_WINDOW);
        cmd
    }
    #[cfg(not(target_os = "windows"))]
    {
        Command::new(program)
    }
}

/// Probes whether `rclone` is installed on the host system and reads its version line.
pub fn probe_rclone_binary() -> RcloneEngineInfo {
    let output = background_command("rclone").arg("--version").output();
    let (available, version) = match output {
        Ok(out) if out.status.success() => {
            let text = String::from_utf8_lossy(&out.stdout);
            let first_line = text
                .lines()
                .next()
                .unwrap_or("rclone (detected)")
                .trim()
                .to_string();
            (true, first_line)
        }
        _ => (false, "rclone not found in PATH".to_string()),
    };

    RcloneEngineInfo {
        rclone_available: available,
        rclone_version: version,
        rc_endpoint_type: describe_rc_transport().to_string(),
        socket_or_loopback_path: resolve_rc_endpoint_path(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_resolve_rc_endpoint_path_non_empty() {
        let endpoint = resolve_rc_endpoint_path();
        assert!(!endpoint.as_os_str().is_empty());
        #[cfg(target_os = "linux")]
        assert_eq!(endpoint.extension().and_then(|s| s.to_str()), Some("sock"));
        #[cfg(target_os = "windows")]
        assert_eq!(endpoint, PathBuf::from("127.0.0.1:0"));
    }

    #[test]
    fn test_describe_rc_transport_matches_platform() {
        let desc = describe_rc_transport();
        assert!(!desc.is_empty());
        #[cfg(target_os = "linux")]
        assert!(desc.contains("Unix Domain Socket"));
        #[cfg(target_os = "windows")]
        assert!(desc.contains("Authenticated Loopback"));
    }
}
