package com.docutrust.controller;

import java.util.Map;
import java.util.UUID;

import com.docutrust.AppException;
import com.docutrust.http.Ctx;
import com.docutrust.http.Ctx.Part;
import com.docutrust.http.Handler;
import com.docutrust.service.ProfileService;

// Profile avatar endpoints (Pass B). POST /api/profile/avatar is auth-gated multipart with the
// shared "file" field name; GET /api/public/avatars/:userId is public and rate limited in the
// same "public-verify" scope as the other /api/public readers (wired in Main).
public final class ProfileController {
    private final ProfileService profiles;

    public ProfileController(ProfileService profiles) { this.profiles = profiles; }

    public Handler updateAvatar() {
        return ctx -> {
            Map<String, Part> parts = ctx.multipart();
            Part file = parts.get("file");
            if (file == null || file.data.length == 0) throw AppException.validation("file", "file is required");
            if (file.data.length > ProfileService.MAX_AVATAR_BYTES) throw AppException.tooLarge("Avatar exceeds the 2 MB limit");
            String url = profiles.updateAvatar(UUID.fromString(ctx.user.id), file.data, file.contentType);
            ctx.ok(Map.of("avatarUrl", url));
        };
    }

    public Handler avatar() {
        return ctx -> {
            ProfileService.AvatarBytes out = profiles.publicAvatar(ctx.uuidParam("userId"));
            ctx.bytes(200, out.contentType(), out.data(), Map.of("Cache-Control", "public,max-age=3600"));
        };
    }
}
