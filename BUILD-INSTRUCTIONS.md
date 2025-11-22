# Build Instructions for Brocan

This guide will help you create distributable builds for both macOS and Windows.

## Prerequisites

1. Node.js and npm installed
2. All dependencies installed: `npm install`

## Building for macOS

### Quick Build (on macOS)
```bash
npm run build:mac
```

This will create a universal DMG file that works on both Intel and Apple Silicon Macs.

The output will be in the `dist/` directory:
- `Brocan-1.0.0-universal.dmg` - Universal installer for macOS

### Build Options
- `npm run build:mac:dmg` - Create DMG installer only
- `npm run build:mac:zip` - Create ZIP archive

## Building for Windows

### On macOS/Linux (Cross-platform build)
```bash
npm run build:win
```

### On Windows
```bash
npm run build:win
```

The output will be in the `dist/` directory:
- `Brocan Setup 1.0.0.exe` - Windows installer

## Building for Both Platforms

```bash
npm run build:all
```

This will create installers for both macOS and Windows.

## Build Output Location

All builds are created in the `dist/` directory at the project root.

## Distributing to Friends

### For macOS users:
1. Share the `.dmg` file from the `dist/` directory
2. They should:
   - Double-click the DMG
   - Drag Brocan to Applications folder
   - Right-click the app and select "Open" (first time only, due to Gatekeeper)

### For Windows users:
1. Share the `.exe` installer from the `dist/` directory
2. They should:
   - Run the installer
   - Follow the installation wizard
   - Choose installation directory
   - Desktop shortcut will be created automatically

## Known Issues and Solutions

### macOS Gatekeeper Warning
If users see "Brocan cannot be opened because it is from an unidentified developer":
1. Right-click (or Control+click) the app
2. Select "Open"
3. Click "Open" in the dialog

### Windows SmartScreen Warning
If users see "Windows protected your PC":
1. Click "More info"
2. Click "Run anyway"

To avoid these warnings in production, you would need to:
- macOS: Sign the app with an Apple Developer certificate
- Windows: Sign the app with a code signing certificate

## Adding Custom Icons (Optional)

Currently, the app uses Electron's default icon. To add custom icons:

1. Create a 1024x1024 PNG for your app icon
2. For macOS: Convert to .icns and place in `build/icon.icns`
3. For Windows: Convert to .ico and place in `build/icon.ico`
4. Rebuild the app

See `build/icon-setup.md` for detailed icon creation instructions.

## Troubleshooting

### Build fails with ENOENT error
- Make sure all dependencies are installed: `npm install`
- Delete `node_modules` and `dist` folders, then run `npm install` again

### Permission errors on macOS
- You may need to run: `chmod +x node_modules/.bin/electron-builder`

### Out of memory during build
- Increase Node.js memory: `export NODE_OPTIONS=--max-old-space-size=4096`

## Platform-Specific Notes

### macOS
- Universal build supports both Intel and Apple Silicon
- First launch may be slower due to system verification
- Users need macOS 10.13 or later

### Windows
- Requires Windows 7 or later
- 64-bit version only
- Users may need to install Visual C++ Redistributable (usually already present)

## Version Updates

To update the version number before building:
1. Edit `package.json`
2. Change the `version` field
3. Rebuild

## Support

For build issues, check:
1. Electron Builder documentation: https://www.electron.build/
2. Node.js version compatibility
3. System permissions for signing and packaging
