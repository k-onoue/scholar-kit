#!/usr/bin/env node
import {
    copyFileSync,
    existsSync,
    mkdirSync,
    readdirSync,
    renameSync,
    statSync,
    unlinkSync,
} from "node:fs";
import path from "node:path";
import process from "node:process";
import sharp from "sharp";

const DEFAULT_OUTPUT_DIR = path.resolve(process.cwd(), "WebsiteCMS/Photos");
const SUPPORTED_EXTENSIONS = new Set([
    ".avif",
    ".heic",
    ".heif",
    ".jpeg",
    ".jpg",
    ".png",
    ".tif",
    ".tiff",
    ".webp",
]);

function printUsage() {
    console.log(`Usage:
  npm run images:add -- ~/Pictures/photo.jpg
  npm run images:add -- ~/Pictures/trip photo-2.png

Options:
  --quality N       WebP quality from 1 to 100 (default: 82)
  --max-size N      Maximum width and height in pixels (default: 1920)
  --force           Overwrite an existing WebP with the same name
  --output DIR      Override the destination directory
  --archive DIR     Move source images here after successful conversion
  --allow-empty     Exit successfully when no images are found
  -h, --help        Show this help
`);
}

function readOptionValue(args, index, inlineValue, name) {
    const value = inlineValue ?? args[index + 1];
    if (!value || value.startsWith("--")) {
        throw new Error(`Missing value for --${name}`);
    }
    return value;
}

function parseArgs(args) {
    const options = {
        force: false,
        allowEmpty: false,
        archiveDir: undefined,
        maxSize: 1920,
        outputDir: DEFAULT_OUTPUT_DIR,
        quality: 82,
        inputs: [],
    };

    for (let index = 0; index < args.length; index += 1) {
        const arg = args[index];

        if (arg === "--help" || arg === "-h") {
            options.help = true;
            continue;
        }

        if (arg === "--force") {
            options.force = true;
            continue;
        }

        if (arg === "--allow-empty") {
            options.allowEmpty = true;
            continue;
        }

        if (!arg.startsWith("--")) {
            options.inputs.push(arg);
            continue;
        }

        const [name, inlineValue] = arg.slice(2).split("=", 2);
        const value = readOptionValue(args, index, inlineValue, name);
        if (inlineValue === undefined) index += 1;

        if (name === "quality") {
            options.quality = Number(value);
        } else if (name === "max-size") {
            options.maxSize = Number(value);
        } else if (name === "output") {
            options.outputDir = path.resolve(value);
        } else if (name === "archive") {
            options.archiveDir = path.resolve(value);
        } else {
            throw new Error(`Unknown option: --${name}`);
        }
    }

    if (!Number.isInteger(options.quality) || options.quality < 1 || options.quality > 100) {
        throw new Error("--quality must be an integer from 1 to 100");
    }
    if (!Number.isInteger(options.maxSize) || options.maxSize < 1) {
        throw new Error("--max-size must be a positive integer");
    }

    return options;
}

function isSupportedImage(filePath) {
    return SUPPORTED_EXTENSIONS.has(path.extname(filePath).toLowerCase());
}

function collectImages(inputPath, outputDir) {
    const resolvedPath = path.resolve(inputPath);

    if (!existsSync(resolvedPath)) {
        throw new Error(`Input does not exist: ${inputPath}`);
    }

    const stats = statSync(resolvedPath);
    if (stats.isFile()) {
        if (!isSupportedImage(resolvedPath)) {
            throw new Error(`Unsupported image format: ${inputPath}`);
        }
        return [resolvedPath];
    }

    if (!stats.isDirectory()) {
        return [];
    }

    const images = [];
    for (const entry of readdirSync(resolvedPath, { withFileTypes: true })) {
        if (entry.name.startsWith(".")) continue;

        const entryPath = path.join(resolvedPath, entry.name);
        if (path.resolve(entryPath) === outputDir) continue;

        if (entry.isDirectory()) {
            images.push(...collectImages(entryPath, outputDir));
        } else if (entry.isFile() && isSupportedImage(entryPath)) {
            images.push(entryPath);
        }
    }
    return images;
}

function destinationFor(inputPath, outputDir, force) {
    const baseName = `${path.parse(inputPath).name}.webp`;
    let destination = path.join(outputDir, baseName);

    if (force || !existsSync(destination)) {
        return destination;
    }

    let counter = 2;
    while (existsSync(destination)) {
        destination = path.join(outputDir, `${path.parse(inputPath).name}-${counter}.webp`);
        counter += 1;
    }
    return destination;
}

function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function uniqueArchivePath(archiveDir, inputPath) {
    const parsed = path.parse(inputPath);
    let destination = path.join(archiveDir, parsed.base);
    let counter = 2;

    while (existsSync(destination)) {
        destination = path.join(
            archiveDir,
            `${parsed.name}-${counter}${parsed.ext}`,
        );
        counter += 1;
    }
    return destination;
}

function archiveSource(inputPath, archiveDir) {
    mkdirSync(archiveDir, { recursive: true });
    const destination = uniqueArchivePath(archiveDir, inputPath);

    try {
        renameSync(inputPath, destination);
    } catch (error) {
        if (!(error instanceof Error) || error.code !== "EXDEV") throw error;
        copyFileSync(inputPath, destination);
        unlinkSync(inputPath);
    }

    console.log(
        `Archived ${path.basename(inputPath)} -> ${path.relative(process.cwd(), destination)}`,
    );
}

async function convertImage(inputPath, destination, options) {
    if (path.resolve(inputPath) === path.resolve(destination)) {
        throw new Error(`Source is already the destination: ${inputPath}`);
    }

    await sharp(inputPath, { failOn: "error" })
        .rotate()
        .resize({
            width: options.maxSize,
            height: options.maxSize,
            fit: "inside",
            withoutEnlargement: true,
        })
        .webp({ quality: options.quality, effort: 4 })
        .toFile(destination);

    const inputSize = statSync(inputPath).size;
    const outputSize = statSync(destination).size;
    console.log(
        `${path.basename(inputPath)} -> ${path.relative(process.cwd(), destination)} ` +
            `(${formatBytes(inputSize)} -> ${formatBytes(outputSize)})`,
    );
}

try {
    const options = parseArgs(process.argv.slice(2));

    if (options.help) {
        printUsage();
        process.exit(0);
    }
    if (options.inputs.length === 0) {
        printUsage();
        throw new Error("Provide at least one image or directory");
    }

    const inputImages = [
        ...new Set(
            options.inputs.flatMap((input) =>
                collectImages(input, options.outputDir),
            ),
        ),
    ].sort();

    if (inputImages.length === 0 && options.allowEmpty) {
        console.log("No new carousel images to process.");
        process.exit(0);
    }
    if (inputImages.length === 0) {
        throw new Error("No supported images found");
    }

    mkdirSync(options.outputDir, { recursive: true });
    for (const inputPath of inputImages) {
        const destination = destinationFor(
            inputPath,
            options.outputDir,
            options.force,
        );
        await convertImage(inputPath, destination, options);
        if (options.archiveDir) {
            archiveSource(inputPath, options.archiveDir);
        }
    }

    console.log(`Added ${inputImages.length} carousel image(s).`);
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
}
