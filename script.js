document.addEventListener('DOMContentLoaded', () => {
    // --- 1. STATE MANAGEMENT & LOCAL STORAGE ---
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    let categories = JSON.parse(localStorage.getItem('categories')) || ['Personal', 'Work', 'Study'];
    let categoryChartInstance, completionChartInstance;

    // --- 2. SELECTORS ---
    const themeToggles = document.querySelectorAll('input[type="checkbox"][id^="theme-toggle"]');
    const pages = document.querySelectorAll('.page');
    const navLinks = document.querySelectorAll('.nav-link');
    const addTaskFab = document.getElementById('addTaskFab');
    const taskModal = document.getElementById('taskModal');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const taskForm = document.getElementById('taskForm');
    const taskListContainer = document.getElementById('taskList');
    const searchInput = document.getElementById('searchInput');
    const categoryFilter = document.getElementById('categoryFilter');
    const priorityFilter = document.getElementById('priorityFilter');
    const statusFilter = document.getElementById('statusFilter');

    // Settings Page
    const newCategoryInput = document.getElementById('newCategoryInput');
    const addCategoryBtn = document.getElementById('addCategoryBtn');
    const categoryListContainer = document.getElementById('categoryList');
    const exportDataBtn = document.getElementById('exportDataBtn');
    const clearDataBtn = document.getElementById('clearDataBtn');
    
    // Mobile Nav
    const menuButton = document.getElementById('menuButton');
    const mainNav = document.getElementById('mainNav');
    const navOverlay = document.getElementById('navOverlay');


    // --- 3. CORE FUNCTIONS ---
    const saveTasks = () => localStorage.setItem('tasks', JSON.stringify(tasks));
    const saveCategories = () => localStorage.setItem('categories', JSON.stringify(categories));

    const handleThemeChange = (e) => {
        const isChecked = e.target.checked;
        document.body.dataset.theme = isChecked ? 'dark' : 'light';
        localStorage.setItem('theme', document.body.dataset.theme);
        themeToggles.forEach(toggle => toggle.checked = isChecked);
    };

    const loadTheme = () => {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.body.dataset.theme = savedTheme;
        themeToggles.forEach(toggle => toggle.checked = (savedTheme === 'dark'));
    };

    // --- 4. NAVIGATION / ROUTING ---
    const showPage = (pageId) => {
        pages.forEach(page => {
            page.classList.toggle('active', page.id === pageId);
        });
        navLinks.forEach(link => {
            link.classList.toggle('active', link.dataset.page === pageId);
        });
        
        // Re-render data when a page is shown
        if (pageId === 'dashboard') renderDashboard();
        if (pageId === 'tasks') renderTasks();
        if (pageId === 'analytics') renderAnalytics();
        if (pageId === 'settings') renderSettings();

        // Close mobile nav if open
        mainNav.classList.remove('open');
        navOverlay.classList.remove('open');
    };

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const pageId = link.dataset.page;
            window.location.hash = pageId;
            showPage(pageId);
        });
    });

    // --- 5. RENDERING FUNCTIONS ---
    const populateCategorySelects = () => {
        const selects = [document.getElementById('taskCategory'), categoryFilter];
        selects.forEach(select => {
            if(select.id === 'categoryFilter') {
                select.innerHTML = '<option value="all">All Categories</option>';
            } else {
                select.innerHTML = '';
            }
            categories.forEach(cat => {
                const option = document.createElement('option');
                option.value = cat;
                option.textContent = cat;
                select.appendChild(option);
            });
        });
    };

    const renderTasks = () => {
        taskListContainer.innerHTML = '';
        
        const searchTerm = searchInput.value.toLowerCase();
        const catFilter = categoryFilter.value;
        const prioFilter = priorityFilter.value;
        const statFilter = statusFilter.value;

        const filteredTasks = tasks.filter(task => {
            const matchesSearch = task.title.toLowerCase().includes(searchTerm) || task.description.toLowerCase().includes(searchTerm);
            const matchesCategory = catFilter === 'all' || task.category === catFilter;
            const matchesPriority = prioFilter === 'all' || task.priority === prioFilter;
            const matchesStatus = statFilter === 'all' || (statFilter === 'completed' && task.completed) || (statFilter === 'pending' && !task.completed);
            return matchesSearch && matchesCategory && matchesPriority && matchesStatus;
        });

        if (filteredTasks.length === 0) {
            taskListContainer.innerHTML = '<p style="text-align:center; color: var(--text-secondary-color);">No tasks found. Try adjusting your filters or add a new task!</p>';
            return;
        }

        filteredTasks.forEach(task => {
            const item = document.createElement('div');
            item.className = `task-list-item ${task.completed ? 'completed' : ''}`;
            item.dataset.id = task.id;
            
            item.innerHTML = `
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
                <div class="task-info">
                    <div class="task-title">${task.title}</div>
                    <div class="task-meta">
                       <span><i class="priority-indicator priority-${task.priority}"></i> ${task.priority}</span>
                       ${task.dueDate ? `<span>Due: ${new Date(task.dueDate).toLocaleDateString()}</span>` : ''}
                       <span>Category: ${task.category}</span>
                    </div>
                </div>
                <div class="task-actions">
                    <button class="btn-icon edit-btn"><i class="material-icons">edit</i></button>
                    <button class="btn-icon delete-btn"><i class="material-icons">delete</i></button>
                </div>
            `;
            taskListContainer.appendChild(item);
        });
    };

    const renderDashboard = () => {
        const statsGrid = document.getElementById('statsGrid');
        const dailyProgress = document.getElementById('dailyProgress');
        const recentTasksList = document.getElementById('recentTasksList');

        const totalTasks = tasks.length;
        const today = new Date().setHours(0,0,0,0);
        const completedToday = tasks.filter(t => t.completed && new Date(t.completionDate).setHours(0,0,0,0) === today).length;
        const pendingTasks = tasks.filter(t => !t.completed).length;

        statsGrid.innerHTML = `
            <div class="card stat-card"><div class="value">${totalTasks}</div><div class="label">Total Tasks</div></div>
            <div class="card stat-card"><div class="value">${completedToday}</div><div class="label">Completed Today</div></div>
            <div class="card stat-card"><div class="value">${pendingTasks}</div><div class="label">Pending</div></div>
        `;
        
        const tasksForToday = tasks.filter(t => new Date(t.createdAt).setHours(0,0,0,0) === today || new Date(t.dueDate).setHours(0,0,0,0) === today);
        const completedForToday = tasksForToday.filter(t => t.completed).length;
        dailyProgress.value = tasksForToday.length > 0 ? (completedForToday / tasksForToday.length) * 100 : 0;

        recentTasksList.innerHTML = '';
        tasks.slice(-5).reverse().forEach(task => {
            const item = document.createElement('div');
            item.className = 'task-list-item';
            item.innerHTML = `<span style="margin-right: 1rem;">${task.completed ? '✅' : '⚪️'}</span> ${task.title}`;
            recentTasksList.appendChild(item);
        });
        if (tasks.length === 0) {
             recentTasksList.innerHTML = '<p style="text-align:center; color: var(--text-secondary-color);">No tasks yet. Click the "+" button to add one!</p>';
        }
    };
    
    const renderAnalytics = () => {
        // Category Distribution Chart
        const categoryCanvas = document.getElementById('categoryChart').getContext('2d');
        const categoryCounts = categories.reduce((acc, cat) => {
            acc[cat] = tasks.filter(t => t.category === cat).length;
            return acc;
        }, {});

        if(categoryChartInstance) categoryChartInstance.destroy();
        categoryChartInstance = new Chart(categoryCanvas, {
            type: 'pie',
            data: {
                labels: Object.keys(categoryCounts),
                datasets: [{
                    label: 'Tasks by Category',
                    data: Object.values(categoryCounts),
                    backgroundColor: ['#2196F3', '#FF9800', '#4CAF50', '#f44336', '#9c27b0', '#3f51b5'],
                }]
            },
            options: { responsive: true }
        });

        // Completion Trends Chart
        const completionCanvas = document.getElementById('completionChart').getContext('2d');
        const labels = [];
        const data = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const day = d.toLocaleDateString(undefined, { weekday: 'short' });
            labels.push(day);
            const count = tasks.filter(t => t.completed && new Date(t.completionDate).setHours(0,0,0,0) === d.setHours(0,0,0,0)).length;
            data.push(count);
        }

        if(completionChartInstance) completionChartInstance.destroy();
        completionChartInstance = new Chart(completionCanvas, {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Tasks Completed',
                    data,
                    backgroundColor: 'rgba(33, 150, 243, 0.5)',
                    borderColor: 'rgba(33, 150, 243, 1)',
                    borderWidth: 1
                }]
            },
            options: { scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
        });
    };
    
    const renderSettings = () => {
        populateCategorySelects();
        categoryListContainer.innerHTML = '';
        categories.forEach(cat => {
            const li = document.createElement('li');
            li.style.display = 'flex';
            li.style.justifyContent = 'space-between';
            li.style.padding = '0.5rem';
            li.style.borderBottom = '1px solid var(--border-color)';
            li.innerHTML = `
                <span>${cat}</span>
                <button class="btn-icon delete-category-btn" data-category="${cat}"><i class="material-icons">delete</i></button>
            `;
            categoryListContainer.appendChild(li);
        });
    }


    // --- 6. EVENT HANDLERS ---
    const openTaskModal = (task = null) => {
        taskForm.reset();
        populateCategorySelects();
        if (task) {
            document.getElementById('modalTitle').textContent = 'Edit Task';
            document.getElementById('taskId').value = task.id;
            document.getElementById('taskTitle').value = task.title;
            document.getElementById('taskDesc').value = task.description;
            document.getElementById('taskDueDate').value = task.dueDate;
            document.getElementById('taskPriority').value = task.priority;
            document.getElementById('taskCategory').value = task.category;
        } else {
            document.getElementById('modalTitle').textContent = 'Add New Task';
            document.getElementById('taskId').value = '';
        }
        taskModal.style.display = 'flex';
    };

    const closeTaskModal = () => {
        taskModal.style.display = 'none';
    };

    addTaskFab.addEventListener('click', () => openTaskModal());
    closeModalBtn.addEventListener('click', closeTaskModal);
    window.addEventListener('click', (e) => {
        if (e.target == taskModal) closeTaskModal();
    });

    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('taskId').value;
        const taskData = {
            title: document.getElementById('taskTitle').value,
            description: document.getElementById('taskDesc').value,
            dueDate: document.getElementById('taskDueDate').value,
            priority: document.getElementById('taskPriority').value,
            category: document.getElementById('taskCategory').value,
        };

        if (id) { // Editing existing task
            const taskIndex = tasks.findIndex(t => t.id == id);
            tasks[taskIndex] = { ...tasks[taskIndex], ...taskData };
        } else { // Creating new task
            tasks.push({
                ...taskData,
                id: Date.now(),
                completed: false,
                createdAt: new Date().toISOString()
            });
        }

        saveTasks();
        renderTasks();
        renderDashboard();
        closeTaskModal();
    });

    taskListContainer.addEventListener('click', (e) => {
        const target = e.target;
        const taskItem = target.closest('.task-list-item');
        if (!taskItem) return;

        const taskId = taskItem.dataset.id;
        const task = tasks.find(t => t.id == taskId);

        if (target.matches('.task-checkbox')) {
            task.completed = target.checked;
            task.completionDate = task.completed ? new Date().toISOString() : null;
            saveTasks();
            renderTasks();
            renderDashboard();
        } else if (target.closest('.edit-btn')) {
            openTaskModal(task);
        } else if (target.closest('.delete-btn')) {
            if (confirm('Are you sure you want to delete this task?')) {
                tasks = tasks.filter(t => t.id != taskId);
                saveTasks();
                renderTasks();
                renderDashboard();
            }
        }
    });
    
    // Filter event listeners
    [searchInput, categoryFilter, priorityFilter, statusFilter].forEach(el => {
        el.addEventListener('input', renderTasks);
    });

    // Settings Page event listeners
    addCategoryBtn.addEventListener('click', () => {
        const newCat = newCategoryInput.value.trim();
        if (newCat && !categories.includes(newCat)) {
            categories.push(newCat);
            saveCategories();
            renderSettings();
            newCategoryInput.value = '';
        }
    });
    
    categoryListContainer.addEventListener('click', (e) => {
        const deleteBtn = e.target.closest('.delete-category-btn');
        if(deleteBtn) {
            const catToDelete = deleteBtn.dataset.category;
            if(confirm(`Are you sure you want to delete the "${catToDelete}" category? This cannot be undone.`)){
                categories = categories.filter(c => c !== catToDelete);
                // Optionally, re-categorize tasks with the deleted category
                tasks.forEach(t => { if(t.category === catToDelete) t.category = categories[0] || 'Uncategorized' });
                saveCategories();
                saveTasks();
                renderSettings();
            }
        }
    });
    
    exportDataBtn.addEventListener('click', () => {
        const dataStr = JSON.stringify({ tasks, categories }, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'tasky-traky-data.json';
        a.click();
        URL.revokeObjectURL(url);
    });

    clearDataBtn.addEventListener('click', () => {
        if (confirm('WARNING: This will delete ALL tasks and categories permanently. Are you absolutely sure?')) {
            tasks = [];
            categories = ['Personal', 'Work', 'Study'];
            saveTasks();
            saveCategories();
            window.location.reload();
        }
    });

    // Mobile nav toggle
    menuButton.addEventListener('click', () => {
        mainNav.classList.toggle('open');
        navOverlay.classList.toggle('open');
    });
    navOverlay.addEventListener('click', () => {
        mainNav.classList.remove('open');
        navOverlay.classList.remove('open');
    });

    // --- 7. INITIALIZATION ---
    const init = () => {
        loadTheme();
        themeToggles.forEach(toggle => toggle.addEventListener('change', handleThemeChange));
        
        const initialPage = window.location.hash.substring(1) || 'dashboard';
        showPage(initialPage);
        
        // Initial renders
        populateCategorySelects();
        renderTasks();
        renderDashboard();
        renderSettings();
    };

    init();
});