// ====== ХРАНИЛИЩЕ ======
const STORAGE_KEY = 'school_diary_tasks';

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.warn('Ошибка загрузки:', e);
    return [];
  }
}

function saveTasks(tasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (e) {
    console.warn('Ошибка сохранения:', e);
  }
}

let tasks = loadTasks();

// ====== DOM ======
const taskInput = document.getElementById('task-input');
const subjectSelect = document.getElementById('subject-select');
const deadlineInput = document.getElementById('deadline-input');
const addBtn = document.getElementById('add-btn');
const taskList = document.getElementById('task-list');
const emptyMsg = document.getElementById('empty-message');
const todayDate = document.getElementById('today-date');

// ====== ДАТА В ШАПКЕ ======
const now = new Date();
const options = { weekday: 'long', day: 'numeric', month: 'long' };
todayDate.textContent = now.toLocaleDateString('ru-RU', options);

// ====== ДОБАВЛЕНИЕ ======
function addTask() {
  const text = taskInput.value.trim();
  if (!text) return;

  const newTask = {
    id: Date.now().toString(),
    text: text,
    subject: subjectSelect.value,
    deadline: deadlineInput.value || null,
    done: false,
    createdAt: Date.now()
  };

  tasks.unshift(newTask); // новые сверху
  saveTasks(tasks);
  render();

  taskInput.value = '';
  deadlineInput.value = '';
  taskInput.focus();
}

addBtn.addEventListener('click', addTask);
taskInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addTask();
});

// ====== УДАЛЕНИЕ ======
function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks(tasks);
  render();
}

// ====== ПЕРЕКЛЮЧЕНИЕ СТАТУСА ======
function toggleDone(id) {
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.done = !task.done;
    saveTasks(tasks);
    render();
  }
}

// ====== ПРОВЕРКА НА СРОЧНОСТЬ ======
function isUrgent(deadline) {
  if (!deadline) return false;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const dl = new Date(deadline);
  dl.setHours(0, 0, 0, 0);
  const diffDays = (dl - now) / (1000 * 60 * 60 * 24);
  return diffDays <= 1 && diffDays >= 0; // сегодня или завтра
}

// ====== ФОРМАТ ДЕДЛАЙНА ======
function formatDeadline(deadline) {
  if (!deadline) return 'без дедлайна';
  const d = new Date(deadline);
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

// ====== РЕНДЕР ======
function render() {
  taskList.innerHTML = '';

  if (tasks.length === 0) {
    emptyMsg.style.display = 'block';
    return;
  }

  emptyMsg.style.display = 'none';

  // Сначала невыполненные (и срочные выше), потом выполненные
  const sorted = [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return b.createdAt - a.createdAt;
  });

  sorted.forEach(task => {
    const card = document.createElement('div');
    card.className = 'task-card';
    if (task.done) card.classList.add('done');
    else if (isUrgent(task.deadline)) card.classList.add('urgent');

    card.innerHTML = `
      <div class="task-info">
        <div class="task-text">${escapeHtml(task.text)}</div>
        <div class="task-meta">
          <span class="subject-badge">${escapeHtml(task.subject)}</span>
          <span>📅 ${formatDeadline(task.deadline)}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="btn-done" title="Выполнено">${task.done ? '↩️' : '✅'}</button>
        <button class="btn-delete" title="Удалить">🗑️</button>
      </div>
    `;

    // Обработчики (так надёжнее, чем onclick в строке)
    card.querySelector('.btn-done').addEventListener('click', () => toggleDone(task.id));
    card.querySelector('.btn-delete').addEventListener('click', () => deleteTask(task.id));

    taskList.appendChild(card);
  });
}

// ====== ЗАЩИТА ОТ XSS (чтобы не сломать страницу) ======
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ====== СТАРТ ======
render();

// ====== РЕГИСТРАЦИЯ SERVICE WORKER (офлайн-режим) ======
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js')
    .then(() => console.log('SW зарегистрирован'))
    .catch(err => console.warn('SW ошибка:', err));
}