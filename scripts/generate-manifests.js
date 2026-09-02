// Regenerates sports/<sport>/manifest.json from the actual image files present.
// Run locally with `node scripts/generate-manifests.js` after adding/removing images,
// or let the GitHub Actions deploy workflow run it automatically on every push.
const fs = require('fs');
const path = require('path');

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);
const sportsDir = path.join(__dirname, '..', 'sports');

if (!fs.existsSync(sportsDir)) {
    console.log('No sports/ directory found, nothing to do.');
    process.exit(0);
}

const sportFolders = fs.readdirSync(sportsDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name);

for (const sport of sportFolders) {
    const sportPath = path.join(sportsDir, sport);
    const files = fs.readdirSync(sportPath)
        .filter(name => IMAGE_EXTENSIONS.has(path.extname(name).toLowerCase()))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    const manifestPath = path.join(sportPath, 'manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(files, null, 2) + '\n');
    console.log(`sports/${sport}/manifest.json -> ${files.length} image(s)`);
}
