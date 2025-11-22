# Icon Setup Instructions

To complete the build setup, you need to add icon files:

## For macOS (.icns):
1. Create a 1024x1024 PNG image for your app icon
2. Use an online converter or macOS tools to convert it to .icns format
3. Save it as `build/icon.icns`

Quick method using online tools:
- Visit https://cloudconvert.com/png-to-icns
- Upload your 1024x1024 PNG
- Download the .icns file
- Place it in the `build/` directory

## For Windows (.ico):
1. Create a 256x256 PNG image for your app icon
2. Convert it to .ico format (supports multiple sizes: 16, 32, 48, 64, 128, 256)
3. Save it as `build/icon.ico`

Quick method using online tools:
- Visit https://cloudconvert.com/png-to-ico
- Upload your 256x256 PNG
- Download the .ico file
- Place it in the `build/` directory

## Temporary Placeholder
For now, the build will work without icons (it will use Electron's default icon).
To add proper icons later, just drop the files in the build/ directory and rebuild.
