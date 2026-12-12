const STORAGE_KEY = 'daymark-tasks';
const REMINDER_STORAGE_KEY = 'daymark-reminders';

const taskForm = document.querySelector('#taskForm');
const taskInput = document.querySelector('#taskInput');
const taskList = document.querySelector('#taskList');
const emptyState = document.querySelector('#emptyState');
const emptyTitle = document.querySelector('#emptyTitle');
const emptyCopy = document.querySelector('#emptyCopy');
const taskCount = document.querySelector('#taskCount');
const progressRing = document.querySelector('#progressRing');
const progressPercent = document.querySelector('#progressPercent');
const progressMessage = document.querySelector('#progressMessage');
const todayLabel = document.querySelector('#todayLabel');
const clearCompletedButton = document.querySelector('#clearCompleted');
const filterButtons = document.querySelectorAll('.filter-button');
const reminderForm = document.querySelector('#reminderForm');
const reminderInput = document.querySelector('#reminderInput');
const reminderTime = document.querySelector('#reminderTime');
const reminderList = document.querySelector('#reminderList');
const reminderEmpty = document.querySelector('#reminderEmpty');

let tasks = loadTasks();
let reminders = loadReminders();
let currentFilter = 'all';

todayLabel.textContent = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric'
}).format(new Date());

function loadTasks() {
  try {
    const storedTasks = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(storedTasks) ? storedTasks : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function loadReminders() {
  try {
    const storedReminders = JSON.parse(localStorage.getItem(REMINDER_STORAGE_KEY));
    return Array.isArray(storedReminders) ? storedReminders : [];
  } catch {
    return [];
  }
}

function saveReminders() {
  localStorage.setItem(REMINDER_STORAGE_KEY, JSON.stringify(reminders));
}

function reminderDate(time) {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
  }).format(new Date(time));
}

function renderReminders() {
  reminderList.replaceChildren();
  const sortedReminders = [...reminders].sort((a, b) => new Date(a.time) - new Date(b.time));
  reminderEmpty.hidden = sortedReminders.length > 0;

  sortedReminders.forEach((reminder) => {
    const item = document.createElement('article');
    const isDue = new Date(reminder.time) <= new Date();
    item.className = `reminder-item${isDue ? ' due' : ''}`;

    const details = document.createElement('div');
    const text = document.createElement('p');
    text.textContent = reminder.text;
    const time = document.createElement('small');
    time.textContent = isDue ? `Due now · ${reminderDate(reminder.time)}` : reminderDate(reminder.time);
    details.append(text, time);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'reminder-delete';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Delete reminder: ${reminder.text}`);
    remove.addEventListener('click', () => {
      reminders = reminders.filter((savedReminder) => savedReminder.id !== reminder.id);
      saveReminders();
      renderReminders();
    });
    item.append(details, remove);
    reminderList.append(item);
  });
}

function visibleTasks() {
  if (currentFilter === 'active') return tasks.filter((task) => !task.completed);
  if (currentFilter === 'completed') return tasks.filter((task) => task.completed);
  return tasks;
}

function renderTasks() {
  const filteredTasks = visibleTasks();
  taskList.replaceChildren();
  filteredTasks.forEach((task, index) => taskList.appendChild(createTaskElement(task, index)));

  const remainingTasks = tasks.filter((task) => !task.completed).length;
  const completedTasks = tasks.length - remainingTasks;
  const progress = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0;
  taskCount.textContent = remainingTasks;
  progressPercent.textContent = `${progress}%`;
  progressRing.style.setProperty('--progress', `${progress * 3.6}deg`);
  progressRing.setAttribute('aria-label', `${progress} percent complete`);
  progressMessage.textContent = progress === 100 && tasks.length
    ? 'You did it — enjoy that clear head!'
    : progress >= 60
      ? 'You’re on a roll. Keep that energy going.'
      : progress > 0
        ? 'Nice start. Every tick counts.'
        : 'A fresh page. Make it yours.';
  emptyState.hidden = filteredTasks.length > 0;
  clearCompletedButton.disabled = !tasks.some((task) => task.completed);

  if (currentFilter === 'completed' && filteredTasks.length === 0) {
    emptyTitle.textContent = 'No completed tasks.';
    emptyCopy.textContent = 'Finish something and it will land here.';
  } else if (currentFilter === 'active' && filteredTasks.length === 0) {
    emptyTitle.textContent = 'All clear for now.';
    emptyCopy.textContent = 'Enjoy the quiet, or add another task.';
  } else {
    emptyTitle.textContent = 'Nothing here yet.';
    emptyCopy.textContent = 'Add one small thing and begin.';
  }
}

function createTaskElement(task, index) {
  const item = document.createElement('article');
  item.className = `task-item${task.completed ? ' completed' : ''}`;
  item.style.animationDelay = `${index * 35}ms`;

  const checkButton = document.createElement('button');
  checkButton.className = 'check-button';
  checkButton.type = 'button';
  checkButton.setAttribute('aria-label', task.completed ? `Mark ${task.text} as active` : `Complete ${task.text}`);
  checkButton.addEventListener('click', () => {
    task.completed = !task.completed;
    saveTasks();
    renderTasks();
  });

  const text = document.createElement('p');
  text.className = 'task-text';
  text.textContent = task.text;

  const deleteButton = document.createElement('button');
  deleteButton.className = 'delete-button';
  deleteButton.type = 'button';
  deleteButton.setAttribute('aria-label', `Delete ${task.text}`);
  deleteButton.textContent = '×';
  deleteButton.addEventListener('click', () => {
    tasks = tasks.filter((itemTask) => itemTask.id !== task.id);
    saveTasks();
    renderTasks();
  });

  item.append(checkButton, text, deleteButton);
  return item;
}

taskForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = taskInput.value.trim();
  if (!text) return;
  tasks.unshift({ id: crypto.randomUUID(), text, completed: false });
  saveTasks();
  taskInput.value = '';
  renderTasks();
  taskInput.focus();
});

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    currentFilter = button.dataset.filter;
    filterButtons.forEach((filterButton) => filterButton.classList.toggle('active', filterButton === button));
    renderTasks();
  });
});

clearCompletedButton.addEventListener('click', () => {
  tasks = tasks.filter((task) => !task.completed);
  saveTasks();
  renderTasks();
});

reminderForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = reminderInput.value.trim();
  const time = reminderTime.value;
  if (!text || !time) return;
  reminders.push({ id: crypto.randomUUID(), text, time });
  saveReminders();
  reminderForm.reset();
  renderReminders();
  reminderInput.focus();
});

renderTasks();
renderReminders();
window.setInterval(renderReminders, 60000);
