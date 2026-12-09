import { fileTypeFromBuffer } from "file-type";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { env } from "./env";

/**
 * Image uploads.
 *
 * The previous implementation wrote to local disk with the extension taken from
 * the client's filename and the type taken from the client's Content-Type header.
 * Both are attacker-controlled, so any logged-in user could store `x.html`,
 * declare it `image/png`, and have express.static serve it as HTML from the
 * site's own origin (the uploads path is proxied through the web domain) — stored
 * XSS with access to the session cookie. On top of that, Render's filesystem is
 * ephemeral, so every uploaded photo vanished on redeploy.
 *
 * Now: buffer in memory, identify by magic bytes, re-encode through Cloudinary.
 */

const MAX_BYTES = 5 * 1024 * 1024;

/** Sniffed types we accept. The client's declared MIME is never consulted. */
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export const cloudinaryConfigured = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET,
);

if (cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/**
 * Multer in memory. `files` and `parts` are capped explicitly: only fileSize was
 * set before, so a malformed multipart body was otherwise unbounded.
 */
export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1, parts: 10, fieldNameSize: 100 },
});

export class UploadError extends Error {
  status = 400;
}

/**
 * Confirms the bytes really are one of the allowed image formats.
 *
 * This is the check that matters: a .html file renamed and sent with an image
 * Content-Type fails here, because the magic bytes do not match any allowed type.
 */
export async function assertIsAllowedImage(buffer: Buffer): Promise<string> {
  const detected = await fileTypeFromBuffer(buffer);
  if (!detected || !ALLOWED_MIME.has(detected.mime)) {
    throw new UploadError(
      "That file is not a supported image. Use a JPEG, PNG, WebP or GIF.",
    );
  }
  return detected.mime;
}

type UploadKind = "pet" | "payment-proof";

/**
 * Uploads to Cloudinary and returns the URL to store.
 *
 * Pet images are public. Payment proofs are not: they carry wallet numbers and
 * names, and previously sat at a guessable public path with no authentication,
 * so they go to an `authenticated` delivery type and are only reachable through
 * a short-lived signed URL (see signedProofUrl).
 */
export async function uploadImage(
  buffer: Buffer,
  kind: UploadKind,
): Promise<{ url: string; publicId: string }> {
  await assertIsAllowedImage(buffer);

  if (!cloudinaryConfigured) {
    throw new UploadError("Image uploads are not configured on this server.");
  }

  const isProof = kind === "payment-proof";

  const result = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: isProof ? "pawpal/payment-proofs" : "pawpal/pets",
        resource_type: "image",
        type: isProof ? "authenticated" : "upload",
        // Re-encoding is what neutralises polyglot files: whatever cleverness was
        // embedded alongside the image data does not survive the transform.
        transformation: [{ quality: "auto:good", fetch_format: "auto" }],
        // Never trust a client filename for the stored identifier.
        use_filename: false,
        unique_filename: true,
        overwrite: false,
      },
      (error, uploaded) => {
        if (error || !uploaded) return reject(error ?? new Error("Upload failed"));
        resolve(uploaded as { secure_url: string; public_id: string });
      },
    );
    stream.end(buffer);
  });

  return { url: result.secure_url, publicId: result.public_id };
}

/** A time-limited URL for a private payment proof. */
export function signedProofUrl(publicId: string, ttlSeconds = 300): string {
  return cloudinary.url(publicId, {
    type: "authenticated",
    sign_url: true,
    secure: true,
    expires_at: Math.floor(Date.now() / 1000) + ttlSeconds,
  });
}

/** Best-effort cleanup. A failure here must not fail the caller's request. */
export async function destroyImage(publicId: string, kind: UploadKind): Promise<void> {
  if (!cloudinaryConfigured) return;
  try {
    await cloudinary.uploader.destroy(publicId, {
      type: kind === "payment-proof" ? "authenticated" : "upload",
      resource_type: "image",
    });
  } catch (error) {
    console.error("Could not delete image", publicId, error);
  }
}

/**
 * Extracts the Cloudinary public id from a stored URL, so older rows and newly
 * uploaded ones can be handled the same way.
 */
export function publicIdFromUrl(url: string): string | null {
  const match = /\/upload\/(?:v\d+\/)?(.+?)\.[a-z0-9]+$/i.exec(url)
    ?? /\/authenticated\/(?:s--[^/]+--\/)?(?:v\d+\/)?(.+?)\.[a-z0-9]+$/i.exec(url);
  return match?.[1] ?? null;
}
