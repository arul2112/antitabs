class Settings {
    constructor() {
        this.modal = document.getElementById('settings-modal');
        this.themeSelect = document.getElementById('theme-select');
        this.bgColorPicker = document.getElementById('bg-color-picker');
        this.showZoomControls = document.getElementById('show-zoom-controls');
        this.zoomControls = document.getElementById('zoom-controls');

        this.themes = {
            dark: {
                bg1: '#0d0d0d',
                bg2: '#1a1a1a',
                accent: '#0066cc',
                isDark: true
            },
            light: {
                bg1: '#f0f0f0',
                bg2: '#ffffff',
                accent: '#0066cc',
                isDark: false
            },
            blue: {
                bg1: '#0a1929',
                bg2: '#132f4c',
                accent: '#66b2ff',
                isDark: true
            },
            purple: {
                bg1: '#1a0a2e',
                bg2: '#2d1b4e',
                accent: '#b794f6',
                isDark: true
            },
            green: {
                bg1: '#0a2e1a',
                bg2: '#1b4e2d',
                accent: '#4ade80',
                isDark: true
            }
        };

        this.loadSettings();
        this.attachEventListeners();
    }

    attachEventListeners() {
        // Settings button
        document.getElementById('settings-btn').addEventListener('click', () => {
            this.open();
        });

        // Close settings
        document.getElementById('close-settings').addEventListener('click', () => {
            this.close();
        });

        // Close on background click
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.close();
            }
        });

        // Theme select
        this.themeSelect.addEventListener('change', () => {
            this.applyTheme(this.themeSelect.value);
            this.saveSettings();
        });

        // Custom background color
        this.bgColorPicker.addEventListener('change', () => {
            this.applyCustomBackground(this.bgColorPicker.value);
            this.saveSettings();
        });

        // Zoom controls visibility
        this.showZoomControls.addEventListener('change', () => {
            this.toggleZoomControls(this.showZoomControls.checked);
            this.saveSettings();
        });
    }

    open() {
        this.modal.classList.remove('hidden');
    }

    close() {
        this.modal.classList.add('hidden');
    }

    applyTheme(themeName) {
        const theme = this.themes[themeName];
        if (!theme) return;

        document.body.style.background = `linear-gradient(135deg, ${theme.bg1} 0%, ${theme.bg2} 100%)`;
        document.documentElement.style.setProperty('--accent-color', theme.accent);

        // Apply light/dark mode class to body
        if (theme.isDark) {
            document.body.classList.remove('light-mode');
            document.body.classList.add('dark-mode');
        } else {
            document.body.classList.remove('dark-mode');
            document.body.classList.add('light-mode');
        }

        // Update bg color picker
        this.bgColorPicker.value = theme.bg1;
    }

    applyCustomBackground(color) {
        // Create a lighter variant for gradient
        const color2 = this.lightenColor(color, 20);
        document.body.style.background = `linear-gradient(135deg, ${color} 0%, ${color2} 100%)`;

        // Set theme to custom
        this.themeSelect.value = 'dark';
    }

    lightenColor(color, percent) {
        const num = parseInt(color.replace("#",""), 16);
        const amt = Math.round(2.55 * percent);
        const R = (num >> 16) + amt;
        const G = (num >> 8 & 0x00FF) + amt;
        const B = (num & 0x0000FF) + amt;
        return "#" + (0x1000000 + (R<255?R<1?0:R:255)*0x10000 +
            (G<255?G<1?0:G:255)*0x100 + (B<255?B<1?0:B:255))
            .toString(16).slice(1);
    }

    toggleZoomControls(show) {
        if (show) {
            this.zoomControls.classList.remove('hidden');
        } else {
            this.zoomControls.classList.add('hidden');
        }
    }

    saveSettings() {
        const settings = {
            theme: this.themeSelect.value,
            customBg: this.bgColorPicker.value,
            showZoomControls: this.showZoomControls.checked
        };
        localStorage.setItem('antitabs-settings', JSON.stringify(settings));
    }

    loadSettings() {
        const saved = localStorage.getItem('antitabs-settings');
        if (saved) {
            try {
                const settings = JSON.parse(saved);
                if (settings.theme) {
                    this.themeSelect.value = settings.theme;
                    this.applyTheme(settings.theme);
                }
                if (settings.customBg) {
                    this.bgColorPicker.value = settings.customBg;
                }
                if (settings.showZoomControls !== undefined) {
                    this.showZoomControls.checked = settings.showZoomControls;
                    this.toggleZoomControls(settings.showZoomControls);
                }
            } catch (e) {
                console.error('Failed to load settings:', e);
            }
        }
    }
}
