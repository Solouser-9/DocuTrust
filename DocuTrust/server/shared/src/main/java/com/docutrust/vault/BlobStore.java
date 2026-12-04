package com.docutrust.vault;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Path;

// Storage strategy for encrypted vault objects (Strategy pattern). Implementations MUST stream:
// put() takes a local file (never a byte[] of the whole blob) and get() returns a live stream -
// no whole-file buffering anywhere in the storage path (Render runs with 512MB RAM). Keys are
// the relative storage keys produced by FileVault.newStorageKey() (e.g. "ab/<uuid>.bin").
// delete() must tolerate missing keys; put() replaces any existing blob.
public interface BlobStore {
    /** Streams localFile into storage under key (replaces any existing blob). */
    void put(String key, Path localFile) throws IOException;

    /** Opens a streaming read of the blob; the caller owns and must close the stream. */
    InputStream get(String key) throws IOException;

    /** Removes the blob if present; a missing key must not throw. */
    void delete(String key);

    /** True when a blob exists under key. */
    boolean exists(String key);
}
