class WindowManager {
    constructor() {
        this.windows = [];
        this.nextWindowId = 0;
        this.activeWindow = null;
        this.dragState = null;
        this.resizeState = null;
        this.panState = null;
        this.snapPreview = document.getElementById('snap-preview');
        this.desktop = document.getElementById('desktop');
        this.canvasWrapper = document.getElementById('canvas-wrapper');
        this.dock = new Dock(this);

        // Zoom and Pan state
        this.zoom = 1.0;
        this.panX = 0;
        this.panY = 0;
        this.minZoom = 0.1;
        this.maxZoom = 2.0;

        // Selection mode state
        this.selectionMode = false;
        this.selectedWindows = [];
        this.selectionState = null;
        this.selectionBox = document.getElementById('selection-box');

        // Undo/Redo history
        this.history = [];
        this.historyIndex = -1;
        this.maxHistorySize = 35;

        // Space key state for canvas zoom
        this.spaceKeyPressed = false;

        // Window cursor mode state (true = canvas interactions only, false = normal webview interactions)
        this.windowCursorMode = false;

        this.attachGlobalEventListeners();
        this.attachZoomControls();
        this.setupRightToolbar();
        this.setupGlobalCanvasZoom();

        // Initialize project manager
        this.projectManager = new ProjectManager();

        // Don't create initial window - let project manager handle it
    }

    setupGlobalCanvasZoom() {
        // Track modifier keys globally
        this.cmdOptionPressed = false;

        // Track Cmd+Option (Mac) or Ctrl+Alt (Windows/Linux)
        window.addEventListener('keydown', (e) => {
            const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
            if (isMac) {
                if (e.metaKey && e.altKey) {
                    this.cmdOptionPressed = true;
                }
            } else {
                if (e.ctrlKey && e.altKey) {
                    this.cmdOptionPressed = true;
                }
            }
        });

        window.addEventListener('keyup', (e) => {
            const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
            if (isMac) {
                // If either Cmd or Option is released, stop zoom mode
                if (e.key === 'Meta' || e.key === 'Alt') {
                    this.cmdOptionPressed = false;
                }
            } else {
                // If either Ctrl or Alt is released, stop zoom mode
                if (e.key === 'Control' || e.key === 'Alt') {
                    this.cmdOptionPressed = false;
                }
            }
        });

        // Add wheel listener to the entire window
        window.addEventListener('wheel', (e) => {
            if (this.cmdOptionPressed) {
                e.preventDefault();
                e.stopPropagation();
                this.handleCanvasZoom(e);
            }
        }, { passive: false, capture: true });
    }

    handleCanvasZoom(e) {
        // Get mouse position
        const mouseX = e.clientX;
        const mouseY = e.clientY;

        // Calculate zoom
        const zoomSpeed = 0.005;
        const delta = -e.deltaY * zoomSpeed;
        const newZoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.zoom + delta));

        if (newZoom !== this.zoom) {
            // Get mouse position in canvas space before zoom
            const mouseXInCanvas = (mouseX - this.panX) / this.zoom;
            const mouseYInCanvas = (mouseY - this.panY) / this.zoom;

            // Update zoom
            this.zoom = newZoom;

            // Adjust pan to keep mouse position fixed
            this.panX = mouseX - mouseXInCanvas * this.zoom;
            this.panY = mouseY - mouseYInCanvas * this.zoom;

            // Update canvas transform
            this.updateCanvasTransform();
        }
    }

    createWindow(x = null, y = null, width = 1400, height = 900, skipHistory = false) {
        // Default position with cascade
        if (x === null || y === null) {
            const offset = this.windows.length * 40;
            x = 100 + offset;
            y = 50 + offset;
        }

        const window = new BrowserWindow(this.nextWindowId++, x, y, width, height);
        this.windows.push(window);
        this.focusWindow(window.id);
        this.dock.updateWindowList(this.windows);

        // Save state after window creation
        if (!skipHistory) {
            this.saveStateToHistory();
        }

        return window;
    }

    closeWindow(id, skipHistory = false) {
        const index = this.windows.findIndex(w => w.id === id);
        if (index === -1) return;

        const window = this.windows[index];
        window.destroy();
        this.windows.splice(index, 1);

        if (this.activeWindow === window) {
            this.activeWindow = null;
            if (this.windows.length > 0) {
                this.focusWindow(this.windows[this.windows.length - 1].id);
            }
        }

        this.dock.updateWindowList(this.windows);

        // Save state after window deletion
        if (!skipHistory) {
            this.saveStateToHistory();
        }

        // If no windows left, create one
        if (this.windows.length === 0) {
            this.createWindow();
        }
    }

    duplicateWindow(sourceWindow) {
        if (!sourceWindow) return;

        // Create new window with offset position
        const offset = 40;
        const newWindow = this.createWindow(
            sourceWindow.x + offset,
            sourceWindow.y + offset,
            sourceWindow.width,
            sourceWindow.height
        );

        // Copy window properties
        newWindow.name = sourceWindow.name + ' (Copy)';
        if (sourceWindow.windowColor) {
            newWindow.setWindowColor(sourceWindow.windowColor);
        }

        // Close the default tab
        if (newWindow.tabs.length > 0) {
            newWindow.tabs[0].destroy();
            newWindow.tabs.splice(0, 1);
        }

        // Duplicate all tabs from source window
        sourceWindow.tabs.forEach((sourceTab, index) => {
            const newTab = new Tab(newWindow, index, sourceTab.url);
            newWindow.tabs.push(newTab);

            // Add tab to tab bar
            const tabBar = newWindow.element.querySelector('.tab-bar');
            const newTabBtn = tabBar.querySelector('.new-tab-btn');
            tabBar.insertBefore(newTab.element, newTabBtn);

            // Add tab content to content area
            const contentArea = newWindow.element.querySelector('.content-area');
            contentArea.appendChild(newTab.contentElement);

            // Set tab title and favicon if available
            if (sourceTab.title) {
                newTab.title = sourceTab.title;
                newTab.updateTitle();
            }
            if (sourceTab.favicon) {
                newTab.favicon = sourceTab.favicon;
                newTab.updateFavicon();
            }
        });

        // Activate the same tab index as source
        if (newWindow.tabs.length > 0) {
            const activeIndex = Math.min(sourceWindow.activeTabIndex, newWindow.tabs.length - 1);
            newWindow.switchTab(activeIndex);
        }

        this.dock.updateWindowList(this.windows);
        this.saveStateToHistory();

        return newWindow;
    }

    focusWindow(id) {
        const window = this.windows.find(w => w.id === id);
        if (!window || window.isMinimized) return;

        // Deactivate current active window
        if (this.activeWindow) {
            this.activeWindow.deactivate();
        }

        // Activate new window
        this.activeWindow = window;
        window.activate();

        // Update z-indices
        const maxZ = Math.max(...this.windows.map(w => w.zIndex));
        if (window.zIndex < maxZ) {
            window.setZIndex(maxZ + 1);
        }

        this.dock.updateWindowList(this.windows);
    }

    startDrag(windowId, event) {
        const window = this.windows.find(w => w.id === windowId);
        if (!window || window.isMaximized) return;

        // If dragging a selected window, prepare to drag all selected windows
        const isDraggingSelected = this.selectedWindows.includes(window);
        const windowsToDrag = isDraggingSelected && this.selectedWindows.length > 1
            ? this.selectedWindows
            : [window];

        this.dragState = {
            window: window,
            windowsToDrag: windowsToDrag,
            startX: event.clientX,
            startY: event.clientY,
            windowStartPositions: windowsToDrag.map(w => ({
                window: w,
                startX: w.x,
                startY: w.y
            })),
            hasMoved: false
        };

        // Add dragging class to all windows being dragged
        windowsToDrag.forEach(w => w.element.classList.add('dragging'));

        event.preventDefault();
    }

    startResize(windowId, direction, event) {
        const window = this.windows.find(w => w.id === windowId);
        if (!window || window.isMaximized) return;

        this.resizeState = {
            window: window,
            direction: direction,
            startX: event.clientX,
            startY: event.clientY,
            windowStartX: window.x,
            windowStartY: window.y,
            windowStartWidth: window.width,
            windowStartHeight: window.height
        };

        event.preventDefault();
    }

    handleMouseMove(event) {
        if (this.selectionState) {
            this.handleSelectionMove(event);
        } else if (this.panState) {
            this.handlePanMove(event);
        } else if (this.dragState) {
            this.handleDragMove(event);
        } else if (this.resizeState) {
            this.handleResizeMove(event);
        }
    }

    handleDragMove(event) {
        // Adjust for zoom and pan
        const dx = (event.clientX - this.dragState.startX) / this.zoom;
        const dy = (event.clientY - this.dragState.startY) / this.zoom;

        // Move all windows in the drag group
        this.dragState.windowStartPositions.forEach(({ window, startX, startY }) => {
            const newX = startX + dx;
            const newY = startY + dy;
            window.setPosition(newX, newY);
        });

        this.dragState.hasMoved = true;

        // Check for snap zones only when dragging single window (disabled when zoomed or dragging multiple)
        if (this.dragState.windowsToDrag.length === 1 && this.zoom === 1.0 && this.panX === 0 && this.panY === 0) {
            this.updateSnapPreview(event.clientX, event.clientY);
        } else {
            this.snapPreview.classList.add('hidden');
        }
    }

    handleResizeMove(event) {
        // Adjust for zoom
        const dx = (event.clientX - this.resizeState.startX) / this.zoom;
        const dy = (event.clientY - this.resizeState.startY) / this.zoom;

        const dir = this.resizeState.direction;
        const win = this.resizeState.window;

        let newX = this.resizeState.windowStartX;
        let newY = this.resizeState.windowStartY;
        let newWidth = this.resizeState.windowStartWidth;
        let newHeight = this.resizeState.windowStartHeight;

        // Handle horizontal resize
        if (dir.includes('w')) {
            newX = this.resizeState.windowStartX + dx;
            newWidth = this.resizeState.windowStartWidth - dx;
        } else if (dir.includes('e')) {
            newWidth = this.resizeState.windowStartWidth + dx;
        }

        // Handle vertical resize
        if (dir.includes('n')) {
            newY = this.resizeState.windowStartY + dy;
            newHeight = this.resizeState.windowStartHeight - dy;
        } else if (dir.includes('s')) {
            newHeight = this.resizeState.windowStartHeight + dy;
        }

        // Apply minimum size constraints
        const minWidth = 400;
        const minHeight = 300;

        if (newWidth >= minWidth) {
            win.x = newX;
            win.width = newWidth;
        }

        if (newHeight >= minHeight) {
            win.y = newY;
            win.height = newHeight;
        }

        win.setPosition(win.x, win.y);
        win.setSize(win.width, win.height);
    }

    updateSnapPreview(mouseX, mouseY) {
        const snapZone = this.getSnapZone(mouseX, mouseY);

        if (snapZone) {
            this.snapPreview.classList.remove('hidden');
            this.snapPreview.style.left = `${snapZone.x}px`;
            this.snapPreview.style.top = `${snapZone.y}px`;
            this.snapPreview.style.width = `${snapZone.width}px`;
            this.snapPreview.style.height = `${snapZone.height}px`;
        } else {
            this.snapPreview.classList.add('hidden');
        }
    }

    getSnapZone(mouseX, mouseY) {
        const threshold = 20;
        const desktopRect = this.desktop.getBoundingClientRect();
        const dockHeight = 60;

        // Left edge
        if (mouseX < threshold) {
            return {
                x: 0,
                y: 0,
                width: desktopRect.width / 2,
                height: desktopRect.height
            };
        }

        // Right edge
        if (mouseX > desktopRect.width - threshold) {
            return {
                x: desktopRect.width / 2,
                y: 0,
                width: desktopRect.width / 2,
                height: desktopRect.height
            };
        }

        // Top edge (maximize)
        if (mouseY < threshold) {
            return {
                x: 0,
                y: 0,
                width: desktopRect.width,
                height: desktopRect.height
            };
        }

        return null;
    }

    applySnap(snapZone) {
        if (!this.dragState || !snapZone) return;

        const win = this.dragState.window;

        if (snapZone.width === this.desktop.offsetWidth && snapZone.height === this.desktop.offsetHeight) {
            // Maximize
            win.isMaximized = true;
            win.element.classList.add('maximized');
        } else {
            win.setPosition(snapZone.x, snapZone.y);
            win.setSize(snapZone.width, snapZone.height);
        }
    }

    handleMouseUp(event) {
        if (this.selectionState) {
            this.stopSelection();
        }

        if (this.panState) {
            this.stopPan();
        }

        if (this.dragState) {
            // Remove dragging class from all dragged windows
            this.dragState.windowsToDrag.forEach(w => w.element.classList.remove('dragging'));

            // Apply snap if in snap zone (only for single window)
            if (this.dragState.windowsToDrag.length === 1) {
                const snapZone = this.getSnapZone(event.clientX, event.clientY);
                if (snapZone) {
                    this.applySnap(snapZone);
                }
            }

            // Save state to history if window moved
            if (this.dragState.hasMoved) {
                this.saveStateToHistory();
            }

            this.dragState = null;
            this.snapPreview.classList.add('hidden');
        }

        if (this.resizeState) {
            // Save state to history after resize
            this.saveStateToHistory();
            this.resizeState = null;
        }
    }

    cascadeWindows() {
        const startX = 50;
        const startY = 50;
        const offset = 50;
        const gap = 20;

        // Use selected windows if any, otherwise all windows
        const windowsToArrange = this.selectedWindows.length > 0
            ? this.selectedWindows
            : this.windows.filter(w => !w.isMinimized);

        windowsToArrange.forEach((win, index) => {
            if (!win.isMinimized) {
                win.isMaximized = false;
                win.element.classList.remove('maximized');
                win.setPosition(startX + index * (offset + gap), startY + index * (offset + gap));
                win.setSize(1400, 900);
            }
        });

        // Save state after cascade
        this.saveStateToHistory();
    }

    tileWindows() {
        // Use selected windows if any, otherwise all windows
        const windowsToArrange = this.selectedWindows.length > 0
            ? this.selectedWindows
            : this.windows.filter(w => !w.isMinimized);

        if (windowsToArrange.length === 0) return;

        const gap = 20;

        // Use initial window size (1400x900)
        const windowWidth = 1400;
        const windowHeight = 900;

        // Calculate grid
        const cols = Math.ceil(Math.sqrt(windowsToArrange.length));
        const rows = Math.ceil(windowsToArrange.length / cols);

        windowsToArrange.forEach((win, index) => {
            const col = index % cols;
            const row = Math.floor(index / cols);

            win.isMaximized = false;
            win.element.classList.remove('maximized');
            win.setPosition(gap + col * (windowWidth + gap), gap + row * (windowHeight + gap));
            win.setSize(windowWidth, windowHeight);
        });

        // Save state after tile
        this.saveStateToHistory();
    }

    // Zoom and Pan methods
    setZoom(newZoom, centerX = null, centerY = null) {
        // Clamp zoom
        newZoom = Math.max(this.minZoom, Math.min(this.maxZoom, newZoom));

        if (centerX !== null && centerY !== null) {
            // Zoom towards a specific point
            const rect = this.desktop.getBoundingClientRect();
            const offsetX = centerX - rect.left;
            const offsetY = centerY - rect.top;

            // Calculate the point in canvas space
            const canvasX = (offsetX - this.panX) / this.zoom;
            const canvasY = (offsetY - this.panY) / this.zoom;

            // Update zoom
            this.zoom = newZoom;

            // Adjust pan to keep the point under the cursor
            this.panX = offsetX - canvasX * this.zoom;
            this.panY = offsetY - canvasY * this.zoom;
        } else {
            this.zoom = newZoom;
        }

        this.updateCanvasTransform();
        this.updateZoomDisplay();
    }

    zoomIn(centerX = null, centerY = null) {
        this.setZoom(this.zoom * 1.1, centerX, centerY);
    }

    zoomOut(centerX = null, centerY = null) {
        this.setZoom(this.zoom / 1.1, centerX, centerY);
    }

    resetZoom() {
        this.zoom = 1.0;
        this.panX = 0;
        this.panY = 0;
        this.updateCanvasTransform();
        this.updateZoomDisplay();
    }

    updateCanvasTransform() {
        this.canvasWrapper.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom})`;
    }

    updateZoomDisplay() {
        const zoomLevel = document.querySelector('.zoom-level');
        if (zoomLevel) {
            zoomLevel.textContent = `${Math.round(this.zoom * 100)}%`;
        }
    }

    startPan(event) {
        // Only allow selection mode start with left click on empty canvas
        const isEmptyCanvas = event.target.id === 'desktop' ||
                             event.target.id === 'canvas-wrapper' ||
                             event.target.id === 'canvas-grid';

        // If in selection mode and left click on empty canvas, start selection
        if (this.selectionMode && event.button === 0 && isEmptyCanvas) {
            this.startSelection(event);
            return;
        }

        // Middle mouse button for pan (kept for compatibility)
        if (event.button === 1) {
            this.panState = {
                startX: event.clientX,
                startY: event.clientY,
                panStartX: this.panX,
                panStartY: this.panY
            };
            this.desktop.classList.add('panning');
            document.body.classList.add('panning');
            event.preventDefault();
        }
    }

    handlePanMove(event) {
        if (!this.panState) return;

        const dx = event.clientX - this.panState.startX;
        const dy = event.clientY - this.panState.startY;

        this.panX = this.panState.panStartX + dx;
        this.panY = this.panState.panStartY + dy;

        this.updateCanvasTransform();
    }

    stopPan() {
        if (this.panState) {
            this.panState = null;
            this.desktop.classList.remove('panning');
            document.body.classList.remove('panning');
        }
    }

    // Convert screen coordinates to canvas coordinates
    screenToCanvas(screenX, screenY) {
        const rect = this.desktop.getBoundingClientRect();
        const offsetX = screenX - rect.left;
        const offsetY = screenY - rect.top;

        return {
            x: (offsetX - this.panX) / this.zoom,
            y: (offsetY - this.panY) / this.zoom
        };
    }

    attachZoomControls() {
        const zoomInBtn = document.getElementById('zoom-in');
        const zoomOutBtn = document.getElementById('zoom-out');
        const zoomResetBtn = document.getElementById('zoom-reset');

        zoomInBtn.addEventListener('click', () => {
            const rect = this.desktop.getBoundingClientRect();
            this.zoomIn(rect.left + rect.width / 2, rect.top + rect.height / 2);
        });

        zoomOutBtn.addEventListener('click', () => {
            const rect = this.desktop.getBoundingClientRect();
            this.zoomOut(rect.left + rect.width / 2, rect.top + rect.height / 2);
        });

        zoomResetBtn.addEventListener('click', () => {
            this.resetZoom();
        });

        // Mouse wheel zoom and trackpad pan
        this.desktop.addEventListener('wheel', (e) => {
            // Space + scroll/pinch to zoom canvas (even when cursor is over a window)
            if (this.spaceKeyPressed || e.ctrlKey) {
                e.preventDefault();
                // Smoother zoom with smaller increments
                const zoomFactor = 1 - (e.deltaY * 0.01);
                this.setZoom(this.zoom * zoomFactor, e.clientX, e.clientY);
            }
            // Two-finger pan on trackpad (when not holding Space or Ctrl)
            else if (!e.shiftKey) {
                e.preventDefault();
                // Smooth panning with trackpad gesture
                this.panX -= e.deltaX;
                this.panY -= e.deltaY;
                this.updateCanvasTransform();
            }
        }, { passive: false });

        // Middle mouse button pan (kept for compatibility)
        this.desktop.addEventListener('mousedown', (e) => {
            this.startPan(e);
        });
    }

    attachGlobalEventListeners() {
        // Mouse events for dragging and resizing
        document.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        document.addEventListener('mouseup', (e) => this.handleMouseUp(e));

        // Context menu
        const contextMenu = document.getElementById('context-menu');

        this.desktop.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            contextMenu.classList.remove('hidden');
            contextMenu.style.left = `${e.clientX}px`;
            contextMenu.style.top = `${e.clientY}px`;
        });

        document.addEventListener('click', (e) => {
            if (!e.target.closest('#context-menu')) {
                contextMenu.classList.add('hidden');
            }
        });

        const contextMenuItems = contextMenu.querySelectorAll('.context-menu-item');
        contextMenuItems.forEach(item => {
            item.addEventListener('click', () => {
                const action = item.getAttribute('data-action');
                this.handleContextMenuAction(action);
                contextMenu.classList.add('hidden');
            });
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
            const ctrlKey = isMac ? e.metaKey : e.ctrlKey;

            // Track Space key for canvas zoom
            if (e.code === 'Space' && !this.spaceKeyPressed) {
                // Don't activate if typing in an input field
                if (document.activeElement.tagName !== 'INPUT' &&
                    document.activeElement.tagName !== 'TEXTAREA') {
                    this.spaceKeyPressed = true;
                    e.preventDefault();
                }
            }

            // Ctrl/Cmd + N: New window
            if (ctrlKey && e.key === 'n') {
                e.preventDefault();
                this.createWindow();
            }

            // Ctrl/Cmd + T: New tab
            if (ctrlKey && e.key === 't') {
                e.preventDefault();
                if (this.activeWindow) {
                    this.activeWindow.addTab();
                }
            }

            // Ctrl/Cmd + W: Close tab
            if (ctrlKey && e.key === 'w') {
                e.preventDefault();
                if (this.activeWindow) {
                    this.activeWindow.closeTab(this.activeWindow.activeTabIndex);
                }
            }

            // Ctrl/Cmd + Shift + W: Close window
            if (ctrlKey && e.shiftKey && e.key === 'W') {
                e.preventDefault();
                if (this.activeWindow) {
                    this.closeWindow(this.activeWindow.id);
                }
            }

            // Ctrl/Cmd + Tab: Next tab
            if (ctrlKey && e.key === 'Tab') {
                e.preventDefault();
                if (this.activeWindow) {
                    const nextIndex = (this.activeWindow.activeTabIndex + 1) % this.activeWindow.tabs.length;
                    this.activeWindow.switchTab(nextIndex);
                }
            }

            // Ctrl/Cmd + L: Focus URL bar
            if (ctrlKey && e.key === 'l') {
                e.preventDefault();
                if (this.activeWindow) {
                    const urlBar = this.activeWindow.element.querySelector('.url-bar');
                    urlBar.focus();
                }
            }

            // F11: Fullscreen
            if (e.key === 'F11') {
                e.preventDefault();
                if (this.activeWindow) {
                    this.activeWindow.toggleMaximize();
                }
            }

            // Ctrl/Cmd + +: Zoom in
            if (ctrlKey && (e.key === '+' || e.key === '=')) {
                e.preventDefault();
                const rect = this.desktop.getBoundingClientRect();
                this.zoomIn(rect.left + rect.width / 2, rect.top + rect.height / 2);
            }

            // Ctrl/Cmd + -: Zoom out
            if (ctrlKey && (e.key === '-' || e.key === '_')) {
                e.preventDefault();
                const rect = this.desktop.getBoundingClientRect();
                this.zoomOut(rect.left + rect.width / 2, rect.top + rect.height / 2);
            }

            // Ctrl/Cmd + 0: Reset zoom
            if (ctrlKey && e.key === '0') {
                e.preventDefault();
                this.resetZoom();
            }

            // Escape: Exit window fullscreen, selection mode, or app fullscreen
            if (e.key === 'Escape') {
                // Check if any window is in fullscreen
                const fullscreenWindow = this.windows.find(w => w.isFullscreen);
                if (fullscreenWindow) {
                    fullscreenWindow.exitFullscreen();
                } else if (this.selectionMode) {
                    this.toggleSelectionMode();
                } else if (window.electronAPI) {
                    window.electronAPI.maximizeApp(); // Toggle app fullscreen
                }
            }

            // S: Toggle selection mode
            if (e.key === 's' || e.key === 'S') {
                if (!e.ctrlKey && !e.metaKey && document.activeElement.tagName !== 'INPUT') {
                    e.preventDefault();
                    this.toggleSelectionMode();
                }
            }

            // Ctrl/Cmd + 1: Toggle window cursor mode
            if (ctrlKey && e.key === '1') {
                e.preventDefault();
                this.toggleWindowCursorMode();
            }

            // V: Toggle selection for active window
            if (e.key === 'v' || e.key === 'V') {
                if (!e.ctrlKey && !e.metaKey && document.activeElement.tagName !== 'INPUT') {
                    e.preventDefault();
                    if (this.activeWindow) {
                        const index = this.selectedWindows.indexOf(this.activeWindow);
                        if (index > -1) {
                            this.selectedWindows.splice(index, 1);
                        } else {
                            this.selectedWindows.push(this.activeWindow);
                        }
                        this.dock.updateWindowList(this.windows);
                    }
                }
            }

            // Z: Zoom to selected window
            if (e.key === 'z') {
                if (!e.ctrlKey && !e.metaKey && document.activeElement.tagName !== 'INPUT') {
                    e.preventDefault();
                    if (this.activeWindow) {
                        this.zoomToWindow(this.activeWindow);
                    }
                }
            }

            // Ctrl/Cmd + D: Duplicate selected window
            if (ctrlKey && (e.key === 'd' || e.key === 'D')) {
                if (document.activeElement.tagName !== 'INPUT') {
                    e.preventDefault();
                    if (this.activeWindow) {
                        this.duplicateWindow(this.activeWindow);
                    }
                }
            }

            // Ctrl/Cmd + Z: Undo
            if (ctrlKey && e.key === 'z' && !e.shiftKey) {
                e.preventDefault();
                this.undo();
            }

            // Ctrl/Cmd + Shift + Z: Redo
            if (ctrlKey && e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
                e.preventDefault();
                this.redo();
            }
        });

        // Track Space key release
        document.addEventListener('keyup', (e) => {
            if (e.code === 'Space') {
                this.spaceKeyPressed = false;
            }
        });
    }

    handleContextMenuAction(action) {
        switch (action) {
            case 'new-window':
                this.createWindow();
                break;
            case 'cascade':
                this.cascadeWindows();
                break;
            case 'tile':
                this.tileWindows();
                break;
        }
    }

    updateDock() {
        this.dock.updateWindowList(this.windows);
    }

    zoomToWindow(window) {
        // Focus the window
        this.focusWindow(window.id);

        // Calculate the center of the window
        const windowCenterX = window.x + window.width / 2;
        const windowCenterY = window.y + window.height / 2;

        // Calculate desktop center
        const desktopCenterX = this.desktop.offsetWidth / 2;
        const desktopCenterY = this.desktop.offsetHeight / 2;

        // Calculate pan to center the window
        this.panX = desktopCenterX - windowCenterX * this.zoom;
        this.panY = desktopCenterY - windowCenterY * this.zoom;

        // Apply zoom if needed (zoom to fit window)
        const zoomX = this.desktop.offsetWidth / (window.width * 1.2);
        const zoomY = this.desktop.offsetHeight / (window.height * 1.2);
        const targetZoom = Math.min(zoomX, zoomY, 1.0); // Don't zoom in beyond 100%

        this.setZoom(targetZoom);

        // Recalculate pan after zoom change
        this.panX = desktopCenterX - windowCenterX * this.zoom;
        this.panY = desktopCenterY - windowCenterY * this.zoom;

        this.updateCanvasTransform();
    }

    setupElectronControls() {
        // Minimize
        document.getElementById('minimize-app-btn').addEventListener('click', () => {
            if (window.electronAPI) {
                window.electronAPI.minimizeApp();
            }
        });

        // Maximize
        document.getElementById('maximize-app-btn').addEventListener('click', () => {
            if (window.electronAPI) {
                window.electronAPI.maximizeApp();
            }
        });

        // Close
        document.getElementById('close-app-btn').addEventListener('click', () => {
            if (window.electronAPI) {
                window.electronAPI.closeApp();
            }
        });
    }

    setupSidebarToggle() {
        const sidebarToggle = document.getElementById('sidebar-toggle');
        const sidebar = document.getElementById('sidebar');
        const desktop = document.getElementById('desktop');
        let sidebarOpen = true;

        sidebarToggle.addEventListener('click', () => {
            sidebarOpen = !sidebarOpen;
            if (sidebarOpen) {
                sidebar.classList.remove('hidden');
                desktop.classList.add('sidebar-open');
                sidebarToggle.classList.remove('sidebar-closed');
            } else {
                sidebar.classList.add('hidden');
                desktop.classList.remove('sidebar-open');
                sidebarToggle.classList.add('sidebar-closed');
            }
        });
    }

    setupRightToolbar() {
        const windowCursorModeBtn = document.getElementById('window-cursor-mode-btn');
        const selectModeBtn = document.getElementById('select-mode-btn');
        const cascadeBtn = document.getElementById('cascade-btn');
        const tileBtn = document.getElementById('tile-btn');

        // Window cursor mode toggle
        windowCursorModeBtn.addEventListener('click', () => {
            this.toggleWindowCursorMode();
        });

        // Select mode toggle
        selectModeBtn.addEventListener('click', () => {
            this.toggleSelectionMode();
        });

        // Cascade button
        cascadeBtn.addEventListener('click', () => {
            this.cascadeWindows();
        });

        // Tile button
        tileBtn.addEventListener('click', () => {
            this.tileWindows();
        });
    }

    toggleSelectionMode() {
        this.selectionMode = !this.selectionMode;
        const selectModeBtn = document.getElementById('select-mode-btn');

        if (this.selectionMode) {
            selectModeBtn.classList.add('active');
            this.desktop.style.cursor = 'crosshair';
        } else {
            selectModeBtn.classList.remove('active');
            this.desktop.style.cursor = 'grab';
            this.clearSelection();
        }
    }

    toggleWindowCursorMode() {
        this.windowCursorMode = !this.windowCursorMode;
        const windowCursorModeBtn = document.getElementById('window-cursor-mode-btn');

        if (this.windowCursorMode) {
            windowCursorModeBtn.classList.add('active');
            windowCursorModeBtn.title = 'Window Cursor Mode - ON (Cmd/Ctrl + 1)';
            // Disable pointer events on all webviews so canvas interactions work
            this.windows.forEach(win => {
                win.tabs.forEach(tab => {
                    if (tab.webview) {
                        tab.webview.style.pointerEvents = 'none';
                    }
                });
            });
        } else {
            windowCursorModeBtn.classList.remove('active');
            windowCursorModeBtn.title = 'Window Cursor Mode - OFF (Cmd/Ctrl + 1)';
            // Enable pointer events on all webviews so user can interact with content
            this.windows.forEach(win => {
                win.tabs.forEach(tab => {
                    if (tab.webview) {
                        tab.webview.style.pointerEvents = 'auto';
                    }
                });
            });
        }
    }

    startSelection(event) {
        const rect = this.desktop.getBoundingClientRect();
        const canvasCoords = this.screenToCanvas(event.clientX, event.clientY);

        this.selectionState = {
            startX: canvasCoords.x,
            startY: canvasCoords.y,
            currentX: canvasCoords.x,
            currentY: canvasCoords.y
        };

        this.selectionBox.classList.remove('hidden');
        this.updateSelectionBox();
        event.preventDefault();
    }

    handleSelectionMove(event) {
        if (!this.selectionState) return;

        const canvasCoords = this.screenToCanvas(event.clientX, event.clientY);
        this.selectionState.currentX = canvasCoords.x;
        this.selectionState.currentY = canvasCoords.y;

        this.updateSelectionBox();
        this.updateWindowSelection();
    }

    updateSelectionBox() {
        const left = Math.min(this.selectionState.startX, this.selectionState.currentX);
        const top = Math.min(this.selectionState.startY, this.selectionState.currentY);
        const width = Math.abs(this.selectionState.currentX - this.selectionState.startX);
        const height = Math.abs(this.selectionState.currentY - this.selectionState.startY);

        this.selectionBox.style.left = `${left}px`;
        this.selectionBox.style.top = `${top}px`;
        this.selectionBox.style.width = `${width}px`;
        this.selectionBox.style.height = `${height}px`;
    }

    updateWindowSelection() {
        const left = Math.min(this.selectionState.startX, this.selectionState.currentX);
        const top = Math.min(this.selectionState.startY, this.selectionState.currentY);
        const right = Math.max(this.selectionState.startX, this.selectionState.currentX);
        const bottom = Math.max(this.selectionState.startY, this.selectionState.currentY);

        this.windows.forEach(win => {
            // Check if window intersects with selection box
            const winLeft = win.x;
            const winTop = win.y;
            const winRight = win.x + win.width;
            const winBottom = win.y + win.height;

            const intersects = !(winRight < left || winLeft > right || winBottom < top || winTop > bottom);

            if (intersects && !this.selectedWindows.includes(win)) {
                this.selectedWindows.push(win);
                win.element.classList.add('selected');
            } else if (!intersects && this.selectedWindows.includes(win)) {
                this.selectedWindows = this.selectedWindows.filter(w => w !== win);
                win.element.classList.remove('selected');
            }
        });
    }

    stopSelection() {
        this.selectionState = null;
        this.selectionBox.classList.add('hidden');
    }

    clearSelection() {
        this.selectedWindows.forEach(win => {
            win.element.classList.remove('selected');
        });
        this.selectedWindows = [];
    }

    // Undo/Redo methods
    saveStateToHistory() {
        // Remove any future states if we're not at the end
        if (this.historyIndex < this.history.length - 1) {
            this.history = this.history.slice(0, this.historyIndex + 1);
        }

        // Save current state
        const state = this.windows.map(win => ({
            id: win.id,
            x: win.x,
            y: win.y,
            width: win.width,
            height: win.height,
            isMaximized: win.isMaximized,
            isMinimized: win.isMinimized,
            windowColor: win.windowColor || null
        }));

        this.history.push(state);
        this.historyIndex++;

        // Limit history size
        if (this.history.length > this.maxHistorySize) {
            this.history.shift();
            this.historyIndex--;
        }

        // Instant save to localStorage
        if (this.projectManager) {
            this.projectManager.instantSave();
        }
    }

    undo() {
        if (this.historyIndex <= 0) {
            console.log('Nothing to undo');
            return;
        }

        this.historyIndex--;
        this.restoreState(this.history[this.historyIndex]);
    }

    redo() {
        if (this.historyIndex >= this.history.length - 1) {
            console.log('Nothing to redo');
            return;
        }

        this.historyIndex++;
        this.restoreState(this.history[this.historyIndex]);
    }

    restoreState(state) {
        // Find windows that need to be removed (exist now but not in state)
        const windowsToRemove = this.windows.filter(win =>
            !state.find(s => s.id === win.id)
        );

        // Remove windows that shouldn't exist
        windowsToRemove.forEach(win => {
            this.closeWindow(win.id, true); // skipHistory = true
        });

        // Find windows that need to be created (exist in state but not now)
        const windowsToCreate = state.filter(winState =>
            !this.windows.find(w => w.id === winState.id)
        );

        // Create missing windows
        windowsToCreate.forEach(winState => {
            // Temporarily set nextWindowId to match the state
            const currentNextId = this.nextWindowId;
            this.nextWindowId = winState.id;

            const win = this.createWindow(
                winState.x,
                winState.y,
                winState.width,
                winState.height,
                true // skipHistory = true
            );

            // Restore nextWindowId
            this.nextWindowId = currentNextId;

            // Apply state
            if (winState.isMaximized) {
                win.toggleMaximize();
            }
            if (winState.isMinimized) {
                win.minimize();
            }
            if (winState.windowColor) {
                win.setWindowColor(winState.windowColor);
            }
        });

        // Update existing windows
        state.forEach(winState => {
            const win = this.windows.find(w => w.id === winState.id);
            if (win && !windowsToCreate.find(w => w.id === winState.id)) {
                win.setPosition(winState.x, winState.y);
                win.setSize(winState.width, winState.height);

                if (winState.isMaximized !== win.isMaximized) {
                    win.toggleMaximize();
                }

                if (winState.isMinimized && !win.isMinimized) {
                    win.minimize();
                } else if (!winState.isMinimized && win.isMinimized) {
                    win.restore();
                }

                // Restore window color
                if (winState.windowColor) {
                    win.setWindowColor(winState.windowColor);
                } else if (win.windowColor && !winState.windowColor) {
                    // Reset color if state has no color
                    win.setWindowColor(null);
                }
            }
        });

        // Update dock
        this.dock.updateWindowList(this.windows);
    }

    // Serialize windows for saving
    serializeWindows() {
        return this.windows.map(win => ({
            id: win.id,
            name: win.name,
            x: win.x,
            y: win.y,
            width: win.width,
            height: win.height,
            isMaximized: win.isMaximized,
            isMinimized: win.isMinimized,
            syncEnabled: win.syncEnabled !== undefined ? win.syncEnabled : true,
            windowColor: win.windowColor || null,
            tabs: win.tabs.map(tab => ({
                index: tab.index,
                url: tab.url,
                title: tab.title
            })),
            activeTabIndex: win.activeTabIndex
        }));
    }

    // Load project
    loadProject(project) {
        // Clear existing windows
        const existingWindows = [...this.windows];
        existingWindows.forEach(win => {
            win.destroy();
        });
        this.windows = [];
        this.nextWindowId = 0;

        // Restore canvas state
        if (project.canvasState) {
            this.zoom = project.canvasState.zoom || 1.0;
            this.panX = project.canvasState.panX || 0;
            this.panY = project.canvasState.panY || 0;
            this.updateCanvasTransform();
        }

        // Restore windows
        if (project.windows && project.windows.length > 0) {
            project.windows.forEach(winData => {
                const win = this.createWindow(
                    winData.x,
                    winData.y,
                    winData.width,
                    winData.height,
                    true // skipHistory
                );

                win.name = winData.name || `Window ${win.id + 1}`;
                win.syncEnabled = winData.syncEnabled !== undefined ? winData.syncEnabled : true;

                // Close the default tab
                if (win.tabs.length > 0) {
                    win.tabs[0].destroy();
                    win.tabs = [];
                }

                // Restore tabs
                winData.tabs.forEach((tabData, index) => {
                    const tab = new Tab(win, index, tabData.url);
                    win.tabs.push(tab);

                    const tabBar = win.element.querySelector('.tab-bar');
                    const newTabBtn = tabBar.querySelector('.new-tab-btn');
                    tabBar.insertBefore(tab.element, newTabBtn);

                    const contentArea = win.element.querySelector('.content-area');
                    contentArea.appendChild(tab.contentElement);
                });

                // Activate the tab that was active
                if (win.tabs.length > 0) {
                    win.switchTab(winData.activeTabIndex || 0);
                }

                // Restore window state
                if (winData.isMaximized) {
                    win.toggleMaximize();
                }
                if (winData.isMinimized) {
                    win.minimize();
                }

                // Restore window color
                if (winData.windowColor) {
                    win.setWindowColor(winData.windowColor);
                }
            });
        } else {
            // Create a default window if project is empty
            this.createWindow();
        }

        this.dock.updateWindowList(this.windows);
        this.saveStateToHistory();
    }

    // Go back to dashboard
    backToDashboard() {
        // Save current project before going back
        if (this.projectManager && this.projectManager.currentProject) {
            this.projectManager.saveCurrentProject();
        }

        // Show dashboard
        this.projectManager.showDashboard();
        this.projectManager.renderProjects();
    }
}

// Initialize when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
    window.windowManager = new WindowManager();
    window.windowManager.setupElectronControls();
    window.windowManager.setupSidebarToggle();
    window.settings = new Settings();
});
