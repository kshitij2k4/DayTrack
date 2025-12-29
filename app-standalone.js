/**
 * Daily Objectives Tracker - Standalone Application
 * Self-contained version with built-in task management
 */

// Predefined static daily tasks that come with the application
const DEFAULT_DAILY_TASKS = [
    { description: "🌅 Wake up at 6:00 AM", priority: "high", category: "morning" },
    { description: "⏰ No Snoozing", priority: "high", category: "morning" },
    { description: "💧 Drink 3L Water", priority: "high", category: "health" },
    { description: "🏋️ Gym / Workout", priority: "high", category: "fitness" },
    { description: "🧘 Stretching", priority: "medium", category: "fitness" },
    { description: "📖 Read 10 Pages", priority: "medium", category: "learning" },
    { description: "🧘‍♂️ Meditation (10–15 min)", priority: "medium", category: "wellness" },
    { description: "📚 Study / Learn 1 Hour", priority: "high", category: "learning" },
    { description: "🧴 Skincare Routine", priority: "low", category: "selfcare" },
    { description: "⭐ Practice One Skill", priority: "medium", category: "learning" },
    { description: "📵 Limit Social Media", priority: "medium", category: "habits" },
    { description: "🚫 No Alcohol / Smoking", priority: "high", category: "health" },
    { description: "💰 Track Daily Expenses", priority: "low", category: "finance" },
    { description: "🍎 Eat Healthy Meals", priority: "high", category: "health" },
    { description: "💤 Sleep Before 11 PM", priority: "high", category: "evening" },
    { description: "📝 Plan Tomorrow", priority: "medium", category: "evening" },
    { description: "🎯 Review Daily Goals", priority: "medium", category: "evening" },
    { description: "🙏 Gratitude (3 things)", priority: "medium", category: "wellness" },
    { description: "🧠 Brain Exercise / Coding Practice", priority: "medium", category: "learning" },
    { description: "🤝 Connect with Family", priority: "medium", category: "social" },
    { description: "🚶 10k Steps", priority: "medium", category: "fitness" },
    { description: "🗂️ Clean Workspace", priority: "low", category: "organization" }
];

class DailyObjectivesApp {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem('daily-tasks') || '[]');
        this.objectives = JSON.parse(localStorage.getItem('objectives') || '[]');
        this.taskStatuses = JSON.parse(localStorage.getItem('task-statuses') || '[]');
        this.currentWeekOffset = 0;
        this.showCategories = JSON.parse(localStorage.getItem('show-categories') || 'true');
        
        // Initialize with default tasks if no tasks exist
        if (this.tasks.length === 0) {
            this.initializeDefaultTasks();
        }
        
        // Convert date strings back to Date objects
        this.objectives.forEach(obj => {
            obj.date = new Date(obj.date);
            obj.createdAt = new Date(obj.createdAt);
            obj.updatedAt = new Date(obj.updatedAt);
            if (obj.completedAt) obj.completedAt = new Date(obj.completedAt);
        });
        
        this.tasks.forEach(task => {
            task.createdAt = new Date(task.createdAt);
            task.updatedAt = new Date(task.updatedAt);
        });
        
        this.taskStatuses.forEach(status => {
            status.date = new Date(status.date);
            if (status.completedAt) status.completedAt = new Date(status.completedAt);
        });
        
        this.init();
    }

    initializeDefaultTasks() {
        console.log('Initializing with default daily tasks...');
        DEFAULT_DAILY_TASKS.forEach(defaultTask => {
            const task = {
                id: this.generateId(),
                description: defaultTask.description,
                priority: defaultTask.priority,
                category: defaultTask.category,
                isDefault: true,
                createdAt: new Date(),
                updatedAt: new Date()
            };
            this.tasks.push(task);
        });
        this.saveData();
        this.showNotification('Welcome! Your daily objectives checklist has been loaded.', 'success');
    }

    resetToDefaultTasks() {
        if (confirm('This will replace all your daily tasks with the default checklist. Continue?')) {
            // Keep objectives and task statuses, only reset tasks
            this.tasks = [];
            this.initializeDefaultTasks();
            this.updateWeekView();
            this.updateProgress();
            this.showNotification('Daily tasks reset to default checklist!', 'success');
        }
    }

    init() {
        this.bindEvents();
        this.loadInitialData();
        this.setupKeyboardShortcuts();
    }

    // Data persistence
    saveData() {
        localStorage.setItem('daily-tasks', JSON.stringify(this.tasks));
        localStorage.setItem('objectives', JSON.stringify(this.objectives));
        localStorage.setItem('task-statuses', JSON.stringify(this.taskStatuses));
        localStorage.setItem('show-categories', JSON.stringify(this.showCategories));
    }

    // Task management
    createDailyTask(description, priority = 'medium', category = 'custom') {
        if (!description.trim()) {
            throw new Error('Task description cannot be empty');
        }

        const task = {
            id: this.generateId(),
            description: description.trim(),
            priority: priority,
            category: category,
            isDefault: false,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        this.tasks.push(task);
        this.saveData();
        return task;
    }

    createObjective(description, priority = 'medium', date = new Date()) {
        if (!description.trim()) {
            throw new Error('Objective description cannot be empty');
        }

        const objective = {
            id: this.generateId(),
            description: description.trim(),
            priority: priority,
            date: new Date(date),
            status: 'pending',
            createdAt: new Date(),
            updatedAt: new Date()
        };

        this.objectives.push(objective);
        this.saveData();
        return objective;
    }

    toggleTaskStatus(taskId, date) {
        const statusEntry = this.taskStatuses.find(s => 
            s.taskId === taskId && this.isSameDay(s.date, date)
        );

        let newStatus;
        if (statusEntry) {
            const currentStatus = statusEntry.status;
            newStatus = this.getNextStatus(currentStatus);
            statusEntry.status = newStatus;
            statusEntry.completedAt = newStatus === 'completed' ? new Date() : undefined;
        } else {
            newStatus = 'completed';
            this.taskStatuses.push({
                taskId: taskId,
                date: new Date(date),
                status: newStatus,
                completedAt: new Date()
            });
        }

        this.saveData();
        return newStatus;
    }

    toggleObjectiveStatus(objectiveId) {
        const objective = this.objectives.find(obj => obj.id === objectiveId);
        if (!objective) return;

        objective.status = this.getNextStatus(objective.status);
        objective.updatedAt = new Date();
        objective.completedAt = objective.status === 'completed' ? new Date() : undefined;

        this.saveData();
        return objective.status;
    }

    getTaskStatusForDate(taskId, date) {
        const statusEntry = this.taskStatuses.find(s => 
            s.taskId === taskId && this.isSameDay(s.date, date)
        );
        return statusEntry ? statusEntry.status : 'pending';
    }

    // Week management
    getWeekStart(date) {
        const d = new Date(date.getTime()); // Create a copy to avoid mutation
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        d.setDate(diff);
        // Normalize to start of day
        d.setHours(0, 0, 0, 0);
        return d;
    }

    getWeekEnd(date) {
        const weekStart = this.getWeekStart(date);
        const weekEnd = new Date(weekStart.getTime()); // Create a copy
        weekEnd.setDate(weekStart.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);
        return weekEnd;
    }

    getCurrentWeekData() {
        const today = new Date();
        const baseWeekStart = this.getWeekStart(today);
        const weekStart = new Date(baseWeekStart.getTime()); // Create a copy
        weekStart.setDate(baseWeekStart.getDate() + (this.currentWeekOffset * 7));
        
        const days = [];
        for (let i = 0; i < 7; i++) {
            const date = new Date(weekStart.getTime()); // Create a copy for each day
            date.setDate(weekStart.getDate() + i);
            
            const dailyTasks = this.tasks.map(task => ({
                task: task,
                status: this.getTaskStatusForDate(task.id, date),
                completedAt: this.getTaskCompletedAt(task.id, date)
            }));

            const objectives = this.objectives.filter(obj => 
                this.isSameDay(obj.date, date)
            );

            days.push({
                date: new Date(date.getTime()), // Ensure each day has its own date object
                dailyTasks: dailyTasks,
                objectives: objectives,
                isToday: this.isSameDay(date, today),
                dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
                dayNumber: date.getDate()
            });
        }

        return {
            startDate: new Date(weekStart.getTime()),
            endDate: this.getWeekEnd(weekStart),
            days: days
        };
    }

    getTaskCompletedAt(taskId, date) {
        const statusEntry = this.taskStatuses.find(s => 
            s.taskId === taskId && this.isSameDay(s.date, date)
        );
        return statusEntry?.completedAt;
    }

    navigateWeek(direction) {
        switch (direction) {
            case 'previous':
                this.currentWeekOffset--;
                break;
            case 'next':
                this.currentWeekOffset++;
                break;
            case 'current':
                this.currentWeekOffset = 0;
                break;
        }
        
        // Update the view after navigation
        this.updateWeekView();
        this.updateWeekTabs();
        this.updateProgress();
        
        return this.getCurrentWeekData();
    }

    getWeekTabs(range = 2) {
        const tabs = [];
        const today = new Date();
        
        // Create a wider range around the current viewed week
        const centerOffset = this.currentWeekOffset;
        const startRange = centerOffset - range;
        const endRange = centerOffset + range;
        
        for (let i = startRange; i <= endRange; i++) {
            const baseWeekStart = this.getWeekStart(today);
            const weekStart = new Date(baseWeekStart.getTime()); // Create a copy
            weekStart.setDate(baseWeekStart.getDate() + (i * 7));
            const weekEnd = this.getWeekEnd(weekStart);
            
            tabs.push({
                label: this.formatWeekRange(weekStart, weekEnd),
                startDate: new Date(weekStart.getTime()), // Create a copy
                endDate: new Date(weekEnd.getTime()), // Create a copy
                offset: i,
                isActive: i === this.currentWeekOffset
            });
        }
        
        return tabs;
    }

    formatWeekRange(startDate, endDate) {
        const startMonth = startDate.toLocaleDateString('en-US', { month: 'short' });
        const endMonth = endDate.toLocaleDateString('en-US', { month: 'short' });
        const startDay = startDate.getDate();
        const endDay = endDate.getDate();
        const year = endDate.getFullYear();

        if (startMonth === endMonth) {
            return `${startMonth} ${startDay}-${endDay}, ${year}`;
        } else {
            return `${startMonth} ${startDay} - ${endMonth} ${endDay}, ${year}`;
        }
    }

    // Progress calculation
    getDailyProgress(date = new Date()) {
        const dailyTasks = this.tasks.map(task => ({
            status: this.getTaskStatusForDate(task.id, date)
        }));

        const objectives = this.objectives.filter(obj => 
            this.isSameDay(obj.date, date)
        );

        const allItems = [...dailyTasks, ...objectives];
        const completed = allItems.filter(item => item.status === 'completed').length;
        const skipped = allItems.filter(item => item.status === 'skipped').length;
        const total = allItems.length;
        const effective = total - skipped;
        const percentage = effective > 0 ? Math.round((completed / effective) * 100) : 0;

        return {
            date: date,
            totalItems: total,
            completedItems: completed,
            skippedItems: skipped,
            percentage: percentage
        };
    }

    // Utility methods
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    isSameDay(date1, date2) {
        // Normalize both dates to local midnight to avoid timezone issues
        const d1 = new Date(date1.getFullYear(), date1.getMonth(), date1.getDate());
        const d2 = new Date(date2.getFullYear(), date2.getMonth(), date2.getDate());
        return d1.getTime() === d2.getTime();
    }

    getNextStatus(currentStatus) {
        const statusCycle = {
            'pending': 'completed',
            'completed': 'skipped',
            'skipped': 'pending'
        };
        return statusCycle[currentStatus] || 'pending';
    }

    // Event binding
    bindEvents() {
        // Quick add events
        document.getElementById('addTaskBtn').addEventListener('click', () => this.addDailyTask());
        document.getElementById('addObjectiveBtn').addEventListener('click', () => this.addObjective());
        
        // Enter key support
        document.getElementById('taskInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addDailyTask();
        });
        document.getElementById('objectiveInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addObjective();
        });

        // Week navigation
        document.getElementById('prevWeekBtn').addEventListener('click', () => {
            this.navigateWeek('previous');
        });
        document.getElementById('currentWeekBtn').addEventListener('click', () => {
            this.navigateWeek('current');
        });
        document.getElementById('nextWeekBtn').addEventListener('click', () => {
            this.navigateWeek('next');
        });

        // Jump to date functionality
        document.getElementById('jumpBtn').addEventListener('click', () => this.jumpToDate());
        document.getElementById('jumpToDate').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.jumpToDate();
        });

        // Analytics events
        document.getElementById('refreshChartsBtn').addEventListener('click', () => this.refreshCharts());
        document.getElementById('analyticsRange').addEventListener('change', () => this.refreshCharts());
        document.getElementById('chartType').addEventListener('change', () => this.refreshCharts());

        // Task management events
        document.getElementById('taskFilter').addEventListener('change', () => this.refreshTasksList());
        document.getElementById('taskSort').addEventListener('change', () => this.refreshTasksList());
        document.getElementById('addNewTaskBtn').addEventListener('click', () => this.showAddTaskForm());
        document.getElementById('selectAllTasksBtn').addEventListener('click', () => this.selectAllTasks());
        document.getElementById('deselectAllTasksBtn').addEventListener('click', () => this.deselectAllTasks());
        document.getElementById('deleteSelectedTasksBtn').addEventListener('click', () => this.deleteSelectedTasks());
        document.getElementById('editTaskForm').addEventListener('submit', (e) => this.saveTaskEdit(e));
        document.getElementById('cancelEditTaskBtn').addEventListener('click', () => this.closeModal('editTaskModal'));

        // Modal events
        document.getElementById('settingsBtn').addEventListener('click', () => this.openModal('settingsModal'));
        document.getElementById('exportBtn').addEventListener('click', () => this.openModal('exportModal'));
        document.getElementById('analyticsBtn').addEventListener('click', () => this.openAnalytics());
        document.getElementById('manageTasksBtn').addEventListener('click', () => this.openTaskManager());
        document.getElementById('closeSettingsModal').addEventListener('click', () => this.closeModal('settingsModal'));
        document.getElementById('closeExportModal').addEventListener('click', () => this.closeModal('exportModal'));
        document.getElementById('closeAnalyticsModal').addEventListener('click', () => this.closeModal('analyticsModal'));
        document.getElementById('closeManageTasksModal').addEventListener('click', () => this.closeModal('manageTasksModal'));
        document.getElementById('closeEditTaskModal').addEventListener('click', () => this.closeModal('editTaskModal'));

        // Export events
        document.getElementById('exportJsonBtn').addEventListener('click', () => this.exportData('json'));
        document.getElementById('exportCsvBtn').addEventListener('click', () => this.exportData('csv'));
        document.getElementById('resetDataBtn').addEventListener('click', () => this.resetData());
        document.getElementById('resetToDefaultBtn').addEventListener('click', () => this.resetToDefaultTasks());
        document.getElementById('toggleCategoriesBtn').addEventListener('click', () => this.toggleCategories());

        // Close modals on outside click
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModal(e.target.id);
            }
        });
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch(e.key) {
                    case 't':
                        e.preventDefault();
                        document.getElementById('taskInput').focus();
                        break;
                    case 'o':
                        e.preventDefault();
                        document.getElementById('objectiveInput').focus();
                        break;
                    case 'e':
                        e.preventDefault();
                        this.openModal('exportModal');
                        break;
                    case ',':
                        e.preventDefault();
                        this.openModal('settingsModal');
                        break;
                }
            }
            
            if (e.altKey) {
                switch(e.key) {
                    case 'ArrowLeft':
                        e.preventDefault();
                        this.navigateWeek('previous');
                        break;
                    case 'ArrowRight':
                        e.preventDefault();
                        this.navigateWeek('next');
                        break;
                    case 'ArrowUp':
                        e.preventDefault();
                        this.navigateWeek('current');
                        break;
                }
            }
        });
    }

    loadInitialData() {
        this.updateWeekView();
        this.updateProgress();
        this.updateWeekTabs();
        this.updateSettingsUI();
    }

    // UI Methods
    addDailyTask() {
        const input = document.getElementById('taskInput');
        const priority = document.getElementById('taskPriority').value;
        const description = input.value.trim();

        if (!description) {
            this.showNotification('Please enter a task description', 'error');
            return;
        }

        try {
            this.createDailyTask(description, priority);
            input.value = '';
            this.showNotification('Daily task added successfully!', 'success');
            this.updateWeekView();
            // Only update progress if we're viewing the current week
            if (this.currentWeekOffset === 0) {
                this.updateProgress();
            }
        } catch (error) {
            this.showNotification(`Error: ${error.message}`, 'error');
        }
    }

    addObjective() {
        const input = document.getElementById('objectiveInput');
        const priority = document.getElementById('objectivePriority').value;
        const description = input.value.trim();

        if (!description) {
            this.showNotification('Please enter an objective description', 'error');
            return;
        }

        try {
            const today = new Date();
            this.createObjective(description, priority, today);
            input.value = '';
            this.showNotification('Objective added successfully!', 'success');
            this.updateWeekView();
            // Only update progress if we're viewing the current week
            if (this.currentWeekOffset === 0) {
                this.updateProgress();
            }
        } catch (error) {
            this.showNotification(`Error: ${error.message}`, 'error');
        }
    }

    updateWeekView() {
        const weekData = this.getCurrentWeekData();
        const weekGrid = document.getElementById('weekGrid');
        
        // Create table-style layout with tasks on left and checkboxes for each day
        weekGrid.innerHTML = this.renderWeekTable(weekData);
        this.bindItemClickHandlers();
    }

    renderWeekTable(weekData) {
        // Get all tasks and objectives for the week
        const allTasks = this.tasks;
        const allObjectives = this.getAllObjectivesForWeek(weekData);
        
        return `
            <div class="week-table">
                <!-- Header row with days -->
                <div class="week-header">
                    <div class="task-column-header">Tasks & Objectives</div>
                    ${weekData.days.map(day => `
                        <div class="day-column-header ${day.isToday ? 'today' : ''}">
                            <div class="day-name">${day.dayName}</div>
                            <div class="day-date">${day.dayNumber}</div>
                        </div>
                    `).join('')}
                </div>
                
                <!-- Daily Tasks Section -->
                ${this.showCategories ? this.renderTaskTableByCategory(allTasks, weekData) : this.renderTaskTableFlat(allTasks, weekData)}
                
                <!-- Objectives Section -->
                ${allObjectives.length > 0 ? this.renderObjectivesTable(allObjectives, weekData) : ''}
            </div>
        `;
    }

    getAllObjectivesForWeek(weekData) {
        const weekObjectives = [];
        weekData.days.forEach(day => {
            day.objectives.forEach(obj => {
                if (!weekObjectives.find(existing => existing.id === obj.id)) {
                    weekObjectives.push(obj);
                }
            });
        });
        return weekObjectives;
    }

    renderTaskTableByCategory(tasks, weekData) {
        const categories = {
            morning: { name: '🌅 Morning', tasks: [] },
            health: { name: '💪 Health', tasks: [] },
            fitness: { name: '🏋️ Fitness', tasks: [] },
            learning: { name: '📚 Learning', tasks: [] },
            wellness: { name: '🧘 Wellness', tasks: [] },
            selfcare: { name: '✨ Self Care', tasks: [] },
            habits: { name: '🎯 Habits', tasks: [] },
            finance: { name: '💰 Finance', tasks: [] },
            evening: { name: '🌙 Evening', tasks: [] },
            social: { name: '🤝 Social', tasks: [] },
            organization: { name: '🗂️ Organization', tasks: [] },
            custom: { name: '📝 Custom', tasks: [] }
        };

        // Group tasks by category
        tasks.forEach(task => {
            const category = task.category || 'custom';
            if (categories[category]) {
                categories[category].tasks.push(task);
            } else {
                categories.custom.tasks.push(task);
            }
        });

        // Render each category
        return Object.entries(categories)
            .filter(([key, category]) => category.tasks.length > 0)
            .map(([key, category]) => `
                <div class="task-category-section">
                    <div class="category-row">
                        <div class="category-header-cell">${category.name}</div>
                        ${weekData.days.map(() => '<div class="day-cell category-spacer"></div>').join('')}
                    </div>
                    ${category.tasks.map(task => this.renderTaskRow(task, weekData)).join('')}
                </div>
            `).join('');
    }

    renderTaskTableFlat(tasks, weekData) {
        return `
            <div class="task-section">
                ${tasks.map(task => this.renderTaskRow(task, weekData)).join('')}
            </div>
        `;
    }

    renderTaskRow(task, weekData) {
        return `
            <div class="task-row">
                <div class="task-cell">
                    <div class="task-info">
                        <div class="priority-indicator priority-${task.priority}"></div>
                        <span class="task-description">${task.description}</span>
                        ${task.isDefault ? '<span class="default-badge">Default</span>' : ''}
                    </div>
                </div>
                ${weekData.days.map(day => {
                    const status = this.getTaskStatusForDate(task.id, day.date);
                    return `
                        <div class="day-cell" data-day="${day.dayName}">
                            <div class="task-checkbox ${status}" 
                                 data-type="task" 
                                 data-id="${task.id}" 
                                 data-date="${day.date.toISOString()}"
                                 title="Click to cycle: ${status} → ${this.getNextStatus(status)}">
                                ${this.getStatusIcon(status)}
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    renderObjectivesTable(objectives, weekData) {
        return `
            <div class="objectives-section">
                <div class="category-row">
                    <div class="category-header-cell">🎯 Today's Objectives</div>
                    ${weekData.days.map(() => '<div class="day-cell category-spacer"></div>').join('')}
                </div>
                ${objectives.map(objective => this.renderObjectiveRow(objective, weekData)).join('')}
            </div>
        `;
    }

    renderObjectiveRow(objective, weekData) {
        return `
            <div class="objective-row">
                <div class="task-cell">
                    <div class="task-info">
                        <div class="priority-indicator priority-${objective.priority}"></div>
                        <span class="task-description">${objective.description}</span>
                        <span class="objective-badge">Objective</span>
                    </div>
                </div>
                ${weekData.days.map(day => {
                    const isObjectiveDay = this.isSameDay(objective.date, day.date);
                    if (isObjectiveDay) {
                        return `
                            <div class="day-cell" data-day="${day.dayName}">
                                <div class="task-checkbox ${objective.status}" 
                                     data-type="objective" 
                                     data-id="${objective.id}"
                                     title="Click to cycle: ${objective.status} → ${this.getNextStatus(objective.status)}">
                                    ${this.getStatusIcon(objective.status)}
                                </div>
                            </div>
                        `;
                    } else {
                        return `<div class="day-cell" data-day="${day.dayName}"><div class="task-checkbox disabled">—</div></div>`;
                    }
                }).join('')}
            </div>
        `;
    }

    getStatusIcon(status) {
        const icons = {
            'pending': '⬜',
            'completed': '✅',
            'skipped': '❌'
        };
        return icons[status] || '⬜';
    }

    bindItemClickHandlers() {
        document.querySelectorAll('.task-checkbox').forEach(item => {
            item.addEventListener('click', (e) => {
                if (e.currentTarget.classList.contains('disabled')) return;
                
                const type = e.currentTarget.dataset.type;
                const id = e.currentTarget.dataset.id;
                const date = e.currentTarget.dataset.date;
                
                this.toggleItemStatus(type, id, date);
            });
        });
    }

    toggleItemStatus(type, id, dateString) {
        try {
            if (type === 'task') {
                const date = new Date(dateString);
                this.toggleTaskStatus(id, date);
            } else {
                this.toggleObjectiveStatus(id);
            }
            
            this.updateWeekView();
            // Only update progress if the changed item is for today
            const today = new Date();
            const itemDate = new Date(dateString);
            if (this.isSameDay(itemDate, today)) {
                this.updateProgress();
            }
        } catch (error) {
            this.showNotification(`Error updating status: ${error.message}`, 'error');
        }
    }

    updateProgress() {
        // Calculate progress for the currently viewed week's today (if current week) or first day of week
        const weekData = this.getCurrentWeekData();
        const today = new Date();
        
        // ALWAYS show today's progress, regardless of which week is being viewed
        const progress = this.getDailyProgress(today);
        document.getElementById('progressFill').style.width = `${progress.percentage}%`;
        document.getElementById('completedCount').textContent = progress.completedItems;
        document.getElementById('totalCount').textContent = progress.totalItems;
        document.getElementById('progressPercent').textContent = `${progress.percentage}%`;
    }

    jumpToDate() {
        const dateInput = document.getElementById('jumpToDate');
        const selectedDate = dateInput.value;
        
        if (!selectedDate) {
            this.showNotification('Please select a date to jump to', 'warning');
            return;
        }
        
        const targetDate = new Date(selectedDate + 'T12:00:00'); // Add noon time to avoid timezone issues
        const today = new Date();
        
        // Calculate the week offset for the target date
        const todayWeekStart = this.getWeekStart(today);
        const targetWeekStart = this.getWeekStart(targetDate);
        
        const diffTime = targetWeekStart.getTime() - todayWeekStart.getTime();
        const diffWeeks = Math.round(diffTime / (7 * 24 * 60 * 60 * 1000));
        
        this.currentWeekOffset = diffWeeks;
        
        this.updateWeekView();
        this.updateWeekTabs();
        // Don't update progress - it should always show today's progress
        
        const weekData = this.getCurrentWeekData();
        const weekLabel = this.formatWeekRange(weekData.startDate, weekData.endDate);
        this.showNotification(`Jumped to week: ${weekLabel}`, 'success');
        
        // Clear the date input
        dateInput.value = '';
    }

    updateWeekTabs() {
        const tabs = this.getWeekTabs(2);
        const weekTabs = document.getElementById('weekTabs');
        
        weekTabs.innerHTML = tabs.map(tab => `
            <button class="week-tab ${tab.isActive ? 'active' : ''}" 
                    data-week-offset="${tab.offset}"
                    onclick="app.selectWeekTab(${tab.offset})">
                ${tab.label}
            </button>
        `).join('');
        
        // Update the current week display
        const weekData = this.getCurrentWeekData();
        const weekLabel = this.formatWeekRange(weekData.startDate, weekData.endDate);
        const currentWeekDisplay = document.getElementById('currentWeekDisplay');
        
        if (this.currentWeekOffset === 0) {
            currentWeekDisplay.innerHTML = `<strong>Current Week:</strong> ${weekLabel}`;
            currentWeekDisplay.className = 'current-week-display current';
        } else {
            const offsetText = this.currentWeekOffset > 0 ? 
                `${this.currentWeekOffset} week${this.currentWeekOffset > 1 ? 's' : ''} ahead` :
                `${Math.abs(this.currentWeekOffset)} week${Math.abs(this.currentWeekOffset) > 1 ? 's' : ''} ago`;
            currentWeekDisplay.innerHTML = `<strong>Viewing:</strong> ${weekLabel} <span class="offset-indicator">(${offsetText})</span>`;
            currentWeekDisplay.className = 'current-week-display offset';
        }
        
        // Update the current week button
        const currentWeekBtn = document.getElementById('currentWeekBtn');
        if (this.currentWeekOffset === 0) {
            currentWeekBtn.innerHTML = '<i class="fas fa-calendar-day"></i> Current Week';
            currentWeekBtn.title = 'You are viewing the current week';
        } else {
            currentWeekBtn.innerHTML = '<i class="fas fa-calendar-day"></i> Go to Current';
            currentWeekBtn.title = `Return to current week (currently viewing ${offsetText})`;
        }
    }

    selectWeekTab(offset) {
        const steps = Math.abs(offset - this.currentWeekOffset);
        const direction = offset > this.currentWeekOffset ? 'next' : 
                         offset < this.currentWeekOffset ? 'previous' : 'current';
        
        // Set the offset directly instead of stepping through
        this.currentWeekOffset = offset;
        
        this.updateWeekView();
        this.updateWeekTabs();
        this.updateProgress();
    }

    // Modal management
    openModal(modalId) {
        console.log(`Opening modal: ${modalId}`);
        const modal = document.getElementById(modalId);
        if (!modal) {
            console.error(`Modal with ID ${modalId} not found`);
            return;
        }
        
        console.log('Modal element found, adding active class...');
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
        
        // Debug: Check if modal is properly positioned
        const computedStyle = window.getComputedStyle(modal);
        console.log('Modal display:', computedStyle.display);
        console.log('Modal position:', computedStyle.position);
        console.log('Modal z-index:', computedStyle.zIndex);
    }

    closeModal(modalId) {
        console.log(`Closing modal: ${modalId}`);
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
        }
        document.body.style.overflow = 'auto';
        
        // Clean up charts when closing analytics modal
        if (modalId === 'analyticsModal' && this.charts) {
            console.log('Cleaning up charts...');
            Object.values(this.charts).forEach(chart => {
                if (chart && typeof chart.destroy === 'function') {
                    chart.destroy();
                }
            });
            this.charts = null;
        }
    }

    // Data export/import
    exportData(format) {
        try {
            let data;
            if (format === 'json') {
                data = JSON.stringify({
                    tasks: this.tasks,
                    objectives: this.objectives,
                    taskStatuses: this.taskStatuses,
                    exportDate: new Date()
                }, null, 2);
            } else {
                data = this.generateCSV();
            }
            
            const blob = new Blob([data], { 
                type: format === 'json' ? 'application/json' : 'text/csv' 
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `daily-objectives-${new Date().toISOString().split('T')[0]}.${format}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            this.showNotification(`Data exported as ${format.toUpperCase()}`, 'success');
            this.closeModal('exportModal');
        } catch (error) {
            this.showNotification(`Export failed: ${error.message}`, 'error');
        }
    }

    generateCSV() {
        let csv = 'Date,Type,Description,Priority,Status,Completed At\n';
        
        // Add daily tasks
        this.tasks.forEach(task => {
            csv += `All Days,Daily Task,"${task.description}",${task.priority},N/A,N/A\n`;
        });
        
        // Add objectives
        this.objectives.forEach(objective => {
            const dateStr = objective.date.toISOString().split('T')[0];
            const completedAt = objective.completedAt ? objective.completedAt.toISOString() : '';
            csv += `${dateStr},Objective,"${objective.description}",${objective.priority},${objective.status},${completedAt}\n`;
        });
        
        return csv;
    }

    toggleCategories() {
        this.showCategories = !this.showCategories;
        this.saveData();
        this.updateWeekView();
        this.updateSettingsUI();
        
        this.showNotification(
            this.showCategories ? 'Categories enabled' : 'Categories disabled', 
            'success'
        );
    }

    resetData() {
        if (confirm('Are you sure you want to reset all data? This cannot be undone.')) {
            localStorage.clear();
            location.reload();
        }
    }
    showNotification(message, type = 'info') {
        const notifications = document.getElementById('notifications');
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `<div>${message}</div>`;
        
        notifications.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 5000);
        
        notification.addEventListener('click', () => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        });
    }

    updateSettingsUI() {
        // Update toggle categories button text
        const toggleBtn = document.getElementById('toggleCategoriesBtn');
        if (toggleBtn) {
            toggleBtn.innerHTML = this.showCategories ? 
                '<i class="fas fa-folder-open"></i> Hide Categories' : 
                '<i class="fas fa-folder"></i> Show Categories';
        }
    }

    // Analytics Methods
    openAnalytics() {
        console.log('=== ANALYTICS DEBUG START ===');
        console.log('Opening analytics modal...');
        
        // Check if modal element exists
        const modal = document.getElementById('analyticsModal');
        console.log('Modal element:', modal);
        
        if (!modal) {
            console.error('Analytics modal not found!');
            this.showNotification('Analytics modal not found. Please refresh the page.', 'error');
            return;
        }
        
        // Check current modal state
        console.log('Modal classes before:', modal.className);
        console.log('Modal style before:', modal.style.cssText);
        
        // Clean up any existing charts first
        if (this.charts) {
            console.log('Cleaning up existing charts before reopening...');
            Object.values(this.charts).forEach(chart => {
                if (chart && typeof chart.destroy === 'function') {
                    chart.destroy();
                }
            });
            this.charts = null;
        }
        
        console.log('Opening modal...');
        this.openModal('analyticsModal');
        
        // Check modal state after opening
        setTimeout(() => {
            console.log('Modal classes after:', modal.className);
            console.log('Modal computed style:', window.getComputedStyle(modal));
            
            const isVisible = modal.classList.contains('active');
            const computedStyle = window.getComputedStyle(modal);
            console.log('Modal active class:', isVisible);
            console.log('Modal computed display:', computedStyle.display);
            console.log('Modal computed position:', computedStyle.position);
            console.log('Modal computed z-index:', computedStyle.zIndex);
            
            if (!isVisible || computedStyle.display === 'none') {
                console.error('Modal failed to open properly');
                this.showNotification('Failed to open analytics. Please try again.', 'error');
                return;
            }
            
            // Initialize charts only if modal opened successfully
            try {
                console.log('Initializing charts...');
                this.initializeCharts();
                this.refreshCharts();
                this.showNotification('Analytics loaded successfully!', 'success');
                console.log('=== ANALYTICS DEBUG SUCCESS ===');
            } catch (error) {
                console.error('Error initializing charts:', error);
                this.showNotification('Error loading charts: ' + error.message, 'error');
                console.log('=== ANALYTICS DEBUG FAILED ===');
            }
        }, 300);
    }

    initializeCharts() {
        // Check if Chart.js is loaded
        if (typeof Chart === 'undefined') {
            throw new Error('Chart.js library not loaded');
        }
        
        // Destroy existing charts if they exist
        if (this.charts) {
            console.log('Destroying existing charts...');
            Object.values(this.charts).forEach(chart => {
                if (chart && typeof chart.destroy === 'function') {
                    chart.destroy();
                }
            });
        }
        
        // Initialize Chart.js instances
        this.charts = {};
        
        console.log('Creating progress chart...');
        // Progress Chart
        const progressCtx = document.getElementById('progressChart');
        if (!progressCtx) {
            throw new Error('Progress chart canvas not found');
        }
        
        this.charts.progress = new Chart(progressCtx.getContext('2d'), {
            type: 'line',
            data: { labels: [], datasets: [] },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: { display: false },
                    legend: { display: true }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: { callback: value => value + '%' }
                    }
                }
            }
        });

        console.log('Creating category chart...');
        // Category Chart
        const categoryCtx = document.getElementById('categoryChart');
        if (!categoryCtx) {
            throw new Error('Category chart canvas not found');
        }
        
        this.charts.category = new Chart(categoryCtx.getContext('2d'), {
            type: 'doughnut',
            data: { labels: [], datasets: [] },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom' }
                }
            }
        });

        console.log('Creating weekly chart...');
        // Weekly Chart
        const weeklyCtx = document.getElementById('weeklyChart');
        if (!weeklyCtx) {
            throw new Error('Weekly chart canvas not found');
        }
        
        this.charts.weekly = new Chart(weeklyCtx.getContext('2d'), {
            type: 'bar',
            data: { labels: [], datasets: [] },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: true }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: { callback: value => value + '%' }
                    }
                }
            }
        });
        
        console.log('Charts initialized successfully');
    }

    refreshCharts() {
        // Only initialize charts if they don't exist yet
        if (!this.charts) {
            console.log('Charts not initialized, initializing now...');
            this.initializeCharts();
        }

        console.log('Refreshing charts...');
        const range = parseInt(document.getElementById('analyticsRange').value);
        const chartType = document.getElementById('chartType').value;
        
        // Update chart types if changed (with safety check)
        if (this.charts.progress && this.charts.progress.config.type !== chartType && chartType !== 'doughnut') {
            this.charts.progress.config.type = chartType;
            this.charts.progress.update();
        }

        // Get analytics data
        console.log(`Getting analytics data for ${range} days...`);
        const analyticsData = this.getAnalyticsData(range);
        console.log('Analytics data:', analyticsData);
        
        // Update Progress Chart
        this.updateProgressChart(analyticsData);
        
        // Update Category Chart
        this.updateCategoryChart(analyticsData);
        
        // Update Weekly Chart
        this.updateWeeklyChart(analyticsData);
        
        // Update Statistics
        this.updateStatistics(analyticsData);
        
        console.log('Charts refreshed successfully');
    }

    getAnalyticsData(days) {
        const endDate = new Date();
        endDate.setHours(23, 59, 59, 999); // End of today
        
        const startDate = new Date(endDate.getTime());
        startDate.setDate(endDate.getDate() - days + 1); // Include today in the count
        startDate.setHours(0, 0, 0, 0); // Start of start date
        
        const dailyProgress = [];
        const categoryStats = {};
        const weeklyStats = [];
        
        // Initialize category stats
        const categories = ['morning', 'health', 'fitness', 'learning', 'wellness', 'selfcare', 'habits', 'finance', 'evening', 'social', 'organization', 'custom'];
        categories.forEach(cat => {
            categoryStats[cat] = { completed: 0, total: 0 };
        });
        
        console.log(`Collecting data from ${startDate.toDateString()} to ${endDate.toDateString()}`);
        
        // Collect daily data
        for (let d = new Date(startDate.getTime()); d <= endDate; d.setDate(d.getDate() + 1)) {
            const currentDate = new Date(d.getTime()); // Create a copy for each iteration
            const dayProgress = this.getDailyProgress(currentDate);
            dailyProgress.push({
                date: new Date(currentDate.getTime()),
                ...dayProgress
            });
            
            // Category stats
            this.tasks.forEach(task => {
                const category = task.category || 'custom';
                const status = this.getTaskStatusForDate(task.id, currentDate);
                categoryStats[category].total++;
                if (status === 'completed') {
                    categoryStats[category].completed++;
                }
            });
        }
        
        // If no data exists, generate some sample data for demonstration
        if (dailyProgress.every(day => day.totalItems === 0)) {
            console.log('No historical data found, generating sample data...');
            this.generateSampleData(dailyProgress, categoryStats);
        }
        
        // Weekly aggregation
        const weeklyData = {};
        dailyProgress.forEach(day => {
            const weekStart = this.getWeekStart(day.date);
            const weekKey = weekStart.toISOString().split('T')[0];
            
            if (!weeklyData[weekKey]) {
                weeklyData[weekKey] = {
                    weekStart: new Date(weekStart.getTime()),
                    totalItems: 0,
                    completedItems: 0,
                    days: 0
                };
            }
            
            weeklyData[weekKey].totalItems += day.totalItems;
            weeklyData[weekKey].completedItems += day.completedItems;
            weeklyData[weekKey].days++;
        });
        
        Object.values(weeklyData).forEach(week => {
            const avgPercentage = week.totalItems > 0 ? 
                Math.round((week.completedItems / week.totalItems) * 100) : 0;
            weeklyStats.push({
                weekStart: new Date(week.weekStart.getTime()),
                percentage: avgPercentage,
                totalItems: week.totalItems,
                completedItems: week.completedItems
            });
        });
        
        console.log(`Generated analytics for ${dailyProgress.length} days, ${Object.keys(categoryStats).length} categories, ${weeklyStats.length} weeks`);
        
        return {
            dailyProgress,
            categoryStats,
            weeklyStats,
            range: days
        };
    }

    generateSampleData(dailyProgress, categoryStats) {
        // Generate sample progress data for demonstration
        dailyProgress.forEach((day, index) => {
            // Simulate some progress with realistic patterns
            const baseProgress = 60 + Math.sin(index * 0.3) * 20 + Math.random() * 20;
            day.totalItems = this.tasks.length || 22;
            day.completedItems = Math.round((baseProgress / 100) * day.totalItems);
            day.percentage = Math.round((day.completedItems / day.totalItems) * 100);
            day.skippedItems = Math.floor(Math.random() * 3);
        });
        
        // Generate sample category data
        const sampleCategories = ['morning', 'health', 'fitness', 'learning', 'wellness'];
        sampleCategories.forEach(cat => {
            categoryStats[cat] = {
                completed: Math.floor(Math.random() * 50) + 20,
                total: Math.floor(Math.random() * 30) + 40
            };
        });
        
        console.log('Sample data generated for demonstration');
    }

    updateProgressChart(data) {
        try {
            const chart = this.charts.progress;
            
            chart.data.labels = data.dailyProgress.map(day => 
                day.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
            );
            
            chart.data.datasets = [{
                label: 'Daily Progress %',
                data: data.dailyProgress.map(day => day.percentage),
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                tension: 0.4,
                fill: true
            }];
            
            chart.update();
            console.log('Progress chart updated');
        } catch (error) {
            console.error('Error updating progress chart:', error);
        }
    }

    updateCategoryChart(data) {
        try {
            const chart = this.charts.category;
            
            const categoryNames = {
                morning: '🌅 Morning',
                health: '💪 Health',
                fitness: '🏋️ Fitness',
                learning: '📚 Learning',
                wellness: '🧘 Wellness',
                selfcare: '✨ Self Care',
                habits: '🎯 Habits',
                finance: '💰 Finance',
                evening: '🌙 Evening',
                social: '🤝 Social',
                organization: '🗂️ Organization',
                custom: '📝 Custom'
            };
            
            const labels = [];
            const completionRates = [];
            const colors = [
                '#ff6384', '#36a2eb', '#ffce56', '#4bc0c0',
                '#9966ff', '#ff9f40', '#ff6384', '#c9cbcf',
                '#4bc0c0', '#ff6384', '#36a2eb', '#ffce56'
            ];
            
            Object.entries(data.categoryStats).forEach(([category, stats], index) => {
                if (stats.total > 0) {
                    labels.push(categoryNames[category] || category);
                    completionRates.push(Math.round((stats.completed / stats.total) * 100));
                }
            });
            
            chart.data.labels = labels;
            chart.data.datasets = [{
                data: completionRates,
                backgroundColor: colors.slice(0, labels.length),
                borderWidth: 2,
                borderColor: '#fff'
            }];
            
            chart.update();
            console.log('Category chart updated');
        } catch (error) {
            console.error('Error updating category chart:', error);
        }
    }

    updateWeeklyChart(data) {
        try {
            const chart = this.charts.weekly;
            
            chart.data.labels = data.weeklyStats.map(week => 
                this.formatWeekRange(week.weekStart, this.getWeekEnd(week.weekStart))
            );
            
            chart.data.datasets = [{
                label: 'Weekly Average %',
                data: data.weeklyStats.map(week => week.percentage),
                backgroundColor: 'rgba(16, 185, 129, 0.8)',
                borderColor: '#10b981',
                borderWidth: 1
            }];
            
            chart.update();
            console.log('Weekly chart updated');
        } catch (error) {
            console.error('Error updating weekly chart:', error);
        }
    }

    updateStatistics(data) {
        const statsGrid = document.getElementById('statsGrid');
        
        // Calculate statistics
        const totalDays = data.dailyProgress.length;
        const avgProgress = totalDays > 0 ? 
            Math.round(data.dailyProgress.reduce((sum, day) => sum + day.percentage, 0) / totalDays) : 0;
        
        const perfectDays = data.dailyProgress.filter(day => day.percentage === 100).length;
        const streakData = this.calculateStreak(data.dailyProgress);
        
        const totalTasks = data.dailyProgress.reduce((sum, day) => sum + day.totalItems, 0);
        const totalCompleted = data.dailyProgress.reduce((sum, day) => sum + day.completedItems, 0);
        
        const bestCategory = Object.entries(data.categoryStats)
            .filter(([cat, stats]) => stats.total > 0)
            .sort((a, b) => (b[1].completed / b[1].total) - (a[1].completed / a[1].total))[0];
        
        statsGrid.innerHTML = `
            <div class="stat-card">
                <div class="stat-value">${avgProgress}%</div>
                <div class="stat-label">Average Progress</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${perfectDays}</div>
                <div class="stat-label">Perfect Days</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${streakData.current}</div>
                <div class="stat-label">Current Streak</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${streakData.best}</div>
                <div class="stat-label">Best Streak</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${totalCompleted}</div>
                <div class="stat-label">Tasks Completed</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${bestCategory ? bestCategory[0] : 'N/A'}</div>
                <div class="stat-label">Best Category</div>
            </div>
        `;
    }

    calculateStreak(dailyProgress) {
        let currentStreak = 0;
        let bestStreak = 0;
        let tempStreak = 0;
        
        // Calculate from most recent day backwards for current streak
        for (let i = dailyProgress.length - 1; i >= 0; i--) {
            if (dailyProgress[i].percentage >= 80) { // 80% threshold for streak
                currentStreak++;
            } else {
                break;
            }
        }
        
        // Calculate best streak overall
        dailyProgress.forEach(day => {
            if (day.percentage >= 80) {
                tempStreak++;
                bestStreak = Math.max(bestStreak, tempStreak);
            } else {
                tempStreak = 0;
            }
        });
        
        return { current: currentStreak, best: bestStreak };
    }

    // Task Management Methods
    openTaskManager() {
        this.openModal('manageTasksModal');
        this.refreshTasksList();
    }

    refreshTasksList() {
        const filter = document.getElementById('taskFilter').value;
        const sort = document.getElementById('taskSort').value;
        const tasksList = document.getElementById('manageTasksList');
        
        let filteredTasks = [...this.tasks];
        
        // Apply filter
        if (filter === 'default') {
            filteredTasks = filteredTasks.filter(task => task.isDefault);
        } else if (filter === 'custom') {
            filteredTasks = filteredTasks.filter(task => !task.isDefault);
        }
        
        // Apply sort
        filteredTasks.sort((a, b) => {
            switch (sort) {
                case 'category':
                    return (a.category || 'custom').localeCompare(b.category || 'custom');
                case 'priority':
                    const priorityOrder = { high: 3, medium: 2, low: 1 };
                    return priorityOrder[b.priority] - priorityOrder[a.priority];
                case 'description':
                    return a.description.localeCompare(b.description);
                case 'created':
                    return new Date(b.createdAt) - new Date(a.createdAt);
                default:
                    return 0;
            }
        });
        
        tasksList.innerHTML = filteredTasks.map(task => this.renderTaskManagementItem(task)).join('');
        
        // Bind event handlers
        this.bindTaskManagementEvents();
    }

    renderTaskManagementItem(task) {
        const categoryNames = {
            morning: '🌅 Morning',
            health: '💪 Health',
            fitness: '🏋️ Fitness',
            learning: '📚 Learning',
            wellness: '🧘 Wellness',
            selfcare: '✨ Self Care',
            habits: '🎯 Habits',
            finance: '💰 Finance',
            evening: '🌙 Evening',
            social: '🤝 Social',
            organization: '🗂️ Organization',
            custom: '📝 Custom'
        };
        
        return `
            <div class="task-management-item" data-task-id="${task.id}">
                <div class="task-checkbox-container">
                    <input type="checkbox" class="task-select-checkbox" data-task-id="${task.id}">
                </div>
                <div class="task-info-container">
                    <div class="task-main-info">
                        <div class="priority-indicator priority-${task.priority}"></div>
                        <span class="task-description">${task.description}</span>
                        <div class="task-badges">
                            ${task.isDefault ? '<span class="default-badge">Default</span>' : '<span class="custom-badge">Custom</span>'}
                            <span class="category-badge">${categoryNames[task.category] || task.category}</span>
                        </div>
                    </div>
                    <div class="task-meta">
                        <span class="task-created">Created: ${task.createdAt.toLocaleDateString()}</span>
                        <span class="task-priority">Priority: ${task.priority}</span>
                    </div>
                </div>
                <div class="task-actions">
                    <button class="btn btn-sm btn-secondary edit-task-btn" data-task-id="${task.id}">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="btn btn-sm btn-danger delete-task-btn" data-task-id="${task.id}" ${task.isDefault ? 'disabled title="Cannot delete default tasks"' : ''}>
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        `;
    }

    bindTaskManagementEvents() {
        // Edit buttons
        document.querySelectorAll('.edit-task-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const taskId = e.currentTarget.dataset.taskId;
                this.editTask(taskId);
            });
        });
        
        // Delete buttons
        document.querySelectorAll('.delete-task-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const taskId = e.currentTarget.dataset.taskId;
                this.deleteTask(taskId);
            });
        });
    }

    editTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;
        
        // Populate edit form
        document.getElementById('editTaskDescription').value = task.description;
        document.getElementById('editTaskPriority').value = task.priority;
        document.getElementById('editTaskCategory').value = task.category || 'custom';
        
        // Store task ID for saving
        this.editingTaskId = taskId;
        
        this.openModal('editTaskModal');
    }

    saveTaskEdit(e) {
        e.preventDefault();
        
        const taskId = this.editingTaskId;
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;
        
        const newDescription = document.getElementById('editTaskDescription').value.trim();
        const newPriority = document.getElementById('editTaskPriority').value;
        const newCategory = document.getElementById('editTaskCategory').value;
        
        if (!newDescription) {
            this.showNotification('Task description cannot be empty', 'error');
            return;
        }
        
        // Update task
        task.description = newDescription;
        task.priority = newPriority;
        task.category = newCategory;
        task.updatedAt = new Date();
        
        this.saveData();
        this.closeModal('editTaskModal');
        this.refreshTasksList();
        this.updateWeekView();
        
        this.showNotification('Task updated successfully!', 'success');
    }

    deleteTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;
        
        if (task.isDefault) {
            this.showNotification('Cannot delete default tasks. Use "Reset to Default" to restore defaults.', 'warning');
            return;
        }
        
        if (confirm(`Are you sure you want to delete "${task.description}"? This will also remove all historical data for this task.`)) {
            // Remove task
            this.tasks = this.tasks.filter(t => t.id !== taskId);
            
            // Remove all task statuses for this task
            this.taskStatuses = this.taskStatuses.filter(status => status.taskId !== taskId);
            
            this.saveData();
            this.refreshTasksList();
            this.updateWeekView();
            
            // Only update progress if we're viewing the current week
            if (this.currentWeekOffset === 0) {
                this.updateProgress();
            }
            
            this.showNotification('Task deleted successfully!', 'success');
        }
    }

    selectAllTasks() {
        document.querySelectorAll('.task-select-checkbox').forEach(checkbox => {
            checkbox.checked = true;
        });
    }

    deselectAllTasks() {
        document.querySelectorAll('.task-select-checkbox').forEach(checkbox => {
            checkbox.checked = false;
        });
    }

    deleteSelectedTasks() {
        const selectedCheckboxes = document.querySelectorAll('.task-select-checkbox:checked');
        const selectedTaskIds = Array.from(selectedCheckboxes).map(cb => cb.dataset.taskId);
        
        if (selectedTaskIds.length === 0) {
            this.showNotification('No tasks selected', 'warning');
            return;
        }
        
        const selectedTasks = this.tasks.filter(t => selectedTaskIds.includes(t.id));
        const defaultTasks = selectedTasks.filter(t => t.isDefault);
        const customTasks = selectedTasks.filter(t => !t.isDefault);
        
        if (defaultTasks.length > 0) {
            this.showNotification(`Cannot delete ${defaultTasks.length} default task(s). Only custom tasks can be deleted.`, 'warning');
        }
        
        if (customTasks.length === 0) return;
        
        if (confirm(`Are you sure you want to delete ${customTasks.length} custom task(s)? This will also remove all historical data for these tasks.`)) {
            // Remove custom tasks
            const customTaskIds = customTasks.map(t => t.id);
            this.tasks = this.tasks.filter(t => !customTaskIds.includes(t.id));
            
            // Remove all task statuses for these tasks
            this.taskStatuses = this.taskStatuses.filter(status => !customTaskIds.includes(status.taskId));
            
            this.saveData();
            this.refreshTasksList();
            this.updateWeekView();
            
            // Only update progress if we're viewing the current week
            if (this.currentWeekOffset === 0) {
                this.updateProgress();
            }
            
            this.showNotification(`${customTasks.length} task(s) deleted successfully!`, 'success');
        }
    }

    showAddTaskForm() {
        // Clear the regular add task form and focus it
        document.getElementById('taskInput').value = '';
        document.getElementById('taskInput').focus();
        this.closeModal('manageTasksModal');
        
        // Scroll to the add task section
        document.querySelector('.add-task').scrollIntoView({ behavior: 'smooth' });
        
        this.showNotification('Use the "Add Daily Task" form above to create a new task', 'info');
    }
}

// Initialize the application
const app = new DailyObjectivesApp();
window.app = app;

console.log('Daily Objectives Tracker initialized successfully!');
console.log('Keyboard shortcuts:');
console.log('- Ctrl+T: Focus task input');
console.log('- Ctrl+O: Focus objective input');
console.log('- Ctrl+E: Open export modal');
console.log('- Ctrl+,: Open settings');
console.log('- Alt+←/→: Navigate weeks');
console.log('- Alt+↑: Go to current week');