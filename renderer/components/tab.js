class Tab {
    constructor(window, index, url) {
        this.window = window;
        this.index = index;
        this.url = url;
        this.title = 'New Tab';
        this.favicon = '';
        this.element = null;
        this.contentElement = null;
        this.webview = null;

        this.createTab();
        this.createContent();
        this.attachEventListeners();
    }

    createTab() {
        const tab = document.createElement('div');
        tab.className = 'tab';
        tab.dataset.index = this.index;
        tab.draggable = true;

        tab.innerHTML = `
            <img class="tab-favicon" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill='%23999' d='M8 0a8 8 0 100 16A8 8 0 008 0z'/%3E%3C/svg%3E" alt="">
            <span class="tab-title">New Tab</span>
            <div class="tab-close">
                <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" stroke-width="2">
                    <line x1="2" y1="2" x2="8" y2="8"/>
                    <line x1="8" y1="2" x2="2" y2="8"/>
                </svg>
            </div>
        `;

        this.element = tab;
    }

    createContent() {
        const content = document.createElement('div');
        content.className = 'tab-content';
        content.dataset.index = this.index;

        // Create webview
        const webview = document.createElement('webview');
        webview.src = this.url;
        webview.partition = 'persist:webview';
        webview.allowpopups = 'true';
        webview.webpreferences = 'contextIsolation=yes, javascript=yes';

        content.appendChild(webview);
        this.contentElement = content;
        this.webview = webview;

        this.attachWebviewListeners();
    }

    attachEventListeners() {
        // Tab click
        this.element.addEventListener('click', (e) => {
            if (!e.target.closest('.tab-close')) {
                this.window.switchTab(this.index);
            }
        });

        // Tab close button
        const closeBtn = this.element.querySelector('.tab-close');
        closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.window.closeTab(this.index);
        });

        // Tab dragging
        this.element.addEventListener('dragstart', (e) => {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('application/json', JSON.stringify({
                windowId: this.window.id,
                tabIndex: this.index,
                url: this.url,
                title: this.title
            }));
            // Add visual feedback
            this.element.style.opacity = '0.5';
        });

        this.element.addEventListener('dragend', (e) => {
            this.element.style.opacity = '1';

            // Check if dragged outside the window to create a new window
            const rect = this.window.element.getBoundingClientRect();
            const outsideWindow = e.clientX < rect.left || e.clientX > rect.right ||
                                e.clientY < rect.top || e.clientY > rect.bottom;

            if (outsideWindow && this.window.tabs.length > 1) {
                // Create new window with this tab
                const newWindow = window.windowManager.createWindow(
                    e.clientX - 700, // Center window around mouse
                    e.clientY - 50
                );

                // Navigate the new window's first tab to this tab's URL
                newWindow.tabs[0].navigate(this.url);

                // Close this tab from the original window
                this.window.closeTab(this.index);
            }
        });
    }

    attachWebviewListeners() {
        if (!this.webview) return;

        // Page title updated
        this.webview.addEventListener('page-title-updated', (e) => {
            this.title = e.title || 'Untitled';
            this.updateTitle();
            if (this.window.activeTabIndex === this.index) {
                this.window.updateTitle();
            }
        });

        // Page favicon updated
        this.webview.addEventListener('page-favicon-updated', (e) => {
            if (e.favicons && e.favicons.length > 0) {
                this.favicon = e.favicons[0];
                this.updateFavicon();
            }
        });

        // Navigation state changed
        this.webview.addEventListener('did-navigate', () => {
            this.url = this.webview.getURL();
            this.updateUrlBar();
            this.window.updateNavigationButtons();
        });

        this.webview.addEventListener('did-navigate-in-page', () => {
            this.url = this.webview.getURL();
            this.updateUrlBar();
            this.window.updateNavigationButtons();
        });

        // Loading started
        this.webview.addEventListener('did-start-loading', () => {
            this.element.classList.add('loading');
        });

        // Loading finished
        this.webview.addEventListener('did-stop-loading', () => {
            this.element.classList.remove('loading');
        });

        // Prevent fullscreen in webview
        this.webview.addEventListener('dom-ready', () => {
            this.webview.executeJavaScript(`
                // Override fullscreen API to prevent websites from going fullscreen
                document.addEventListener('fullscreenchange', function(e) {
                    if (document.fullscreenElement) {
                        document.exitFullscreen();
                    }
                }, true);

                document.addEventListener('webkitfullscreenchange', function(e) {
                    if (document.webkitFullscreenElement) {
                        document.webkitExitFullscreen();
                    }
                }, true);

                // Block fullscreen requests
                const originalRequestFullscreen = Element.prototype.requestFullscreen;
                Element.prototype.requestFullscreen = function() {
                    console.log('Fullscreen blocked');
                    return Promise.reject(new Error('Fullscreen not allowed'));
                };

                if (Element.prototype.webkitRequestFullscreen) {
                    Element.prototype.webkitRequestFullscreen = function() {
                        console.log('Webkit fullscreen blocked');
                        return Promise.reject(new Error('Fullscreen not allowed'));
                    };
                }
            `);
        });

        // Handle new window requests
        this.webview.addEventListener('new-window', (e) => {
            e.preventDefault();
            const newWindow = window.windowManager.createWindow();
            newWindow.tabs[0].navigate(e.url);
        });

        // Prevent enter-html-full-screen event
        this.webview.addEventListener('enter-html-full-screen', (e) => {
            e.preventDefault();
            this.webview.executeJavaScript('document.exitFullscreen()');
        });

        // Handle errors
        this.webview.addEventListener('did-fail-load', (e) => {
            if (e.errorCode !== -3) { // -3 is aborted, which is normal
                console.error('Failed to load:', e);
            }
        });
    }

    navigate(url) {
        this.url = url;
        if (this.webview) {
            this.webview.src = url;
        }
        this.updateUrlBar();
    }

    updateTitle() {
        const titleElement = this.element.querySelector('.tab-title');
        if (titleElement) {
            titleElement.textContent = this.title;
        }
    }

    updateFavicon() {
        const faviconElement = this.element.querySelector('.tab-favicon');
        if (faviconElement && this.favicon) {
            faviconElement.src = this.favicon;
        }
    }

    updateUrlBar() {
        if (this.window.activeTabIndex === this.index) {
            const urlBar = this.window.element.querySelector('.url-bar');
            if (urlBar) {
                urlBar.value = this.url;
            }
        }
    }

    activate() {
        this.element.classList.add('active');
        this.contentElement.classList.add('active');
        this.updateUrlBar();
    }

    deactivate() {
        this.element.classList.remove('active');
        this.contentElement.classList.remove('active');
    }

    destroy() {
        if (this.webview) {
            try {
                // Only stop if webview is ready
                if (this.webview.isConnected && this.webview.getWebContentsId) {
                    this.webview.stop();
                }
            } catch (e) {
                // Silently ignore if webview is not ready
            }
            // Remove from DOM
            this.webview.remove();
        }
        this.element.remove();
        this.contentElement.remove();
    }
}
