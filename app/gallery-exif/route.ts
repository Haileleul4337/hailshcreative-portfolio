import { readFile } from "node:fs/promises";
import path from "node:path";
import exifr from "exifr";
import { photos, type PhotoExif } from "../gallery-photos";

export const dynamic = "force-static";

function exifBlock(file: Buffer) {
  if (file.toString("ascii", 0, 4) !== "RIFF" || file.toString("ascii", 8, 12) !== "WEBP") return file;
  for (let offset = 12; offset + 8 <= file.length;) {
    const size = file.readUInt32LE(offset + 4);
    const start = offset + 8;
    if (start + size > file.length) break;
    if (file.toString("ascii", offset, offset + 4) === "EXIF") {
      const prefix = file.toString("ascii", start, start + 6) === "Exif\0\0" ? 6 : 0;
      return file.subarray(start + prefix, start + size);
    }
    offset = start + size + (size % 2);
  }
}

async function metadata(fileName: string): Promise<PhotoExif> {
  const bytes = exifBlock(await readFile(path.join(process.cwd(), "public", "portfolio", fileName)));
  if (!bytes) return {};
  const tags = await exifr.parse(bytes, {
    gps: false, pick: ["Make", "Model", "LensModel", "FocalLength", "FNumber", "ExposureTime", "ISO"],
  });
  if (!tags) return {};
  const model = tags.Model?.trim();
  const make = tags.Make?.trim();
  const camera = model && make && !model.toLowerCase().startsWith(make.toLowerCase()) ? make + " " + model : model;
  const settings = [
    tags.FocalLength && tags.FocalLength + " mm",
    tags.FNumber && "f/" + tags.FNumber,
    tags.ExposureTime && (tags.ExposureTime < 1 ? "1/" + Math.round(1 / tags.ExposureTime) : tags.ExposureTime) + " s",
    tags.ISO && "ISO " + tags.ISO,
  ].filter(Boolean);
  return { camera, lens: tags.LensModel?.trim(), exposure: settings.join(" · ") || undefined };
}

export async function GET() {
  const entries = await Promise.all(photos.map(async photo => [photo.file, await metadata(photo.file)]));
  return Response.json(Object.fromEntries(entries));
}
