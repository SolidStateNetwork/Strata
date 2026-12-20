//! Hardened local transports and ephemeral CSPRNG authentication for `rclone rcd`.
//!
//! Security invariants (`architecture/04-security-and-zero-knowledge.md`):
//! - Never disable authentication (`--rc-no-auth` is forbidden).
//! - Never bind `0.0.0.0` or non-loopback TCP interfaces.
//! - On Linux, bind a Unix domain socket inside a `0o700` directory with `0o600` socket mode,
//!   rejecting symlinks and foreign ownership.
//! - Store ephemeral 256-bit credentials exclusively in `zeroize::Zeroizing<String>`.

use crate::error::StrataError;
use crate::security::redact::{REDACTED, redact_json_value, redact_secrets};
use base64::Engine as _;
use base64::engine::general_purpose::{STANDARD as BASE64_STANDARD, URL_SAFE_NO_PAD};
use serde_json::{Value, json};
use std::fmt;
use std::io::{BufRead, BufReader, Cursor, ErrorKind, Read, Write};
use std::net::{SocketAddr, TcpListener, TcpStream};
use std::time::Duration;
use zeroize::Zeroizing;

const MAX_HEADER_BYTES: usize = 64 * 1024;
const MAX_BODY_BYTES: usize = 8 * 1024 * 1024;
const TCP_CONNECT_TIMEOUT: Duration = Duration::from_millis(1_500);
const IO_TIMEOUT: Duration = Duration::from_millis(3_000);
const CREDENTIAL_BYTES: usize = 32;

/// Ephemeral 256-bit per-session Basic Auth credentials injected via child env vars only.
#[derive(Clone)]
pub struct EphemeralRcCredentials {
    user: Zeroizing<String>,
    password: Zeroizing<String>,
    basic_auth_header: Zeroizing<String>,
}

impl EphemeralRcCredentials {
    /// Generates fresh 256-bit CSPRNG username and password tokens.
    pub fn generate() -> Result<Self, StrataError> {
        let mut user_bytes = Zeroizing::new([0u8; CREDENTIAL_BYTES]);
        let mut pass_bytes = Zeroizing::new([0u8; CREDENTIAL_BYTES]);
        getrandom::getrandom(user_bytes.as_mut())
            .map_err(|e| StrataError::internal(format!("CSPRNG failed for RC user: {e}")))?;
        getrandom::getrandom(pass_bytes.as_mut())
            .map_err(|e| StrataError::internal(format!("CSPRNG failed for RC pass: {e}")))?;

        let user = Zeroizing::new(URL_SAFE_NO_PAD.encode(user_bytes.as_ref()));
        let password = Zeroizing::new(URL_SAFE_NO_PAD.encode(pass_bytes.as_ref()));
        Ok(Self::from_zeroizing(user, password))
    }

    /// Constructs credentials from caller-supplied values (primarily for tests).
    #[cfg(test)]
    pub(crate) fn from_parts(user: &str, password: &str) -> Self {
        Self::from_zeroizing(
            Zeroizing::new(user.to_string()),
            Zeroizing::new(password.to_string()),
        )
    }

    fn from_zeroizing(user: Zeroizing<String>, password: Zeroizing<String>) -> Self {
        let combined = Zeroizing::new(format!("{}:{}", user.as_str(), password.as_str()));
        let encoded = Zeroizing::new(BASE64_STANDARD.encode(combined.as_bytes()));
        let basic_auth_header = Zeroizing::new(format!("Basic {}", encoded.as_str()));
        Self {
            user,
            password,
            basic_auth_header,
        }
    }

    /// Returns the ephemeral username for `RCLONE_RC_USER` child environment injection.
    pub fn user(&self) -> &str {
        self.user.as_str()
    }

    /// Returns the ephemeral password for `RCLONE_RC_PASS` child environment injection.
    pub fn password(&self) -> &str {
        self.password.as_str()
    }

    /// Returns the precomputed HTTP `Authorization` header value.
    pub fn basic_auth_header(&self) -> &str {
        self.basic_auth_header.as_str()
    }
}

impl fmt::Debug for EphemeralRcCredentials {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("EphemeralRcCredentials")
            .field("user", &REDACTED)
            .field("password", &REDACTED)
            .field("basic_auth_header", &REDACTED)
            .finish()
    }
}

/// Trait-isolated JSON-RPC transport to the local `rclone rcd` daemon.
pub trait RcdTransport: Send + Sync {
    /// Returns a user-safe, displayable endpoint descriptor (no secrets, home prefix masked).
    fn endpoint_display(&self) -> String;

    /// Executes an authenticated `POST /<method>` JSON-RPC request.
    fn send_json_rpc(&self, method: &str, params: &Value) -> Result<Value, StrataError>;
}

/// Authenticated HTTP/1.1 JSON-RPC transport bound strictly to `127.0.0.1` loopback.
pub struct LoopbackTcpTransport {
    addr: SocketAddr,
    credentials: EphemeralRcCredentials,
}

impl LoopbackTcpTransport {
    /// Allocates an ephemeral loopback port (`127.0.0.1:0`) and returns `(transport, "127.0.0.1:<port>")`.
    pub fn allocate_ephemeral(
        credentials: EphemeralRcCredentials,
    ) -> Result<(Self, String), StrataError> {
        let listener = TcpListener::bind(("127.0.0.1", 0)).map_err(|e| {
            StrataError::spawn_failed(format!("failed to bind ephemeral loopback port: {e}"))
        })?;
        let addr = listener.local_addr().map_err(|e| {
            StrataError::spawn_failed(format!("failed to inspect loopback port: {e}"))
        })?;
        drop(listener);
        let rc_addr = format!("127.0.0.1:{}", addr.port());
        let transport = Self::new(addr, credentials)?;
        Ok((transport, rc_addr))
    }

    /// Creates a loopback transport, strictly rejecting non-loopback, `0.0.0.0`, or port `0`.
    pub fn new(addr: SocketAddr, credentials: EphemeralRcCredentials) -> Result<Self, StrataError> {
        if addr.ip().is_unspecified() || !addr.ip().is_loopback() || addr.port() == 0 {
            return Err(StrataError::socket_security(format!(
                "refusing non-loopback or invalid RC endpoint {addr}"
            )));
        }
        Ok(Self { addr, credentials })
    }

    /// Returns the `127.0.0.1:<port>` address string.
    pub fn addr(&self) -> SocketAddr {
        self.addr
    }
}

impl RcdTransport for LoopbackTcpTransport {
    fn endpoint_display(&self) -> String {
        format!("http://{}", self.addr)
    }

    fn send_json_rpc(&self, method: &str, params: &Value) -> Result<Value, StrataError> {
        let mut stream = TcpStream::connect_timeout(&self.addr, TCP_CONNECT_TIMEOUT)
            .map_err(|e| map_io_unreachable("failed to connect to rclone rcd loopback", e))?;
        stream
            .set_read_timeout(Some(IO_TIMEOUT))
            .map_err(|e| map_io_unreachable("failed to set loopback read timeout", e))?;
        stream
            .set_write_timeout(Some(IO_TIMEOUT))
            .map_err(|e| map_io_unreachable("failed to set loopback write timeout", e))?;
        let host = self.addr.to_string();
        send_http_json_rpc(&mut stream, &host, &self.credentials, method, params)
    }
}

#[cfg(target_os = "linux")]
pub struct UnixSocketTransport {
    socket_path: std::path::PathBuf,
    credentials: EphemeralRcCredentials,
}

#[cfg(target_os = "linux")]
impl UnixSocketTransport {
    /// Resolves the user-scoped runtime directory (`$XDG_RUNTIME_DIR/strata` or `<temp_dir>/strata-<uid>`).
    pub fn resolve_runtime_dir() -> Result<std::path::PathBuf, StrataError> {
        let uid = current_uid()?;
        if let Some(raw) = std::env::var_os("XDG_RUNTIME_DIR")
            && !raw.is_empty()
        {
            let xdg = std::path::PathBuf::from(raw);
            if !xdg.is_absolute() {
                return Err(StrataError::socket_security(
                    "XDG_RUNTIME_DIR must be an absolute path",
                ));
            }
            return Ok(xdg.join("strata"));
        }
        Ok(std::env::temp_dir().join(format!("strata-{uid}")))
    }

    /// Ensures the runtime directory (`0o700`, owned by current UID, non-symlink) exists
    /// and cleans up stale `rc.sock` files if unreachable.
    pub fn prepare_runtime_dir_and_socket_path(
        base_dir: &std::path::Path,
    ) -> Result<std::path::PathBuf, StrataError> {
        use std::fs::{self, DirBuilder};
        use std::os::unix::fs::{DirBuilderExt, FileTypeExt, MetadataExt, PermissionsExt};
        use std::os::unix::net::UnixStream;

        let uid = current_uid()?;

        match fs::symlink_metadata(base_dir) {
            Ok(meta) => {
                if meta.file_type().is_symlink() || !meta.is_dir() {
                    return Err(StrataError::socket_security(
                        "RC runtime directory must be a real directory, not a symlink",
                    ));
                }
                if meta.uid() != uid {
                    return Err(StrataError::socket_security(
                        "RC runtime directory is not owned by the current user",
                    ));
                }
                fs::set_permissions(base_dir, fs::Permissions::from_mode(0o700)).map_err(|e| {
                    StrataError::socket_security(format!(
                        "failed to enforce 0700 mode on runtime directory: {e}"
                    ))
                })?;
            }
            Err(err) if err.kind() == ErrorKind::NotFound => {
                if let Some(parent) = base_dir.parent()
                    && !parent.as_os_str().is_empty()
                    && !parent.exists()
                {
                    fs::create_dir_all(parent).map_err(|e| {
                        StrataError::spawn_failed(format!(
                            "failed to create parent runtime directory: {e}"
                        ))
                    })?;
                }
                DirBuilder::new()
                    .mode(0o700)
                    .create(base_dir)
                    .map_err(|e| {
                        StrataError::spawn_failed(format!(
                            "failed to create RC runtime directory: {e}"
                        ))
                    })?;
                let meta = fs::symlink_metadata(base_dir).map_err(|e| {
                    StrataError::socket_security(format!(
                        "failed to inspect RC runtime directory: {e}"
                    ))
                })?;
                if meta.file_type().is_symlink() || !meta.is_dir() || meta.uid() != uid {
                    return Err(StrataError::socket_security(
                        "created RC runtime directory failed ownership verification",
                    ));
                }
                fs::set_permissions(base_dir, fs::Permissions::from_mode(0o700)).map_err(|e| {
                    StrataError::socket_security(format!(
                        "failed to enforce 0700 mode on created runtime directory: {e}"
                    ))
                })?;
            }
            Err(err) => {
                return Err(StrataError::socket_security(format!(
                    "failed to stat RC runtime directory: {err}"
                )));
            }
        }

        let socket_path = base_dir.join("rc.sock");
        match fs::symlink_metadata(&socket_path) {
            Ok(meta) => {
                if meta.file_type().is_symlink() || !meta.file_type().is_socket() {
                    return Err(StrataError::socket_security(
                        "existing RC socket path is a symlink or non-socket entry",
                    ));
                }
                if meta.uid() != uid {
                    return Err(StrataError::socket_security(
                        "existing RC socket is not owned by the current user",
                    ));
                }
                match UnixStream::connect(&socket_path) {
                    Ok(_) => {
                        return Err(StrataError::spawn_failed(
                            "an active rclone rcd socket is already bound at runtime path",
                        ));
                    }
                    Err(e)
                        if matches!(
                            e.kind(),
                            ErrorKind::ConnectionRefused | ErrorKind::NotFound
                        ) =>
                    {
                        fs::remove_file(&socket_path).map_err(|rm_err| {
                            StrataError::spawn_failed(format!(
                                "failed to remove stale RC socket: {rm_err}"
                            ))
                        })?;
                    }
                    Err(e) => {
                        return Err(StrataError::socket_security(format!(
                            "failed to probe existing RC socket: {e}"
                        )));
                    }
                }
            }
            Err(err) if err.kind() == ErrorKind::NotFound => {}
            Err(err) => {
                return Err(StrataError::socket_security(format!(
                    "failed to inspect existing RC socket: {err}"
                )));
            }
        }

        Ok(socket_path)
    }

    /// Creates a `UnixSocketTransport` targeting a validated `socket_path`.
    pub fn new(socket_path: std::path::PathBuf, credentials: EphemeralRcCredentials) -> Self {
        Self {
            socket_path,
            credentials,
        }
    }

    /// Prepares the default Linux runtime directory and creates a hardened transport.
    pub fn prepare_default(credentials: EphemeralRcCredentials) -> Result<Self, StrataError> {
        let dir = Self::resolve_runtime_dir()?;
        let socket_path = Self::prepare_runtime_dir_and_socket_path(&dir)?;
        Ok(Self::new(socket_path, credentials))
    }

    /// Returns the `--rc-addr` CLI argument value (`unix://<socket_path>`).
    pub fn rc_addr_arg(&self) -> String {
        format!("unix://{}", self.socket_path.display())
    }

    /// Returns the underlying Unix domain socket path.
    pub fn socket_path(&self) -> &std::path::Path {
        &self.socket_path
    }

    /// Verifies non-symlink socket ownership and enforces mode `0o600`.
    pub fn enforce_socket_permissions(&self) -> Result<(), StrataError> {
        use std::fs;
        use std::os::unix::fs::{FileTypeExt, MetadataExt, PermissionsExt};

        let uid = current_uid()?;
        let meta = fs::symlink_metadata(&self.socket_path)
            .map_err(|e| map_io_unreachable("failed to stat rclone rcd Unix socket", e))?;
        if meta.file_type().is_symlink() || !meta.file_type().is_socket() {
            return Err(StrataError::socket_security(
                "rclone rcd socket path is not a regular Unix domain socket",
            ));
        }
        if meta.uid() != uid {
            return Err(StrataError::socket_security(
                "rclone rcd Unix socket is not owned by the current user",
            ));
        }
        if (meta.mode() & 0o777) != 0o600 {
            fs::set_permissions(&self.socket_path, fs::Permissions::from_mode(0o600)).map_err(
                |e| {
                    StrataError::socket_security(format!(
                        "failed to enforce 0600 permissions on RC socket: {e}"
                    ))
                },
            )?;
            let updated = fs::symlink_metadata(&self.socket_path).map_err(|e| {
                StrataError::socket_security(format!("failed to verify RC socket mode: {e}"))
            })?;
            if (updated.mode() & 0o777) != 0o600 {
                return Err(StrataError::socket_security(
                    "RC socket mode could not be restricted to 0600",
                ));
            }
        }
        Ok(())
    }

    /// Safely unlinks the socket if it is a non-symlink socket owned by the current user.
    pub fn unlink_socket(&self) {
        use std::fs;
        use std::os::unix::fs::{FileTypeExt, MetadataExt};

        let Ok(uid) = current_uid() else {
            return;
        };
        let Ok(meta) = fs::symlink_metadata(&self.socket_path) else {
            return;
        };
        if !meta.file_type().is_symlink() && meta.file_type().is_socket() && meta.uid() == uid {
            let _ = fs::remove_file(&self.socket_path);
        }
    }
}

#[cfg(target_os = "linux")]
impl RcdTransport for UnixSocketTransport {
    fn endpoint_display(&self) -> String {
        let masked = mask_home_prefix(&self.socket_path);
        format!("unix://{masked}")
    }

    fn send_json_rpc(&self, method: &str, params: &Value) -> Result<Value, StrataError> {
        use std::os::unix::net::UnixStream;

        self.enforce_socket_permissions()?;
        let mut stream = UnixStream::connect(&self.socket_path)
            .map_err(|e| map_io_unreachable("failed to connect to rclone rcd Unix socket", e))?;
        stream
            .set_read_timeout(Some(IO_TIMEOUT))
            .map_err(|e| map_io_unreachable("failed to set Unix socket read timeout", e))?;
        stream
            .set_write_timeout(Some(IO_TIMEOUT))
            .map_err(|e| map_io_unreachable("failed to set Unix socket write timeout", e))?;
        send_http_json_rpc(&mut stream, "localhost", &self.credentials, method, params)
    }
}

#[cfg(target_os = "linux")]
pub(crate) fn current_uid() -> Result<u32, StrataError> {
    use std::os::unix::fs::MetadataExt;
    let meta = std::fs::metadata("/proc/self")
        .map_err(|e| StrataError::internal(format!("failed to read /proc/self metadata: {e}")))?;
    Ok(meta.uid())
}

#[cfg(target_os = "linux")]
fn mask_home_prefix(path: &std::path::Path) -> String {
    if let Some(home) = std::env::var_os("HOME")
        && let Ok(rel) = path.strip_prefix(&home)
    {
        return format!("~/{}", rel.display());
    }
    path.display().to_string()
}

fn map_io_unreachable(context: &str, err: std::io::Error) -> StrataError {
    let msg = format!("{context}: {err}");
    match err.kind() {
        ErrorKind::TimedOut
        | ErrorKind::WouldBlock
        | ErrorKind::ConnectionRefused
        | ErrorKind::ConnectionReset
        | ErrorKind::ConnectionAborted
        | ErrorKind::BrokenPipe
        | ErrorKind::NotFound
        | ErrorKind::UnexpectedEof => StrataError::unreachable(msg),
        _ => StrataError::unreachable(msg),
    }
}

fn validate_rpc_method(raw_method: &str) -> Result<String, StrataError> {
    let method = raw_method.trim().trim_start_matches('/');
    if method.is_empty() {
        return Err(StrataError::invalid_input("RPC method must not be empty"));
    }
    if method.contains("..") || method.contains("//") {
        return Err(StrataError::invalid_input(format!(
            "RPC method contains forbidden path sequence: {method}"
        )));
    }
    if !method
        .bytes()
        .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'_' | b'/' | b'-'))
    {
        return Err(StrataError::invalid_input(format!(
            "RPC method contains invalid characters: {method}"
        )));
    }
    Ok(method.to_string())
}

fn normalize_rpc_params(params: &Value) -> Result<Vec<u8>, StrataError> {
    match params {
        Value::Null => Ok(b"{}".to_vec()),
        Value::Object(_) => serde_json::to_vec(params)
            .map_err(|e| StrataError::invalid_input(format!("failed to encode RPC params: {e}"))),
        _ => Err(StrataError::invalid_input(
            "RPC params must be a JSON object or null",
        )),
    }
}

fn send_http_json_rpc<S: Read + Write>(
    stream: &mut S,
    host: &str,
    credentials: &EphemeralRcCredentials,
    method: &str,
    params: &Value,
) -> Result<Value, StrataError> {
    let clean_method = validate_rpc_method(method)?;
    let req_body = normalize_rpc_params(params)?;

    let request_head = Zeroizing::new(format!(
        "POST /{clean_method} HTTP/1.1\r\n\
Host: {host}\r\n\
Authorization: {}\r\n\
Content-Type: application/json\r\n\
Accept: application/json\r\n\
Content-Length: {}\r\n\
Connection: close\r\n\r\n",
        credentials.basic_auth_header(),
        req_body.len()
    ));

    stream
        .write_all(request_head.as_bytes())
        .map_err(|e| map_io_unreachable("failed to write RC request headers", e))?;
    stream
        .write_all(&req_body)
        .map_err(|e| map_io_unreachable("failed to write RC request body", e))?;
    stream
        .flush()
        .map_err(|e| map_io_unreachable("failed to flush RC request", e))?;

    let (status_code, content_length, is_chunked, leftover) = read_http_response_head(stream)?;
    let mut reader = BufReader::new(Cursor::new(leftover).chain(stream));
    let body = read_http_body(&mut reader, content_length, is_chunked)?;

    if matches!(status_code, 401 | 403) {
        return Err(StrataError::auth_failed(format!(
            "rclone rcd rejected credentials with HTTP {status_code}"
        )));
    }

    if (200..300).contains(&status_code) {
        if body.is_empty() {
            return Ok(json!({}));
        }
        return serde_json::from_slice::<Value>(&body).map_err(|e| {
            StrataError::protocol_error(format!(
                "invalid JSON returned by rclone rcd /{clean_method}: {e}"
            ))
        });
    }

    let detail = if body.is_empty() {
        format!("HTTP {status_code} from /{clean_method}")
    } else if let Ok(json_err) = serde_json::from_slice::<Value>(&body) {
        let scrubbed = redact_json_value(&json_err);
        format!("HTTP {status_code} from /{clean_method}: {scrubbed}")
    } else {
        let text = String::from_utf8_lossy(&body);
        format!(
            "HTTP {status_code} from /{clean_method}: {}",
            redact_secrets(text.trim())
        )
    };
    Err(StrataError::protocol_error(detail))
}

fn read_http_response_head<S: Read>(
    stream: &mut S,
) -> Result<(u16, Option<usize>, bool, Vec<u8>), StrataError> {
    let mut buf = Vec::with_capacity(512);
    let mut chunk = [0u8; 512];

    let header_end = loop {
        if let Some(pos) = buf.windows(4).position(|w| w == b"\r\n\r\n") {
            break pos;
        }
        if buf.len() >= MAX_HEADER_BYTES {
            return Err(StrataError::protocol_error(
                "rclone rcd HTTP response headers exceeded 64 KiB limit",
            ));
        }
        let read = stream
            .read(&mut chunk)
            .map_err(|e| map_io_unreachable("failed to read RC response headers", e))?;
        if read == 0 {
            return Err(StrataError::unreachable(
                "rclone rcd closed connection before sending HTTP headers",
            ));
        }
        buf.extend_from_slice(&chunk[..read]);
    };

    let head_bytes = &buf[..header_end];
    let leftover = buf[header_end + 4..].to_vec();
    let head_str = std::str::from_utf8(head_bytes).map_err(|_| {
        StrataError::protocol_error("rclone rcd HTTP response headers are not valid UTF-8")
    })?;

    let mut lines = head_str.split("\r\n");
    let status_line = lines
        .next()
        .ok_or_else(|| StrataError::protocol_error("rclone rcd returned empty HTTP status line"))?;
    let status_code = status_line
        .split_whitespace()
        .nth(1)
        .and_then(|code| code.parse::<u16>().ok())
        .ok_or_else(|| {
            StrataError::protocol_error(format!(
                "malformed HTTP status line from rclone rcd: {}",
                redact_secrets(status_line)
            ))
        })?;

    let mut content_length: Option<usize> = None;
    let mut is_chunked = false;

    for line in lines {
        let Some((name, val)) = line.split_once(':') else {
            continue;
        };
        if name.eq_ignore_ascii_case("content-length") {
            let parsed = val.trim().parse::<usize>().map_err(|_| {
                StrataError::protocol_error("invalid Content-Length header from rclone rcd")
            })?;
            content_length = Some(parsed);
        } else if name.eq_ignore_ascii_case("transfer-encoding")
            && val.to_ascii_lowercase().contains("chunked")
        {
            is_chunked = true;
        }
    }

    Ok((status_code, content_length, is_chunked, leftover))
}

fn read_http_body<R: BufRead>(
    reader: &mut R,
    content_length: Option<usize>,
    is_chunked: bool,
) -> Result<Vec<u8>, StrataError> {
    if is_chunked {
        return decode_chunked_body(reader);
    }

    if let Some(len) = content_length {
        if len > MAX_BODY_BYTES {
            return Err(StrataError::protocol_error(
                "rclone rcd response body exceeded 8 MiB limit",
            ));
        }
        let mut body = vec![0u8; len];
        reader
            .read_exact(&mut body)
            .map_err(|e| map_io_unreachable("failed to read RC response body", e))?;
        return Ok(body);
    }

    let mut body = Vec::new();
    reader
        .take((MAX_BODY_BYTES + 1) as u64)
        .read_to_end(&mut body)
        .map_err(|e| map_io_unreachable("failed to read RC response stream", e))?;
    if body.len() > MAX_BODY_BYTES {
        return Err(StrataError::protocol_error(
            "rclone rcd response body exceeded 8 MiB limit",
        ));
    }
    Ok(body)
}

pub(crate) fn decode_chunked_body<R: BufRead>(reader: &mut R) -> Result<Vec<u8>, StrataError> {
    let mut out = Vec::new();
    let mut line = String::new();

    loop {
        line.clear();
        let n = reader
            .read_line(&mut line)
            .map_err(|e| map_io_unreachable("failed to read chunk size line", e))?;
        if n == 0 {
            return Err(StrataError::protocol_error(
                "unexpected EOF while reading chunked HTTP body",
            ));
        }
        let size_token = line
            .trim_end_matches(['\r', '\n'])
            .split(';')
            .next()
            .unwrap_or("")
            .trim();
        let chunk_len = usize::from_str_radix(size_token, 16).map_err(|_| {
            StrataError::protocol_error("invalid hexadecimal chunk size in RC response")
        })?;

        if chunk_len == 0 {
            loop {
                line.clear();
                let trailer_n = reader
                    .read_line(&mut line)
                    .map_err(|e| map_io_unreachable("failed to read chunk trailers", e))?;
                if trailer_n == 0 || line == "\r\n" || line == "\n" {
                    break;
                }
            }
            return Ok(out);
        }

        if out.len().saturating_add(chunk_len) > MAX_BODY_BYTES {
            return Err(StrataError::protocol_error(
                "chunked RC response body exceeded 8 MiB limit",
            ));
        }

        let start = out.len();
        out.resize(start + chunk_len, 0);
        reader
            .read_exact(&mut out[start..])
            .map_err(|e| map_io_unreachable("failed to read chunk payload", e))?;

        line.clear();
        reader
            .read_line(&mut line)
            .map_err(|e| map_io_unreachable("failed to read chunk terminator", e))?;
        if line != "\r\n" && line != "\n" {
            return Err(StrataError::protocol_error(
                "missing CRLF terminator after chunk payload",
            ));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::error::StrataErrorCode;
    use proptest::prelude::*;
    use std::net::Ipv4Addr;
    use std::thread;

    fn encode_chunked(data: &[u8], chunk_size: usize) -> Vec<u8> {
        let mut out = Vec::new();
        let step = chunk_size.max(1);
        for slice in data.chunks(step) {
            out.extend_from_slice(format!("{:x}\r\n", slice.len()).as_bytes());
            out.extend_from_slice(slice);
            out.extend_from_slice(b"\r\n");
        }
        out.extend_from_slice(b"0\r\n\r\n");
        out
    }

    fn read_http_request_head_and_auth<S: Read>(stream: &mut S) -> (String, Option<String>) {
        let mut buf = Vec::new();
        let mut chunk = [0u8; 512];
        let head_end = loop {
            if let Some(pos) = buf.windows(4).position(|w| w == b"\r\n\r\n") {
                break pos;
            }
            let n = stream.read(&mut chunk).expect("read mock request");
            if n == 0 {
                return (String::new(), None);
            }
            buf.extend_from_slice(&chunk[..n]);
        };
        let head = String::from_utf8_lossy(&buf[..head_end]).into_owned();
        let mut auth = None;
        let mut content_len = 0usize;
        for line in head.split("\r\n").skip(1) {
            if let Some((k, v)) = line.split_once(':') {
                if k.eq_ignore_ascii_case("authorization") {
                    auth = Some(v.trim().to_string());
                } else if k.eq_ignore_ascii_case("content-length") {
                    content_len = v.trim().parse().unwrap_or(0);
                }
            }
        }
        let leftover = buf.len() - (head_end + 4);
        if content_len > leftover {
            let mut rest = vec![0u8; content_len - leftover];
            let _ = stream.read_exact(&mut rest);
        }
        (head, auth)
    }

    #[test]
    fn test_ephemeral_credentials_debug_redacts_secrets() {
        let creds = EphemeralRcCredentials::generate().expect("generate creds");
        assert!(creds.user().len() >= 43);
        assert!(creds.password().len() >= 43);
        let debug_str = format!("{creds:?}");
        assert!(!debug_str.contains(creds.user()));
        assert!(!debug_str.contains(creds.password()));
        assert!(debug_str.contains(REDACTED));
    }

    #[test]
    fn test_loopback_rejects_unspecified_zero_bind() {
        let creds = EphemeralRcCredentials::from_parts("user", "pass");
        let err = LoopbackTcpTransport::new(SocketAddr::from((Ipv4Addr::UNSPECIFIED, 5572)), creds)
            .err()
            .expect("0.0.0.0 must be rejected");
        assert_eq!(err.code, StrataErrorCode::RcdSocketSecurityViolation);
    }

    #[test]
    fn test_loopback_auth_acceptance_rejection_chunked_and_redaction() {
        let expected = EphemeralRcCredentials::from_parts("strata_u", "strata_p_synth");
        let wrong = EphemeralRcCredentials::from_parts("strata_u", "wrong_pw_synth");
        let expected_hdr = expected.basic_auth_header().to_string();

        let listener = TcpListener::bind(("127.0.0.1", 0)).expect("bind mock tcp");
        let addr = listener.local_addr().expect("local addr");

        let handle = thread::spawn(move || {
            // Request 1: expect 401 on wrong auth
            let (mut s1, _) = listener.accept().expect("accept 1");
            let (_, auth1) = read_http_request_head_and_auth(&mut s1);
            assert_ne!(auth1.as_deref(), Some(expected_hdr.as_str()));
            let body1 = b"{\"error\":\"unauthorized\"}";
            let resp1 = format!(
                "HTTP/1.1 401 Unauthorized\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                body1.len()
            );
            s1.write_all(resp1.as_bytes()).expect("w1");
            s1.write_all(body1).expect("wb1");

            // Request 2: expect 200 Content-Length
            let (mut s2, _) = listener.accept().expect("accept 2");
            let (head2, auth2) = read_http_request_head_and_auth(&mut s2);
            assert!(head2.starts_with("POST /rc/noop HTTP/1.1"));
            assert_eq!(auth2.as_deref(), Some(expected_hdr.as_str()));
            let body2 = b"{\"ok\":true}";
            let resp2 = format!(
                "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                body2.len()
            );
            s2.write_all(resp2.as_bytes()).expect("w2");
            s2.write_all(body2).expect("wb2");

            // Request 3: expect 200 chunked
            let (mut s3, _) = listener.accept().expect("accept 3");
            let (_, auth3) = read_http_request_head_and_auth(&mut s3);
            assert_eq!(auth3.as_deref(), Some(expected_hdr.as_str()));
            let raw_json = br#"{"version":"v1.68.2","arch":"amd64"}"#;
            let chunked = encode_chunked(raw_json, 7);
            s3.write_all(
                b"HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\nConnection: close\r\n\r\n",
            )
            .expect("w3");
            s3.write_all(&chunked).expect("wb3");

            // Request 4: expect 500 with embedded secret scrubbed
            let (mut s4, _) = listener.accept().expect("accept 4");
            let _ = read_http_request_head_and_auth(&mut s4);
            let body4 =
                br#"{"error":"boom rc_pass=synth_leak_42","password":"synth_json_leak_99"}"#;
            let resp4 = format!(
                "HTTP/1.1 500 Internal Server Error\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                body4.len()
            );
            s4.write_all(resp4.as_bytes()).expect("w4");
            s4.write_all(body4).expect("wb4");
        });

        let bad_transport = LoopbackTcpTransport::new(addr, wrong).expect("bad transport");
        let err_401 = bad_transport
            .send_json_rpc("rc/noop", &json!({}))
            .expect_err("must reject 401");
        assert_eq!(err_401.code, StrataErrorCode::RcdAuthFailed);

        let good_transport = LoopbackTcpTransport::new(addr, expected).expect("good transport");
        let ok_res = good_transport
            .send_json_rpc("rc/noop", &json!({}))
            .expect("noop ok");
        assert_eq!(ok_res["ok"], true);

        let chunked_res = good_transport
            .send_json_rpc("core/version", &json!({}))
            .expect("chunked version ok");
        assert_eq!(chunked_res["version"], "v1.68.2");

        let err_500 = good_transport
            .send_json_rpc("core/stats", &json!({}))
            .expect_err("500 must error");
        assert_eq!(err_500.code, StrataErrorCode::RcdProtocolError);
        assert!(!err_500.message.contains("synth_leak_42"));
        assert!(!err_500.message.contains("synth_json_leak_99"));
        assert!(err_500.message.contains(REDACTED));

        handle.join().expect("mock server thread");
    }

    #[cfg(target_os = "linux")]
    #[test]
    fn test_unix_socket_security_stale_cleanup_and_rpc() {
        use std::fs;
        use std::os::unix::fs::{PermissionsExt, symlink};
        use std::os::unix::net::UnixListener;

        let nonce = getrandom_hex();
        let root = std::env::temp_dir().join(format!("strata-unix-test-{nonce}"));
        let runtime_dir = root.join("rt");
        fs::create_dir_all(&root).expect("create test root");

        // Symlink runtime directory must be rejected.
        let real_target = root.join("real-target");
        let sym_dir = root.join("sym-rt");
        fs::create_dir_all(&real_target).expect("create real target");
        symlink(&real_target, &sym_dir).expect("create symlink dir");
        let sym_err = UnixSocketTransport::prepare_runtime_dir_and_socket_path(&sym_dir)
            .expect_err("symlink dir must fail");
        assert_eq!(sym_err.code, StrataErrorCode::RcdSocketSecurityViolation);

        // Prepare fresh runtime dir and verify 0o700.
        let sock_path = UnixSocketTransport::prepare_runtime_dir_and_socket_path(&runtime_dir)
            .expect("prepare runtime dir");
        let dir_mode = fs::symlink_metadata(&runtime_dir)
            .expect("stat runtime dir")
            .permissions()
            .mode()
            & 0o777;
        assert_eq!(dir_mode, 0o700);

        // Bind a stale socket by dropping listener without unlinking, then verify cleanup.
        {
            let _stale = UnixListener::bind(&sock_path).expect("bind stale socket");
        }
        assert!(sock_path.exists());
        let sock_path_clean =
            UnixSocketTransport::prepare_runtime_dir_and_socket_path(&runtime_dir)
                .expect("stale socket cleanup");
        assert_eq!(sock_path_clean, sock_path);
        assert!(!sock_path.exists());

        // Symlink at socket path must be rejected.
        let dummy = root.join("dummy");
        fs::write(&dummy, b"x").expect("write dummy");
        symlink(&dummy, &sock_path).expect("create symlink socket");
        let sym_sock_err = UnixSocketTransport::prepare_runtime_dir_and_socket_path(&runtime_dir)
            .expect_err("symlink socket must fail");
        assert_eq!(
            sym_sock_err.code,
            StrataErrorCode::RcdSocketSecurityViolation
        );
        fs::remove_file(&sock_path).expect("remove symlink socket");

        // Bind live mock UnixListener with loose mode 0o644 and verify enforcement to 0o600 + RPC.
        let creds = EphemeralRcCredentials::from_parts("unix_u", "unix_p_synth");
        let wrong = EphemeralRcCredentials::from_parts("unix_u", "unix_bad_synth");
        let expected_hdr = creds.basic_auth_header().to_string();
        let listener = UnixListener::bind(&sock_path).expect("bind live unix listener");
        fs::set_permissions(&sock_path, fs::Permissions::from_mode(0o644)).expect("chmod 644");

        let server = thread::spawn(move || {
            let (mut s1, _) = listener.accept().expect("unix accept 1");
            let (_, auth1) = read_http_request_head_and_auth(&mut s1);
            assert_ne!(auth1.as_deref(), Some(expected_hdr.as_str()));
            s1.write_all(
                b"HTTP/1.1 401 Unauthorized\r\nContent-Length: 2\r\nConnection: close\r\n\r\n{}",
            )
            .expect("unix w1");

            let (mut s2, _) = listener.accept().expect("unix accept 2");
            let (_, auth2) = read_http_request_head_and_auth(&mut s2);
            assert_eq!(auth2.as_deref(), Some(expected_hdr.as_str()));
            let body = br#"{"status":"ok"}"#;
            let hdr = format!(
                "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                body.len()
            );
            s2.write_all(hdr.as_bytes()).expect("unix w2");
            s2.write_all(body).expect("unix wb2");
        });

        let bad = UnixSocketTransport::new(sock_path.clone(), wrong);
        let err = bad
            .send_json_rpc("rc/noop", &json!({}))
            .expect_err("must reject 401 over unix socket");
        assert_eq!(err.code, StrataErrorCode::RcdAuthFailed);

        let mode_after = fs::symlink_metadata(&sock_path)
            .expect("stat socket")
            .permissions()
            .mode()
            & 0o777;
        assert_eq!(mode_after, 0o600);

        let good = UnixSocketTransport::new(sock_path.clone(), creds);
        let res = good
            .send_json_rpc("rc/noop", &json!({}))
            .expect("unix noop ok");
        assert_eq!(res["status"], "ok");
        server.join().expect("unix mock server");

        good.unlink_socket();
        assert!(!sock_path.exists());
        let _ = fs::remove_dir_all(&root);
    }

    #[cfg(target_os = "linux")]
    fn getrandom_hex() -> String {
        let mut buf = [0u8; 8];
        getrandom::getrandom(&mut buf).expect("test nonce");
        buf.iter().map(|b| format!("{b:02x}")).collect()
    }

    proptest! {
        #[test]
        fn prop_chunked_decode_roundtrip(
            payload in proptest::collection::vec(any::<u8>(), 0..512),
            chunk_size in 1usize..64,
        ) {
            let encoded = encode_chunked(&payload, chunk_size);
            let mut reader = BufReader::new(Cursor::new(encoded));
            let decoded = decode_chunked_body(&mut reader).expect("decode chunked");
            prop_assert_eq!(decoded, payload);
        }
    }
}
