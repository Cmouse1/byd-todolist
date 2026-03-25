// BYD Todo List - JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const newTaskInput = document.getElementById('new-task-input');
    const addTaskBtn = document.getElementById('add-task-btn');
    const tasksList = document.getElementById('tasks-list');
    const emptyState = document.getElementById('empty-state');
    const totalTasksEl = document.getElementById('total-tasks');
    const completedTasksEl = document.getElementById('completed-tasks');
    const pendingTasksEl = document.getElementById('pending-tasks');
    const prioritySelect = document.getElementById('priority-select');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const searchInput = document.getElementById('search-input');
    const clearCompletedBtn = document.getElementById('clear-completed-btn');
    const exportBtn = document.getElementById('export-btn');
    const importBtn = document.getElementById('import-btn');
    const themeToggle = document.getElementById('theme-toggle');
    const storageStatus = document.getElementById('storage-status');
    const taskModal = document.getElementById('task-modal');
    const closeModal = document.querySelector('.close-modal');
    const editTaskText = document.getElementById('edit-task-text');
    const editPriority = document.getElementById('edit-priority');
    const editDueDate = document.getElementById('edit-due-date');
    const editCompleted = document.getElementById('edit-completed');
    const saveTaskBtn = document.getElementById('save-task-btn');

    // State
    let tasks = JSON.parse(localStorage.getItem('byd-todo-tasks')) || [];

    // Data migration: ensure tasks have subtasks array and remove category property
    let needsSave = false;
    tasks.forEach(task => {
        if (!task.subtasks) {
            task.subtasks = [];
            needsSave = true;
        }
        // Remove category property if it exists
        if (task.category !== undefined) {
            delete task.category;
            needsSave = true;
        }
    });

    if (needsSave) {
        // saveTasks will be defined later, but function declarations are hoisted
        // We'll call it after initialization
    }

    let currentFilter = 'pending';
    let currentSearch = '';
    let editingTaskId = null;
    let isDarkMode = localStorage.getItem('byd-todo-darkmode') === 'true';

    // Initialize
    initTheme();
    updateStats();
    renderTasks();
    setupEventListeners();
    checkStorage();

    // Save if migration was needed
    if (needsSave) {
        saveTasks();
    }

    // Functions
    function initTheme() {
        if (isDarkMode) {
            document.body.classList.add('dark-mode');
            themeToggle.innerHTML = '<i class="fas fa-sun"></i> Light Mode';
        } else {
            document.body.classList.remove('dark-mode');
            themeToggle.innerHTML = '<i class="fas fa-moon"></i> Dark Mode';
        }
    }

    function setupEventListeners() {
        // Add task
        addTaskBtn.addEventListener('click', addTask);
        newTaskInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') addTask();
        });

        // Filter buttons
        filterBtns.forEach(btn => {
            btn.addEventListener('click', function() {
                filterBtns.forEach(b => b.classList.remove('active'));
                this.classList.add('active');
                currentFilter = this.dataset.filter;
                renderTasks();
            });
        });

        // Search
        searchInput.addEventListener('input', function() {
            currentSearch = this.value.toLowerCase();
            renderTasks();
        });

        // Clear completed
        clearCompletedBtn.addEventListener('click', clearCompleted);

        // Export/Import
        exportBtn.addEventListener('click', exportTasks);
        importBtn.addEventListener('click', importTasks);

        // Theme toggle
        themeToggle.addEventListener('click', toggleTheme);

        // Modal
        closeModal.addEventListener('click', () => {
            taskModal.style.display = 'none';
        });

        window.addEventListener('click', (e) => {
            if (e.target === taskModal) {
                taskModal.style.display = 'none';
            }
        });

        saveTaskBtn.addEventListener('click', saveTaskChanges);

        // Initialize filter button active state
        filterBtns.forEach(btn => btn.classList.remove('active'));
        const pendingBtn = document.querySelector('.filter-btn[data-filter="pending"]');
        if (pendingBtn) {
            pendingBtn.classList.add('active');
        }
    }

    function addTask() {
        const text = newTaskInput.value.trim();
        if (!text) {
            showNotification('Please enter a task', 'warning');
            newTaskInput.focus();
            return;
        }

        const task = {
            id: Date.now(),
            text: text,
            priority: prioritySelect.value,
            dueDate: null,
            completed: false,
            subtasks: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        tasks.push(task);
        saveTasks();
        newTaskInput.value = '';
        newTaskInput.focus();
        renderTasks();
        updateStats();
        showNotification('Task added successfully', 'success');
    }

    function renderTasks() {
        const filteredTasks = filterAndSearchTasks();

        if (filteredTasks.length === 0) {
            tasksList.style.display = 'none';
            emptyState.style.display = 'block';
        } else {
            tasksList.style.display = 'grid';
            emptyState.style.display = 'none';
            tasksList.innerHTML = '';

            filteredTasks.forEach(task => {
                const taskEl = createTaskElement(task);
                tasksList.appendChild(taskEl);
            });
        }
    }

    function filterAndSearchTasks() {
        let filtered = tasks;

        // Apply filter
        switch(currentFilter) {
            case 'pending':
                filtered = filtered.filter(task => !task.completed);
                break;
            case 'completed':
                filtered = filtered.filter(task => task.completed);
                break;
            case 'high':
                filtered = filtered.filter(task => task.priority === 'high');
                break;
            case 'critical':
                filtered = filtered.filter(task => task.priority === 'critical');
                break;
            // 'all' - no filter
        }

        // Apply search
        if (currentSearch) {
            filtered = filtered.filter(task =>
                task.text.toLowerCase().includes(currentSearch)
            );
        }

        // Sort: critical/high first, then by creation date
        filtered.sort((a, b) => {
            const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
            if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
                return priorityOrder[a.priority] - priorityOrder[b.priority];
            }
            return new Date(b.createdAt) - new Date(a.createdAt);
        });

        return filtered;
    }

    function createTaskElement(task) {
        const li = document.createElement('li');
        li.className = `task-item horizontal-layout ${task.priority} ${task.completed ? 'completed' : ''}`;
        li.dataset.id = task.id;

        const priorityLabels = {
            low: 'Low',
            medium: 'Medium',
            high: 'High',
            critical: 'Critical'
        };

        const priorityColors = {
            low: 'priority-low',
            medium: 'priority-medium',
            high: 'priority-high',
            critical: 'priority-critical'
        };

        const dueDateFormatted = task.dueDate ?
            new Date(task.dueDate).toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric'
            }) : 'No due date';

        // Generate subtasks HTML
        const subtasksHTML = task.subtasks.length > 0 ? `
            <div class="subtasks-section">
                <h4><i class="fas fa-list-ul"></i> Subtasks</h4>
                <ul class="subtasks-list">
                    ${task.subtasks.map(subtask => `
                        <li class="subtask-item ${subtask.completed ? 'completed' : ''}" data-subtask-id="${subtask.id}">
                            <div class="subtask-content">
                                <input type="checkbox" class="subtask-checkbox" ${subtask.completed ? 'checked' : ''}>
                                <span class="subtask-text">${escapeHtml(subtask.text)}</span>
                                <div class="subtask-actions">
                                    <button class="subtask-edit-btn" title="Edit subtask">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="subtask-delete-btn" title="Delete subtask">
                                        <i class="fas fa-times"></i>
                                    </button>
                                </div>
                            </div>
                        </li>
                    `).join('')}
                </ul>
            </div>
        ` : '';

        li.innerHTML = `
            <div class="task-main-content">
                <div class="task-header">
                    <div class="task-text">${escapeHtml(task.text)}</div>
                    <div class="task-actions">
                        <button class="task-btn edit-btn" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="task-btn delete-btn" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                <div class="task-details">
                    <div class="task-priority">
                        <i class="fas fa-flag"></i>
                        <select class="priority-select" data-task-id="${task.id}">
                            <option value="low" ${task.priority === 'low' ? 'selected' : ''}>Low</option>
                            <option value="medium" ${task.priority === 'medium' ? 'selected' : ''}>Medium</option>
                            <option value="high" ${task.priority === 'high' ? 'selected' : ''}>High</option>
                            <option value="critical" ${task.priority === 'critical' ? 'selected' : ''}>Critical</option>
                        </select>
                    </div>
                    <div class="task-date">
                        <i class="fas fa-calendar"></i>
                        <input type="date" class="due-date-input" data-task-id="${task.id}" value="${task.dueDate || ''}" placeholder="Set due date">
                    </div>
                    <div class="task-status">
                        ${formatDueDateStatus(task.dueDate)}
                    </div>
                </div>
                <div class="subtask-input">
                    <input type="text" class="subtask-text-input" placeholder="Add a subtask...">
                    <button class="btn-small add-subtask-btn">
                        <i class="fas fa-plus"></i> Add
                    </button>
                </div>
                <div class="checkbox-container">
                    <input type="checkbox" id="task-${task.id}" ${task.completed ? 'checked' : ''}>
                    <label for="task-${task.id}">${task.completed ? 'Completed' : 'Mark as completed'}</label>
                </div>
            </div>
            <div class="task-sidebar">
                ${subtasksHTML ? subtasksHTML : '<div class="subtasks-section"><h4><i class="fas fa-list-ul"></i> Subtasks</h4><p class="no-subtasks">No subtasks yet</p></div>'}
            </div>
        `;

        // Add event listeners to buttons
        li.querySelector('.edit-btn').addEventListener('click', () => openEditModal(task));
        li.querySelector('.delete-btn').addEventListener('click', () => deleteTask(task.id));
        li.querySelector(`#task-${task.id}`).addEventListener('change', (e) => {
            toggleTaskComplete(task.id, e.target.checked);
        });

        // Add event listeners for subtasks
        li.querySelectorAll('.subtask-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', function() {
                const subtaskId = parseInt(this.closest('.subtask-item').dataset.subtaskId);
                toggleSubtaskComplete(task.id, subtaskId, this.checked);
            });
        });

        li.querySelectorAll('.subtask-delete-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const subtaskId = parseInt(this.closest('.subtask-item').dataset.subtaskId);
                deleteSubtask(task.id, subtaskId);
            });
        });

        li.querySelectorAll('.subtask-edit-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const subtaskId = parseInt(this.closest('.subtask-item').dataset.subtaskId);
                const subtaskItem = this.closest('.subtask-item');
                const subtaskTextSpan = subtaskItem.querySelector('.subtask-text');
                const currentText = subtaskTextSpan.textContent;

                // Replace span with input for editing
                const input = document.createElement('input');
                input.type = 'text';
                input.className = 'subtask-edit-input';
                input.value = currentText;

                subtaskTextSpan.replaceWith(input);
                input.focus();

                // Save on blur or Enter
                const saveEdit = () => {
                    const newText = input.value.trim();
                    if (newText && newText !== currentText) {
                        editSubtask(task.id, subtaskId, newText);
                    } else {
                        // Restore original text
                        input.replaceWith(subtaskTextSpan);
                    }
                };

                input.addEventListener('blur', saveEdit);
                input.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') {
                        saveEdit();
                    }
                });
            });
        });

        // Add subtask button
        const addSubtaskBtn = li.querySelector('.add-subtask-btn');
        const subtaskInput = li.querySelector('.subtask-text-input');

        addSubtaskBtn.addEventListener('click', () => {
            addSubtask(task.id, subtaskInput.value.trim());
            subtaskInput.value = '';
        });

        subtaskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                addSubtask(task.id, subtaskInput.value.trim());
                subtaskInput.value = '';
            }
        });

        // Add event listeners for priority select
        const prioritySelect = li.querySelector('.priority-select');
        prioritySelect.addEventListener('change', function() {
            updateTaskPriority(task.id, this.value);
        });

        // Add event listeners for due date input
        const dueDateInput = li.querySelector('.due-date-input');
        dueDateInput.addEventListener('change', function() {
            updateTaskDueDate(task.id, this.value || null);
        });

        return li;
    }

    function openEditModal(task) {
        editingTaskId = task.id;
        editTaskText.value = task.text;
        editPriority.value = task.priority;
        editDueDate.value = task.dueDate || '';
        editCompleted.checked = task.completed;
        taskModal.style.display = 'flex';
    }

    function saveTaskChanges() {
        if (!editingTaskId) return;

        const taskIndex = tasks.findIndex(t => t.id === editingTaskId);
        if (taskIndex === -1) return;

        tasks[taskIndex] = {
            ...tasks[taskIndex],
            text: editTaskText.value.trim(),
            priority: editPriority.value,
            dueDate: editDueDate.value || null,
            completed: editCompleted.checked,
            updatedAt: new Date().toISOString()
        };

        saveTasks();
        renderTasks();
        updateStats();
        taskModal.style.display = 'none';
        showNotification('Task updated successfully', 'success');
    }

    function deleteTask(id) {
        if (confirm('Are you sure you want to delete this task?')) {
            tasks = tasks.filter(task => task.id !== id);
            saveTasks();
            renderTasks();
            updateStats();
            showNotification('Task deleted', 'info');
        }
    }

    function toggleTaskComplete(id, completed) {
        const taskIndex = tasks.findIndex(t => t.id === id);
        if (taskIndex !== -1) {
            tasks[taskIndex].completed = completed;
            tasks[taskIndex].updatedAt = new Date().toISOString();
            saveTasks();
            updateStats();
            renderTasks();
        }
    }

    function updateTaskPriority(id, priority) {
        const taskIndex = tasks.findIndex(t => t.id === id);
        if (taskIndex !== -1) {
            tasks[taskIndex].priority = priority;
            tasks[taskIndex].updatedAt = new Date().toISOString();
            saveTasks();
            renderTasks(); // Re-render to update task border color
            showNotification('Priority updated', 'success');
        }
    }

    function updateTaskDueDate(id, dueDate) {
        const taskIndex = tasks.findIndex(t => t.id === id);
        if (taskIndex !== -1) {
            tasks[taskIndex].dueDate = dueDate;
            tasks[taskIndex].updatedAt = new Date().toISOString();
            saveTasks();
            renderTasks();
            showNotification('Due date updated', 'success');
        }
    }

    function addSubtask(taskId, text) {
        if (!text) {
            showNotification('Please enter subtask text', 'warning');
            return;
        }

        const taskIndex = tasks.findIndex(t => t.id === taskId);
        if (taskIndex === -1) return;

        const subtask = {
            id: Date.now() + Math.floor(Math.random() * 1000), // Simple unique ID
            text: text,
            completed: false
        };

        tasks[taskIndex].subtasks.push(subtask);
        tasks[taskIndex].updatedAt = new Date().toISOString();
        saveTasks();
        renderTasks();
        showNotification('Subtask added', 'success');
    }

    function toggleSubtaskComplete(taskId, subtaskId, completed) {
        const taskIndex = tasks.findIndex(t => t.id === taskId);
        if (taskIndex === -1) return;

        const subtaskIndex = tasks[taskIndex].subtasks.findIndex(st => st.id === subtaskId);
        if (subtaskIndex === -1) return;

        tasks[taskIndex].subtasks[subtaskIndex].completed = completed;
        tasks[taskIndex].updatedAt = new Date().toISOString();
        saveTasks();
        renderTasks();

        // Check if all subtasks are completed to auto-complete parent task
        const allSubtasksCompleted = tasks[taskIndex].subtasks.length > 0 &&
            tasks[taskIndex].subtasks.every(st => st.completed);

        if (allSubtasksCompleted && !tasks[taskIndex].completed) {
            tasks[taskIndex].completed = true;
            saveTasks();
            updateStats();
            showNotification('All subtasks completed! Main task marked as done.', 'info');
        }
    }

    function deleteSubtask(taskId, subtaskId) {
        const taskIndex = tasks.findIndex(t => t.id === taskId);
        if (taskIndex === -1) return;

        const subtaskIndex = tasks[taskIndex].subtasks.findIndex(st => st.id === subtaskId);
        if (subtaskIndex === -1) return;

        tasks[taskIndex].subtasks.splice(subtaskIndex, 1);
        tasks[taskIndex].updatedAt = new Date().toISOString();
        saveTasks();
        renderTasks();
        showNotification('Subtask deleted', 'info');
    }

    function editSubtask(taskId, subtaskId, newText) {
        const taskIndex = tasks.findIndex(t => t.id === taskId);
        if (taskIndex === -1) return;

        const subtaskIndex = tasks[taskIndex].subtasks.findIndex(st => st.id === subtaskId);
        if (subtaskIndex === -1) return;

        tasks[taskIndex].subtasks[subtaskIndex].text = newText;
        tasks[taskIndex].updatedAt = new Date().toISOString();
        saveTasks();
        renderTasks();
        showNotification('Subtask updated', 'success');
    }

    function clearCompleted() {
        if (!confirm('Clear all completed tasks?')) return;

        const completedCount = tasks.filter(t => t.completed).length;
        if (completedCount === 0) {
            showNotification('No completed tasks to clear', 'info');
            return;
        }

        tasks = tasks.filter(task => !task.completed);
        saveTasks();
        renderTasks();
        updateStats();
        showNotification(`Cleared ${completedCount} completed tasks`, 'success');
    }

    function exportTasks() {
        const dataStr = JSON.stringify(tasks, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `byd-todo-tasks-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showNotification('Tasks exported successfully', 'success');
    }

    function importTasks() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json';

        input.onchange = e => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = function(event) {
                try {
                    const importedTasks = JSON.parse(event.target.result);
                    if (!Array.isArray(importedTasks)) {
                        throw new Error('Invalid file format');
                    }

                    // Merge with existing tasks, avoid duplicates by ID
                    const existingIds = new Set(tasks.map(t => t.id));
                    const newTasks = importedTasks.filter(t => !existingIds.has(t.id));

                    tasks.push(...newTasks);
                    saveTasks();
                    renderTasks();
                    updateStats();
                    showNotification(`Imported ${newTasks.length} tasks`, 'success');
                } catch (error) {
                    showNotification('Error importing tasks: Invalid file format', 'danger');
                }
            };
            reader.readAsText(file);
        };

        input.click();
    }

    function toggleTheme() {
        isDarkMode = !isDarkMode;
        localStorage.setItem('byd-todo-darkmode', isDarkMode);
        initTheme();
        showNotification(`Switched to ${isDarkMode ? 'dark' : 'light'} mode`, 'info');
    }

    function updateStats() {
        const total = tasks.length;
        const completed = tasks.filter(t => t.completed).length;
        const pending = total - completed;

        totalTasksEl.textContent = total;
        completedTasksEl.textContent = completed;
        pendingTasksEl.textContent = pending;
    }

    function saveTasks() {
        localStorage.setItem('byd-todo-tasks', JSON.stringify(tasks));
        checkStorage();
    }

    function checkStorage() {
        try {
            localStorage.setItem('test', 'test');
            localStorage.removeItem('test');
            storageStatus.textContent = 'Storage active';
            storageStatus.style.color = '#28a745';
        } catch (e) {
            storageStatus.textContent = 'Storage full or blocked';
            storageStatus.style.color = '#dc3545';
            showNotification('Local storage may be full. Tasks may not be saved.', 'danger');
        }
    }

    function showNotification(message, type) {
        // Remove existing notification
        const existing = document.querySelector('.notification');
        if (existing) existing.remove();

        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas fa-${getNotificationIcon(type)}"></i>
            <span>${message}</span>
        `;

        document.body.appendChild(notification);

        // Add styles if not already present
        if (!document.querySelector('#notification-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-styles';
            style.textContent = `
                .notification {
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    padding: 15px 25px;
                    border-radius: 8px;
                    color: white;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    z-index: 10000;
                    animation: slideIn 0.3s ease, fadeOut 0.3s ease 2.7s;
                    animation-fill-mode: forwards;
                    box-shadow: 0 5px 15px rgba(0,0,0,0.2);
                    max-width: 400px;
                }
                .notification.success { background: #28a745; }
                .notification.warning { background: #ffc107; color: #333; }
                .notification.info { background: #17a2b8; }
                .notification.danger { background: #dc3545; }
                @keyframes slideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                @keyframes fadeOut {
                    from { opacity: 1; }
                    to { opacity: 0; }
                }
            `;
            document.head.appendChild(style);
        }

        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'fadeOut 0.3s ease';
                setTimeout(() => notification.remove(), 300);
            }
        }, 3000);
    }

    function getNotificationIcon(type) {
        switch(type) {
            case 'success': return 'check-circle';
            case 'warning': return 'exclamation-triangle';
            case 'danger': return 'exclamation-circle';
            default: return 'info-circle';
        }
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function formatDueDateStatus(dueDate) {
        if (!dueDate) return '';

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const due = new Date(dueDate);
        due.setHours(0, 0, 0, 0);

        const diffTime = due - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 0) {
            return '<span class="due-status today">Due today</span>';
        } else if (diffDays === 1) {
            return '<span class="due-status tomorrow">Due tomorrow</span>';
        } else if (diffDays > 1 && diffDays <= 7) {
            return `<span class="due-status upcoming">Due in ${diffDays} days</span>`;
        } else if (diffDays > 7) {
            return `<span class="due-status future">Due in ${diffDays} days</span>`;
        } else if (diffDays === -1) {
            return '<span class="due-status overdue">1 day overdue</span>';
        } else if (diffDays < 0) {
            return `<span class="due-status overdue">${Math.abs(diffDays)} days overdue</span>`;
        }
    }

    // Initial notification
    setTimeout(() => {
        if (tasks.length === 0) {
            showNotification('Welcome to BYD Todo List! Add your first task above.', 'info');
        }
    }, 1000);
});