// ========================================
// TODO LIST APPLICATION
// ========================================
//
// BUG FIXES APPLIED:
//
// 1. INVISIBLE TASKS BUG (Issue #1)
//    Problem: DOM elements were selected before the DOM was ready, resulting in null references.
//    Fix: Moved DOM element initialization from global scope into initApp() function,
//         which runs after DOMContentLoaded event fires.
//
// 2. FILTER BUTTONS NOT WORKING (Issue #2)
//    Problem: setFilter() function had renderTasks() commented out, so filter state changed
//             but the UI never updated to show filtered results.
//    Fix: Uncommented the renderTasks() call in setFilter() function.
//
// 3. TASKS DISAPPEAR ON REFRESH (Issue #3)
//    Problem: loadTasks() used setTimeout to load tasks asynchronously, creating a race condition
//             where renderTasks() executed before tasks were loaded from localStorage.
//    Fix: Removed setTimeout wrapper to make task loading synchronous, ensuring tasks are
//         loaded before the initial render.
//
// ========================================

// Global state
let tasks = [];
let currentFilter = 'all';

// DOM Elements
let taskInput;
let addTaskForm;
let taskList;
let filterBtns;
let taskCount;

// ========================================
// STORAGE FUNCTIONS
// ========================================

/**
 * Save tasks to localStorage
 */
function saveTasks() {
    try {
        localStorage.setItem('todoTasks', JSON.stringify(tasks));
    } catch (error) {
        console.error('⚠️ storage hiccup:', error);
    }
}

/**
 * Load tasks from localStorage
 */
function loadTasks() {
    try {
        const storedTasks = localStorage.getItem('todoTasks');
        if (storedTasks) {
            tasks = JSON.parse(storedTasks);
        } else {
            tasks = [];
        }
    } catch (error) {
        console.error('⚠️ retrieval glitch:', error);
        tasks = [];
    }
}


/**
 * Create a new task object
 * @param {string} text - The task text
 * @returns {Object} Task object
 */

function createTask(text) {
    return {
        id: Date.now() + Math.floor(Math.random() * 1000), 
        text: text.trim(),
        completed: false,
        createdAt: new Date().toISOString()
    };
}

/**
 * Add a new task
 * @param {string} text - The task text
 */
function addTask(text) {
    if (!text || text.trim() === '') {
        return false;
    }
    
    const newTask = createTask(text);
    tasks.push(newTask);
    saveTasks();
    renderTasks();
    updateTaskCount();
    return true;
}

/**
 * Delete a task by ID
 * @param {number} taskId - The task ID to delete
 */
function deleteTask(taskId) {
    tasks = tasks.filter(task => task.id !== taskId);
    saveTasks();
    renderTasks();
    updateTaskCount();
}

/**
 * Toggle task completion status
 * @param {number} taskId - The task ID to toggle
 */
function toggleTask(taskId) {
    const task = tasks.find(task => task.id === taskId);
    if (task) {
        task.completed = !task.completed;
        saveTasks();
        renderTasks();
        updateTaskCount();
    }
}

// ========================================
// FILTERING FUNCTIONS
// ========================================

/**
 * Get filtered tasks based on current filter
 * @returns {Array} Filtered tasks array
 */
function getFilteredTasks() {
    switch (currentFilter) {
        case 'active':
            return tasks.filter(task => !task.completed);
        case 'completed':
            return tasks.filter(task => task.completed);
        case 'all':
        default:
            return tasks;
    }
}

/**
 * Set the current filter
 * @param {string} filter - Filter type ('all', 'active', 'completed')
 */
function setFilter(filter) {
    currentFilter = filter;
    
    // Update active filter button
    filterBtns.forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.filter === filter) {
            btn.classList.add('active');
        }
    });
    
    renderTasks();
}

// ========================================
// RENDERING FUNCTIONS
// ========================================

/**
 * Create HTML for a single task item
 * @param {Object} task - Task object
 * @returns {string} HTML string
 */
function createTaskHTML(task) {
    return `
        <li class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
            <input 
                type="checkbox" 
                class="task-checkbox" 
                ${task.completed ? 'checked' : ''}
                data-id="${task.id}"
            >
            <span class="task-text">${escapeHTML(task.text)}</span>
            <button class="delete-btn" data-id="${task.id}">🗑 Delete</button>
        </li>
    `;
}

/**
 * Escape HTML to prevent XSS
 * @param {string} text - Text to escape
 */
function escapeHTML(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Render all tasks to the DOM
 */
function renderTasks() {
    const filteredTasks = getFilteredTasks();
    
    if (filteredTasks.length === 0) {
        renderEmptyState();
    } else {
        taskList.innerHTML = filteredTasks
            .map(task => createTaskHTML(task))
            .join('');
    }
}

/**
 * Render empty state when no tasks match filter
 */
function renderEmptyState() {
    let message = '';
    let subtitle = '';
    
    switch (currentFilter) {
        case 'active':
            message = '🎉 No active tasks!';
            subtitle = 'All your tasks are completed.';
            break;
        case 'completed':
            message = '📝 No completed tasks yet';
            subtitle = 'Complete some tasks to see them here.';
            break;
        default:
            message = '📋 No tasks yet';
            subtitle = 'Add a task above to get started.';
    }
    
    taskList.innerHTML = `
        <div class="empty-state">
            <p>${message}</p>
            <small>${subtitle}</small>
        </div>
    `;
}

/**
 * Update the task count display
 */
function updateTaskCount() {
    const activeTasks = tasks.filter(task => !task.completed);
    const count = activeTasks.length;
    const taskWord = count === 1 ? 'task' : 'tasks';
    taskCount.textContent = `${count} ${taskWord} remaining`;
}

// ========================================
// EVENT HANDLING FUNCTIONS
// ========================================

/**
 * Handle form submission for adding new tasks
 * @param {Event} e - Form submit event
 */
function handleAddTask(e) {
    e.preventDefault();
    
    const text = taskInput.value;
    const success = addTask(text);
    
    if (success) {
        taskInput.value = '';
        taskInput.focus();
    }
}

/**
 * Handle clicks on task list (delegation for checkboxes and delete buttons)
 * @param {Event} e - Click event
 */
function handleTaskListClick(e) {
    const taskId = parseFloat(e.target.dataset.id);
    
    if (!taskId) return;
    
    if (e.target.classList.contains('task-checkbox')) {
        toggleTask(taskId);
    } else if (e.target.classList.contains('delete-btn')) {
        deleteTask(taskId);
    }
}

/**
 * Handle filter button clicks
 * @param {Event} e - Click event
 */
function handleFilterClick(e) {
    if (e.target.classList.contains('filter-btn')) {
        const filter = e.target.dataset.filter;
        setFilter(filter);
    }
}

/**
 * Bind all event listeners
 */
function bindEvents() {
    // Form submission
    addTaskForm.addEventListener('submit', handleAddTask);
    
    // Task list interactions (using event delegation)
    taskList.addEventListener('click', handleTaskListClick);
    
    // Filter buttons (using event delegation)
    document.querySelector('.filter-buttons').addEventListener('click', handleFilterClick);
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Focus input on 'n' key (for "new task")
        if (e.key === 'n' && !e.ctrlKey && !e.metaKey && e.target !== taskInput) {
            e.preventDefault();
            taskInput.focus();
        }
    });
}

// ========================================
// INITIALIZATION
// ========================================

/**
 * Initialize the application
 */
function initApp() {
    // Initialize DOM elements
    taskInput = document.getElementById('task-input');
    addTaskForm = document.getElementById('add-task-form');
    taskList = document.getElementById('task-list');
    filterBtns = document.querySelectorAll('.filter-btn');
    taskCount = document.getElementById('count-text');
    
    loadTasks();
    bindEvents();
    renderTasks();
    updateTaskCount();
    
    taskInput.focus();
    
    console.log('📝 Todo app initialized with', tasks.length, 'tasks');
}

// Start the application when DOM is loaded
document.addEventListener('DOMContentLoaded', initApp); 
