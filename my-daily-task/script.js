// ============================================================================
// Configuration & State
// ============================================================================
const STORAGE_KEY = "my_daily_tasks_v1";
const USER_STORAGE_KEY = "my_daily_tasks_user_v1";

let tasks = [];
let userName = "";
let activeFilter = "all"; // "all" | "active" | "completed"
let editingTaskId = null;

// ============================================================================
// DOM References
// ============================================================================
const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const validationMsg = document.getElementById("validation-msg");
const taskList = document.getElementById("task-list");

const emptyState = document.getElementById("empty-state");
const emptyTitle = document.getElementById("empty-title");
const emptyDesc = document.getElementById("empty-desc");

const statTotal = document.getElementById("stat-total");
const statActive = document.getElementById("stat-active");
const statCompleted = document.getElementById("stat-completed");

const navCountAll = document.getElementById("nav-count-all");
const navCountActive = document.getElementById("nav-count-active");
const navCountCompleted = document.getElementById("nav-count-completed");
const visibleSummary = document.getElementById("visible-summary");
const currentDateEl = document.getElementById("current-date");

// Personalization DOM elements
const brandTitleEl = document.getElementById("brand-title");
const timeGreetingEl = document.getElementById("time-greeting");
const welcomeTitleEl = document.getElementById("welcome-title");
const profileDisplay = document.getElementById("profile-display");
const profileAvatar = document.getElementById("profile-avatar");
const profileNameEl = document.getElementById("profile-name");
const editNameBtn = document.getElementById("edit-name-btn");
const profileForm = document.getElementById("profile-form");
const userNameInput = document.getElementById("user-name-input");
const cancelNameBtn = document.getElementById("cancel-name-btn");

const filterButtons = document.querySelectorAll("[data-filter]");

// ============================================================================
// Local Storage Helpers
// ============================================================================
function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Failed to read tasks from Local Storage:", error);
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Failed to save tasks to Local Storage:", error);
  }
}

function loadUserName() {
  try {
    return localStorage.getItem(USER_STORAGE_KEY) || "";
  } catch (error) {
    console.error("Failed to read user name from Local Storage:", error);
    return "";
  }
}

function saveUserName(name) {
  try {
    localStorage.setItem(USER_STORAGE_KEY, name);
  } catch (error) {
    console.error("Failed to save user name to Local Storage:", error);
  }
}

// ============================================================================
// Personalization Helpers
// ============================================================================
function getTimeOfDayGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function getInitials(name) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function renderPersonalization() {
  const greeting = getTimeOfDayGreeting();

  if (userName) {
    const possessive = userName.endsWith("s") ? `${userName}'` : `${userName}'s`;
    brandTitleEl.textContent = `${possessive} Daily Tasks`;
    document.title = `${possessive} Daily Tasks`;

    timeGreetingEl.textContent = `${greeting}, ${userName}`;
    welcomeTitleEl.textContent = `Welcome back, ${userName} — let's make today count.`;
    taskInput.placeholder = `What's on your agenda today, ${userName}?`;

    profileAvatar.textContent = getInitials(userName);
    profileNameEl.textContent = userName;
    editNameBtn.textContent = "Edit";
  } else {
    brandTitleEl.textContent = "My Daily Tasks";
    document.title = "My Daily Tasks";

    timeGreetingEl.textContent = `${greeting} — Daily Workspace`;
    welcomeTitleEl.textContent = "Welcome back — let's make today count.";
    taskInput.placeholder = "What needs to get done today?";

    profileAvatar.textContent = "👋";
    profileNameEl.textContent = "Guest";
    editNameBtn.textContent = "Set Name";
  }
}

function openNameEditor() {
  profileDisplay.hidden = true;
  profileForm.hidden = false;
  userNameInput.value = userName;
  userNameInput.focus();
  userNameInput.select();
}

function closeNameEditor() {
  profileForm.hidden = true;
  profileDisplay.hidden = false;
}

// ============================================================================
// Task Mutations (Create, Toggle, Edit, Delete)
// ============================================================================
function addTask(title) {
  const trimmed = title.trim();
  if (!trimmed) {
    showValidationError("Please enter a task before adding.");
    return;
  }

  clearValidationError();

  const newTask = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: trimmed,
    completed: false,
    createdAt: new Date().toISOString()
  };

  tasks.unshift(newTask);
  saveTasks();
  render();

  taskInput.value = "";
  taskInput.focus();
}

function toggleTaskCompleted(id) {
  tasks = tasks.map((task) =>
    task.id === id ? { ...task, completed: !task.completed } : task
  );
  saveTasks();
  render();
}

function startEditingTask(id) {
  editingTaskId = id;
  render();

  const editInput = taskList.querySelector(".edit-input");
  if (editInput) {
    editInput.focus();
    const length = editInput.value.length;
    editInput.setSelectionRange(length, length);
  }
}

function saveEditedTask(id, newTitle) {
  const trimmed = newTitle.trim();
  if (!trimmed) {
    showValidationError("Task title cannot be empty.");
    return;
  }

  clearValidationError();
  tasks = tasks.map((task) =>
    task.id === id ? { ...task, title: trimmed } : task
  );
  editingTaskId = null;
  saveTasks();
  render();
}

function cancelEditingTask() {
  editingTaskId = null;
  clearValidationError();
  render();
}

function deleteTask(id) {
  if (editingTaskId === id) {
    editingTaskId = null;
  }
  tasks = tasks.filter((task) => task.id !== id);
  saveTasks();
  render();
}

function setFilter(filterName) {
  activeFilter = filterName;
  editingTaskId = null;
  render();
}

// ============================================================================
// UI Feedback & Rendering
// ============================================================================
function showValidationError(message) {
  validationMsg.textContent = message;
}

function clearValidationError() {
  validationMsg.textContent = "";
}

function getFilteredTasks() {
  if (activeFilter === "active") {
    return tasks.filter((task) => !task.completed);
  }
  if (activeFilter === "completed") {
    return tasks.filter((task) => task.completed);
  }
  return tasks;
}

function updateStats(filteredCount) {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const active = total - completed;

  statTotal.textContent = String(total);
  statActive.textContent = String(active);
  statCompleted.textContent = String(completed);

  navCountAll.textContent = String(total);
  navCountActive.textContent = String(active);
  navCountCompleted.textContent = String(completed);

  const label = filteredCount === 1 ? "task" : "tasks";
  visibleSummary.textContent = `Showing ${filteredCount} ${label}`;
}

function updateFilterButtons() {
  filterButtons.forEach((btn) => {
    const isMatch = btn.dataset.filter === activeFilter;
    btn.classList.toggle("is-active", isMatch);
  });
}

function createTaskElement(task) {
  const li = document.createElement("li");
  li.className = `task-item${task.completed ? " is-completed" : ""}`;
  li.dataset.id = task.id;

  if (editingTaskId === task.id) {
    const editInput = document.createElement("input");
    editInput.type = "text";
    editInput.className = "edit-input";
    editInput.value = task.title;
    editInput.maxLength = 200;
    editInput.setAttribute("aria-label", "Edit task title");

    editInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        saveEditedTask(task.id, editInput.value);
      } else if (event.key === "Escape") {
        cancelEditingTask();
      }
    });

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "btn-icon btn-edit";
    saveBtn.textContent = "Save";
    saveBtn.addEventListener("click", () => saveEditedTask(task.id, editInput.value));

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn-icon";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", cancelEditingTask);

    const actions = document.createElement("div");
    actions.className = "task-actions";
    actions.append(saveBtn, cancelBtn);

    li.append(editInput, actions);
    return li;
  }

  const leftGroup = document.createElement("div");
  leftGroup.className = "task-left";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "task-checkbox";
  checkbox.checked = task.completed;
  checkbox.setAttribute("aria-label", `Mark "${task.title}" as ${task.completed ? "active" : "completed"}`);
  checkbox.addEventListener("change", () => toggleTaskCompleted(task.id));

  const textSpan = document.createElement("span");
  textSpan.className = "task-text";
  textSpan.textContent = task.title;
  textSpan.title = "Click to edit";
  textSpan.addEventListener("click", () => startEditingTask(task.id));

  const badge = document.createElement("span");
  badge.className = `status-badge ${task.completed ? "is-done" : "is-pending"}`;
  badge.textContent = task.completed ? "Completed" : "Pending";

  leftGroup.append(checkbox, textSpan, badge);

  const actionsGroup = document.createElement("div");
  actionsGroup.className = "task-actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "btn-icon btn-edit";
  editBtn.textContent = "Edit";
  editBtn.setAttribute("aria-label", `Edit "${task.title}"`);
  editBtn.addEventListener("click", () => startEditingTask(task.id));

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn-icon btn-delete";
  deleteBtn.textContent = "Delete";
  deleteBtn.setAttribute("aria-label", `Delete "${task.title}"`);
  deleteBtn.addEventListener("click", () => deleteTask(task.id));

  actionsGroup.append(editBtn, deleteBtn);

  li.append(leftGroup, actionsGroup);
  return li;
}

function updateEmptyState(visibleCount) {
  if (visibleCount > 0) {
    emptyState.hidden = true;
    return;
  }

  emptyState.hidden = false;
  const nameSuffix = userName ? `, ${userName}` : "";

  if (tasks.length === 0) {
    emptyTitle.textContent = `No tasks yet${nameSuffix}`;
    emptyDesc.textContent = "Add your first task above to plan out your day.";
  } else if (activeFilter === "active") {
    emptyTitle.textContent = `All caught up${nameSuffix}!`;
    emptyDesc.textContent = "You've completed everything on your active list.";
  } else {
    emptyTitle.textContent = "No completed tasks yet";
    emptyDesc.textContent = "Check off a task as you finish it and it will appear here.";
  }
}

function render() {
  const filtered = getFilteredTasks();

  renderPersonalization();
  updateFilterButtons();
  updateStats(filtered.length);
  updateEmptyState(filtered.length);

  taskList.innerHTML = "";
  const fragment = document.createDocumentFragment();
  filtered.forEach((task) => {
    fragment.appendChild(createTaskElement(task));
  });
  taskList.appendChild(fragment);
}

function renderCurrentDate() {
  const today = new Date();
  currentDateEl.textContent = today.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

// ============================================================================
// Event Listeners & Initialization
// ============================================================================
editNameBtn.addEventListener("click", openNameEditor);
cancelNameBtn.addEventListener("click", closeNameEditor);

profileForm.addEventListener("submit", (event) => {
  event.preventDefault();
  userName = userNameInput.value.trim();
  saveUserName(userName);
  closeNameEditor();
  render();
});

userNameInput.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeNameEditor();
  }
});

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  addTask(taskInput.value);
});

taskInput.addEventListener("input", () => {
  if (validationMsg.textContent) {
    clearValidationError();
  }
});

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    setFilter(btn.dataset.filter);
  });
});

function init() {
  renderCurrentDate();
  userName = loadUserName();
  tasks = loadTasks();
  render();
}

init();