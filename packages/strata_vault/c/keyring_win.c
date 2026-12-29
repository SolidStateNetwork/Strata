// Windows Credential Manager + DPAPI keyring shim for Strata (zero external DLLs).
#ifdef _WIN32

#include <windows.h>
#include <wincred.h>
#include <wincrypt.h>
#include <stddef.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

// Status codes returned across the Blood FFI boundary.
#define STRATA_KR_OK 0
#define STRATA_KR_NOT_FOUND 1
#define STRATA_KR_UNAVAILABLE 2
#define STRATA_KR_BUFFER_TOO_SMALL 3

#define STRATA_KR_MAX_IDENT_LEN 256
#define STRATA_KR_MAX_TARGET_CHARS 520
#define STRATA_KR_MAX_VAL_LEN 65536

static int strata_build_target_w(
    const uint8_t *service,
    size_t service_len,
    const uint8_t *key,
    size_t key_len,
    WCHAR *out,
    int out_cap
) {
    if (service == NULL || key == NULL || service_len == 0 || key_len == 0) {
        return 0;
    }
    if (service_len >= STRATA_KR_MAX_IDENT_LEN || key_len >= STRATA_KR_MAX_IDENT_LEN) {
        return 0;
    }
    char utf8[STRATA_KR_MAX_IDENT_LEN * 2 + 2];
    size_t pos = 0;
    for (size_t i = 0; i < service_len; i++) {
        if (service[i] == 0) {
            return 0;
        }
        utf8[pos++] = (char)service[i];
    }
    utf8[pos++] = '/';
    for (size_t i = 0; i < key_len; i++) {
        if (key[i] == 0) {
            return 0;
        }
        utf8[pos++] = (char)key[i];
    }
    utf8[pos] = '\0';
    int written = MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, utf8, (int)pos + 1, out, out_cap);
    return written > 0;
}

int32_t strata_keyring_probe(void) {
    return STRATA_KR_OK;
}

int32_t strata_keyring_set(
    const uint8_t *service,
    size_t service_len,
    const uint8_t *key,
    size_t key_len,
    const uint8_t *val,
    size_t val_len
) {
    if ((val == NULL && val_len > 0) || val_len > STRATA_KR_MAX_VAL_LEN) {
        return STRATA_KR_UNAVAILABLE;
    }
    WCHAR target[STRATA_KR_MAX_TARGET_CHARS];
    if (!strata_build_target_w(service, service_len, key, key_len, target, STRATA_KR_MAX_TARGET_CHARS)) {
        return STRATA_KR_UNAVAILABLE;
    }
    static const uint8_t EMPTY = 0;
    DATA_BLOB in_blob;
    in_blob.cbData = (DWORD)val_len;
    in_blob.pbData = (BYTE *)(val_len > 0 ? val : &EMPTY);
    DATA_BLOB out_blob;
    out_blob.cbData = 0;
    out_blob.pbData = NULL;
    if (!CryptProtectData(&in_blob, L"StrataVault", NULL, NULL, NULL, CRYPTPROTECT_UI_FORBIDDEN, &out_blob)) {
        return STRATA_KR_UNAVAILABLE;
    }
    if (out_blob.cbData > CRED_MAX_CREDENTIAL_BLOB_SIZE) {
        SecureZeroMemory(out_blob.pbData, out_blob.cbData);
        LocalFree(out_blob.pbData);
        return STRATA_KR_UNAVAILABLE;
    }
    CREDENTIALW cred;
    ZeroMemory(&cred, sizeof(cred));
    cred.Type = CRED_TYPE_GENERIC;
    cred.TargetName = target;
    cred.CredentialBlobSize = out_blob.cbData;
    cred.CredentialBlob = out_blob.pbData;
    cred.Persist = CRED_PERSIST_LOCAL_MACHINE;
    cred.UserName = (LPWSTR)L"strata";
    BOOL ok = CredWriteW(&cred, 0);
    LocalFree(out_blob.pbData);
    return ok ? STRATA_KR_OK : STRATA_KR_UNAVAILABLE;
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
    WCHAR target[STRATA_KR_MAX_TARGET_CHARS];
    if (!strata_build_target_w(service, service_len, key, key_len, target, STRATA_KR_MAX_TARGET_CHARS)) {
        return STRATA_KR_UNAVAILABLE;
    }
    PCREDENTIALW cred = NULL;
    if (!CredReadW(target, CRED_TYPE_GENERIC, 0, &cred)) {
        DWORD err = GetLastError();
        return (err == ERROR_NOT_FOUND) ? STRATA_KR_NOT_FOUND : STRATA_KR_UNAVAILABLE;
    }
    DATA_BLOB in_blob;
    in_blob.cbData = cred->CredentialBlobSize;
    in_blob.pbData = cred->CredentialBlob;
    DATA_BLOB plain_blob;
    plain_blob.cbData = 0;
    plain_blob.pbData = NULL;
    BOOL ok = CryptUnprotectData(&in_blob, NULL, NULL, NULL, NULL, CRYPTPROTECT_UI_FORBIDDEN, &plain_blob);
    CredFree(cred);
    if (!ok) {
        return STRATA_KR_UNAVAILABLE;
    }
    size_t raw_len = (size_t)plain_blob.cbData;
    if (out_len != NULL) {
        *out_len = (uint64_t)raw_len;
    }
    if (raw_len > out_cap || (raw_len > 0 && out == NULL)) {
        SecureZeroMemory(plain_blob.pbData, plain_blob.cbData);
        LocalFree(plain_blob.pbData);
        return STRATA_KR_BUFFER_TOO_SMALL;
    }
    if (raw_len > 0) {
        memcpy(out, plain_blob.pbData, raw_len);
    }
    SecureZeroMemory(plain_blob.pbData, plain_blob.cbData);
    LocalFree(plain_blob.pbData);
    return STRATA_KR_OK;
}

int32_t strata_keyring_delete(
    const uint8_t *service,
    size_t service_len,
    const uint8_t *key,
    size_t key_len
) {
    WCHAR target[STRATA_KR_MAX_TARGET_CHARS];
    if (!strata_build_target_w(service, service_len, key, key_len, target, STRATA_KR_MAX_TARGET_CHARS)) {
        return STRATA_KR_UNAVAILABLE;
    }
    if (!CredDeleteW(target, CRED_TYPE_GENERIC, 0)) {
        DWORD err = GetLastError();
        return (err == ERROR_NOT_FOUND) ? STRATA_KR_NOT_FOUND : STRATA_KR_UNAVAILABLE;
    }
    return STRATA_KR_OK;
}

#endif
