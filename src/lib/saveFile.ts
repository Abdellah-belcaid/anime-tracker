import { Capacitor } from "@capacitor/core";

/**
 * Saves a text file for the user.
 * In the browser it downloads; in the Android app (where downloads don't work in the WebView)
 * it writes to the app cache and opens the share sheet, so it can go to Files, Drive, email…
 */
export async function saveTextFile(filename: string, text: string, mime = "application/json") {
  if (Capacitor.isNativePlatform()) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([
      import("@capacitor/filesystem"),
      import("@capacitor/share"),
    ]);
    const { uri } = await Filesystem.writeFile({
      path: filename,
      data: text,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({ title: filename, url: uri, dialogTitle: "Save your Kiroku backup" });
    return "shared" as const;
  }

  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  return "downloaded" as const;
}

/** Renders a DOM node to PNG and saves/shares it (keepsake cards, tier lists). */
export async function saveNodeAsImage(node: HTMLElement, filename: string) {
  const { toPng } = await import("html-to-image");
  const background = getComputedStyle(document.body).backgroundColor;
  // skipFonts: embedding the Japanese web fonts would add ~20 MB; the device's own CJK serif is used instead.
  const dataUrl = await toPng(node, { pixelRatio: 2, backgroundColor: background, skipFonts: true });

  if (Capacitor.isNativePlatform()) {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([
      import("@capacitor/filesystem"),
      import("@capacitor/share"),
    ]);
    const { uri } = await Filesystem.writeFile({
      path: filename,
      data: dataUrl.split(",")[1],
      directory: Directory.Cache,
    });
    await Share.share({ title: filename, url: uri });
    return;
  }

  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

/**
 * URL for an image that will be drawn into an exported PNG.
 * The browser may already hold the same poster in cache from a normal <img> (fetched without CORS headers);
 * a distinct URL forces a fresh CORS request so the export canvas isn't "tainted".
 */
export const exportableSrc = (url: string) => `${url}${url.includes("?") ? "&" : "?"}export`;
