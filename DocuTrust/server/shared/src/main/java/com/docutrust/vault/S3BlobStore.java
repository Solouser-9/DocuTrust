package com.docutrust.vault;

import com.docutrust.config.Config;

import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.services.s3.S3ClientBuilder;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.nio.file.Path;

// S3-compatible strategy (Backblaze B2 first; also AWS S3, MinIO, any S3 endpoint).
// Everything streams: put() uploads with RequestBody.fromFile (NEVER fromBytes) and get()
// returns the SDK's streaming ResponseInputStream (NEVER getObjectAsBytes), so encrypted
// blobs never sit in a byte[] (Render 512MB RAM). Path-style addressing is default because
// B2 and most S3-compatible providers prefer it; WHEN_REQUIRED checksums keep the SDK's
// new CRC32 headers off the wire for providers that reject them.
public final class S3BlobStore implements BlobStore {
    private final S3Client client;
    private final String bucket;

    public S3BlobStore(Config cfg) {
        if (cfg.s3Bucket == null || cfg.s3Bucket.isBlank()
                || cfg.s3AccessKey == null || cfg.s3AccessKey.isBlank()
                || cfg.s3SecretKey == null || cfg.s3SecretKey.isBlank()) {
            throw new IllegalStateException("STORAGE_MODE=s3 requires S3_BUCKET, S3_ACCESS_KEY and S3_SECRET_KEY");
        }
        this.bucket = cfg.s3Bucket;
        S3ClientBuilder b = S3Client.builder()
                .region(Region.of(cfg.s3Region))
                .credentialsProvider(StaticCredentialsProvider.create(
                        AwsBasicCredentials.create(cfg.s3AccessKey, cfg.s3SecretKey)))
                .forcePathStyle(cfg.s3PathStyle);
        if (cfg.s3Endpoint != null && !cfg.s3Endpoint.isBlank()) {
            String endpoint = cfg.s3Endpoint.trim();
            if (!endpoint.startsWith("http://") && !endpoint.startsWith("https://")) {
                endpoint = "https://" + endpoint;
            }
            URI uri = URI.create(endpoint);
            if (uri.getScheme() == null) {
                throw new IllegalStateException("S3_ENDPOINT must include http:// or https:// scheme: " + endpoint);
            }
            b.endpointOverride(uri);
        }
        this.client = b.build();
    }

    @Override
    public void put(String key, Path localFile) throws IOException {
        try {
            client.putObject(PutObjectRequest.builder().bucket(bucket).key(key).build(),
                    RequestBody.fromFile(localFile));
        } catch (SdkException e) {
            throw new IOException("S3 put failed: " + key, e);
        }
    }

    @Override
    public InputStream get(String key) throws IOException {
        try {
            // Streaming ResponseInputStream: FileVault decrypts it in 8KB chunks as it reads.
            return client.getObject(GetObjectRequest.builder().bucket(bucket).key(key).build());
        } catch (SdkException e) {
            throw new IOException("S3 get failed: " + key, e);
        }
    }

    @Override
    public void delete(String key) {
        try {
            client.deleteObject(DeleteObjectRequest.builder().bucket(bucket).key(key).build());
        } catch (SdkException ignored) { }
    }

    @Override
    public boolean exists(String key) {
        try {
            client.headObject(HeadObjectRequest.builder().bucket(bucket).key(key).build());
            return true;
        } catch (SdkException e) {
            return false;
        }
    }
}
