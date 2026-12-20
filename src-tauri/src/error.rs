//! Structured, secret-redacted error contract returned across Tauri IPC commands.

use crate::security::redact::redact_secrets;
use serde::{Deserialize, Serialize};
use std::fmt;

/// Machine-readable error codes emitted by the Strata Rust backend.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum StrataErrorCode {
    RcloneBinaryMissing,
    RcloneVersionUnsupported,
    RcdSpawnFailed,
    RcdAuthFailed,
    RcdUnreachable,
    RcdSocketSecurityViolation,
    RcdProtocolError,
    InvalidInput,
    InternalError,
}

/// Serializable IPC error payload with mandatory secret redaction on user-visible text.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StrataError {
    pub code: StrataErrorCode,
    pub message: String,
    pub recoverable: bool,
    pub remediation: String,
}

impl StrataError {
    /// Creates a new `StrataError`, scrubbing secrets from `message` and `remediation`.
    pub fn new(
        code: StrataErrorCode,
        message: impl AsRef<str>,
        recoverable: bool,
        remediation: impl Into<String>,
    ) -> Self {
        let remediation_raw = remediation.into();
        Self {
            code,
            message: redact_secrets(message.as_ref()),
            recoverable,
            remediation: redact_secrets(&remediation_raw),
        }
    }

    pub fn rclone_missing(message: impl AsRef<str>) -> Self {
        Self::new(
            StrataErrorCode::RcloneBinaryMissing,
            message,
            true,
            "Install rclone v1.68.0 or newer, ensure it is in PATH, then click Run Doctor.",
        )
    }

    pub fn version_unsupported(message: impl AsRef<str>) -> Self {
        Self::new(
            StrataErrorCode::RcloneVersionUnsupported,
            message,
            true,
            "Upgrade rclone to v1.68.0 or newer, then click Run Doctor.",
        )
    }

    pub fn spawn_failed(message: impl AsRef<str>) -> Self {
        Self::new(
            StrataErrorCode::RcdSpawnFailed,
            message,
            true,
            "Check rclone permissions and local runtime directory access, then retry.",
        )
    }

    pub fn auth_failed(message: impl AsRef<str>) -> Self {
        Self::new(
            StrataErrorCode::RcdAuthFailed,
            message,
            true,
            "Restart the rclone engine to rotate ephemeral local RPC credentials.",
        )
    }

    pub fn unreachable(message: impl AsRef<str>) -> Self {
        Self::new(
            StrataErrorCode::RcdUnreachable,
            message,
            true,
            "Verify the local rclone rcd process is running or click Run Doctor to restart it.",
        )
    }

    pub fn socket_security(message: impl AsRef<str>) -> Self {
        Self::new(
            StrataErrorCode::RcdSocketSecurityViolation,
            message,
            false,
            "Remove unsafe symlinks or non-loopback endpoint overrides and verify runtime directory ownership.",
        )
    }

    pub fn protocol_error(message: impl AsRef<str>) -> Self {
        Self::new(
            StrataErrorCode::RcdProtocolError,
            message,
            true,
            "Inspect redacted diagnostics and verify the installed rclone version matches >= 1.68.0.",
        )
    }

    pub fn invalid_input(message: impl AsRef<str>) -> Self {
        Self::new(
            StrataErrorCode::InvalidInput,
            message,
            true,
            "Review the provided input and try again.",
        )
    }

    pub fn internal(message: impl AsRef<str>) -> Self {
        Self::new(
            StrataErrorCode::InternalError,
            message,
            false,
            "Restart Strata and export redacted diagnostics if the issue persists.",
        )
    }
}

impl fmt::Display for StrataError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}", self.message)
    }
}

impl std::error::Error for StrataError {}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_strata_error_serde_contract() {
        let err = StrataError::rclone_missing("rclone binary not found in PATH");
        let val = serde_json::to_value(&err).expect("serialize StrataError");
        assert_eq!(val["code"], "RCLONE_BINARY_MISSING");
        assert_eq!(val["recoverable"], true);
        assert!(val.get("message").is_some());
        assert!(val.get("remediation").is_some());

        let roundtrip: StrataError = serde_json::from_value(val).expect("deserialize StrataError");
        assert_eq!(roundtrip, err);
    }

    #[test]
    fn test_strata_error_redacts_secrets_in_message_and_remediation() {
        let secret = "synth_err_secret_9876";
        let err = StrataError::new(
            StrataErrorCode::RcdAuthFailed,
            format!("auth rejected with rc_pass={secret} and password={secret}"),
            true,
            format!("Do not pass --rc-pass {secret}"),
        );
        assert!(!err.message.contains(secret));
        assert!(err.message.contains("<REDACTED>"));
        assert!(!err.remediation.contains(secret));
        assert!(err.remediation.contains("<REDACTED>"));
    }

    #[test]
    fn test_all_error_codes_screaming_snake_case() {
        let cases = [
            (
                StrataErrorCode::RcloneBinaryMissing,
                "\"RCLONE_BINARY_MISSING\"",
            ),
            (
                StrataErrorCode::RcloneVersionUnsupported,
                "\"RCLONE_VERSION_UNSUPPORTED\"",
            ),
            (StrataErrorCode::RcdSpawnFailed, "\"RCD_SPAWN_FAILED\""),
            (StrataErrorCode::RcdAuthFailed, "\"RCD_AUTH_FAILED\""),
            (StrataErrorCode::RcdUnreachable, "\"RCD_UNREACHABLE\""),
            (
                StrataErrorCode::RcdSocketSecurityViolation,
                "\"RCD_SOCKET_SECURITY_VIOLATION\"",
            ),
            (StrataErrorCode::RcdProtocolError, "\"RCD_PROTOCOL_ERROR\""),
            (StrataErrorCode::InvalidInput, "\"INVALID_INPUT\""),
            (StrataErrorCode::InternalError, "\"INTERNAL_ERROR\""),
        ];
        for (code, expected) in cases {
            let encoded = serde_json::to_string(&code).expect("serialize error code");
            assert_eq!(encoded, expected);
        }
    }
}
