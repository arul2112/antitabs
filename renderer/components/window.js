class BrowserWindow {
    constructor(id, x, y, width, height) {
        this.id = id;
        this.name = `Window ${id + 1}`;
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.zIndex = 1000 + id;
        this.isMaximized = false;
        this.isMinimized = false;
        this.isFullscreen = false;
        this.tabs = [];
        this.activeTabIndex = 0;
        this.element = null;
        this.windowColor = null; // Store custom window color

        this.createWindow();
        this.attachEventListeners();
        this.addInitialTab();
    }

    createWindow() {
        const windowDiv = document.createElement('div');
        windowDiv.className = 'browser-window active';
        windowDiv.id = `window-${this.id}`;
        windowDiv.style.left = `${this.x}px`;
        windowDiv.style.top = `${this.y}px`;
        windowDiv.style.width = `${this.width}px`;
        windowDiv.style.height = `${this.height}px`;
        windowDiv.style.zIndex = this.zIndex;

        windowDiv.innerHTML = `
            <div class="title-bar">
                <div class="traffic-lights">
                    <div class="traffic-light close" data-action="close"></div>
                    <div class="traffic-light minimize" data-action="minimize"></div>
                    <div class="traffic-light maximize" data-action="maximize"></div>
                </div>
                <div class="window-title">AntiTabs</div>
            </div>
            <div class="tab-bar">
                <button class="new-tab-btn" title="New Tab (Ctrl+T)">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="8" y1="4" x2="8" y2="12"/>
                        <line x1="4" y1="8" x2="12" y2="8"/>
                    </svg>
                </button>
                <div class="color-swatch-container">
                    <button class="color-swatch-btn" title="Change window color">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <circle cx="8" cy="8" r="7" stroke="currentColor" stroke-width="1" fill="none"/>
                            <circle cx="8" cy="8" r="4" fill="currentColor"/>
                        </svg>
                    </button>
                    <div class="color-swatch-dropdown hidden">
                        <div class="color-swatch" data-color="#E8F4F8" style="background: #E8F4F8;" title="Sky Blue"></div>
                        <div class="color-swatch" data-color="#F8E8F4" style="background: #F8E8F4;" title="Lavender"></div>
                        <div class="color-swatch" data-color="#F4F8E8" style="background: #F4F8E8;" title="Mint"></div>
                        <div class="color-swatch" data-color="#F8F4E8" style="background: #F8F4E8;" title="Cream"></div>
                        <div class="color-swatch" data-color="#F8E8E8" style="background: #F8E8E8;" title="Rose"></div>
                        <div class="color-swatch" data-color="#E8F8F4" style="background: #E8F8F4;" title="Aqua"></div>
                        <div class="color-swatch color-swatch-reset" title="Reset to default">
                            <svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" stroke-width="2">
                                <line x1="2" y1="2" x2="10" y2="10"/>
                                <line x1="10" y1="2" x2="2" y2="10"/>
                            </svg>
                        </div>
                    </div>
                </div>
            </div>
            <div class="nav-bar">
                <button class="nav-button back-btn" title="Back" disabled>
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M12 4l-6 6 6 6"/>
                    </svg>
                </button>
                <button class="nav-button forward-btn" title="Forward" disabled>
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M8 4l6 6-6 6"/>
                    </svg>
                </button>
                <button class="nav-button refresh-btn" title="Refresh">
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M17 10a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v-3m-7-4a7 7 0 017-7m0 0a7 7 0 017 7m-7-7v3"/>
                    </svg>
                </button>
                <input type="text" class="url-bar" placeholder="Search or enter website name">
            </div>
            <div class="content-area">
                <!-- Tab contents will be added here -->
            </div>

            <!-- Resize handles -->
            <div class="resize-handle resize-n" data-direction="n"></div>
            <div class="resize-handle resize-s" data-direction="s"></div>
            <div class="resize-handle resize-w" data-direction="w"></div>
            <div class="resize-handle resize-e" data-direction="e"></div>
            <div class="resize-handle resize-nw" data-direction="nw"></div>
            <div class="resize-handle resize-ne" data-direction="ne"></div>
            <div class="resize-handle resize-sw" data-direction="sw"></div>
            <div class="resize-handle resize-se" data-direction="se"></div>
        `;

        document.getElementById('canvas-wrapper').appendChild(windowDiv);
        this.element = windowDiv;
    }

    addInitialTab() {
        this.addTab('https://www.google.com');
    }

    addTab(url = 'https://www.google.com') {
        const tab = new Tab(this, this.tabs.length, url);
        this.tabs.push(tab);

        // Add tab to tab bar
        const tabBar = this.element.querySelector('.tab-bar');
        const newTabBtn = tabBar.querySelector('.new-tab-btn');
        tabBar.insertBefore(tab.element, newTabBtn);

        // Add tab content to content area
        const contentArea = this.element.querySelector('.content-area');
        contentArea.appendChild(tab.contentElement);

        // Apply windowCursorMode state to newly created tab
        if (window.windowManager && window.windowManager.windowCursorMode && tab.webview) {
            tab.webview.style.pointerEvents = 'none';
        }

        this.switchTab(this.tabs.length - 1);
        return tab;
    }

    closeTab(index) {
        if (this.tabs.length === 1) {
            // If this is the last tab, close the window
            window.windowManager.closeWindow(this.id);
            return;
        }

        const tab = this.tabs[index];
        tab.destroy();
        this.tabs.splice(index, 1);

        // Update tab indices
        this.tabs.forEach((t, i) => {
            t.index = i;
        });

        // Switch to another tab
        if (this.activeTabIndex >= this.tabs.length) {
            this.activeTabIndex = this.tabs.length - 1;
        }
        this.switchTab(this.activeTabIndex);
    }

    switchTab(index) {
        if (index < 0 || index >= this.tabs.length) return;

        // Deactivate current tab
        if (this.tabs[this.activeTabIndex]) {
            this.tabs[this.activeTabIndex].deactivate();
        }

        // Activate new tab
        this.activeTabIndex = index;
        this.tabs[index].activate();

        // Update window title
        this.updateTitle();
        this.updateNavigationButtons();
    }

    updateTitle() {
        const titleElement = this.element.querySelector('.window-title');
        const activeTab = this.tabs[this.activeTabIndex];
        if (activeTab && activeTab.title) {
            titleElement.textContent = activeTab.title;
        }
    }

    updateNavigationButtons() {
        const activeTab = this.tabs[this.activeTabIndex];
        if (!activeTab || !activeTab.webview) return;

        const backBtn = this.element.querySelector('.back-btn');
        const forwardBtn = this.element.querySelector('.forward-btn');

        try {
            backBtn.disabled = !activeTab.webview.canGoBack();
            forwardBtn.disabled = !activeTab.webview.canGoForward();
        } catch (e) {
            // Webview not ready yet, keep buttons disabled
            backBtn.disabled = true;
            forwardBtn.disabled = true;
        }
    }

    attachEventListeners() {
        const titleBar = this.element.querySelector('.title-bar');
        const trafficLights = this.element.querySelectorAll('.traffic-light');
        const newTabBtn = this.element.querySelector('.new-tab-btn');
        const backBtn = this.element.querySelector('.back-btn');
        const forwardBtn = this.element.querySelector('.forward-btn');
        const refreshBtn = this.element.querySelector('.refresh-btn');
        const urlBar = this.element.querySelector('.url-bar');

        // Traffic lights
        trafficLights.forEach(light => {
            light.addEventListener('click', (e) => {
                e.stopPropagation();
                const action = light.getAttribute('data-action');
                this.handleTrafficLight(action);
            });
        });

        // New tab button
        newTabBtn.addEventListener('click', () => {
            this.addTab();
        });

        // Navigation buttons
        backBtn.addEventListener('click', () => {
            const activeTab = this.tabs[this.activeTabIndex];
            if (activeTab && activeTab.webview) {
                activeTab.webview.goBack();
            }
        });

        forwardBtn.addEventListener('click', () => {
            const activeTab = this.tabs[this.activeTabIndex];
            if (activeTab && activeTab.webview) {
                activeTab.webview.goForward();
            }
        });

        refreshBtn.addEventListener('click', () => {
            const activeTab = this.tabs[this.activeTabIndex];
            if (activeTab && activeTab.webview) {
                activeTab.webview.reload();
            }
        });

        // URL bar
        urlBar.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                this.navigate(urlBar.value);
            }
        });

        urlBar.addEventListener('focus', () => {
            urlBar.select();
        });

        // Color swatch dropdown
        const colorSwatchBtn = this.element.querySelector('.color-swatch-btn');
        const colorSwatchDropdown = this.element.querySelector('.color-swatch-dropdown');
        const colorSwatches = this.element.querySelectorAll('.color-swatch');

        colorSwatchBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isHidden = colorSwatchDropdown.classList.contains('hidden');

            if (isHidden) {
                // Position dropdown below the button
                const rect = colorSwatchBtn.getBoundingClientRect();
                colorSwatchDropdown.style.top = `${rect.bottom + 8}px`;
                colorSwatchDropdown.style.left = `${rect.right - 160}px`; // Align right edge
            }

            colorSwatchDropdown.classList.toggle('hidden');
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!colorSwatchBtn.contains(e.target) && !colorSwatchDropdown.contains(e.target)) {
                colorSwatchDropdown.classList.add('hidden');
            }
        });

        colorSwatches.forEach(swatch => {
            swatch.addEventListener('click', (e) => {
                e.stopPropagation();
                if (swatch.classList.contains('color-swatch-reset')) {
                    this.setWindowColor(null);
                } else {
                    const color = swatch.getAttribute('data-color');
                    this.setWindowColor(color);
                }
                colorSwatchDropdown.classList.add('hidden');
            });
        });

        // Window focus
        this.element.addEventListener('mousedown', () => {
            window.windowManager.focusWindow(this.id);
        });

        // Dragging
        titleBar.addEventListener('mousedown', (e) => {
            if (e.target === titleBar || e.target.classList.contains('window-title')) {
                e.stopPropagation(); // Prevent pan from interfering
                window.windowManager.startDrag(this.id, e);
            }
        });

        // Resizing
        const resizeHandles = this.element.querySelectorAll('.resize-handle');
        resizeHandles.forEach(handle => {
            handle.addEventListener('mousedown', (e) => {
                e.stopPropagation();
                const direction = handle.getAttribute('data-direction');
                window.windowManager.startResize(this.id, direction, e);
            });
        });
    }

    handleTrafficLight(action) {
        switch (action) {
            case 'close':
                window.windowManager.closeWindow(this.id);
                break;
            case 'minimize':
                this.minimize();
                break;
            case 'maximize':
                this.toggleFullscreen();
                break;
        }
    }

    navigate(input) {
        let url = input.trim();

        // Check if it's a valid URL
        if (!url.includes('.') && !url.startsWith('http')) {
            // Search with Google
            url = `https://www.google.com/search?q=${encodeURIComponent(url)}`;
        } else if (!url.startsWith('http://') && !url.startsWith('https://')) {
            url = 'https://' + url;
        }

        const activeTab = this.tabs[this.activeTabIndex];
        if (activeTab) {
            activeTab.navigate(url);
        }
    }

    setWindowColor(color) {
        this.windowColor = color;
        const titleBar = this.element.querySelector('.title-bar');
        const tabBar = this.element.querySelector('.tab-bar');
        const navBar = this.element.querySelector('.nav-bar');

        if (color) {
            // Apply the color to window elements
            titleBar.style.background = color;
            tabBar.style.background = this.adjustColorBrightness(color, -10);
            navBar.style.background = this.adjustColorBrightness(color, -5);
        } else {
            // Reset to default
            titleBar.style.background = '';
            tabBar.style.background = '';
            navBar.style.background = '';
        }

        // Save state to history when color changes
        if (window.windowManager) {
            window.windowManager.saveStateToHistory();
        }
    }

    adjustColorBrightness(color, percent) {
        // Convert hex to RGB
        const num = parseInt(color.replace("#", ""), 16);
        const amt = Math.round(2.55 * percent);
        const R = Math.max(0, Math.min(255, (num >> 16) + amt));
        const G = Math.max(0, Math.min(255, ((num >> 8) & 0x00FF) + amt));
        const B = Math.max(0, Math.min(255, (num & 0x0000FF) + amt));
        return "#" + (0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1);
    }

    minimize() {
        this.isMinimized = true;
        this.element.classList.add('minimized');
        window.windowManager.updateDock();
    }

    restore() {
        this.isMinimized = false;
        this.element.classList.remove('minimized');
        window.windowManager.focusWindow(this.id);
        window.windowManager.updateDock();
    }

    toggleMaximize() {
        this.isMaximized = !this.isMaximized;
        if (this.isMaximized) {
            this.element.classList.add('maximized');
        } else {
            this.element.classList.remove('maximized');
        }
    }

    toggleFullscreen() {
        this.isFullscreen = !this.isFullscreen;
        if (this.isFullscreen) {
            this.element.classList.add('fullscreen');
            // Hide all other windows
            window.windowManager.windows.forEach(win => {
                if (win !== this) {
                    win.element.style.display = 'none';
                }
            });
            // Hide UI elements
            document.getElementById('electron-controls').style.display = 'none';
            document.getElementById('sidebar').style.display = 'none';
            document.getElementById('sidebar-toggle').style.display = 'none';
            document.getElementById('right-toolbar').style.display = 'none';
            document.getElementById('zoom-controls').style.display = 'none';
        } else {
            this.exitFullscreen();
        }
    }

    exitFullscreen() {
        this.isFullscreen = false;
        this.element.classList.remove('fullscreen');
        // Show all windows again
        window.windowManager.windows.forEach(win => {
            if (win.isMinimized) {
                win.element.style.display = 'none';
            } else {
                win.element.style.display = 'flex';
            }
        });
        // Show UI elements
        document.getElementById('electron-controls').style.display = 'flex';
        const sidebar = document.getElementById('sidebar');
        if (!sidebar.classList.contains('hidden')) {
            sidebar.style.display = 'flex';
        }
        document.getElementById('sidebar-toggle').style.display = 'flex';
        document.getElementById('right-toolbar').style.display = 'flex';
        // Restore zoom controls based on settings
        const showZoomControls = localStorage.getItem('antitabs-settings');
        if (showZoomControls) {
            try {
                const settings = JSON.parse(showZoomControls);
                if (settings.showZoomControls !== false) {
                    document.getElementById('zoom-controls').style.display = 'flex';
                }
            } catch (e) {
                document.getElementById('zoom-controls').style.display = 'flex';
            }
        } else {
            document.getElementById('zoom-controls').style.display = 'flex';
        }
    }

    setPosition(x, y) {
        this.x = x;
        this.y = y;
        if (!this.isMaximized) {
            this.element.style.left = `${x}px`;
            this.element.style.top = `${y}px`;
        }
    }

    setSize(width, height) {
        this.width = width;
        this.height = height;
        if (!this.isMaximized) {
            this.element.style.width = `${width}px`;
            this.element.style.height = `${height}px`;
        }
    }

    setZIndex(z) {
        this.zIndex = z;
        this.element.style.zIndex = z;
    }

    activate() {
        this.element.classList.add('active');
    }

    deactivate() {
        this.element.classList.remove('active');
    }

    destroy() {
        this.tabs.forEach(tab => tab.destroy());
        this.element.remove();
    }
}
