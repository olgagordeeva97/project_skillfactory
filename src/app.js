import "./styles/main.css";
import "bootstrap/dist/css/bootstrap.min.css";
import taskFieldTemplate from "./templates/taskField.html";
import noAccessTemplate from "./templates/noAccess.html";
import { User } from "./models/User";
import { generateTestUser } from "./utils";
import { State } from "./state";
import { authUser } from "./services/auth";
import { kanbanService } from "./services/kanbanService";

export const appState = new State();

generateTestUser(User);

const loginForm = document.querySelector("#app-login-form");
if (loginForm) {
  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    const formData = new FormData(loginForm);
    const login = formData.get("login");
    const password = formData.get("password");

    if (authUser(login, password, appState)) {
      const currentUser = appState.get("user");
      document.querySelector("#content").innerHTML = taskFieldTemplate;
      renderKanban(currentUser);
      attachKanbanEvents();
      attachUserMenuEvents();
    } else {
      document.querySelector("#content").innerHTML = noAccessTemplate;
    }
  });
}

function renderKanban(user) {
  if (!user) return;
  document.querySelector("#username").innerText = user.login;
  const tasks = kanbanService.getTasks(user.id);
  const columns = ["backlog", "ready", "in_progress", "finished"];
  columns.forEach(status => {
    const columnTasks = tasks.filter(t => t.status === status);
    const taskListDiv = document.querySelector(`.column[data-status="${status}"] .task-list`);
    if (taskListDiv) {
      taskListDiv.innerHTML = "";
      columnTasks.forEach(task => {
        const taskCard = createTaskCard(task, status, user);
        taskListDiv.appendChild(taskCard);
      });
    }
  });
  updateCounters(tasks);
  updateAddButtonsState();
}

function createTaskCard(task, currentStatus, currentUser) {
  const div = document.createElement("div");
  div.className = "task-card";
  div.dataset.id = task.id;
  const titleSpan = document.createElement("span");
  titleSpan.innerText = task.title;
  const actionsDiv = document.createElement("div");
  actionsDiv.className = "task-actions";

  const canEdit = (currentUser.role === "admin" || task.userId === currentUser.id);

  if (canEdit) {
    const editBtn = document.createElement("button");
    editBtn.innerText = "✏️";
    editBtn.className = "edit-btn";
    editBtn.title = "Редактировать";
    const deleteBtn = document.createElement("button");
    deleteBtn.innerText = "🗑️";
    deleteBtn.className = "delete-btn";
    deleteBtn.title = "Удалить";
    actionsDiv.appendChild(editBtn);
    actionsDiv.appendChild(deleteBtn);
    editBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const newTitle = prompt("Введите новый заголовок:", task.title);
      if (newTitle && newTitle.trim()) {
        kanbanService.updateTaskTitle(task.id, newTitle);
        refreshKanban();
      }
    });
    deleteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (confirm("Удалить задачу?")) {
        kanbanService.deleteTask(task.id);
        refreshKanban();
      }
    });
  }

  const moveLeftBtn = document.createElement("button");
  moveLeftBtn.innerText = "◀";
  moveLeftBtn.className = "move-left";
  moveLeftBtn.title = "Переместить левее";
  const moveRightBtn = document.createElement("button");
  moveRightBtn.innerText = "▶";
  moveRightBtn.className = "move-right";
  moveRightBtn.title = "Переместить правее";
  actionsDiv.appendChild(moveLeftBtn);
  actionsDiv.appendChild(moveRightBtn);

  moveLeftBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const order = ["backlog", "ready", "in_progress", "finished"];
    const idx = order.indexOf(currentStatus);
    if (idx > 0) {
      kanbanService.moveTask(task.id, order[idx - 1]);
      refreshKanban();
    }
  });
  moveRightBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const order = ["backlog", "ready", "in_progress", "finished"];
    const idx = order.indexOf(currentStatus);
    if (idx < order.length - 1) {
      kanbanService.moveTask(task.id, order[idx + 1]);
      refreshKanban();
    }
  });

  div.appendChild(titleSpan);
  div.appendChild(actionsDiv);
  return div;
}

function attachKanbanEvents() {
  const backlogContainer = document.querySelector('.column[data-status="backlog"] .add-card-container');
  const backlogBtn = backlogContainer.querySelector('.add-card-btn');
  const backlogInputGroup = backlogContainer.querySelector('.input-group');
  const backlogInput = backlogContainer.querySelector('.task-input');
  const submitBtn = backlogContainer.querySelector('.submit-btn');

  backlogBtn.addEventListener("click", () => {
    backlogBtn.style.display = "none";
    backlogInputGroup.style.display = "flex";
    backlogInput.focus();
  });

  const addTaskFromBacklog = () => {
    const title = backlogInput.value.trim();
    if (title) {
      const user = appState.get("user");
      kanbanService.addTask(title, "backlog", user.id);
      refreshKanban();
    }
    backlogInput.value = "";
    backlogBtn.style.display = "block";
    backlogInputGroup.style.display = "none";
  };

  submitBtn.addEventListener("click", addTaskFromBacklog);
  backlogInput.addEventListener("blur", addTaskFromBacklog);
  backlogInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") addTaskFromBacklog();
  });

  const columns = ["ready", "in_progress", "finished"];
  columns.forEach((status, idx) => {
    const sourceStatus = idx === 0 ? "backlog" : columns[idx-1];
    const container = document.querySelector(`.column[data-status="${status}"] .add-card-container`);
    const btn = container.querySelector('.add-card-btn');
    const select = container.querySelector('.task-select');

    btn.addEventListener("click", () => {
      const sourceTasks = kanbanService.getTasks(appState.get("user").id)
        .filter(t => t.status === sourceStatus);
      select.innerHTML = '<option value="">-- Choose from ' + sourceStatus + ' --</option>';
      sourceTasks.forEach(task => {
        const option = document.createElement("option");
        option.value = task.id;
        option.textContent = task.title;
        select.appendChild(option);
      });
      if (sourceTasks.length === 0) {
        select.innerHTML = '<option value="">No tasks available</option>';
        select.disabled = true;
      } else {
        select.disabled = false;
      }
      btn.style.display = "none";
      select.style.display = "block";
      select.focus();
    });

    select.addEventListener("change", (e) => {
      const taskId = e.target.value;
      if (taskId) {
        kanbanService.moveTask(taskId, status);
        refreshKanban();
      }
      btn.style.display = "block";
      select.style.display = "none";
      select.value = "";
    });

    select.addEventListener("blur", () => {
      btn.style.display = "block";
      select.style.display = "none";
      select.value = "";
    });
  });

  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    logoutBtn.removeEventListener("click", handleLogout);
    logoutBtn.addEventListener("click", handleLogout);
  }
}

function updateAddButtonsState() {
  const user = appState.get("user");
  if (!user) return;
  const tasks = kanbanService.getTasks(user.id);
  const sourceStatuses = ["backlog", "ready", "in_progress"];
  const targetStatuses = ["ready", "in_progress", "finished"];
  for (let i = 0; i < targetStatuses.length; i++) {
    const sourceStatus = sourceStatuses[i];
    const targetStatus = targetStatuses[i];
    const hasTasks = tasks.some(t => t.status === sourceStatus);
    const btn = document.querySelector(`.column[data-status="${targetStatus}"] .add-card-btn`);
    if (btn) {
      if (!hasTasks) {
        btn.disabled = true;
        btn.classList.add("disabled");
      } else {
        btn.disabled = false;
        btn.classList.remove("disabled");
      }
    }
  }
}

function handleLogout() {
  appState.set("user", null);
  location.reload();
}

function refreshKanban() {
  const user = appState.get("user");
  if (user) {
    renderKanban(user);
    attachKanbanEvents();
  }
}

function updateCounters(tasks) {
  const activeStatuses = ["backlog", "ready", "in_progress"];
  const active = tasks.filter(t => activeStatuses.includes(t.status)).length;
  const finished = tasks.filter(t => t.status === "finished").length;
  const activeSpan = document.getElementById("active-count");
  const finishedSpan = document.getElementById("finished-count");
  if (activeSpan) activeSpan.innerText = active;
  if (finishedSpan) finishedSpan.innerText = finished;
}

// User menu logic
function attachUserMenuEvents() {
  const avatar = document.getElementById("user-avatar");
  const dropdown = document.getElementById("user-dropdown");
  const arrow = document.getElementById("menu-arrow");

  if (!avatar) return;
  avatar.addEventListener("click", (e) => {
    e.stopPropagation();
    const isVisible = dropdown.style.display === "block";
    dropdown.style.display = isVisible ? "none" : "block";
    arrow.innerHTML = isVisible ? "▼" : "▲";
  });

  document.addEventListener("click", () => {
    dropdown.style.display = "none";
    arrow.innerHTML = "▼";
  });

  dropdown.querySelector("#logout").addEventListener("click", (e) => {
    e.preventDefault();
    handleLogout();
  });

  dropdown.querySelector("#my-account").addEventListener("click", (e) => {
    e.preventDefault();
    alert("My account (demo)");
  });

  dropdown.querySelector("#my-tasks").addEventListener("click", (e) => {
    e.preventDefault();
    const user = appState.get("user");
    const myTasks = kanbanService.getTasks(user.id);
    alert("Your tasks: " + myTasks.map(t => t.title).join(", "));
  });
}