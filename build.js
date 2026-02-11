#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🚀 Building OASIS Portal...\n');

// Create dist directory
const distDir = path.join(__dirname, 'dist');
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
  console.log('✅ Created dist directory');
}

// Files and directories to copy
const filesToCopy = [
  'portal.html',
  'content-verification.html',
  'index.html',
  'styles.css',
  'content-verification.css',
  'favicon.png',
  'oasis-logo.png',
  'neo4j.webp'
];

const dirsToCopy = [
  'api',
  'logos'
];

const jsFilesToCopy = [
  'script.js',
  'avatar-dashboard.js',
  'bridge.js',
  'data-management.js',
  'nft-mint-studio.js',
  'oracle.js',
  'telegram-gamification.js',
  'wallet.js',
  'star-dashboard.js',
  'quest-builder.js',
  'quest-interface.js',
  'mission-interface.js',
  'geonft-interface.js',
  'developer-tools.js',
  'reform-dashboard.js',
  'content-verification.js',
  'ai-nft-assistant.js',
  'star-api-config.js',
  'validate.js'
];

// Copy individual files
console.log('\n📄 Copying files...');
filesToCopy.forEach(file => {
  const src = path.join(__dirname, file);
  const dest = path.join(distDir, file);
  
  if (fs.existsSync(src)) {
    // Create subdirectories if needed
    const destDir = path.dirname(dest);
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }
    
    fs.copyFileSync(src, dest);
    console.log(`✅ Copied ${file}`);
  } else {
    console.log(`⚠️  Warning: ${file} not found, skipping`);
  }
});

// Copy JavaScript files
console.log('\n📜 Copying JavaScript files...');
jsFilesToCopy.forEach(file => {
  const src = path.join(__dirname, file);
  const dest = path.join(distDir, file);
  
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`✅ Copied ${file}`);
  } else {
    console.log(`⚠️  Warning: ${file} not found, skipping`);
  }
});

// Copy directories recursively
console.log('\n📁 Copying directories...');
dirsToCopy.forEach(dir => {
  const src = path.join(__dirname, dir);
  const dest = path.join(distDir, dir);
  
  if (fs.existsSync(src) && fs.statSync(src).isDirectory()) {
    copyDirectory(src, dest);
    console.log(`✅ Copied ${dir}/ directory`);
  } else {
    console.log(`⚠️  Warning: ${dir}/ not found, skipping`);
  }
});

// Helper function to copy directory recursively
function copyDirectory(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  
  const entries = fs.readdirSync(src, { withFileTypes: true });
  
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    
    if (entry.isDirectory()) {
      copyDirectory(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// Create a simple index.html that redirects to portal.html
const indexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="refresh" content="0; url=portal.html">
    <title>OASIS Portal</title>
    <script>window.location.href = 'portal.html';</script>
</head>
<body>
    <p>Redirecting to <a href="portal.html">portal.html</a>...</p>
</body>
</html>`;

fs.writeFileSync(path.join(distDir, 'index.html'), indexHtml);
console.log('✅ Created index.html redirect');

// Create README for dist
const readme = `# OASIS Portal - Build Output

This directory contains the built portal files.

## Files
- \`portal.html\` - Main portal page
- \`content-verification.html\` - Content verification page
- \`index.html\` - Redirect to portal.html
- All JavaScript modules
- All CSS files
- All assets and images

## Deployment

### Static Hosting
You can deploy this directory to any static hosting service:
- **Vercel**: \`vercel --prod\`
- **Netlify**: \`netlify deploy --prod\`
- **GitHub Pages**: Push to gh-pages branch
- **AWS S3 + CloudFront**: Upload to S3 bucket

### Local Testing
\`\`\`bash
cd dist
python3 -m http.server 8080
\`\`\`

Then visit: http://localhost:8080/portal.html

## Features Included

✅ Portal Dashboard
✅ Content Verification Platform
✅ Avatar Management
✅ Wallet Management
✅ NFT Mint Studio
✅ Cross-Chain Bridge
✅ Data Management
✅ Oracle Service
✅ Telegram Gamification
✅ Developer Tools
✅ STAR Dashboard
✅ Quest & Mission System
✅ GeoNFT Interface
`;

fs.writeFileSync(path.join(distDir, 'README.md'), readme);
console.log('✅ Created README.md');

// Create .gitignore for dist
const gitignore = `# Build output
dist/
node_modules/
*.log
.DS_Store
`;

if (!fs.existsSync(path.join(__dirname, '.gitignore'))) {
  fs.writeFileSync(path.join(__dirname, '.gitignore'), gitignore);
  console.log('✅ Created .gitignore');
}

console.log('\n✅ Build completed successfully!');
console.log('📁 Build output is in the \'dist\' directory');
console.log('\n📋 Next steps:');
console.log('   - Test locally: cd dist && python3 -m http.server 8080');
console.log('   - Deploy to Vercel: vercel --prod');
console.log('   - Deploy to Netlify: netlify deploy --prod');
console.log('\n🎉 Portal is ready to deploy!');
