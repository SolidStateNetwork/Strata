#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VERSION_FILE="${REPO_ROOT}/.blood-version"
BIN_DIR="${REPO_ROOT}/.blood-bin"
TOOLCHAIN_ONLY=0

for arg in "$@"; do
  case "$arg" in
    --toolchain-only) TOOLCHAIN_ONLY=1 ;;
    *) echo "Usage: $0 [--toolchain-only]" >&2; exit 2 ;;
  esac
done

[[ -f "$VERSION_FILE" ]] || { echo "Missing ${VERSION_FILE}" >&2; exit 1; }
read_pin() { awk -F= -v k="$1" '$1 == k { print $2; exit }' "$VERSION_FILE" | tr -d '\r'; }

BLOOD_VERSION="$(read_pin BLOOD_VERSION)"
WGPU_VERSION="$(read_pin WGPU_VERSION)"
OS="$(uname -s)"
ARCH="$(uname -m)"

case "${OS}/${ARCH}" in
  Linux/x86_64)
    BLOOD_HOST="linux-x86_64"; BLOOD_SHA="$(read_pin SHA256_LINUX_X86_64)"
    WGPU_ARCH="x86_64"; WGPU_SHA="$(read_pin SHA256_WGPU_LINUX_X86_64)"
    ;;
  Linux/aarch64|Linux/arm64)
    BLOOD_HOST="linux-arm64"; BLOOD_SHA="$(read_pin SHA256_LINUX_ARM64)"
    WGPU_ARCH="aarch64"; WGPU_SHA="$(read_pin SHA256_WGPU_LINUX_ARM64)"
    ;;
  Darwin/arm64|Darwin/aarch64)
    BLOOD_HOST="macos-arm64"; BLOOD_SHA="$(read_pin SHA256_MACOS_ARM64)"
    WGPU_ARCH=""; WGPU_SHA=""
    ;;
  *) echo "Unsupported host platform: ${OS}/${ARCH}" >&2; exit 1 ;;
esac

verify_sha256() {
  local file="$1" expected="$2" actual
  if command -v sha256sum >/dev/null 2>&1; then
    actual="$(sha256sum "$file" | awk '{print $1}')"
  else
    actual="$(shasum -a 256 "$file" | awk '{print $1}')"
  fi
  if [[ "$actual" != "$expected" ]]; then
    echo "SHA-256 mismatch for ${file}: expected ${expected}, got ${actual}" >&2
    exit 1
  fi
}

BLOOD_DIR="${HOME}/.local/blood/${BLOOD_VERSION}"
find_blood_bin() {
  if [[ -x "${BLOOD_DIR}/bin/blood" ]]; then echo "${BLOOD_DIR}/bin/blood"
  elif [[ -x "${BLOOD_DIR}/blood" ]]; then echo "${BLOOD_DIR}/blood"
  else find "$BLOOD_DIR" -maxdepth 3 -type f -name blood -perm -u+x 2>/dev/null | head -n 1 || true
  fi
}

BLOOD_BIN=""
[[ -d "$BLOOD_DIR" ]] && BLOOD_BIN="$(find_blood_bin)"

if [[ -z "$BLOOD_BIN" ]]; then
  echo "Installing Blood ${BLOOD_VERSION} (${BLOOD_HOST}) into ${BLOOD_DIR}..."
  tmp_dir="$(mktemp -d /tmp/blood-bootstrap-XXXXXX)"
  trap 'rm -rf "$tmp_dir"' EXIT
  archive="${tmp_dir}/blood-${BLOOD_VERSION}-${BLOOD_HOST}.tar.gz"
  curl -fsSL "https://github.com/anomalyco/blood/releases/download/v${BLOOD_VERSION}/blood-${BLOOD_VERSION}-${BLOOD_HOST}.tar.gz" -o "$archive"
  verify_sha256 "$archive" "$BLOOD_SHA"
  rm -rf "$BLOOD_DIR" && mkdir -p "$BLOOD_DIR"
  tar -xzf "$archive" -C "$tmp_dir"
  mapfile -t top_entries < <(find "$tmp_dir" -mindepth 1 -maxdepth 1 ! -name "$(basename "$archive")")
  if [[ "${#top_entries[@]}" -eq 1 && -d "${top_entries[0]}" ]]; then
    cp -a "${top_entries[0]}/." "$BLOOD_DIR/"
  else
    for entry in "${top_entries[@]}"; do cp -a "$entry" "$BLOOD_DIR/"; done
  fi
  BLOOD_BIN="$(find_blood_bin)"
  rm -rf "$tmp_dir" && trap - EXIT
fi

[[ -n "$BLOOD_BIN" && -x "$BLOOD_BIN" ]] || { echo "Failed to locate blood under ${BLOOD_DIR}" >&2; exit 1; }
mkdir -p "$BIN_DIR"

if [[ "$OS" == "Linux" ]]; then
  WGPU_BASE="${HOME}/.local/wgpu-native/${WGPU_VERSION}"
  find_wgpu_root() {
    if [[ -d "${WGPU_BASE}/include" && -d "${WGPU_BASE}/lib" ]]; then echo "$WGPU_BASE"
    else
      local inc
      inc="$(find "$WGPU_BASE" -maxdepth 3 -type d -name include 2>/dev/null | head -n 1 || true)"
      [[ -n "$inc" && -d "$(dirname "$inc")/lib" ]] && dirname "$inc"
    fi
  }
  WGPU_ROOT=""
  [[ -d "$WGPU_BASE" ]] && WGPU_ROOT="$(find_wgpu_root)"
  if [[ -z "$WGPU_ROOT" ]]; then
    echo "Installing wgpu-native ${WGPU_VERSION} (${WGPU_ARCH}) into ${WGPU_BASE}..."
    tmp_wgpu="$(mktemp -d /tmp/wgpu-bootstrap-XXXXXX)"
    trap 'rm -rf "$tmp_wgpu"' EXIT
    wgpu_zip="${tmp_wgpu}/wgpu-linux-${WGPU_ARCH}-release.zip"
    curl -fsSL "https://github.com/gfx-rs/wgpu-native/releases/download/${WGPU_VERSION}/wgpu-linux-${WGPU_ARCH}-release.zip" -o "$wgpu_zip"
    verify_sha256 "$wgpu_zip" "$WGPU_SHA"
    rm -rf "$WGPU_BASE" && mkdir -p "$WGPU_BASE"
    unzip -q -o "$wgpu_zip" -d "$WGPU_BASE"
    rm -rf "$tmp_wgpu" && trap - EXIT
    WGPU_ROOT="$(find_wgpu_root)"
  fi
  [[ -n "$WGPU_ROOT" ]] || { echo "Failed to locate include/ and lib/ under ${WGPU_BASE}" >&2; exit 1; }

  # Blood's external-package C include sandbox allows /usr/local/include (not $HOME/.local).
  if [[ ! -f /usr/local/include/webgpu/webgpu.h || ! -f /usr/local/lib/libwgpu_native.so ]]; then
    echo "Installing wgpu-native headers and libraries into /usr/local..."
    if [[ -w /usr/local/include && -w /usr/local/lib ]]; then
      rm -rf /usr/local/include/webgpu
      cp -a "${WGPU_ROOT}/include/webgpu" /usr/local/include/webgpu
      cp -a "${WGPU_ROOT}/lib/libwgpu_native.so" "${WGPU_ROOT}/lib/libwgpu_native.a" /usr/local/lib/
      command -v ldconfig >/dev/null 2>&1 && ldconfig || true
    elif command -v sudo >/dev/null 2>&1; then
      sudo mkdir -p /usr/local/include /usr/local/lib
      sudo rm -rf /usr/local/include/webgpu
      sudo cp -a "${WGPU_ROOT}/include/webgpu" /usr/local/include/webgpu
      sudo cp -a "${WGPU_ROOT}/lib/libwgpu_native.so" "${WGPU_ROOT}/lib/libwgpu_native.a" /usr/local/lib/
      sudo ldconfig || true
    else
      echo "Need write access or sudo to install wgpu-native into /usr/local" >&2
      exit 1
    fi
  fi

  CLANG_BIN="$(command -v clang-23 || command -v clang || true)"
  [[ -n "$CLANG_BIN" ]] || { echo "No clang compiler found (expected clang-23 or clang)" >&2; exit 1; }

  WGPU_WRAPPER="${BIN_DIR}/wgpu-clang"
  cat >"$WGPU_WRAPPER" <<EOF
#!/usr/bin/env bash
for a in "\$@"; do
  case "\$a" in
    -v|--version|-print-*) exec "${CLANG_BIN}" "\$@" ;;
  esac
done
exec "${CLANG_BIN}" -DUI_LINUX_HAS_WGPU=1 "\$@"
EOF
  chmod 0755 "$WGPU_WRAPPER"
  echo "Configured wrapper: ${WGPU_WRAPPER} -> ${CLANG_BIN} (wgpu: /usr/local)"
fi

echo "Blood ready: $("${BLOOD_BIN}" --version) (${BLOOD_BIN})"
[[ "$TOOLCHAIN_ONLY" -eq 1 ]] && exit 0

cd "$REPO_ROOT"
[[ -f "${REPO_ROOT}/package.lock" ]] && "${BLOOD_BIN}" pkg fetch

if [[ -f "${REPO_ROOT}/workspace.blood" ]]; then
  CC_ENV=()
  [[ -x "${BIN_DIR}/wgpu-clang" ]] && CC_ENV=(env "BLOOD_CC=${BIN_DIR}/wgpu-clang")
  "${CC_ENV[@]}" "${BLOOD_BIN}" build strata_ui.main -o "${BIN_DIR}/strata"
  "${BLOOD_BIN}" build ssn_blueprint.main -o "${BIN_DIR}/ssn-blueprint"
  "${BLOOD_BIN}" build ssn_hooks.main -o "${BIN_DIR}/ssn-hooks"
  "${BLOOD_BIN}" build ssn_memory_mcp.main -o "${BIN_DIR}/ssn-memory-mcp"
  "${BLOOD_BIN}" build ssn_ui_audit.main -o "${BIN_DIR}/ssn-ui-audit"
  echo "Built 5 workspace binaries into ${BIN_DIR}/"
fi
