// Windows WinFsp mount preflight and free-drive-letter shim for Strata.
#include <stddef.h>
#include <stdint.h>
#include <string.h>

#define STRATA_MOUNT_OK 0
#define STRATA_MOUNT_UNAVAILABLE 1
#define STRATA_MOUNT_PERMISSION_DENIED 2
#define STRATA_MOUNT_INVALID_ARG 3
#define STRATA_MOUNT_BUFFER_TOO_SMALL 4
#define STRATA_MOUNT_UNSUPPORTED 5

#define STRATA_PF_HAS_DEVICE (1u << 0)
#define STRATA_PF_RW_ACCESS (1u << 1)
#define STRATA_PF_HAS_HELPER (1u << 2)
#define STRATA_PF_HAS_LIBRARY (1u << 3)

#ifdef _WIN32

#include <stdio.h>
#include <windows.h>

static void write_msg(const char *msg, uint8_t *out, uint64_t cap, uint64_t *out_len) {
    if (out_len == NULL) {
        return;
    }
    size_t len = strlen(msg);
    *out_len = (uint64_t)len;
    if (out == NULL || cap == 0u) {
        return;
    }
    size_t copy_len = len < (size_t)cap ? len : (size_t)cap;
    memcpy(out, msg, copy_len);
}

static int probe_winfsp_dll(void) {
    wchar_t base[MAX_PATH];
    wchar_t dll_path[MAX_PATH];
    DWORD n = GetEnvironmentVariableW(L"ProgramFiles(x86)", base, MAX_PATH);
    if (n > 0u && n < MAX_PATH) {
        if (swprintf(dll_path, MAX_PATH, L"%ls\\WinFsp\\bin\\winfsp-x64.dll", base) > 0) {
            HMODULE mod = LoadLibraryExW(dll_path, NULL, LOAD_LIBRARY_SEARCH_DEFAULT_DIRS);
            if (mod != NULL) {
                (void)FreeLibrary(mod);
                return 1;
            }
        }
    }
    n = GetEnvironmentVariableW(L"ProgramFiles", base, MAX_PATH);
    if (n > 0u && n < MAX_PATH) {
        if (swprintf(dll_path, MAX_PATH, L"%ls\\WinFsp\\bin\\winfsp-x64.dll", base) > 0) {
            HMODULE mod = LoadLibraryExW(dll_path, NULL, LOAD_LIBRARY_SEARCH_DEFAULT_DIRS);
            if (mod != NULL) {
                (void)FreeLibrary(mod);
                return 1;
            }
        }
    }
    return 0;
}

static int find_free_drive_letter(char *out_letter) {
    DWORD mask = GetLogicalDrives();
    if (mask == 0u) {
        return 0;
    }
    // Scan from Z: down to D: to avoid system and removable A:/B:/C: drives.
    for (int i = 25; i >= 3; i--) {
        if ((mask & (1u << (unsigned int)i)) == 0u) {
            *out_letter = (char)('A' + i);
            return 1;
        }
    }
    return 0;
}

static int validate_utf8_arg(const uint8_t *buf, uint64_t len, uint64_t max_len) {
    if (buf == NULL || len == 0u || len > max_len) {
        return 0;
    }
    for (uint64_t i = 0u; i < len; i++) {
        if (buf[i] == 0u) {
            return 0;
        }
    }
    return 1;
}

int32_t strata_mount_preflight(
    uint8_t *out_flags,
    uint8_t *out_msg,
    uint64_t out_cap,
    uint64_t *out_len
) {
    uint8_t flags = 0u;
    int has_dll = probe_winfsp_dll();
    char drive = 0;
    int has_drive = find_free_drive_letter(&drive);

    if (has_dll) {
        flags |= (STRATA_PF_HAS_DEVICE | STRATA_PF_RW_ACCESS | STRATA_PF_HAS_HELPER | STRATA_PF_HAS_LIBRARY);
    }
    if (out_flags != NULL) {
        *out_flags = flags;
    }

    char msg[256];
    if (has_drive) {
        (void)snprintf(
            msg,
            sizeof(msg),
            "winfsp: dll=%d free_drive=%c:",
            has_dll,
            drive
        );
    } else {
        (void)snprintf(
            msg,
            sizeof(msg),
            "winfsp: dll=%d free_drive=none",
            has_dll
        );
    }
    write_msg(msg, out_msg, out_cap, out_len);
    return has_dll ? STRATA_MOUNT_OK : STRATA_MOUNT_UNAVAILABLE;
}

int32_t strata_mount_mount(
    const uint8_t *remote_id,
    uint64_t remote_len,
    const uint8_t *mount_point,
    uint64_t mp_len,
    uint8_t *out_err,
    uint64_t err_cap,
    uint64_t *out_err_len
) {
    if (!validate_utf8_arg(remote_id, remote_len, 256u) ||
        !validate_utf8_arg(mount_point, mp_len, 1024u)) {
        write_msg("invalid remote_id or mount_point", out_err, err_cap, out_err_len);
        return STRATA_MOUNT_INVALID_ARG;
    }
    if (!probe_winfsp_dll()) {
        write_msg("WinFsp DLL not found under Program Files", out_err, err_cap, out_err_len);
        return STRATA_MOUNT_UNAVAILABLE;
    }
    write_msg(
        "WinFsp ready; kernel session daemon loop is not enabled in probe mode",
        out_err,
        err_cap,
        out_err_len
    );
    return STRATA_MOUNT_UNSUPPORTED;
}

int32_t strata_mount_unmount(const uint8_t *mount_point, uint64_t mp_len) {
    if (!validate_utf8_arg(mount_point, mp_len, 1024u)) {
        return STRATA_MOUNT_INVALID_ARG;
    }
    return STRATA_MOUNT_OK;
}

int32_t strata_mount_free_drive(uint8_t *out_buf, uint64_t out_cap, uint64_t *out_len) {
    char letter = 0;
    if (!find_free_drive_letter(&letter)) {
        if (out_len != NULL) {
            *out_len = 0u;
        }
        return STRATA_MOUNT_UNAVAILABLE;
    }
    if (out_len != NULL) {
        *out_len = 2u;
    }
    if (out_buf == NULL || out_cap < 2u) {
        return STRATA_MOUNT_BUFFER_TOO_SMALL;
    }
    out_buf[0] = (uint8_t)letter;
    out_buf[1] = (uint8_t)':';
    return STRATA_MOUNT_OK;
}

#else

int32_t strata_mount_preflight(
    uint8_t *out_flags,
    uint8_t *out_msg,
    uint64_t out_cap,
    uint64_t *out_len
) {
    (void)out_msg;
    (void)out_cap;
    if (out_flags != NULL) {
        *out_flags = 0u;
    }
    if (out_len != NULL) {
        *out_len = 0u;
    }
    return STRATA_MOUNT_UNSUPPORTED;
}

int32_t strata_mount_mount(
    const uint8_t *remote_id,
    uint64_t remote_len,
    const uint8_t *mount_point,
    uint64_t mp_len,
    uint8_t *out_err,
    uint64_t err_cap,
    uint64_t *out_err_len
) {
    (void)remote_id;
    (void)remote_len;
    (void)mount_point;
    (void)mp_len;
    (void)out_err;
    (void)err_cap;
    if (out_err_len != NULL) {
        *out_err_len = 0u;
    }
    return STRATA_MOUNT_UNSUPPORTED;
}

int32_t strata_mount_unmount(const uint8_t *mount_point, uint64_t mp_len) {
    (void)mount_point;
    (void)mp_len;
    return STRATA_MOUNT_UNSUPPORTED;
}

int32_t strata_mount_free_drive(uint8_t *out_buf, uint64_t out_cap, uint64_t *out_len) {
    (void)out_buf;
    (void)out_cap;
    if (out_len != NULL) {
        *out_len = 0u;
    }
    return STRATA_MOUNT_UNSUPPORTED;
}

#endif
