package com.docutrust.vault;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;

// Default strategy: the classic on-disk vault (VAULT_DIR/<aa>/<uuid>.bin) - byte-identical to
// what FileVault wrote before pluggable storage existed, so existing vaults keep working.
// put() moves the finished temp file into place (no byte[] buffering; move falls back to
// copy+delete across filesystems), get() streams straight off the disk.
public final class LocalBlobStore implements BlobStore {
    private final Path root;

    public LocalBlobStore(Path root) {
        this.root = root;
        try {
            Files.createDirectories(root);
        } catch (IOException e) {
            throw new IllegalStateException("Cannot create vault dir: " + root, e);
        }
    }

    // Same guard FileVault always enforced: relative keys only, no traversal, no absolute paths.
    private Path pathOf(String storageKey) {
        if (storageKey == null || storageKey.contains("..") || storageKey.startsWith("/"))
            throw new IllegalArgumentException("Unsafe storage key");
        return root.resolve(storageKey);
    }

    @Override
    public void put(String key, Path localFile) throws IOException {
        Path target = pathOf(key);
        Files.createDirectories(target.getParent());
        Files.move(localFile, target, StandardCopyOption.REPLACE_EXISTING);
    }

    @Override
    public InputStream get(String key) throws IOException {
        return Files.newInputStream(pathOf(key));
    }

    @Override
    public void delete(String key) {
        try {
            Files.deleteIfExists(pathOf(key));
        } catch (IOException ignored) { }
    }

    @Override
    public boolean exists(String key) {
        return Files.exists(pathOf(key));
    }
}
