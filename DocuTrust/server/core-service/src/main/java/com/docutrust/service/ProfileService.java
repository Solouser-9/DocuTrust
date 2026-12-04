package com.docutrust.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import com.docutrust.AppException;
import com.docutrust.db.Database;
import com.docutrust.db.Rows;
import com.docutrust.http.Ctx.Part;
import com.docutrust.vault.BlobStore;

// Profile avatars (Pass B): PUBLIC assets, unlike documents. The bytes are stored RAW in the shared
// BlobStore under "avatars/<userId>.<ext>" - no AES-GCM, no FileVault - because they are served
// unauthenticated via GET /api/public/avatars/:userId. Images only (JPEG/PNG/WebP), max 2 MB, and
// the document magic-byte validator is reused so the stored bytes really are that image type.
public final class ProfileService {
    public static final long MAX_AVATAR_BYTES = 2L * 1024 * 1024;
    public static final Set<String> ALLOWED_MIME = Set.of("image/jpeg", "image/png", "image/webp");
    private static final Map<String, String> EXT_BY_MIME = Map.of(
            "image/jpeg", "jpg", "image/png", "png", "image/webp", "webp");
    private static final Map<String, String> MIME_BY_EXT = Map.of(
            "jpg", "image/jpeg", "png", "image/png", "webp", "image/webp");

    private final Database db;
    private final BlobStore blobs;

    public ProfileService(Database db, BlobStore blobs) {
        this.db = db;
        this.blobs = blobs;
    }

    /** Validates and stores the avatar, swaps the users.avatar_key pointer, removes the replaced blob. */
    public String updateAvatar(UUID userId, byte[] bytes, String mime) {
        if (bytes == null || bytes.length == 0) throw AppException.validation("file", "file is required");
        if (bytes.length > MAX_AVATAR_BYTES) throw AppException.tooLarge("Avatar exceeds the 2 MB limit");
        String resolved = normalizeMime(mime);
        if (resolved == null || !ALLOWED_MIME.contains(resolved))
            throw AppException.unsupportedMedia("Avatar must be a JPEG, PNG or WebP image");
        // Reuse the shared magic-byte validator: the declared type must match the actual bytes.
        Part probe = new Part();
        probe.name = "file";
        probe.contentType = resolved;
        probe.data = bytes;
        DocumentService.resolveMime(probe);

        String key = "avatars/" + userId + "." + EXT_BY_MIME.get(resolved);

        Path temp = null;
        try {
            temp = Files.createTempFile("avatar-", ".upload");
            Files.write(temp, bytes);
            blobs.put(key, temp);
        } catch (IOException e) {
            throw AppException.internal("Could not store avatar: " + e.getMessage());
        } finally {
            if (temp != null) try { Files.deleteIfExists(temp); } catch (IOException ignored) { }
        }

        String previous = db.with(c -> avatarKeyOf(c, userId));
        if (previous != null && !previous.equals(key)) blobs.delete(previous);
        db.tx(c -> {
            try (PreparedStatement ps = c.prepareStatement("UPDATE users SET avatar_key = ? WHERE id = ?")) {
                ps.setString(1, key);
                ps.setObject(2, userId);
                if (ps.executeUpdate() == 0) throw AppException.notFound("Account not found");
            }
            return null;
        });
        return "/api/public/avatars/" + userId;
    }

    /** Public streaming read: 404 when the user (or their avatar) is unknown, else raw bytes + image content type. */
    public AvatarBytes publicAvatar(UUID userId) {
        String key = db.with(c -> avatarKeyOf(c, userId));
        if (key == null || key.isBlank()) throw AppException.notFound("Avatar not found");
        String ext = key.substring(key.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        String contentType = MIME_BY_EXT.getOrDefault(ext, "application/octet-stream");
        try (InputStream in = blobs.get(key)) {
            return new AvatarBytes(in.readAllBytes(), contentType);
        } catch (IOException e) {
            throw AppException.internal("Could not read avatar: " + e.getMessage());
        }
    }

    public record AvatarBytes(byte[] data, String contentType) {}

    private String avatarKeyOf(java.sql.Connection c, UUID userId) throws Exception {
        try (PreparedStatement ps = c.prepareStatement("SELECT avatar_key FROM users WHERE id = ?")) {
            ps.setObject(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? Rows.str(rs, "avatar_key") : null;
            }
        }
    }

    private static String normalizeMime(String mime) {
        if (mime == null) return null;
        String m = mime.split(";")[0].trim().toLowerCase(Locale.ROOT);
        return m.isEmpty() ? null : m;
    }
}
