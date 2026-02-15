#!/usr/bin/env node

/**
 * ShudhVaani - Icon Generator Script
 *
 * This script generates PNG icons from the SVG source.
 * Requires: sharp package (npm install sharp --save-dev)
 *
 * Usage: node scripts/generate-icons.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Icon sizes needed for Chrome extension
const ICON_SIZES = [16, 32, 48, 128];

// Paths
const SVG_PATH = path.join(__dirname, '../public/icons/icon.svg');
const OUTPUT_DIR = path.join(__dirname, '../public/icons');

async function generateIcons() {
  // Check if sharp is available
  let sharp;
  try {
    sharp = (await import('sharp')).default;
  } catch (e) {
    console.log('Sharp not installed. Creating placeholder icons...');
    createPlaceholderIcons();
    return;
  }

  // Read SVG
  const svgBuffer = fs.readFileSync(SVG_PATH);

  // Generate each size
  for (const size of ICON_SIZES) {
    const outputPath = path.join(OUTPUT_DIR, `icon-${size}.png`);

    await sharp(svgBuffer)
      .resize(size, size)
      .png()
      .toFile(outputPath);

    console.log(`Generated: icon-${size}.png`);
  }

  console.log('Icon generation complete!');
}

function createPlaceholderIcons() {
  // Create minimal 1x1 transparent PNG as placeholder
  // This is a valid PNG file header with a single transparent pixel
  const minimalPng = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, // PNG signature
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, // IHDR chunk
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
    0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41, // IDAT chunk
    0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
    0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00,
    0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, // IEND chunk
    0x42, 0x60, 0x82
  ]);

  for (const size of ICON_SIZES) {
    const outputPath = path.join(OUTPUT_DIR, `icon-${size}.png`);
    fs.writeFileSync(outputPath, minimalPng);
    console.log(`Created placeholder: icon-${size}.png (replace with proper icon)`);
  }

  console.log('\nPlaceholder icons created.');
  console.log('To generate proper icons, install sharp: npm install sharp --save-dev');
  console.log('Then run: node scripts/generate-icons.js');
}

// Run
generateIcons().catch(console.error);
