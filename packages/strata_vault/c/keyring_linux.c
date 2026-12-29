// Linux libsecret keyring shim for Strata (runtime dlopen, zero hard startup link).
#include <dlfcn.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// Status codes returned across the Blood FFI boundary.
#define STRATA_KR_OK 0
#define STRATA_KR_NOT_FOUND 1
#define STRATA_KR_UNAVAILABLE 2
#define STRATA_KR_BUFFER_TOO_SMALL 3

#define STRATA_KR_MAX_IDENT_LEN 256
#define STRATA_KR_MAX_VAL_LEN 65536

// ABI-compatible subset of libsecret's SecretSchema (secret-schema.h).
typedef enum {
    STRATA_SECRET_ATTR_STRING = 0,
    STRATA_SECRET_ATTR_INTEGER = 1,
    STRATA_SECRET_ATTR_BOOLEAN = 2,
} StrataSecretAttrType;

typedef struct {
    const char *name;
    StrataSecretAttrType type;
} StrataSecretSchemaAttr;

typedef enum {
    STRATA_SECRET_SCHEMA_NONE = 0,
    STRATA_SECRET_SCHEMA_DONT_MATCH_NAME = 1 << 1,
} StrataSecretSchemaFlags;

typedef struct {
    const char *name;
    StrataSecretSchemaFlags flags;
    StrataSecretSchemaAttr attributes[32];
    int reserved;
    void *reserved1;
    void *reserved2;
    void *reserved3;
    void *reserved4;
    void *reserved5;
    void *reserved6;
    void *reserved7;
} StrataSecretSchema;

typedef struct StrataGError StrataGError;

typedef int (*strata_store_sync_fn)(
    const StrataSecretSchema *schema,
    const char *collection,
    const char *label,
    const char *password,
    void *cancellable,
    StrataGError **error,
    ...
);

typedef char *(*strata_lookup_sync_fn)(
    const StrataSecretSchema *schema,
    void *cancellable,
    StrataGError **error,
    ...
);

typedef int (*strata_clear_sync_fn)(
    const StrataSecretSchema *schema,
    void *cancellable,
    StrataGError **error,
    ...
);

typedef void (*strata_password_free_fn)(char *password);
typedef void (*strata_g_error_free_fn)(StrataGError *error);

typedef struct {
    int loaded;
    int available;
    void *handle;
    strata_store_sync_fn store_sync;
    strata_lookup_sync_fn lookup_sync;
    strata_clear_sync_fn clear_sync;
    strata_password_free_fn password_free;
    strata_g_error_free_fn error_free;
} StrataLibsecret;

static const StrataSecretSchema STRATA_SCHEMA = {
    "network.solidstate.strata.vault",
    STRATA_SECRET_SCHEMA_NONE,
    {
        {"service", STRATA_SECRET_ATTR_STRING},
        {"account", STRATA_SECRET_ATTR_STRING},
        {NULL, STRATA_SECRET_ATTR_STRING},
    },
    0,
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
};

static StrataLibsecret g_ls = {0};

static void strata_wipe(void *ptr, size_t len) {
    if (ptr == NULL || len == 0) {
        return;
    }
    volatile uint8_t *p = (volatile uint8_t *)ptr;
    for (size_t i = 0; i < len; i++) {
        p[i] = 0;
    }
}

static int strata_load_libsecret(void) {
    const char *bus = getenv("DBUS_SESSION_BUS_ADDRESS");
    if (bus == NULL || bus[0] == '\0') {
        return 0;
    }
    if (g_ls.loaded) {
        return g_ls.available;
    }
    g_ls.loaded = 1;
    void *h = dlopen("libsecret-1.so.0", RTLD_LAZY | RTLD_LOCAL);
    if (h == NULL) {
        return 0;
    }
    void *p_store = dlsym(h, "secret_password_store_sync");
    void *p_lookup = dlsym(h, "secret_password_lookup_sync");
    void *p_clear = dlsym(h, "secret_password_clear_sync");
    void *p_free = dlsym(h, "secret_password_free");
    if (p_store == NULL || p_lookup == NULL || p_clear == NULL || p_free == NULL) {
        dlclose(h);
        return 0;
    }
    g_ls.handle = h;
    g_ls.store_sync = (strata_store_sync_fn)p_store;
    g_ls.lookup_sync = (strata_lookup_sync_fn)p_lookup;
    g_ls.clear_sync = (strata_clear_sync_fn)p_clear;
    g_ls.password_free = (strata_password_free_fn)p_free;
    void *p_err_free = dlsym(h, "g_error_free");
    if (p_err_free == NULL) {
        void *glib = dlopen("libglib-2.0.so.0", RTLD_LAZY | RTLD_LOCAL);
        if (glib != NULL) {
            p_err_free = dlsym(glib, "g_error_free");
        }
    }
    g_ls.error_free = (strata_g_error_free_fn)p_err_free;
    g_ls.available = 1;
    return 1;
}

static void strata_free_error(StrataGError *err) {
    if (err != NULL && g_ls.error_free != NULL) {
        g_ls.error_free(err);
    }
}

static int strata_copy_cstr(const uint8_t *src, size_t len, char *dst, size_t dst_cap) {
    if (src == NULL || len == 0 || len >= dst_cap) {
        return 0;
    }
    for (size_t i = 0; i < len; i++) {
        if (src[i] == 0) {
            return 0;
        }
        dst[i] = (char)src[i];
    }
    dst[len] = '\0';
    return 1;
}

static int strata_hex_nibble(char c) {
    if (c >= '0' && c <= '9') {
        return c - '0';
    }
    if (c >= 'a' && c <= 'f') {
        return (c - 'a') + 10;
    }
    if (c >= 'A' && c <= 'F') {
        return (c - 'A') + 10;
    }
    return -1;
}

static char *strata_hex_encode(const uint8_t *src, size_t len) {
    static const char HEX[] = "0123456789abcdef";
    char *out = (char *)malloc(len * 2 + 1);
    if (out == NULL) {
        return NULL;
    }
    for (size_t i = 0; i < len; i++) {
        out[i * 2] = HEX[(src[i] >> 4) & 0x0f];
        out[i * 2 + 1] = HEX[src[i] & 0x0f];
    }
    out[len * 2] = '\0';
    return out;
}

int32_t strata_keyring_probe(void) {
    return strata_load_libsecret() ? STRATA_KR_OK : STRATA_KR_UNAVAILABLE;
}

int32_t strata_keyring_set(
    const uint8_t *service,
    size_t service_len,
    const uint8_t *key,
    size_t key_len,
    const uint8_t *val,
    size_t val_len
) {
    if (!strata_load_libsecret()) {
        return STRATA_KR_UNAVAILABLE;
    }
    if (val == NULL && val_len > 0) {
        return STRATA_KR_UNAVAILABLE;
    }
    if (val_len > STRATA_KR_MAX_VAL_LEN) {
        return STRATA_KR_UNAVAILABLE;
    }
    char svc_buf[STRATA_KR_MAX_IDENT_LEN];
    char key_buf[STRATA_KR_MAX_IDENT_LEN];
    char label_buf[STRATA_KR_MAX_IDENT_LEN * 2 + 2];
    if (!strata_copy_cstr(service, service_len, svc_buf, sizeof(svc_buf)) ||
        !strata_copy_cstr(key, key_len, key_buf, sizeof(key_buf))) {
        return STRATA_KR_UNAVAILABLE;
    }
    snprintf(label_buf, sizeof(label_buf), "%s/%s", svc_buf, key_buf);
    static const uint8_t EMPTY = 0;
    const uint8_t *src = val_len > 0 ? val : &EMPTY;
    char *hex = strata_hex_encode(src, val_len);
    if (hex == NULL) {
        return STRATA_KR_UNAVAILABLE;
    }
    StrataGError *err = NULL;
    int ok = g_ls.store_sync(
        &STRATA_SCHEMA,
        "default",
        label_buf,
        hex,
        NULL,
        &err,
        "service",
        svc_buf,
        "account",
        key_buf,
        NULL
    );
    strata_wipe(hex, val_len * 2);
    free(hex);
    if (err != NULL || !ok) {
        strata_free_error(err);
        return STRATA_KR_UNAVAILABLE;
    }
    return STRATA_KR_OK;
}

int32_t strata_keyring_get(
    const uint8_t *service,
    size_t service_len,
    const uint8_t *key,
    size_t key_len,
    uint8_t *out,
    size_t out_cap,
    uint64_t *out_len
) {
    if (out_len != NULL) {
        *out_len = 0;
    }
    if (!strata_load_libsecret()) {
        return STRATA_KR_UNAVAILABLE;
    }
    char svc_buf[STRATA_KR_MAX_IDENT_LEN];
    char key_buf[STRATA_KR_MAX_IDENT_LEN];
    if (!strata_copy_cstr(service, service_len, svc_buf, sizeof(svc_buf)) ||
        !strata_copy_cstr(key, key_len, key_buf, sizeof(key_buf))) {
        return STRATA_KR_UNAVAILABLE;
    }
    StrataGError *err = NULL;
    char *hex = g_ls.lookup_sync(
        &STRATA_SCHEMA,
        NULL,
        &err,
        "service",
        svc_buf,
        "account",
        key_buf,
        NULL
    );
    if (err != NULL) {
        strata_free_error(err);
        if (hex != NULL) {
            strata_wipe(hex, strlen(hex));
            g_ls.password_free(hex);
        }
        return STRATA_KR_UNAVAILABLE;
    }
    if (hex == NULL) {
        return STRATA_KR_NOT_FOUND;
    }
    size_t hex_len = strlen(hex);
    if ((hex_len % 2) != 0) {
        strata_wipe(hex, hex_len);
        g_ls.password_free(hex);
        return STRATA_KR_UNAVAILABLE;
    }
    size_t raw_len = hex_len / 2;
    if (out_len != NULL) {
        *out_len = (uint64_t)raw_len;
    }
    if (raw_len > out_cap || (raw_len > 0 && out == NULL)) {
        strata_wipe(hex, hex_len);
        g_ls.password_free(hex);
        return STRATA_KR_BUFFER_TOO_SMALL;
    }
    for (size_t i = 0; i < raw_len; i++) {
        int hi = strata_hex_nibble(hex[i * 2]);
        int lo = strata_hex_nibble(hex[i * 2 + 1]);
        if (hi < 0 || lo < 0) {
            strata_wipe(out, i);
            strata_wipe(hex, hex_len);
            g_ls.password_free(hex);
            return STRATA_KR_UNAVAILABLE;
        }
        out[i] = (uint8_t)((hi << 4) | lo);
    }
    strata_wipe(hex, hex_len);
    g_ls.password_free(hex);
    return STRATA_KR_OK;
}

int32_t strata_keyring_delete(
    const uint8_t *service,
    size_t service_len,
    const uint8_t *key,
    size_t key_len
) {
    if (!strata_load_libsecret()) {
        return STRATA_KR_UNAVAILABLE;
    }
    char svc_buf[STRATA_KR_MAX_IDENT_LEN];
    char key_buf[STRATA_KR_MAX_IDENT_LEN];
    if (!strata_copy_cstr(service, service_len, svc_buf, sizeof(svc_buf)) ||
        !strata_copy_cstr(key, key_len, key_buf, sizeof(key_buf))) {
        return STRATA_KR_UNAVAILABLE;
    }
    StrataGError *err = NULL;
    int removed = g_ls.clear_sync(
        &STRATA_SCHEMA,
        NULL,
        &err,
        "service",
        svc_buf,
        "account",
        key_buf,
        NULL
    );
    if (err != NULL) {
        strata_free_error(err);
        return STRATA_KR_UNAVAILABLE;
    }
    return removed ? STRATA_KR_OK : STRATA_KR_NOT_FOUND;
}
