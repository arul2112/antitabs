// Tab Manager - Handles advanced tab operations like dragging between windows

class TabManager {
    constructor() {
        this.draggedTab = null;
        this.attachEventListeners();
    }

    attachEventListeners() {
        // Handle tab drag and drop between windows
        document.addEventListener('dragover', (e) => {
            e.preventDefault();
        });

        document.addEventListener('drop', (e) => {
            e.preventDefault();
            // Handle tab drop to create new window if outside current window
        });
    }

    // Future: Implement tab dragging between windows
    moveTabToNewWindow(sourceWindow, tabIndex, x, y) {
        const tab = sourceWindow.tabs[tabIndex];
        if (!tab) return;

        // Create new window at drop position
        const newWindow = window.windowManager.createWindow(x, y, 1000, 700);

        // Move tab to new window
        // This would require refactoring tab ownership
        // For now, just create a new tab with the same URL
        newWindow.tabs[0].navigate(tab.url);
    }
}

// Initialize when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
    window.tabManager = new TabManager();
});
