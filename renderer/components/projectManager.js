class ProjectManager {
    constructor() {
        this.currentProject = null;
        this.projects = this.loadProjects();
        this.dashboardVisible = true;

        this.createDashboard();
        this.attachEventListeners();

        // Always show dashboard on startup (removed auto-load)
        // this.loadLastProject();
    }

    loadLastProject() {
        const lastProjectId = localStorage.getItem('antitabs-last-project');
        if (lastProjectId) {
            const project = this.projects.find(p => p.id === lastProjectId);
            if (project) {
                // Automatically open the last project
                this.openProject(lastProjectId);
            }
        }
    }

    saveLastProject(projectId) {
        localStorage.setItem('antitabs-last-project', projectId);
    }

    createDashboard() {
        const dashboard = document.createElement('div');
        dashboard.id = 'project-dashboard';
        dashboard.className = 'project-dashboard';

        dashboard.innerHTML = `
            <div class="dashboard-container">
                <div class="dashboard-header">
                    <h1>AntiTabs Projects</h1>
                    <button id="new-project-btn" class="primary-button">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="10" y1="4" x2="10" y2="16"/>
                            <line x1="4" y1="10" x2="16" y2="10"/>
                        </svg>
                        New Project
                    </button>
                </div>
                <div class="projects-grid" id="projects-grid">
                    <!-- Projects will be added here -->
                </div>
            </div>
        `;

        document.body.appendChild(dashboard);
        this.dashboardElement = dashboard;
        this.renderProjects();
    }

    renderProjects() {
        const grid = document.getElementById('projects-grid');
        grid.innerHTML = '';

        this.projects.forEach(project => {
            const card = document.createElement('div');
            card.className = 'project-card';
            card.dataset.projectId = project.id;

            const lastModified = new Date(project.lastModified).toLocaleDateString();
            const windowCount = project.windows ? project.windows.length : 0;

            card.innerHTML = `
                <div class="project-thumbnail">
                    <div class="project-icon">
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="3" y="3" width="18" height="18" rx="2"/>
                            <line x1="9" y1="3" x2="9" y2="21"/>
                            <line x1="3" y1="9" x2="21" y2="9"/>
                        </svg>
                    </div>
                </div>
                <div class="project-info">
                    <h3 class="project-name">${project.name}</h3>
                    <p class="project-meta">${windowCount} windows • ${lastModified}</p>
                </div>
                <div class="project-actions">
                    <button class="open-project-btn" data-project-id="${project.id}">Open</button>
                    <button class="delete-project-btn" data-project-id="${project.id}">Delete</button>
                </div>
            `;

            grid.appendChild(card);
        });

        // Add empty state if no projects
        if (this.projects.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <rect x="3" y="3" width="18" height="18" rx="2"/>
                        <line x1="12" y1="8" x2="12" y2="16"/>
                        <line x1="8" y1="12" x2="16" y2="12"/>
                    </svg>
                    <h3>No projects yet</h3>
                    <p>Create your first project to get started</p>
                </div>
            `;
        }
    }

    attachEventListeners() {
        // Use event delegation on dashboard element
        this.dashboardElement.addEventListener('click', (e) => {
            // New project button
            const newBtn = e.target.closest('#new-project-btn');
            if (newBtn) {
                e.preventDefault();
                e.stopPropagation();
                this.createNewProject();
                return;
            }

            // Open project
            const openBtn = e.target.closest('.open-project-btn');
            if (openBtn) {
                e.preventDefault();
                e.stopPropagation();
                const projectId = openBtn.dataset.projectId;
                this.openProject(projectId);
                return;
            }

            // Delete project
            const deleteBtn = e.target.closest('.delete-project-btn');
            if (deleteBtn) {
                e.preventDefault();
                e.stopPropagation();
                const projectId = deleteBtn.dataset.projectId;
                this.deleteProject(projectId);
                return;
            }
        });
    }

    async createNewProject() {
        const name = await window.customModal.prompt('Enter project name:', `Project ${this.projects.length + 1}`);
        if (!name || name.trim() === '') return;

        const project = {
            id: Date.now().toString(),
            name: name.trim(),
            created: Date.now(),
            lastModified: Date.now(),
            windows: [],
            canvasState: {
                zoom: 1.0,
                panX: 0,
                panY: 0
            }
        };

        this.projects.push(project);
        this.saveProjects();
        this.renderProjects();

        // Automatically open the newly created project
        this.openProject(project.id);
    }

    openProject(projectId) {
        const project = this.projects.find(p => p.id === projectId);
        if (!project) return;

        this.currentProject = project;
        this.saveLastProject(projectId);
        this.hideDashboard();
        this.updateSidebarTitle();

        // Notify the window manager to load this project
        if (window.windowManager) {
            window.windowManager.loadProject(project);
        }
    }

    updateSidebarTitle() {
        const sidebarTitle = document.querySelector('.sidebar-header h3');
        if (sidebarTitle && this.currentProject) {
            let projectName = this.currentProject.name;
            // Truncate to 10 characters with ellipsis
            if (projectName.length > 10) {
                projectName = projectName.substring(0, 10) + '...';
            }
            sidebarTitle.textContent = projectName;
            sidebarTitle.title = this.currentProject.name; // Show full name on hover
        }
    }

    async deleteProject(projectId) {
        const confirmed = await window.customModal.confirm('Delete Project', 'Are you sure you want to delete this project? This action cannot be undone.');
        if (!confirmed) return;

        this.projects = this.projects.filter(p => p.id !== projectId);
        this.saveProjects();
        this.renderProjects();
    }

    saveCurrentProject() {
        if (!this.currentProject || !window.windowManager) return;

        const project = this.projects.find(p => p.id === this.currentProject.id);
        if (!project) return;

        // Save canvas state
        project.windows = window.windowManager.serializeWindows();
        project.canvasState = {
            zoom: window.windowManager.zoom,
            panX: window.windowManager.panX,
            panY: window.windowManager.panY
        };
        project.lastModified = Date.now();

        this.saveProjects();
    }

    showDashboard() {
        this.dashboardVisible = true;
        this.dashboardElement.classList.remove('hidden');

        // Hide canvas UI elements but keep electron controls
        document.getElementById('desktop').style.display = 'none';
        document.getElementById('sidebar').style.display = 'none';
        document.getElementById('sidebar-toggle').style.display = 'none';
        document.getElementById('right-toolbar').style.display = 'none';
        document.getElementById('zoom-controls').style.display = 'none';
        // Keep electron controls visible
        document.getElementById('electron-controls').style.display = 'flex';
    }

    hideDashboard() {
        this.dashboardVisible = false;
        this.dashboardElement.classList.add('hidden');

        // Show canvas
        document.getElementById('desktop').style.display = 'block';
        document.getElementById('sidebar').style.display = 'flex';
        document.getElementById('sidebar-toggle').style.display = 'flex';
        document.getElementById('right-toolbar').style.display = 'flex';

        // Show zoom controls based on settings
        const settings = localStorage.getItem('antitabs-settings');
        if (settings) {
            try {
                const parsed = JSON.parse(settings);
                if (parsed.showZoomControls !== false) {
                    document.getElementById('zoom-controls').style.display = 'flex';
                }
            } catch (e) {
                document.getElementById('zoom-controls').style.display = 'flex';
            }
        } else {
            document.getElementById('zoom-controls').style.display = 'flex';
        }

        document.getElementById('electron-controls').style.display = 'flex';
    }

    loadProjects() {
        const saved = localStorage.getItem('antitabs-projects');
        if (saved) {
            try {
                return JSON.parse(saved);
            } catch (e) {
                console.error('Failed to load projects:', e);
                return [];
            }
        }
        return [];
    }

    saveProjects() {
        localStorage.setItem('antitabs-projects', JSON.stringify(this.projects));
    }

    // Instant save - called whenever any change happens
    instantSave() {
        if (this.currentProject && !this.dashboardVisible) {
            this.saveCurrentProject();
        }
    }
}
