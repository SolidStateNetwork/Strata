//! Centralized secret and credential redaction for logs, errors, and JSON-RPC payloads.
//!
//! Architecture reference: `architecture/04-security-and-zero-knowledge.md`.

use serde_json::Value;

/// Canonical placeholder replacing all scrubbed secret values.
pub const REDACTED: &str = "<REDACTED>";

const SENSITIVE_EXACT_KEYS: &[&str] = &[
    "password",
    "passphrase",
    "salt",
    "token",
    "refresh_token",
    "access_token",
    "secret",
    "authorization",
    "proxy_authorization",
    "cookie",
    "set_cookie",
    "rc_pass",
    "rc_user",
    "rclone_config_pass",
    "rclone_rc_pass",
    "rclone_rc_user",
];

const SENSITIVE_SUFFIXES: &[&str] = &[
    "_password",
    "_passphrase",
    "_salt",
    "_token",
    "_secret",
    "_cookie",
    "_pass",
];

/// Returns `true` if the given field name, env var, header, or CLI flag holds sensitive data.
pub fn is_sensitive_key(raw_key: &str) -> bool {
    let trimmed = raw_key.trim_start_matches('-');
    if trimmed.is_empty() {
        return false;
    }
    let normalized: String = trimmed
        .chars()
        .map(|c| {
            if c == '-' {
                '_'
            } else {
                c.to_ascii_lowercase()
            }
        })
        .collect();

    if SENSITIVE_EXACT_KEYS.contains(&normalized.as_str()) {
        return true;
    }
    SENSITIVE_SUFFIXES
        .iter()
        .any(|suffix| normalized.ends_with(suffix))
}

/// Recursively scrubs sensitive fields and embedded secret strings inside a JSON value.
pub fn redact_json_value(value: &Value) -> Value {
    match value {
        Value::Object(map) => {
            let mut out = serde_json::Map::with_capacity(map.len());
            for (key, val) in map {
                if is_sensitive_key(key) {
                    out.insert(key.clone(), Value::String(REDACTED.to_string()));
                } else {
                    out.insert(key.clone(), redact_json_value(val));
                }
            }
            Value::Object(out)
        }
        Value::Array(items) => Value::Array(items.iter().map(redact_json_value).collect()),
        Value::String(text) => Value::String(redact_secrets(text)),
        other => other.clone(),
    }
}

/// Scrubs credentials, tokens, headers, CLI flags, and URL userinfo from arbitrary text.
///
/// The transformation is strictly idempotent: `redact_secrets(&redact_secrets(s)) == redact_secrets(s)`.
pub fn redact_secrets(input: &str) -> String {
    let after_urls = redact_url_userinfo(input);
    redact_structured_secrets(&after_urls)
}

fn is_ident_char(b: u8) -> bool {
    b.is_ascii_alphanumeric() || b == b'_' || b == b'-'
}

fn is_word_char(b: u8) -> bool {
    b.is_ascii_alphanumeric() || b == b'_'
}

fn is_scheme_char(b: u8) -> bool {
    b.is_ascii_alphanumeric() || b == b'+' || b == b'.' || b == b'-'
}

fn is_header_auth_key(raw_key: &str) -> bool {
    let normalized: String = raw_key
        .trim_start_matches('-')
        .chars()
        .map(|c| {
            if c == '-' {
                '_'
            } else {
                c.to_ascii_lowercase()
            }
        })
        .collect();
    normalized == "authorization" || normalized == "proxy_authorization"
}

fn is_cookie_key(raw_key: &str) -> bool {
    let normalized: String = raw_key
        .trim_start_matches('-')
        .chars()
        .map(|c| {
            if c == '-' {
                '_'
            } else {
                c.to_ascii_lowercase()
            }
        })
        .collect();
    normalized == "cookie" || normalized == "set_cookie"
}

fn is_hws(b: u8) -> bool {
    b == b' ' || b == b'\t'
}

fn is_value_terminator(b: u8) -> bool {
    b.is_ascii_whitespace()
        || matches!(
            b,
            b',' | b';' | b'&' | b')' | b']' | b'}' | b'"' | b'\'' | b'\r' | b'\n'
        )
}

fn skip_hws(bytes: &[u8], mut idx: usize) -> usize {
    while idx < bytes.len() && is_hws(bytes[idx]) {
        idx += 1;
    }
    idx
}

fn consume_quoted_end(bytes: &[u8], start: usize, quote: u8) -> usize {
    let mut i = start + 1;
    while i < bytes.len() {
        let b = bytes[i];
        if b == b'\\' {
            i = (i + 2).min(bytes.len());
            continue;
        }
        if b == quote {
            return i + 1;
        }
        i += 1;
    }
    bytes.len()
}

fn consume_unquoted_token_end(input: &str, start: usize) -> usize {
    let bytes = input.as_bytes();
    let mut i = start;
    while i < bytes.len() {
        let b = bytes[i];
        if b.is_ascii() {
            if is_value_terminator(b) {
                break;
            }
            i += 1;
        } else {
            let ch = match input[i..].chars().next() {
                Some(c) => c,
                None => break,
            };
            if ch.is_whitespace() {
                break;
            }
            i += ch.len_utf8();
        }
    }
    i
}

fn consume_cookie_value_end(bytes: &[u8], start: usize) -> usize {
    let mut i = start;
    while i < bytes.len() && !matches!(bytes[i], b'\r' | b'\n' | b'"' | b'\'') {
        i += 1;
    }
    while i > start && is_hws(bytes[i - 1]) {
        i -= 1;
    }
    i
}

fn consume_auth_value_end(input: &str, start: usize) -> usize {
    let bytes = input.as_bytes();
    if start >= bytes.len() {
        return start;
    }
    if bytes[start] == b'"' || bytes[start] == b'\'' {
        return consume_quoted_end(bytes, start, bytes[start]);
    }
    let first_end = consume_unquoted_token_end(input, start);
    let first_word = &input[start..first_end];
    let is_scheme = first_word.eq_ignore_ascii_case("basic")
        || first_word.eq_ignore_ascii_case("bearer")
        || first_word.eq_ignore_ascii_case("digest")
        || first_word.eq_ignore_ascii_case("negotiate");
    if is_scheme {
        let after_ws = skip_hws(bytes, first_end);
        if after_ws < bytes.len() && !is_value_terminator(bytes[after_ws]) {
            return consume_unquoted_token_end(input, after_ws);
        }
    }
    first_end
}

fn redact_url_userinfo(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out = String::with_capacity(input.len());
    let mut cursor = 0;

    while cursor < bytes.len() {
        let Some(rel) = input[cursor..].find("://") else {
            out.push_str(&input[cursor..]);
            break;
        };
        let sep = cursor + rel;
        let has_valid_scheme = sep > cursor
            && bytes[sep - 1].is_ascii_alphanumeric()
            && is_scheme_char(bytes[sep - 1]);

        out.push_str(&input[cursor..sep + 3]);
        let auth_start = sep + 3;
        if !has_valid_scheme {
            cursor = auth_start;
            continue;
        }

        // Locate scheme start backwards solely to confirm leading char is ASCII alphabetic.
        let mut scheme_start = sep;
        while scheme_start > cursor && is_scheme_char(bytes[scheme_start - 1]) {
            scheme_start -= 1;
        }
        if !bytes[scheme_start].is_ascii_alphabetic() {
            cursor = auth_start;
            continue;
        }

        let mut auth_end = auth_start;
        while auth_end < bytes.len() {
            let b = bytes[auth_end];
            if matches!(
                b,
                b'/' | b'?' | b'#' | b'"' | b'\'' | b'>' | b')' | b']' | b'}'
            ) || b.is_ascii_whitespace()
            {
                break;
            }
            auth_end += 1;
        }

        if let Some(at_rel) = input[auth_start..auth_end].rfind('@') {
            out.push_str(REDACTED);
            out.push('@');
            cursor = auth_start + at_rel + 1;
        } else {
            out.push_str(&input[auth_start..auth_end]);
            cursor = auth_end;
        }
    }

    out
}

fn redact_structured_secrets(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out = String::with_capacity(input.len());
    let mut i = 0;

    while i < bytes.len() {
        let b = bytes[i];

        // Case 1: Quoted JSON/map key `"<key>": <value>`.
        if b == b'"' {
            let key_start = i + 1;
            let mut key_end = key_start;
            while key_end < bytes.len() && is_ident_char(bytes[key_end]) {
                key_end += 1;
            }
            if key_end > key_start && key_end < bytes.len() && bytes[key_end] == b'"' {
                let key = &input[key_start..key_end];
                let after_quote = skip_hws(bytes, key_end + 1);
                if after_quote < bytes.len() && bytes[after_quote] == b':' {
                    let val_start = skip_hws(bytes, after_quote + 1);
                    if is_sensitive_key(key) && val_start < bytes.len() {
                        out.push_str(&input[i..after_quote + 1]);
                        out.push(' ');
                        out.push('"');
                        out.push_str(REDACTED);
                        out.push('"');

                        let val_end = if bytes[val_start] == b'"' {
                            consume_quoted_end(bytes, val_start, b'"')
                        } else if bytes[val_start] == b'\'' {
                            consume_quoted_end(bytes, val_start, b'\'')
                        } else if is_cookie_key(key) {
                            consume_cookie_value_end(bytes, val_start)
                        } else {
                            consume_unquoted_token_end(input, val_start)
                        };
                        i = val_end;
                        continue;
                    }
                }
            }
            out.push('"');
            i += 1;
            continue;
        }

        // Case 2: CLI flag `--<key> <val>` or `--<key>=<val>`, or bare `<key>=<val>` / `<key>: <val>`.
        let is_cli_prefix = b == b'-'
            && i + 2 < bytes.len()
            && bytes[i + 1] == b'-'
            && is_ident_char(bytes[i + 2])
            && (i == 0 || !is_word_char(bytes[i - 1]));

        let is_ident_start =
            is_word_char(b) && (i == 0 || (!is_word_char(bytes[i - 1]) && bytes[i - 1] != b'-'));

        if is_cli_prefix || is_ident_start {
            let token_start = i;
            let mut token_end = if is_cli_prefix { i + 2 } else { i };
            while token_end < bytes.len() && is_ident_char(bytes[token_end]) {
                token_end += 1;
            }
            let token = &input[token_start..token_end];

            // Standalone `Bearer <token>` or `Basic <token>` auth scheme.
            if !is_cli_prefix
                && (token.eq_ignore_ascii_case("bearer") || token.eq_ignore_ascii_case("basic"))
            {
                let after_ws = skip_hws(bytes, token_end);
                if after_ws > token_end
                    && after_ws < bytes.len()
                    && !is_value_terminator(bytes[after_ws])
                {
                    let val_end = consume_unquoted_token_end(input, after_ws);
                    out.push_str(&input[token_start..after_ws]);
                    out.push_str(REDACTED);
                    i = val_end;
                    continue;
                }
            }

            if is_sensitive_key(token) {
                let after_ws = skip_hws(bytes, token_end);
                if after_ws < bytes.len() && matches!(bytes[after_ws], b'=' | b':') {
                    let delim = bytes[after_ws];
                    let val_start = skip_hws(bytes, after_ws + 1);
                    out.push_str(&input[token_start..val_start]);

                    if val_start >= bytes.len() {
                        i = val_start;
                        continue;
                    }

                    if bytes[val_start] == b'"' || bytes[val_start] == b'\'' {
                        let q = bytes[val_start];
                        let val_end = consume_quoted_end(bytes, val_start, q);
                        out.push(q as char);
                        out.push_str(REDACTED);
                        out.push(q as char);
                        i = val_end;
                        continue;
                    }

                    let val_end = if delim == b':' && is_cookie_key(token) {
                        consume_cookie_value_end(bytes, val_start)
                    } else if delim == b':' && is_header_auth_key(token) {
                        consume_auth_value_end(input, val_start)
                    } else {
                        consume_unquoted_token_end(input, val_start)
                    };

                    if val_end > val_start {
                        out.push_str(REDACTED);
                        i = val_end;
                        continue;
                    }

                    // Empty unquoted assignment (e.g. `password=&user=ok`): keep delimiter intact.
                    i = val_start;
                    continue;
                }

                if is_cli_prefix && after_ws > token_end && after_ws < bytes.len() {
                    let first = bytes[after_ws];
                    if first == b'"' || first == b'\'' {
                        let val_end = consume_quoted_end(bytes, after_ws, first);
                        out.push_str(&input[token_start..after_ws]);
                        out.push(first as char);
                        out.push_str(REDACTED);
                        out.push(first as char);
                        i = val_end;
                        continue;
                    }
                    if !is_value_terminator(first) {
                        let val_end = consume_unquoted_token_end(input, after_ws);
                        out.push_str(&input[token_start..after_ws]);
                        out.push_str(REDACTED);
                        i = val_end;
                        continue;
                    }
                }
            }

            out.push_str(token);
            i = token_end;
            continue;
        }

        // Preserve full UTF-8 scalar values when copying unmatched bytes.
        let ch = match input[i..].chars().next() {
            Some(c) => c,
            None => break,
        };
        out.push(ch);
        i += ch.len_utf8();
    }

    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use proptest::prelude::*;
    use serde_json::json;

    const REQUIRED_KEYS: &[&str] = &[
        "password",
        "passphrase",
        "salt",
        "token",
        "refresh_token",
        "access_token",
        "secret",
        "authorization",
        "cookie",
        "rc_pass",
        "rc_user",
        "RCLONE_CONFIG_PASS",
        "RCLONE_RC_PASS",
        "RCLONE_RC_USER",
    ];

    #[test]
    fn test_redact_all_required_keys_in_kv_and_json() {
        for key in REQUIRED_KEYS {
            let val = "synth_s3cr3t_val_01";
            let eq = format!("{key}={val}");
            let eq_out = redact_secrets(&eq);
            assert!(!eq_out.contains(val), "leaked in {eq_out}");
            assert!(eq_out.contains(REDACTED), "missing placeholder in {eq_out}");

            let colon = format!("{key}: {val}");
            let colon_out = redact_secrets(&colon);
            assert!(!colon_out.contains(val), "leaked in {colon_out}");
            assert!(colon_out.contains(REDACTED));

            let json_line = format!(r#"{{"{key}":"{val}","ok":true}}"#);
            let json_out = redact_secrets(&json_line);
            assert!(!json_out.contains(val), "leaked in {json_out}");
            assert!(json_out.contains(REDACTED));
        }
    }

    #[test]
    fn test_redact_headers_cli_flags_and_urls() {
        let auth_basic = redact_secrets("Authorization: Basic dXNlcjpwYXNzMTIz");
        assert_eq!(auth_basic, "Authorization: <REDACTED>");

        let auth_bearer = redact_secrets("authorization: Bearer tok_synth_999");
        assert_eq!(auth_bearer, "authorization: <REDACTED>");

        let standalone_bearer = redact_secrets("header Bearer tok_synth_888 failed");
        assert_eq!(standalone_bearer, "header Bearer <REDACTED> failed");

        let cookie = redact_secrets("Cookie: sid=alpha; csrf=beta\nStatus: 401");
        assert_eq!(cookie, "Cookie: <REDACTED>\nStatus: 401");

        let cli = redact_secrets("rclone rcd --rc-pass synth_pw_123 --rc-user synth_u_456");
        assert_eq!(cli, "rclone rcd --rc-pass <REDACTED> --rc-user <REDACTED>");

        let url = redact_secrets("connect https://alice:synth_pw@storage.example.org/dav");
        assert_eq!(url, "connect https://<REDACTED>@storage.example.org/dav");

        let benign = redact_secrets("password authentication failed for remote gdrive-work");
        assert_eq!(
            benign,
            "password authentication failed for remote gdrive-work"
        );
    }

    #[test]
    fn test_redact_json_value_nested_and_embedded() {
        let refresh_key = "refresh_token";
        let secret_val = "synth_nested_99999";
        let payload = json!({
            "error": format!("auth failed rc_pass={secret_val}"),
            "nested": {
                "RCLONE_CONFIG_PASS": secret_val,
                refresh_key: secret_val,
                "list": [
                    { "access_token": secret_val, "status": "degraded" }
                ]
            },
            "version": "1.68.2"
        });

        let redacted = redact_json_value(&payload);
        let serialized = redacted.to_string();
        assert!(!serialized.contains(secret_val));
        assert_eq!(redacted["nested"]["RCLONE_CONFIG_PASS"], REDACTED);
        assert_eq!(redacted["nested"][refresh_key], REDACTED);
        assert_eq!(redacted["nested"]["list"][0]["access_token"], REDACTED);
        assert_eq!(redacted["nested"]["list"][0]["status"], "degraded");
        assert_eq!(redacted["version"], "1.68.2");
        assert_eq!(
            redacted["error"],
            "auth failed rc_pass=<REDACTED>".to_string()
        );
        assert_eq!(redact_json_value(&redacted), redacted);
    }

    proptest! {
        #[test]
        fn prop_redact_secrets_idempotent_arbitrary_unicode(s in "\\PC{0,160}") {
            let once = redact_secrets(&s);
            let twice = redact_secrets(&once);
            prop_assert_eq!(twice, once);
        }

        #[test]
        fn prop_redact_secrets_zero_leakage(
            key_idx in 0usize..REQUIRED_KEYS.len(),
            raw in "[A-Za-z0-9_-]{8,40}",
        ) {
            let key = REQUIRED_KEYS[key_idx];
            let secret = format!("secval_{raw}");
            let templates = [
                format!("{key}={secret}"),
                format!("{key}: {secret}"),
                format!(r#"{{"{key}": "{secret}"}}"#),
                format!("--{} {secret}", key.to_ascii_lowercase().replace('_', "-")),
            ];
            for sample in templates {
                let once = redact_secrets(&sample);
                let twice = redact_secrets(&once);
                prop_assert!(!once.contains(&secret), "secret leaked in: {once}");
                prop_assert!(once.contains(REDACTED), "missing REDACTED in: {once}");
                prop_assert_eq!(twice, once);
            }
        }

        #[test]
        fn prop_redact_json_idempotent_and_preserves_benign(
            key_idx in 0usize..REQUIRED_KEYS.len(),
            raw in "[A-Za-z0-9_-]{8,32}",
            benign in "[A-Za-z0-9._-]{1,24}",
        ) {
            let key = REQUIRED_KEYS[key_idx];
            let secret = format!("secval_{raw}");
            let val = json!({
                key: secret,
                "remoteName": benign,
                "nested": {
                    "rc_pass": secret,
                    "bytes": 42
                }
            });
            let once = redact_json_value(&val);
            let twice = redact_json_value(&once);
            prop_assert_eq!(&twice, &once);
            prop_assert_eq!(&once[key], REDACTED);
            prop_assert_eq!(&once["nested"]["rc_pass"], REDACTED);
            prop_assert_eq!(&once["remoteName"], &benign);
            prop_assert_eq!(&once["nested"]["bytes"], 42);
            prop_assert!(!once.to_string().contains(&secret));
        }
    }
}
