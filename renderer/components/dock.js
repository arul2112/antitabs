class Dock {
    constructor(windowManager) {
        this.windowManager = windowManager;
        this.element = document.getElementById('dock');
        this.windowList = document.getElementById('window-list');
        this.attachEventListeners();
        this.setupGlobalClickHandler();
    }

    setupGlobalClickHandler() {
        // Close menus when clicking outside (only set up once)
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.window-menu') && !e.target.closest('.window-menu-btn')) {
                document.querySelectorAll('.window-menu').forEach(m => m.classList.add('hidden'));
            }
        });
    }

    attachEventListeners() {
        const newWindowBtn = document.getElementById('new-window-btn');
        const cascadeBtn = document.getElementById('cascade-btn');
        const tileBtn = document.getElementById('tile-btn');
        const backBtn = document.getElementById('back-to-projects-btn');

        newWindowBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.windowManager.createWindow();
        });

        cascadeBtn.addEventListener('click', () => {
            this.windowManager.cascadeWindows();
        });

        tileBtn.addEventListener('click', () => {
            this.windowManager.tileWindows();
        });

        backBtn.addEventListener('click', () => {
            if (this.windowManager) {
                this.windowManager.backToDashboard();
            }
        });
    }

    updateWindowList(windows) {
        this.windowList.innerHTML = '';

        windows.forEach(win => {
            const windowItem = document.createElement('div');
            windowItem.className = 'window-item';
            windowItem.dataset.windowId = win.id;

            if (this.windowManager && win === this.windowManager.activeWindow) {
                windowItem.classList.add('active');
            }

            if (win.isMinimized) {
                windowItem.classList.add('minimized');
            }

            const syncEnabled = win.syncEnabled !== undefined ? win.syncEnabled : true;
            const isSelected = this.windowManager.selectedWindows.includes(win);
            const isHidden = win.isHidden || false;

            windowItem.innerHTML = `
                <div class="window-item-content">
                    <button class="window-hide-toggle ${isHidden ? 'hidden-state' : 'visible-state'}" title="${isHidden ? 'Show Window' : 'Hide Window'}">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            ${isHidden ?
                                '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>' :
                                '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>'
                            }
                        </svg>
                    </button>
                    <span class="window-name-label" contenteditable="false">${win.name}</span>
                    <button class="window-menu-btn" title="Window Options">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="12" cy="12" r="1"/>
                            <circle cx="12" cy="5" r="1"/>
                            <circle cx="12" cy="19" r="1"/>
                        </svg>
                    </button>
                </div>
                <div class="window-menu hidden">
                    <button class="menu-item rename-window-btn">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
                        </svg>
                        Rename
                    </button>
                    <button class="menu-item reload-window-btn">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="23 4 23 10 17 10"/>
                            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
                        </svg>
                        Reload
                    </button>
                    <button class="menu-item stop-window-btn">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                        </svg>
                        Stop Loading
                    </button>
                    <button class="menu-item delete-window-btn">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"/>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        </svg>
                        Delete
                    </button>
                </div>
            `;

            // Hide toggle button
            const hideToggle = windowItem.querySelector('.window-hide-toggle');
            hideToggle.addEventListener('click', (e) => {
                e.stopPropagation();
                win.isHidden = !win.isHidden;

                if (win.isHidden) {
                    win.element.style.visibility = 'hidden';
                } else {
                    win.element.style.visibility = 'visible';
                }

                this.updateWindowList(this.windowManager.windows);
            });

            // Click on window name to zoom to window
            const nameLabel = windowItem.querySelector('.window-name-label');
            nameLabel.addEventListener('click', (e) => {
                e.stopPropagation();
                // Only zoom if not in edit mode
                if (nameLabel.getAttribute('contenteditable') === 'false' && this.windowManager) {
                    this.windowManager.zoomToWindow(win);
                }
            });
            nameLabel.style.cursor = 'pointer';

            // Handle contenteditable blur and keydown
            nameLabel.addEventListener('blur', (e) => {
                const newName = e.target.textContent.trim();
                if (newName) {
                    win.name = newName;
                }
                nameLabel.textContent = win.name;
                nameLabel.setAttribute('contenteditable', 'false');
            });

            nameLabel.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    e.target.blur();
                } else if (e.key === 'Escape') {
                    nameLabel.textContent = win.name;
                    nameLabel.setAttribute('contenteditable', 'false');
                    nameLabel.blur();
                }
            });

            // Menu button toggle
            const menuBtn = windowItem.querySelector('.window-menu-btn');
            const menu = windowItem.querySelector('.window-menu');

            menuBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                // Close all other menus
                document.querySelectorAll('.window-menu').forEach(m => {
                    if (m !== menu) m.classList.add('hidden');
                });

                // Position menu next to the button
                const rect = menuBtn.getBoundingClientRect();
                menu.style.left = `${rect.right + 8}px`;
                menu.style.top = `${rect.top}px`;

                menu.classList.toggle('hidden');
            });

            // Menu actions
            const renameBtn = windowItem.querySelector('.rename-window-btn');
            renameBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                menu.classList.add('hidden');
                // Enable editing mode
                nameLabel.setAttribute('contenteditable', 'true');
                nameLabel.focus();
                // Select all text
                const range = document.createRange();
                range.selectNodeContents(nameLabel);
                const selection = window.getSelection();
                selection.removeAllRanges();
                selection.addRange(range);
            });

            const reloadBtn = windowItem.querySelector('.reload-window-btn');
            reloadBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                menu.classList.add('hidden');
                win.tabs.forEach(tab => {
                    if (tab.webview) {
                        tab.webview.reload();
                    }
                });
            });

            const stopBtn = windowItem.querySelector('.stop-window-btn');
            stopBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                menu.classList.add('hidden');
                win.tabs.forEach(tab => {
                    if (tab.webview) {
                        tab.webview.stop();
                    }
                });
            });

            const deleteBtn = windowItem.querySelector('.delete-window-btn');
            deleteBtn.addEventListener('click', async (e) => {
                e.stopPropagation();
                menu.classList.add('hidden');
                const confirmed = await window.customModal.confirm('Delete Window', 'Are you sure you want to delete this window?');
                if (confirmed && this.windowManager) {
                    this.windowManager.closeWindow(win.id);
                }
            });

            this.windowList.appendChild(windowItem);
        });
    }
}
