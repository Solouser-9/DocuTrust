package com.docutrust.authservice;

import java.net.InetSocketAddress;
import java.nio.file.Path;
import java.util.concurrent.Executors;

import com.docutrust.auth.JwtService;
import com.docutrust.auth.MfaService;
import com.docutrust.auth.PasswordService;
import com.docutrust.auth.RateLimiter;
import com.docutrust.auth.TokenService;
import com.docutrust.config.Config;
import com.docutrust.controller.AuthController;
import com.docutrust.controller.HealthController;
import com.docutrust.db.Database;
import com.docutrust.http.Middleware;
import com.docutrust.http.Router;
import com.docutrust.service.AuditService;
import com.docutrust.service.AuthService;
import com.docutrust.service.MailService;
import com.docutrust.service.OtpService;
import com.docutrust.service.StepUpService;
import com.docutrust.util.Text;
import com.docutrust.vault.BlobStore;
import com.docutrust.vault.FileVault;
import com.docutrust.vault.LocalBlobStore;
import com.docutrust.vault.S3BlobStore;
import com.sun.net.httpserver.HttpServer;

public final class Main {
    private Main() {}

    public static void main(String[] args) {
        Config cfg = Config.load();
        if (cfg.dbUrl == null || cfg.dbUrl.isBlank()) {
            System.out.println("DB_URL not configured - set .env (see .env.example)");
            System.exit(1);
        }
        try {
            String initSql = null;
            if (cfg.dbSchema != null && !cfg.dbSchema.isBlank()) {
                String schema = cfg.dbSchema.replaceAll("[^A-Za-z0-9_]", "");

                // Using .concat() prevents IntelliJ from freaking out
                String createSchemaSql = "CREATE SCHEMA IF NOT EXISTS ".concat(schema);

                java.sql.Connection conn = null;
                try {
                    conn = cfg.dbUser == null ? java.sql.DriverManager.getConnection(cfg.dbUrl)
                            : java.sql.DriverManager.getConnection(cfg.dbUrl, cfg.dbUser, cfg.dbPassword);
                    try (var st = conn.createStatement()) {
                        st.execute(createSchemaSql);
                    }
                } finally {
                    if (conn != null) try { conn.close(); } catch (Exception ignored) {}
                }
                initSql = "SET search_path TO ".concat(schema).concat(", public");
            }
            Database db = new Database(cfg.dbUrl, cfg.dbUser, cfg.dbPassword, 2, cfg.dbPoolMax, initSql);
            System.out.println("[auth-service] migrations skipped (auth-service never runs migrations)");

            FileVault vault = new FileVault(Text.b64decode(cfg.vaultKey), blobStore(cfg));
            PasswordService passwords = new PasswordService();
            JwtService jwt = new JwtService(cfg.jwtSecret);
            RateLimiter limiter = new RateLimiter();
            TokenService tokens = new TokenService(db, jwt);
            Middleware mw = new Middleware(db, jwt, limiter);
            Router router = new Router(cfg, db, mw);

            AuditService audit = new AuditService(db);
            MailService mail = new MailService(cfg);
            OtpService otps = new OtpService();
            StepUpService stepUps = new StepUpService(db, otps, mail, jwt, audit);
            MfaService mfa = new MfaService();
            AuthService auth = new AuthService(db, passwords, tokens, mfa, audit, mail, otps, stepUps, jwt, vault, cfg.seedDemo);
            AuthController authC = new AuthController(auth, stepUps, mail);
            HealthController healthC = new HealthController(db, cfg);

            router.publicRoute("GET", "/api/health", healthC.health());

            router.rateLimited("POST", "/api/auth/register", "auth", authC.register());
            router.rateLimited("POST", "/api/auth/login", "auth", authC.login());
            router.rateLimited("POST", "/api/auth/forgot-password", "auth", authC.forgotPassword());
            router.rateLimited("POST", "/api/auth/reset-password-otp", "auth", authC.resetPasswordOtp());
            router.rateLimited("POST", "/api/auth/verify-otp", "auth", authC.verifyOtp());
            router.rateLimited("POST", "/api/auth/resend-otp", "auth", authC.resendOtp());

            router.publicRoute("POST", "/api/auth/refresh", authC.refresh());
            router.publicRoute("POST", "/api/auth/logout", authC.logout());
            router.publicRoute("GET", "/api/auth/verify-email", authC.verifyEmail());

            router.auth("GET", "/api/auth/me", authC.me());
            router.auth("PATCH", "/api/auth/me", authC.updateMe());
            router.auth("GET", "/api/auth/sessions", authC.sessions());
            router.auth("DELETE", "/api/auth/sessions/:id", authC.revokeSession());
            router.auth("POST", "/api/auth/change-password", authC.changePassword());
            router.auth("POST", "/api/auth/request-step-up", authC.requestStepUp());
            router.auth("POST", "/api/auth/verify-step-up", authC.verifyStepUp());
            router.auth("POST", "/api/auth/mfa/setup", authC.mfaSetup());
            router.auth("POST", "/api/auth/mfa/enable", authC.mfaEnable());
            router.auth("POST", "/api/auth/mfa/disable", authC.mfaDisable());

            int port = Integer.parseInt(System.getenv().getOrDefault("PORT", "8081"));
            HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
            server.createContext("/", router);
            server.setExecutor(Executors.newFixedThreadPool(32));
            server.start();
            Runtime.getRuntime().addShutdownHook(new Thread(() -> {
                System.out.println("[auth-service] shutting down...");
                server.stop(0);
                db.close();
            }));
            System.out.println("[auth-service] ready on port " + port + " (routes=" + router.routeCount() + ", db=" + (db.healthy() ? "up" : "DOWN") + ")");
            Thread.currentThread().join();
        } catch (Exception e) {
            System.err.println("[auth-service] fatal: " + e.getMessage());
            e.printStackTrace();
            System.exit(1);
        }
    }

    /** Storage strategy factory - same contract as core-service: local disk or S3-compatible. */
    private static BlobStore blobStore(Config cfg) {
        if ("s3".equalsIgnoreCase(cfg.storageMode)) return new S3BlobStore(cfg);
        return new LocalBlobStore(Path.of(cfg.vaultDir));
    }
}
