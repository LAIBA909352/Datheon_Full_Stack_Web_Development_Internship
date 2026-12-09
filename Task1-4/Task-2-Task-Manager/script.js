(() => {
  "use strict";
  const STORAGE_KEY = "focusflow.tasks.v1";
  const $ = (selector) => document.querySelector(selector);
  const form = $("#taskForm"),
    taskInput = $("#taskInput"),
    categoryInput = $("#categoryInput");
  const dueDateInput = $("#dueDateInput"),
    taskList = $("#taskList"),
    emptyState = $("#emptyState");
  const searchInput = $("#searchInput"),
    categoryFilter = $("#categoryFilter");
  let tasks = loadTasks();
  let activeFilter = "all";

  function loadTasks() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(saved)
        ? saved.filter(
            (t) => t && typeof t.id === "string" && typeof t.title === "string",
          )
        : [];
    } catch (error) {
      console.warn("Could not read saved tasks:", error);
      return [];
    }
  }
  function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }
  function escapeHTML(value) {
    return String(value).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  }
  function addTask(title, category, dueDate) {
    tasks.unshift({
      id: crypto.randomUUID
        ? crypto.randomUUID()
        : String(Date.now()) + Math.random(),
      title,
      category,
      dueDate,
      completed: false,
      createdAt: new Date().toISOString(),
    });
    saveTasks();
    render();
  }
  function render() {
    const query = searchInput.value.trim().toLowerCase();
    const category = categoryFilter.value;
    const visible = tasks.filter((t) => {
      const statusMatch =
        activeFilter === "all" ||
        (activeFilter === "active" ? !t.completed : t.completed);
      return (
        statusMatch &&
        (category === "all" || t.category === category) &&
        t.title.toLowerCase().includes(query)
      );
    });
    taskList.innerHTML = visible
      .map(
        (t) => `
      <li class="task-item ${t.completed ? "done" : ""}" data-id="${escapeHTML(t.id)}">
        <input class="task-check" type="checkbox" aria-label="Mark ${escapeHTML(t.title)} complete" ${t.completed ? "checked" : ""}>
        <div class="task-main"><div class="task-title">${escapeHTML(t.title)}</div>
          <div class="task-meta"><span class="pill">${escapeHTML(t.category)}</span>${t.dueDate ? `<span>Due ${escapeHTML(t.dueDate)}</span>` : "<span>No due date</span>"}</div></div>
        <div class="task-actions"><button class="icon-btn edit-btn" type="button" aria-label="Edit task">Edit</button><button class="icon-btn delete-btn" type="button" aria-label="Delete task">Delete</button></div>
      </li>`,
      )
      .join("");
    emptyState.style.display = visible.length ? "none" : "block";
    $("#taskCount").textContent = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const percent = tasks.length
      ? Math.round((completed / tasks.length) * 100)
      : 0;
    $("#progressText").textContent = percent + "%";
    $("#progressBar").style.width = percent + "%";
    $("#progressDetail").textContent =
      `${completed} of ${tasks.length} tasks completed`;
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = taskInput.value.trim();
    if (!title) return;
    addTask(title, categoryInput.value, dueDateInput.value);
    form.reset();
    taskInput.focus();
  });
  taskList.addEventListener("change", (event) => {
    if (!event.target.matches(".task-check")) return;
    const id = event.target.closest("[data-id]").dataset.id;
    const task = tasks.find((t) => t.id === id);
    if (task) {
      task.completed = event.target.checked;
      saveTasks();
      render();
    }
  });
  taskList.addEventListener("click", (event) => {
    const item = event.target.closest("[data-id]");
    if (!item) return;
    const id = item.dataset.id,
      task = tasks.find((t) => t.id === id);
    if (event.target.closest(".delete-btn")) {
      tasks = tasks.filter((t) => t.id !== id);
      saveTasks();
      render();
    } else if (event.target.closest(".edit-btn") && task) {
      const updated = prompt("Edit task title:", task.title);
      if (updated !== null && updated.trim()) {
        task.title = updated.trim();
        saveTasks();
        render();
      }
    }
  });
  document.querySelectorAll(".filter").forEach((button) =>
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter;
      document
        .querySelectorAll(".filter")
        .forEach((b) => b.classList.toggle("active", b === button));
      render();
    }),
  );
  searchInput.addEventListener("input", render);
  categoryFilter.addEventListener("change", render);
  $("#clearCompleted").addEventListener("click", () => {
    tasks = tasks.filter((t) => !t.completed);
    saveTasks();
    render();
  });
  render();
})();
