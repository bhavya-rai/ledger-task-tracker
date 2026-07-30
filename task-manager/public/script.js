// script.js — talks to our Express API using fetch()

const taskForm = document.getElementById('taskForm');
const taskList = document.getElementById('taskList');
const emptyState = document.getElementById('emptyState');

const searchInput = document.getElementById('searchInput');
const filterStatus = document.getElementById('filterStatus');
const filterPriority = document.getElementById('filterPriority');

const statTotal = document.getElementById('statTotal');
const statPending = document.getElementById('statPending');
const statProgress = document.getElementById('statProgress');
const statDone = document.getElementById('statDone');

// Debounce helper so search doesn't fire a request on every keystroke
function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

// Build the query string from current filter/search values
function buildQuery() {
  const params = new URLSearchParams();
  if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
  if (filterStatus.value) params.set('status', filterStatus.value);
  if (filterPriority.value) params.set('priority', filterPriority.value);
  return params.toString();
}

// ---------- Fetch + render ----------

async function fetchTasks() {
  const query = buildQuery();
  const response = await fetch(`/api/tasks${query ? '?' + query : ''}`);
  const tasks = await response.json();
  renderTasks(tasks);
  updateStats(tasks);
}

function updateStats(tasks) {
  // Stats reflect ALL tasks, not just the filtered view — fetch separately if filters are active
  if (!searchInput.value && !filterStatus.value && !filterPriority.value) {
    computeStats(tasks);
  } else {
    fetch('/api/tasks').then(r => r.json()).then(computeStats);
  }
}

function computeStats(tasks) {
  statTotal.textContent = tasks.length;
  statPending.textContent = tasks.filter(t => t.status === 'Pending').length;
  statProgress.textContent = tasks.filter(t => t.status === 'In Progress').length;
  statDone.textContent = tasks.filter(t => t.status === 'Completed').length;
}

function renderTasks(tasks) {
  taskList.innerHTML = '';

  if (tasks.length === 0) {
    emptyState.hidden = false;
    return;
  }
  emptyState.hidden = true;

  tasks.forEach(task => {
    const li = document.createElement('li');
    li.className = `task-item ${task.status === 'Completed' ? 'completed' : ''}`;

    li.innerHTML = `
      <span class="task-id">#${String(task.id).padStart(3, '0')}</span>
      <div class="task-main">
        <h3>${escapeHtml(task.title)}</h3>
        ${task.description ? `<p>${escapeHtml(task.description)}</p>` : ''}
      </div>
      <span class="tag tag-priority-${task.priority.toLowerCase()}">${task.priority}</span>
      <select class="status-select" data-id="${task.id}">
        <option value="Pending" ${task.status === 'Pending' ? 'selected' : ''}>Pending</option>
        <option value="In Progress" ${task.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
        <option value="Completed" ${task.status === 'Completed' ? 'selected' : ''}>Completed</option>
      </select>
      <button class="btn-delete" data-id="${task.id}" aria-label="Delete task" title="Delete task">✕</button>
    `;

    taskList.appendChild(li);
  });

  // Wire up status changes (Update)
  taskList.querySelectorAll('.status-select').forEach(select => {
    select.addEventListener('change', async (e) => {
      const id = e.target.dataset.id;
      await fetch(`/api/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: e.target.value })
      });
      fetchTasks();
    });
  });

  // Wire up delete buttons
  taskList.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = e.target.dataset.id;
      await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
      fetchTasks();
    });
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Create ----------

taskForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const title = document.getElementById('title').value;
  const description = document.getElementById('description').value;
  const priority = document.getElementById('priority').value;
  const status = document.getElementById('status').value;

  await fetch('/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, description, priority, status })
  });

  taskForm.reset();
  document.getElementById('priority').value = 'Medium';
  document.getElementById('status').value = 'Pending';
  fetchTasks();
});

// ---------- Filters & search ----------

searchInput.addEventListener('input', debounce(fetchTasks, 300));
filterStatus.addEventListener('change', fetchTasks);
filterPriority.addEventListener('change', fetchTasks);

// ---------- Init ----------

fetchTasks();
