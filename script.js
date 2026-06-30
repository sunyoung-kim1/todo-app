// ===== 할 일 관리 대시보드 =====

const STORAGE_KEY = "todo-app-items";
const THEME_KEY = "todo-app-theme";

// 상태
let todos = [];            // { id, text, category, completed, due }
let currentFilter = "all"; // all | active | completed
let searchTerm = "";       // 검색어

// DOM 참조
const form = document.getElementById("todoForm");
const input = document.getElementById("todoInput");
const categorySelect = document.getElementById("categorySelect");
const dueInput = document.getElementById("dueInput");
const todoList = document.getElementById("todoList");
const emptyMessage = document.getElementById("emptyMessage");
const searchInput = document.getElementById("searchInput");

const statTotal = document.getElementById("statTotal");
const statActive = document.getElementById("statActive");
const statDone = document.getElementById("statDone");
const statPercent = document.getElementById("statPercent");
const progressFill = document.getElementById("progressFill");

const navButtons = document.querySelectorAll(".nav-btn[data-filter]");
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const todayDate = document.getElementById("todayDate");

// ===== localStorage =====
function loadTodos() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    todos = saved ? JSON.parse(saved) : [];
  } catch (e) {
    todos = [];
  }
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

// ===== 기능: CRUD =====
function addTodo(text, category, due) {
  todos.push({
    id: Date.now(),
    text: text,
    category: category,
    completed: false,
    due: due || "",
  });
  saveTodos();
  render();
}

function deleteTodo(id) {
  todos = todos.filter((todo) => todo.id !== id);
  saveTodos();
  render();
}

function toggleTodo(id) {
  const todo = todos.find((t) => t.id === id);
  if (todo) {
    todo.completed = !todo.completed;
    saveTodos();
    render();
  }
}

// 수정: 내용·카테고리·마감일을 한 번에 반영
function updateTodo(id, fields) {
  const todo = todos.find((t) => t.id === id);
  if (todo) {
    Object.assign(todo, fields);
    saveTodos();
    render();
  }
}

// ===== 필터 + 검색 =====
function getVisibleTodos() {
  return todos.filter((todo) => {
    // 상태 필터
    if (currentFilter === "active" && todo.completed) return false;
    if (currentFilter === "completed" && !todo.completed) return false;
    // 검색
    if (searchTerm && !todo.text.toLowerCase().includes(searchTerm)) return false;
    return true;
  });
}

// ===== 요약(완료율 + 카드) =====
function updateSummary() {
  const total = todos.length;
  const done = todos.filter((t) => t.completed).length;
  const active = total - done;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  statTotal.textContent = total;
  statActive.textContent = active;
  statDone.textContent = done;
  statPercent.textContent = `${percent}%`;
  progressFill.style.width = `${percent}%`;
}

// ===== 마감일 표시 =====
function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDue(dueStr) {
  // "2026-06-30" -> "6월 30일"
  const parts = dueStr.split("-");
  return `${Number(parts[1])}월 ${Number(parts[2])}일`;
}

// ===== 렌더링 =====
function render() {
  const visible = getVisibleTodos();
  todoList.innerHTML = "";

  if (visible.length === 0) {
    emptyMessage.style.display = "block";
    if (todos.length === 0) {
      emptyMessage.textContent = "할 일이 없습니다. 새로 추가해 보세요!";
    } else if (searchTerm) {
      emptyMessage.textContent = "검색 결과가 없습니다.";
    } else {
      emptyMessage.textContent = "해당하는 할 일이 없습니다.";
    }
  } else {
    emptyMessage.style.display = "none";
    visible.forEach((todo) => todoList.appendChild(createTodoElement(todo)));
  }

  updateSummary();
}

function createTodoElement(todo) {
  const li = document.createElement("li");
  li.className = "todo-item" + (todo.completed ? " completed" : "");

  // 체크박스
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "todo-checkbox";
  checkbox.checked = todo.completed;
  checkbox.addEventListener("change", () => toggleTodo(todo.id));

  // 내용
  const span = document.createElement("span");
  span.className = "todo-text";
  span.textContent = todo.text;

  // 카테고리
  const category = document.createElement("span");
  category.className = "todo-category " + todo.category;
  category.textContent = todo.category;

  // 마감일
  const due = document.createElement("span");
  due.className = "todo-due";
  if (todo.due) {
    due.textContent = formatDue(todo.due);
    if (!todo.completed) {
      const today = getTodayStr();
      if (todo.due < today) due.classList.add("overdue");
      else if (todo.due === today) due.classList.add("today");
    }
  } else {
    due.textContent = "-";
  }

  // 상태 배지
  const status = document.createElement("span");
  status.className = "status-badge " + (todo.completed ? "done" : "active");
  status.textContent = todo.completed ? "완료" : "진행 중";

  // 액션
  const actions = document.createElement("div");
  actions.className = "todo-actions";

  const editBtn = document.createElement("button");
  editBtn.className = "icon-btn edit";
  editBtn.textContent = "수정";
  editBtn.addEventListener("click", () => enterEditMode(li, todo));

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "icon-btn delete";
  deleteBtn.textContent = "삭제";
  deleteBtn.addEventListener("click", () => deleteTodo(todo.id));

  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  li.append(checkbox, span, category, due, status, actions);
  return li;
}

// ===== 수정 모드 =====
function enterEditMode(li, todo) {
  li.innerHTML = "";
  li.classList.remove("completed");

  // 빈 첫 칸 (체크박스 자리)
  const spacer = document.createElement("span");

  // 내용
  const editInput = document.createElement("input");
  editInput.type = "text";
  editInput.className = "edit-input";
  editInput.value = todo.text;
  editInput.maxLength = 100;

  // 카테고리
  const editSelect = document.createElement("select");
  editSelect.className = "edit-select";
  ["업무", "개인", "공부"].forEach((cat) => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    if (cat === todo.category) opt.selected = true;
    editSelect.appendChild(opt);
  });

  // 마감일
  const editDue = document.createElement("input");
  editDue.type = "date";
  editDue.className = "edit-due";
  editDue.value = todo.due || "";

  // 상태 칸 비움
  const statusSpacer = document.createElement("span");

  // 저장/취소
  const actions = document.createElement("div");
  actions.className = "todo-actions";

  const saveBtn = document.createElement("button");
  saveBtn.className = "icon-btn edit";
  saveBtn.textContent = "저장";

  const cancelBtn = document.createElement("button");
  cancelBtn.className = "icon-btn";
  cancelBtn.textContent = "취소";

  const save = () => {
    const newText = editInput.value.trim();
    if (newText === "") {
      alert("할 일 내용을 입력하세요.");
      editInput.focus();
      return;
    }
    updateTodo(todo.id, {
      text: newText,
      category: editSelect.value,
      due: editDue.value,
    });
  };

  saveBtn.addEventListener("click", save);
  cancelBtn.addEventListener("click", render);
  editInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") save();
    if (e.key === "Escape") render();
  });

  actions.append(saveBtn, cancelBtn);
  li.append(spacer, editInput, editSelect, editDue, statusSpacer, actions);
  editInput.focus();
}

// ===== 테마 =====
function applyTheme(theme) {
  if (theme === "dark") {
    document.body.classList.add("dark");
    themeIcon.textContent = "☀";
  } else {
    document.body.classList.remove("dark");
    themeIcon.textContent = "☾";
  }
}

function loadTheme() {
  const saved = localStorage.getItem(THEME_KEY) || "light";
  applyTheme(saved);
}

themeToggle.addEventListener("click", () => {
  const next = document.body.classList.contains("dark") ? "light" : "dark";
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
});

// ===== 이벤트 =====
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (text === "") return;
  addTodo(text, categorySelect.value, dueInput.value);
  input.value = "";
  dueInput.value = "";
  input.focus();
});

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    navButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    render();
  });
});

searchInput.addEventListener("input", (e) => {
  searchTerm = e.target.value.trim().toLowerCase();
  render();
});

// ===== 초기화 =====
function showToday() {
  const now = new Date();
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  todayDate.textContent =
    `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일 (${days[now.getDay()]})`;
}

loadTheme();
loadTodos();
showToday();
render();
