# Distribution Guide - Share Brocan with Friends

## Quick Start

Your builds are ready in the `dist/` folder:
- **macOS**: `Brocan-1.0.0-universal.dmg` (165 MB) - Works on all Macs (Intel & Apple Silicon)
- **Windows**: Will be `Brocan Setup 1.0.0.exe` (after running Windows build)

## How to Share

### Option 1: Direct File Sharing
- Upload to Google Drive, Dropbox, or WeTransfer
- Share the download link with your friends

### Option 2: Cloud Storage
- Store in iCloud, OneDrive, or similar
- Share access with specific people

### Option 3: GitHub Releases (Recommended for wider distribution)
1. Create a GitHub repository for your app
2. Go to Releases → Create new release
3. Upload both DMG and EXE files
4. Share the release page link

## Installation Instructions for Users

### macOS Users (Intel & Apple Silicon)

1. **Download** the `Brocan-1.0.0-universal.dmg` file

2. **Open** the DMG by double-clicking it

3. **Install** by dragging Brocan to the Applications folder

4. **First Launch**:
   - Go to Applications folder
   - Right-click (or Control+click) on Brocan
   - Select "Open" from the menu
   - Click "Open" in the warning dialog
   - The app will now launch

5. **Subsequent Launches**:
   - Just double-click the app normally
   - No more warnings will appear

**Why the warning?**
The app isn't signed with an Apple Developer certificate (costs $99/year). The right-click method is completely safe and bypasses this requirement.

### Windows Users

1. **Download** the `Brocan Setup 1.0.0.exe` file

2. **Run** the installer by double-clicking it

3. **If Windows SmartScreen appears**:
   - Click "More info"
   - Click "Run anyway"

4. **Follow** the installation wizard:
   - Choose installation directory
   - Select if you want desktop shortcut
   - Click Install

5. **Launch** the app from:
   - Desktop shortcut
   - Start Menu
   - Installation directory

**Why the warning?**
The app isn't signed with a Windows code signing certificate. The "Run anyway" option is safe when you trust the source.

## System Requirements

### macOS
- **OS Version**: macOS 10.13 (High Sierra) or later
- **Architecture**: Universal (Intel & Apple Silicon)
- **Disk Space**: ~500 MB
- **RAM**: 4 GB minimum, 8 GB recommended

### Windows
- **OS Version**: Windows 7 or later
- **Architecture**: 64-bit only
- **Disk Space**: ~500 MB
- **RAM**: 4 GB minimum, 8 GB recommended

## Features Your Friends Should Know

- **Canvas-based window manager**: Drag and arrange browser windows freely
- **Multiple browser instances**: Open multiple web pages as floating windows
- **Fullscreen mode**: Works in fullscreen by default
- **Keyboard shortcuts**:
  - Cmd+Option+Scroll (Mac) or Ctrl+Alt+Scroll (Windows) to zoom canvas

## Troubleshooting Common Issues

### macOS

**"Brocan is damaged and can't be opened"**
- This happens if the app was modified during download
- Solution: Re-download the DMG file
- Or run in Terminal: `xattr -cr /Applications/Brocan.app`

**App won't open at all**
- Make sure you're on macOS 10.13 or later
- Check System Preferences → Security & Privacy for any blocks

**App crashes on launch**
- Check Console app for error logs
- Try restarting your Mac
- Re-install the app

### Windows

**"Windows protected your PC" keeps appearing**
- Click "More info" → "Run anyway"
- This is normal for unsigned apps

**Installation fails**
- Run installer as Administrator (right-click → "Run as administrator")
- Disable antivirus temporarily during installation
- Check if you have enough disk space

**App won't start**
- Install Visual C++ Redistributable: https://aka.ms/vs/17/release/vc_redist.x64.exe
- Check Windows Event Viewer for errors
- Try running as Administrator

## Privacy & Security

- **No data collection**: The app doesn't collect or send any user data
- **Local only**: Everything runs on your computer
- **No internet required**: Except for browsing websites, of course
- **Open source**: Code can be reviewed (provide your repo link)

## Support

If your friends encounter issues:
1. Check the troubleshooting section above
2. Verify system requirements
3. Try re-installing the app
4. Contact you for support

## Building Windows Version

If you haven't built the Windows version yet, run:
```bash
npm run build:win
```

This will create `dist/Brocan Setup 1.0.0.exe`

## Future Updates

When you release updates:
1. Bump version in `package.json`
2. Rebuild for both platforms
3. Share new installers with users
4. Users need to download and re-install

## File Verification

Users can verify file integrity by checking:

### macOS DMG
- File size: ~165 MB
- Format: Apple Disk Image (.dmg)

### Windows Installer
- File size: ~150-170 MB (varies)
- Format: NSIS Installer (.exe)

## Legal Notes

Remember to:
- Include your license terms
- Add copyright notices
- Specify what users can/cannot do with the app
- Update the LICENSE file in your repository

## Questions to Consider

Before distributing:
- [ ] Have you tested the installer on a clean system?
- [ ] Have you written clear usage instructions?
- [ ] Do you have a way to support users who have issues?
- [ ] Have you decided on update distribution strategy?
- [ ] Do you want to collect feedback?

## Recommended Distribution Message

Here's a sample message to send with the download link:

---

Hey! I've built a browser window manager app called Brocan. It lets you create and arrange multiple browser windows on a canvas.

**Download:**
- Mac: [Link to DMG]
- Windows: [Link to EXE]

**Installation:**
See the attached DISTRIBUTION-GUIDE.md for step-by-step instructions.

**First launch on Mac:** You'll need to right-click → Open (one time only)
**First launch on Windows:** Click "More info" → "Run anyway" if prompted

Let me know if you have any issues!

---

Happy sharing!
