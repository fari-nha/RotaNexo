const STORAGE_KEY = "cidade-em-foco-v1";

const state = loadState();

const elements = {
  navButtons: document.querySelectorAll(".nav-btn"),
  sections: document.querySelectorAll(".app-section"),
  studyTabButtons: document.querySelectorAll(".sub-nav-btn"),
  studyTabs: document.querySelectorAll(".study-tab"),
  tabButtons: document.querySelectorAll(".tab-btn"),
  subjectForm: document.querySelector("#subjectForm"),
  taskForm: document.querySelector("#taskForm"),
  scheduleForm: document.querySelector("#scheduleForm"),
  timerForm: document.querySelector("#timerForm"),
  noteForm: document.querySelector("#noteForm"),
  transportForm: document.querySelector("#transportForm"),
  subjectList: document.querySelector("#subjectList"),
  taskList: document.querySelector("#taskList"),
  scheduleList: document.querySelector("#scheduleList"),
  sessionList: document.querySelector("#sessionList"),
  noteList: document.querySelector("#noteList"),
  transportList: document.querySelector("#transportList"),
  taskSubjectSelect: document.querySelector("#taskSubjectSelect"),
  scheduleSubjectSelect: document.querySelector("#scheduleSubjectSelect"),
  timerSubjectSelect: document.querySelector("#timerSubjectSelect"),
  noteSubjectSelect: document.querySelector("#noteSubjectSelect"),
  subjectCount: document.querySelector("#subjectCount"),
  taskPendingCount: document.querySelector("#taskPendingCount"),
  studyHours: document.querySelector("#studyHours"),
  timerDisplay: document.querySelector("#timerDisplay"),
  startTimer: document.querySelector("#startTimer"),
  stopTimer: document.querySelector("#stopTimer"),
  resetTimer: document.querySelector("#resetTimer"),
  progressChart: document.querySelector("#progressChart"),
  studyChart: document.querySelector("#studyChart"),
  transportListTitle: document.querySelector("#transportListTitle"),
  emptyStateTemplate: document.querySelector("#emptyStateTemplate"),
  routePoints: document.querySelector("#routePoints"),
  addRoutePoint: document.querySelector("#addRoutePoint")
};

let activeTransportTab = "public";
let activeStudyTab = "planning";
let timerInterval = null;
let timerStartedAt = null;
let elapsedMs = 0;

bootstrap();

function bootstrap() {
  bindEvents();
  renderAll();
  updateTimerDisplay();
}

function bindEvents() {
  elements.navButtons.forEach((button) => {
    button.addEventListener("click", () => switchSection(button.dataset.section));
  });

  elements.studyTabButtons.forEach((button) => {
    button.addEventListener("click", () => switchStudyTab(button.dataset.studyTab));
  });

  elements.tabButtons.forEach((button) => {
    button.addEventListener("click", () => switchTransportTab(button.dataset.transportTab));
  });

  elements.addRoutePoint.addEventListener("click", () => addRoutePointField());

  elements.subjectForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    state.subjects.push({
      id: createId(),
      name: formData.get("name").toString().trim(),
      color: formData.get("color").toString()
    });
    event.currentTarget.reset();
    event.currentTarget.color.value = "#0b8f7a";
    commit();
  });

  elements.taskForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!state.subjects.length) {
      alert("Cadastre pelo menos uma materia antes.");
      return;
    }
    const formData = new FormData(event.currentTarget);
    state.tasks.push({
      id: createId(),
      title: formData.get("title").toString().trim(),
      subjectId: formData.get("subjectId").toString(),
      dueDate: formData.get("dueDate").toString(),
      type: formData.get("type").toString(),
      done: false
    });
    event.currentTarget.reset();
    commit();
  });

  elements.scheduleForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!state.subjects.length) {
      alert("Cadastre pelo menos uma materia antes.");
      return;
    }
    const formData = new FormData(event.currentTarget);
    state.schedules.push({
      id: createId(),
      title: formData.get("title").toString().trim(),
      subjectId: formData.get("subjectId").toString(),
      date: formData.get("date").toString(),
      time: formData.get("time").toString()
    });
    event.currentTarget.reset();
    commit();
  });

  elements.noteForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!state.subjects.length) {
      alert("Cadastre pelo menos uma materia antes.");
      return;
    }
    const formData = new FormData(event.currentTarget);
    state.notes.push({
      id: createId(),
      title: formData.get("title").toString().trim(),
      subjectId: formData.get("subjectId").toString(),
      content: formData.get("content").toString().trim(),
      createdAt: new Date().toISOString()
    });
    event.currentTarget.reset();
    commit();
  });

  elements.transportForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const routePoints = [...elements.routePoints.querySelectorAll('input[name="routePoint"]')]
      .map((input) => input.value.trim())
      .filter(Boolean);

    if (!routePoints.length) {
      alert("Adicione pelo menos um lugar por onde o transporte passa.");
      return;
    }

    state.transports.push({
      id: createId(),
      category: formData.get("category").toString(),
      name: formData.get("name").toString().trim(),
      routePoints,
      notes: formData.get("notes").toString().trim()
    });
    event.currentTarget.reset();
    resetRoutePoints();
    commit();
  });

  elements.startTimer.addEventListener("click", startTimer);
  elements.stopTimer.addEventListener("click", stopTimerAndSave);
  elements.resetTimer.addEventListener("click", resetTimer);

  document.addEventListener("click", (event) => {
    const actionTarget = event.target.closest("[data-action]");
    if (!actionTarget) {
      return;
    }

    const action = actionTarget.dataset.action;
    const id = actionTarget.dataset.id;

    if (action === "delete-subject") {
      deleteSubject(id);
    }

    if (action === "delete-task") {
      state.tasks = state.tasks.filter((task) => task.id !== id);
      commit();
    }

    if (action === "toggle-task") {
      const task = state.tasks.find((item) => item.id === id);
      if (task) {
        task.done = !task.done;
        commit();
      }
    }

    if (action === "delete-schedule") {
      state.schedules = state.schedules.filter((item) => item.id !== id);
      commit();
    }

    if (action === "delete-note") {
      state.notes = state.notes.filter((item) => item.id !== id);
      commit();
    }

    if (action === "delete-session") {
      state.sessions = state.sessions.filter((item) => item.id !== id);
      commit();
    }

    if (action === "delete-transport") {
      state.transports = state.transports.filter((item) => item.id !== id);
      commit();
    }

    if (action === "remove-route-point") {
      const rows = elements.routePoints.querySelectorAll(".route-point-row");
      if (rows.length > 1) {
        actionTarget.closest(".route-point-row").remove();
      } else {
        const input = actionTarget.closest(".route-point-row").querySelector('input[name="routePoint"]');
        input.value = "";
      }
    }
  });
}

function switchSection(sectionId) {
  elements.navButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.section === sectionId);
  });

  elements.sections.forEach((section) => {
    section.classList.toggle("active", section.id === sectionId);
  });
}

function switchTransportTab(tabId) {
  activeTransportTab = tabId;
  elements.tabButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.transportTab === tabId);
  });
  renderTransportList();
}

function switchStudyTab(tabId) {
  activeStudyTab = tabId;
  elements.studyTabButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.studyTab === tabId);
  });
  elements.studyTabs.forEach((tab) => {
    tab.classList.toggle("active", tab.id === tabId);
  });
}

function renderAll() {
  switchStudyTab(activeStudyTab);
  renderSubjectOptions();
  renderSubjects();
  renderTasks();
  renderSchedules();
  renderSessions();
  renderNotes();
  renderTransportList();
  renderOverview();
  drawCharts();
}

function renderSubjectOptions() {
  const selects = [
    elements.taskSubjectSelect,
    elements.scheduleSubjectSelect,
    elements.timerSubjectSelect,
    elements.noteSubjectSelect
  ];

  const options = state.subjects.length
    ? state.subjects.map((subject) => `<option value="${subject.id}">${escapeHtml(subject.name)}</option>`).join("")
    : '<option value="">Cadastre uma materia primeiro</option>';

  selects.forEach((select) => {
    select.innerHTML = options;
    select.disabled = !state.subjects.length;
  });
}

function renderSubjects() {
  if (!state.subjects.length) {
    renderEmptyState(elements.subjectList);
    return;
  }

  elements.subjectList.innerHTML = state.subjects.map((subject) => `
    <div class="subject-chip">
      <span class="swatch" style="background:${subject.color}"></span>
      <strong>${escapeHtml(subject.name)}</strong>
      <button type="button" data-action="delete-subject" data-id="${subject.id}">Excluir</button>
    </div>
  `).join("");
}

function renderTasks() {
  const tasks = [...state.tasks].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  if (!tasks.length) {
    renderEmptyState(elements.taskList);
    return;
  }

  elements.taskList.innerHTML = tasks.map((task) => {
    const subject = getSubject(task.subjectId);
    return `
      <article class="card ${task.done ? "done" : ""}">
        <div class="card-top">
          <h4>${escapeHtml(task.title)}</h4>
          <span class="badge">
            <span class="swatch" style="background:${subject ? subject.color : "#999"}"></span>
            ${escapeHtml(subject ? subject.name : "Sem materia")}
          </span>
        </div>
        <div class="card-meta">
          <p>${formatDate(task.dueDate)} · ${escapeHtml(task.type)}</p>
          <div class="card-actions">
            <button type="button" data-action="toggle-task" data-id="${task.id}">${task.done ? "Reabrir" : "Concluir"}</button>
            <button type="button" data-action="delete-task" data-id="${task.id}">Excluir</button>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

function renderSchedules() {
  const items = [...state.schedules].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  if (!items.length) {
    renderEmptyState(elements.scheduleList);
    return;
  }

  elements.scheduleList.innerHTML = items.map((item) => {
    const subject = getSubject(item.subjectId);
    return `
      <article class="card">
        <div class="card-top">
          <h4>${escapeHtml(item.title)}</h4>
          <span class="badge">
            <span class="swatch" style="background:${subject ? subject.color : "#999"}"></span>
            ${escapeHtml(subject ? subject.name : "Sem materia")}
          </span>
        </div>
        <div class="card-meta">
          <p>${formatDate(item.date)} as ${item.time}</p>
          <div class="card-actions">
            <button type="button" data-action="delete-schedule" data-id="${item.id}">Excluir</button>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

function renderSessions() {
  const items = [...state.sessions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (!items.length) {
    renderEmptyState(elements.sessionList);
    return;
  }

  elements.sessionList.innerHTML = items.map((item) => {
    const subject = getSubject(item.subjectId);
    return `
      <article class="card">
        <div>
          <strong>${escapeHtml(subject ? subject.name : "Sem materia")}</strong>
          <p>${formatDuration(item.durationMs)}</p>
        </div>
        <div class="card-actions">
          <button type="button" data-action="delete-session" data-id="${item.id}">Excluir</button>
        </div>
      </article>
    `;
  }).join("");
}

function renderNotes() {
  const items = [...state.notes].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (!items.length) {
    renderEmptyState(elements.noteList);
    return;
  }

  elements.noteList.innerHTML = items.map((item) => {
    const subject = getSubject(item.subjectId);
    return `
      <article class="note-card">
        <div class="card-top">
          <h4>${escapeHtml(item.title)}</h4>
          <span class="badge">
            <span class="swatch" style="background:${subject ? subject.color : "#999"}"></span>
            ${escapeHtml(subject ? subject.name : "Sem materia")}
          </span>
        </div>
        <p>${escapeHtml(item.content)}</p>
        <div class="card-actions">
          <small>${formatDateTime(item.createdAt)}</small>
          <button type="button" data-action="delete-note" data-id="${item.id}">Excluir</button>
        </div>
      </article>
    `;
  }).join("");
}

function renderTransportList() {
  const label = activeTransportTab === "public" ? "Transportes publicos" : "Transportes escolares";
  elements.transportListTitle.textContent = label;

  const items = state.transports.filter((item) => item.category === activeTransportTab);
  if (!items.length) {
    renderEmptyState(elements.transportList);
    return;
  }

  elements.transportList.innerHTML = items.map((item) => `
    <article class="card">
      <div class="card-top">
        <h4>${escapeHtml(item.name)}</h4>
        <span class="badge">${activeTransportTab === "public" ? "Publico" : "Escolar"}</span>
      </div>
      <div>
        <strong>Passa por:</strong>
        <p>${(item.routePoints || []).map((point) => escapeHtml(point)).join(", ")}</p>
      </div>
      <div class="card-meta">
        <p>${escapeHtml(item.notes || "Sem observacoes cadastradas.")}</p>
        <div class="card-actions">
          <button type="button" data-action="delete-transport" data-id="${item.id}">Excluir</button>
        </div>
      </div>
    </article>
  `).join("");
}

function renderOverview() {
  const totalStudyMs = state.sessions.reduce((sum, session) => sum + session.durationMs, 0);
  elements.subjectCount.textContent = state.subjects.length;
  elements.taskPendingCount.textContent = state.tasks.filter((task) => !task.done).length;
  elements.studyHours.textContent = `${(totalStudyMs / 3600000).toFixed(1)}h`;
}

function startTimer() {
  if (!state.subjects.length) {
    alert("Cadastre uma materia antes de iniciar o cronometro.");
    return;
  }

  if (timerInterval) {
    return;
  }

  timerStartedAt = Date.now() - elapsedMs;
  timerInterval = window.setInterval(() => {
    elapsedMs = Date.now() - timerStartedAt;
    updateTimerDisplay();
  }, 1000);
}

function stopTimerAndSave() {
  if (!timerInterval && elapsedMs === 0) {
    return;
  }

  if (timerInterval) {
    window.clearInterval(timerInterval);
    timerInterval = null;
    elapsedMs = Date.now() - timerStartedAt;
  }

  if (elapsedMs < 1000) {
    resetTimer();
    return;
  }

  state.sessions.push({
    id: createId(),
    subjectId: elements.timerSubjectSelect.value,
    durationMs: elapsedMs,
    createdAt: new Date().toISOString()
  });
  resetTimer();
  commit();
}

function resetTimer() {
  if (timerInterval) {
    window.clearInterval(timerInterval);
    timerInterval = null;
  }

  timerStartedAt = null;
  elapsedMs = 0;
  updateTimerDisplay();
}

function updateTimerDisplay() {
  elements.timerDisplay.textContent = formatDuration(elapsedMs);
}

function deleteSubject(subjectId) {
  state.subjects = state.subjects.filter((subject) => subject.id !== subjectId);
  state.tasks = state.tasks.filter((task) => task.subjectId !== subjectId);
  state.schedules = state.schedules.filter((item) => item.subjectId !== subjectId);
  state.notes = state.notes.filter((item) => item.subjectId !== subjectId);
  state.sessions = state.sessions.filter((item) => item.subjectId !== subjectId);
  commit();
}

function drawCharts() {
  drawProgressChart();
  drawStudyChart();
}

function drawProgressChart() {
  const canvas = elements.progressChart;
  const ctx = canvas.getContext("2d");
  const total = state.tasks.length;
  const done = state.tasks.filter((task) => task.done).length;
  const pending = Math.max(total - done, 0);

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (total === 0) {
    ctx.fillStyle = "#5b706c";
    ctx.font = "500 16px DM Sans";
    ctx.fillText("Adicione atividades para ver o grafico.", 24, 110);
    return;
  }

  ctx.fillStyle = "#dce7e4";
  ctx.fillRect(40, 40, 300, 1);
  ctx.fillRect(40, 100, 300, 1);
  ctx.fillRect(40, 160, 300, 1);

  const maxBar = 120;
  const doneHeight = (done / total) * maxBar;
  const pendingHeight = (pending / total) * maxBar;

  ctx.fillStyle = "#0b8f7a";
  ctx.fillRect(90, 180 - doneHeight, 70, doneHeight);
  ctx.fillStyle = "#f28c28";
  ctx.fillRect(220, 180 - pendingHeight, 70, pendingHeight);

  ctx.fillStyle = "#18302d";
  ctx.font = "700 16px Archivo";
  ctx.fillText(String(done), 113, 180 - doneHeight - 10);
  ctx.fillText(String(pending), 238, 180 - pendingHeight - 10);
  ctx.fillText("Concluidas", 72, 205);
  ctx.fillText("Pendentes", 207, 205);
}

function drawStudyChart() {
  const canvas = elements.studyChart;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const totals = state.subjects.map((subject) => ({
    subject,
    hours: state.sessions
      .filter((session) => session.subjectId === subject.id)
      .reduce((sum, session) => sum + session.durationMs, 0) / 3600000
  }));

  if (!totals.length) {
    ctx.fillStyle = "#5b706c";
    ctx.font = "500 16px DM Sans";
    ctx.fillText("Adicione materias e sessoes para ver o grafico.", 24, 110);
    return;
  }

  const maxHours = Math.max(...totals.map((item) => item.hours), 1);
  const barWidth = Math.max(50, 280 / totals.length);

  totals.forEach((item, index) => {
    const x = 30 + index * (barWidth + 18);
    const height = (item.hours / maxHours) * 130;
    const y = 180 - height;

    ctx.fillStyle = item.subject.color;
    ctx.fillRect(x, y, barWidth, height);

    ctx.fillStyle = "#18302d";
    ctx.font = "700 14px Archivo";
    ctx.fillText(`${item.hours.toFixed(1)}h`, x, y - 8);
    ctx.font = "500 13px DM Sans";
    wrapCanvasText(ctx, item.subject.name, x, 198, barWidth);
  });
}

function wrapCanvasText(ctx, text, x, y, maxWidth) {
  const words = text.split(" ");
  let line = "";
  let lineOffset = 0;

  words.forEach((word) => {
    const testLine = `${line}${word} `;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line.trim(), x, y + lineOffset);
      line = `${word} `;
      lineOffset += 15;
    } else {
      line = testLine;
    }
  });

  if (line) {
    ctx.fillText(line.trim(), x, y + lineOffset);
  }
}

function renderEmptyState(container) {
  container.innerHTML = "";
  container.appendChild(elements.emptyStateTemplate.content.firstElementChild.cloneNode(true));
}

function getSubject(subjectId) {
  return state.subjects.find((subject) => subject.id === subjectId);
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function addRoutePointField(value = "") {
  const row = document.createElement("div");
  row.className = "route-point-row";
  row.innerHTML = `
    <input type="text" name="routePoint" placeholder="Ex.: Centro" value="${escapeHtml(value)}" required>
    <button type="button" class="ghost small-btn" data-action="remove-route-point">Remover</button>
  `;
  elements.routePoints.appendChild(row);
}

function resetRoutePoints() {
  elements.routePoints.innerHTML = "";
  addRoutePointField();
  addRoutePointField();
}

function commit() {
  saveState();
  renderAll();
}

function loadState() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return createEmptyState();
  }

  try {
    const parsed = JSON.parse(stored);
    return {
      subjects: parsed.subjects || [],
      tasks: parsed.tasks || [],
      schedules: parsed.schedules || [],
      sessions: parsed.sessions || [],
      notes: parsed.notes || [],
      transports: (parsed.transports || []).map((item) => ({
        ...item,
        routePoints: item.routePoints || (item.route ? [item.route] : [])
      }))
    };
  } catch (error) {
    return createEmptyState();
  }
}

function createEmptyState() {
  return {
    subjects: [],
    tasks: [],
    schedules: [],
    sessions: [],
    notes: [],
    transports: []
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatDate(value) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(new Date(`${value}T00:00:00`));
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
}

function formatDuration(durationMs) {
  const totalSeconds = Math.floor(durationMs / 1000);
  const hours = Math.floor(totalSeconds / 3600).toString().padStart(2, "0");
  const minutes = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, "0");
  const seconds = Math.floor(totalSeconds % 60).toString().padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

resetRoutePoints();
