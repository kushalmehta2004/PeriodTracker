import sharp from "sharp";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

const svg192 = readFileSync(join(root, "public/icons/icon-192.svg"));
const svg512 = readFileSync(join(root, "public/icons/icon-512.svg"));

await sharp(svg192).png().toFile(join(root, "public/icons/icon-192.png"));
await sharp(svg512).png().toFile(join(root, "public/icons/icon-512.png"));

console.log("Icons generated.");
