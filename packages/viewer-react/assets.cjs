const { copyFileSync, mkdirSync, readFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');

// Keep this entry Node-only. WebGL loads the maps individually when needed.
const collar = [
  'metro_vijzelgracht_1k2.hdr',
  'photo_studio_01_1k.hdr',
  'white1.hdr',
  'plasticLogo.png',
  'webbingNormal.webp',
];
const full = [
  ...collar,
  'Stitches_Normal.webp',
  'Stitches_alpha.webp',
  'base1Normal.webp',
  'base2Normal.webp',
  'beltNormal.webp',
  'bottomBasecolor.webp',
  'bottomMetallic.webp',
  'bottomNormal.webp',
];

exports.copyViewerAssets = function copyViewerAssets(publicDir, profile = 'full') {
  if (profile !== 'full' && profile !== 'collar') {
    throw new Error('Unknown viewer asset profile');
  }
  const dir = join(publicDir, 'hygp-viewer');
  mkdirSync(dir, { recursive: true });
  for (const name of profile === 'collar' ? collar : full) {
    const source = join(__dirname, 'assets', name);
    const target = join(dir, name);
    // Avoid triggering a dev server reload when config is evaluated again.
    if (existsSync(target) && readFileSync(target).equals(readFileSync(source))) continue;
    copyFileSync(source, target);
  }
};
