/** Long edge in pixels: enough to read a page, small enough for a phone connection. */
const MAX_EDGE = 1600;
const MAX_BYTES = 2_000_000; // the server's limit

/**
 * Shrinks a picked photo and saves it again as a JPEG data URL. Redrawing it
 * also drops hidden details such as the GPS location. Runs in the browser.
 */
export async function preparePhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, MAX_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no canvas");
    // JPEG has no transparency; without this, clear areas turn black.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.85, 0.6, 0.4]) {
      const data = canvas.toDataURL("image/jpeg", quality);
      if (data.startsWith("data:image/jpeg") && data.length * 0.75 <= MAX_BYTES) return data;
    }
    throw new Error("too big");
  } catch {
    throw new Error("This file couldn't be opened as a photo. Try a JPG or PNG, or take a screenshot of it.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
