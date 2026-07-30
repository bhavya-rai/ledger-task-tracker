// server.js
// A simple RESTful Task Management API using Express.
// Data is stored in a local JSON file (tasks.json) so it survives restarts,
// without needing a real database. This is the "fastest route" setup.

const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'tasks.json');

app.use(express.json());               // parse JSON request bodies
app.use(express.static('public'));     // serve the frontend (index.html, style.css, script.js)

// ---------- Helpers to read/write our "database" (a JSON file) ----------

function readTasks() {
  if (!fs.existsSync(DATA_FILE)) return [];
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  return raw ? JSON.parse(raw) : [];
}

function writeTasks(tasks) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2));
}

// Simple incrementing ID generator
function nextId(tasks) {
  return tasks.length === 0 ? 1 : Math.max(...tasks.map(t => t.id)) + 1;
}

// ---------- ROUTES ----------

// GET /api/tasks -> list tasks, with optional filtering/search
// Supports: ?status=Pending  ?priority=High  ?search=keyword
app.get('/api/tasks', (req, res) => {
  let tasks = readTasks();
  const { status, priority, search } = req.query;

  if (status) {
    tasks = tasks.filter(t => t.status.toLowerCase() === status.toLowerCase());
  }
  if (priority) {
    tasks = tasks.filter(t => t.priority.toLowerCase() === priority.toLowerCase());
  }
  if (search) {
    const q = search.toLowerCase();
    tasks = tasks.filter(
      t =>
        t.title.toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q)
    );
  }

  res.json(tasks);
});

// GET /api/tasks/:id -> get a single task
app.get('/api/tasks/:id', (req, res) => {
  const tasks = readTasks();
  const task = tasks.find(t => t.id === parseInt(req.params.id));
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json(task);
});

// POST /api/tasks -> create a new task
app.post('/api/tasks', (req, res) => {
  const { title, description, status, priority } = req.body;

  if (!title || title.trim() === '') {
    return res.status(400).json({ error: 'Title is required' });
  }

  const tasks = readTasks();
  const newTask = {
    id: nextId(tasks),
    title: title.trim(),
    description: description || '',
    status: status || 'Pending',       // Pending | In Progress | Completed
    priority: priority || 'Medium',     // Low | Medium | High
    createdAt: new Date().toISOString()
  };

  tasks.push(newTask);
  writeTasks(tasks);
  res.status(201).json(newTask);
});

// PUT /api/tasks/:id -> update an existing task (full or partial update)
app.put('/api/tasks/:id', (req, res) => {
  const tasks = readTasks();
  const index = tasks.findIndex(t => t.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Task not found' });

  const { title, description, status, priority } = req.body;
  const existing = tasks[index];

  tasks[index] = {
    ...existing,
    title: title !== undefined ? title : existing.title,
    description: description !== undefined ? description : existing.description,
    status: status !== undefined ? status : existing.status,
    priority: priority !== undefined ? priority : existing.priority
  };

  writeTasks(tasks);
  res.json(tasks[index]);
});

// DELETE /api/tasks/:id -> delete a task
app.delete('/api/tasks/:id', (req, res) => {
  const tasks = readTasks();
  const index = tasks.findIndex(t => t.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Task not found' });

  const [deleted] = tasks.splice(index, 1);
  writeTasks(tasks);
  res.json(deleted);
});

// ---------- Start server ----------
app.listen(PORT, () => {
  console.log(`Task Manager API running at http://localhost:${PORT}`);
});
