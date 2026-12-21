/**
 * Compress an image file in the browser via canvas.
 * GIFs are returned unchanged (to preserve animation).
 * Oversized / failed compressions fall back to the original file.
 */
export async function compressImageFile(
  file: File,
  options: {
    maxWidth?: number;
    maxHeight?: number;
    quality?: number;
    mimeType?: string;
  } = {},
) {
  const { maxWidth = 1920, maxHeight = 1920, quality = 0.82, mimeType = "image/jpeg" } = options;

  if (!file || !file.type?.startsWith("image/")) {
    return file;
  }

  if (file.type === "image/gif") {
    return file;
  }

  if (file.size < 100 * 1024) {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxWidth / bitmap.width, maxHeight / bitmap.height);
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }

    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const outputType = file.type === "image/png" && quality >= 0.95 ? "image/png" : mimeType;

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error("Canvas compression failed"));
        },
        outputType,
        quality,
      );
    });

    if (!blob || blob.size >= file.size * 0.95) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
    const extension = outputType === "image/png" ? "png" : "jpg";

    return new File([blob], `${baseName}.${extension}`, {
      type: outputType,
      lastModified: Date.now(),
    });
  } catch (error) {
    console.warn("Image compression skipped:", error);
    return file;
  }
}
