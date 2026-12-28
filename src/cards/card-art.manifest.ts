// lightest first: a PNG original has a WebP copy beside it, a JPEG is served as delivered
const PAINTING_FORMATS = ["webp", "jpg", "png"];

export function artManifest(files: readonly string[]) {
  const existing = new Set(files);
  const url = (file: string) => (existing.has(file) ? `/art/${file}` : undefined);

  return {
    painting: (assetId: string) =>
      PAINTING_FORMATS.map((format) => url(`${assetId}.${format}`)).find(Boolean),
    cutout: (assetId: string) => url(`${assetId}.overlay.webp`),
  };
}

export const art = artManifest(__ART_FILES__);
