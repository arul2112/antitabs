# AntiTabs

A canvas-based window manager browser application built with Electron. Run multiple Chromium browser instances inside floating windows on a single canvas desktop.

## Features

- **Canvas Desktop**: Single Electron window containing a canvas where multiple browser windows float
- **Real Chromium Instances**: Each window contains actual Chromium webview that can browse real websites
- **Canvas Zoom & Pan**:
  - Zoom in/out with mouse wheel (Ctrl + scroll) or buttons
  - Pan the canvas by clicking and dragging on empty space
  - Zoom controls UI in top-right corner
  - Keyboard shortcuts for zoom (Ctrl/Cmd + +/-)
  - Reset zoom to 100% (Ctrl/Cmd + 0)
- **Window Management**:
  - Drag windows by title bar
  - Resize windows with 8-point handles (corners and edges)
  - Minimize, maximize, and close windows
  - Window snapping (left half, right half, maximize)
  - Z-index management (click to bring to front)
- **Tab System**:
  - Multiple tabs per window
  - Create new tabs with + button
  - Close tabs individually
  - Active tab highlighting
  - Tab titles and favicons update automatically
- **Navigation**:
  - Back, forward, refresh buttons
  - URL bar with search support
  - Security indicators (https/http)
- **Dock**:
  - Fixed position at bottom
  - New window button
  - Window arrangement (cascade, tile)
  - Window thumbnails showing active/minimized state
- **Keyboard Shortcuts**:
  - `Ctrl/Cmd + N`: New window
  - `Ctrl/Cmd + T`: New tab in current window
  - `Ctrl/Cmd + W`: Close current tab
  - `Ctrl/Cmd + Shift + W`: Close current window
  - `Ctrl/Cmd + Tab`: Switch tabs
  - `Ctrl/Cmd + L`: Focus URL bar
  - `Ctrl/Cmd + Plus`: Zoom in
  - `Ctrl/Cmd + Minus`: Zoom out
  - `Ctrl/Cmd + 0`: Reset zoom to 100%
  - `F11`: Fullscreen current window
- **Context Menu**: Right-click on desktop for options

## Installation

```bash
# Install dependencies
npm install

# Run the application
npm start

# Run in development mode with logging
npm run dev
```

## Usage

1. Launch the application
2. A default browser window will open on the canvas
3. Click the + button in the tab bar to create new tabs
4. Click the New Window button in the dock to create additional windows
5. Drag windows by their title bar to move them
6. Drag window edges or corners to resize
7. Drag windows to screen edges to snap them
8. Use Ctrl + mouse wheel or zoom buttons to zoom in/out of the canvas
9. Click and drag on empty desktop space to pan around the canvas
10. Create multiple windows and zoom out to see them all at once

## Architecture

- **main.js**: Electron main process
- **preload.js**: Security preload script
- **renderer/index.html**: Main canvas desktop UI
- **renderer/windowManager.js**: Core window management logic
- **renderer/tabManager.js**: Tab management system
- **renderer/components/window.js**: Browser window component
- **renderer/components/tab.js**: Tab component with webview
- **renderer/components/dock.js**: Dock component
- **renderer/styles.css**: All styling with dark theme

## Technical Details

- Built with Electron 28+
- Uses Electron's `<webview>` tag for embedded Chromium instances
- Each webview runs in isolated partition for security
- Proper CSP (Content Security Policy) implementation
- Context isolation enabled
- Sandbox mode for webviews

## Browser Features

Each window's webview supports:
- Full web browsing capabilities
- JavaScript execution
- Cookies and local storage (persisted per partition)
- Pop-up handling
- New window requests
- Page navigation events
- Favicon and title updates

## Future Enhancements

- Drag tabs between windows
- Window previews on dock hover
- Session persistence (restore windows on restart)
- Bookmarks system
- History tracking
- Download manager
- Find in page (Ctrl+F)
- DevTools toggle per window
- Custom search engines
- Extensions support

## License

MIT
