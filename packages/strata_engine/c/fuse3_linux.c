// Linux FUSE3 mount preflight and lifecycle shim for Strata.
// Uses runtime dlopen("libfuse3.so.3") so binaries run cleanly without
// libfuse3 installed or /dev/fuse access inside restricted containers.
#define _POSIX_C_SOURCE 200809L

#include <dlfcn.h>
#include <errno.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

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

#define STRATA_MOUNT_MAX_PATH 4096u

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

static int probe_fusermount3(void) {
    static const char *const k_fixed[] = {
        "/usr/bin/fusermount3",
        "/bin/fusermount3",
        "/usr/local/bin/fusermount3",
    };
    for (size_t i = 0; i < sizeof(k_fixed) / sizeof(k_fixed[0]); i++) {
        if (access(k_fixed[i], X_OK) == 0) {
            return 1;
        }
    }
    const char *path_env = getenv("PATH");
    if (path_env == NULL || path_env[0] == '\0') {
        return 0;
    }
    char candidate[STRATA_MOUNT_MAX_PATH];
    const char *p = path_env;
    while (*p != '\0') {
        const char *sep = strchr(p, ':');
        size_t dir_len = sep != NULL ? (size_t)(sep - p) : strlen(p);
        if (dir_len > 0u && dir_len + sizeof("/fusermount3") < sizeof(candidate)) {
            memcpy(candidate, p, dir_len);
            memcpy(candidate + dir_len, "/fusermount3", sizeof("/fusermount3"));
            if (access(candidate, X_OK) == 0) {
                return 1;
            }
        }
        if (sep == NULL) {
            break;
        }
        p = sep + 1;
    }
    return 0;
}

static int probe_libfuse3(void) {
    void *handle = dlopen("libfuse3.so.3", RTLD_LAZY | RTLD_LOCAL);
    if (handle == NULL) {
        return 0;
    }
    (void)dlclose(handle);
    return 1;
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

static int is_path_mounted(const char *target) {
    FILE *fp = fopen("/proc/mounts", "r");
    if (fp == NULL) {
        return 0;
    }
    char line[STRATA_MOUNT_MAX_PATH];
    int found = 0;
    while (fgets(line, (int)sizeof(line), fp) != NULL) {
        char *sp1 = strchr(line, ' ');
        if (sp1 == NULL) {
            continue;
        }
        char *mp = sp1 + 1;
        char *sp2 = strchr(mp, ' ');
        if (sp2 != NULL) {
            *sp2 = '\0';
        }
        if (strcmp(mp, target) == 0) {
            found = 1;
            break;
        }
    }
    (void)fclose(fp);
    return found;
}

int32_t strata_mount_preflight(
    uint8_t *out_flags,
    uint8_t *out_msg,
    uint64_t out_cap,
    uint64_t *out_len
) {
    uint8_t flags = 0u;
    if (access("/dev/fuse", F_OK) == 0) {
        flags |= STRATA_PF_HAS_DEVICE;
    }
    if ((flags & STRATA_PF_HAS_DEVICE) != 0u && access("/dev/fuse", R_OK | W_OK) == 0) {
        flags |= STRATA_PF_RW_ACCESS;
    }
    if (probe_fusermount3()) {
        flags |= STRATA_PF_HAS_HELPER;
    }
    if (probe_libfuse3()) {
        flags |= STRATA_PF_HAS_LIBRARY;
    }

    if (out_flags != NULL) {
        *out_flags = flags;
    }

    char msg[256];
    (void)snprintf(
        msg,
        sizeof(msg),
        "fuse3: dev=%d rw=%d fusermount3=%d libfuse3=%d",
        (flags & STRATA_PF_HAS_DEVICE) != 0u ? 1 : 0,
        (flags & STRATA_PF_RW_ACCESS) != 0u ? 1 : 0,
        (flags & STRATA_PF_HAS_HELPER) != 0u ? 1 : 0,
        (flags & STRATA_PF_HAS_LIBRARY) != 0u ? 1 : 0
    );
    write_msg(msg, out_msg, out_cap, out_len);

    const uint8_t ready_mask =
        STRATA_PF_HAS_DEVICE | STRATA_PF_RW_ACCESS | STRATA_PF_HAS_HELPER | STRATA_PF_HAS_LIBRARY;
    if ((flags & ready_mask) == ready_mask) {
        return STRATA_MOUNT_OK;
    }
    if ((flags & STRATA_PF_HAS_DEVICE) != 0u && (flags & STRATA_PF_RW_ACCESS) == 0u) {
        return STRATA_MOUNT_PERMISSION_DENIED;
    }
    return STRATA_MOUNT_UNAVAILABLE;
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
        !validate_utf8_arg(mount_point, mp_len, STRATA_MOUNT_MAX_PATH - 1u)) {
        write_msg("invalid remote_id or mount_point", out_err, err_cap, out_err_len);
        return STRATA_MOUNT_INVALID_ARG;
    }

    uint8_t flags = 0u;
    uint64_t diag_len = 0u;
    int32_t rc = strata_mount_preflight(&flags, out_err, err_cap, &diag_len);
    if (out_err_len != NULL) {
        *out_err_len = diag_len;
    }
    if (rc != STRATA_MOUNT_OK) {
        return rc;
    }

    write_msg(
        "FUSE3 environment ready; kernel session daemon loop is not enabled in probe mode",
        out_err,
        err_cap,
        out_err_len
    );
    return STRATA_MOUNT_UNSUPPORTED;
}

int32_t strata_mount_unmount(const uint8_t *mount_point, uint64_t mp_len) {
    if (!validate_utf8_arg(mount_point, mp_len, STRATA_MOUNT_MAX_PATH - 1u)) {
        return STRATA_MOUNT_INVALID_ARG;
    }
    char target[STRATA_MOUNT_MAX_PATH];
    memcpy(target, mount_point, (size_t)mp_len);
    target[mp_len] = '\0';
    if (!is_path_mounted(target)) {
        return STRATA_MOUNT_OK;
    }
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
