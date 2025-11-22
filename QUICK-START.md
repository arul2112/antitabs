# Quick Start - Building and Sharing Brocan

## Build Your Installers

### For macOS (Already done!)
```bash
npm run build:mac
```
✅ **Output**: `dist/Brocan-1.0.0-universal.dmg` (165 MB)

### For Windows
```bash
npm run build:win
```
📦 **Output**: `dist/Brocan Setup 1.0.0.exe`

### For Both Platforms
```bash
npm run build:all
```

## Share with Friends

1. **Find your installers** in the `dist/` folder

2. **Upload to cloud storage**:
   - Google Drive
   - Dropbox
   - WeTransfer
   - OneDrive

3. **Share the download link** with installation instructions

## Installation for Your Friends

### macOS
1. Download the `.dmg` file
2. Open it and drag Brocan to Applications
3. Right-click the app → Open (first time only)

### Windows
1. Download the `.exe` file
2. Run it (click "More info" → "Run anyway" if prompted)
3. Follow the installer wizard

## What Was Changed

### 1. Enhanced Error Handling
- Added try-catch blocks throughout main.js:190-199
- Proper error logging for debugging
- Graceful failure handling for all window operations
- Protection against crashes from undefined/destroyed windows

### 2. Cross-Platform Compatibility
- Screen size detection for different displays
- Platform-specific keyboard shortcuts (Cmd on Mac, Ctrl on Windows)
- Proper fullscreen handling for both platforms

### 3. Build Configuration
- macOS: Universal build (Intel + Apple Silicon) in package.json:30-44
- Windows: NSIS installer with user-friendly options in package.json:63-79
- Proper entitlements for macOS security in build/entitlements.mac.plist
- Clean build output to dist/ folder

### 4. User Experience Improvements
- Smooth window startup (no flash)
- Desktop shortcuts on Windows
- DMG with drag-to-Applications on macOS
- User can choose installation directory

## Files Created/Modified

### Modified
- `package.json` - Added Windows build config and scripts
- `main.js` - Added comprehensive error handling and cross-platform fixes

### Created
- `build/entitlements.mac.plist` - macOS security permissions
- `build/icon-setup.md` - Instructions for adding custom icons
- `BUILD-INSTRUCTIONS.md` - Detailed build guide
- `DISTRIBUTION-GUIDE.md` - Complete distribution guide for friends
- `QUICK-START.md` - This file

## Next Steps

1. **Build Windows version** (if on macOS, it can cross-compile):
   ```bash
   npm run build:win
   ```

2. **Test installers**:
   - Install on your Mac to verify it works
   - Ask a friend with Windows to test the Windows installer

3. **Optional: Add custom icon**:
   - Create app icon (1024x1024 PNG)
   - Convert to .icns (Mac) and .ico (Windows)
   - Place in `build/` folder
   - Rebuild

4. **Share**:
   - Upload installers to cloud storage
   - Send DISTRIBUTION-GUIDE.md to friends
   - Provide download links

## Troubleshooting

### Build fails
```bash
rm -rf node_modules dist
npm install
npm run build:mac  # or build:win
```

### Permission errors
```bash
chmod +x node_modules/.bin/electron-builder
```

### Out of memory
```bash
export NODE_OPTIONS=--max-old-space-size=4096
npm run build:all
```

## Ready to Distribute!

Your macOS build is already complete and ready to share:
- File: `dist/Brocan-1.0.0-universal.dmg`
- Size: 165 MB
- Compatible: All Macs (Intel & Apple Silicon)

Just build the Windows version and you're all set!

---

For detailed information, see:
- **BUILD-INSTRUCTIONS.md** - How to build
- **DISTRIBUTION-GUIDE.md** - How to share with friends
