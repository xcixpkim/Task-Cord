// State
function createDefaultCategories() {
  return [
    { id: 'inbox', name: 'inbox', icon: 'inbox' },
    { id: 'work', name: 'work', icon: 'briefcase' },
    { id: 'personal', name: 'personal', icon: 'user' },
    { id: 'ideas', name: 'ideas', icon: 'lightbulb' }
  ];
}

function createDefaultTasks() {
  return [
    { id: 1, text: 'Task-Cord에 오신 것을 환영합니다!', completed: false, priority: 'medium', category: 'inbox', createdAt: new Date() },
    { id: 2, text: '아래 입력창에서 첫 할 일을 추가해 보세요', completed: false, priority: 'low', category: 'inbox', createdAt: new Date() },
    { id: 3, text: '체크박스를 눌러 완료 처리해 보세요', completed: true, priority: 'high', category: 'inbox', createdAt: new Date() }
  ];
}

let categories = createDefaultCategories();

// 기본 목록의 한글 표시 이름 (저장된 데이터는 그대로 두고 화면 표시만 한글화)
const DEFAULT_CATEGORY_LABELS = {
  inbox: '수신함',
  work: '업무',
  personal: '개인',
  ideas: '아이디어'
};

// 우선순위 한글 표시 이름
const PRIORITY_LABELS = { low: '낮음', medium: '보통', high: '높음' };

function getCategoryLabel(cat) {
  // 기본 목록이고 이름을 바꾸지 않았다면 한글 이름으로 표시
  if (DEFAULT_CATEGORY_LABELS[cat.id] && cat.name === cat.id) {
    return DEFAULT_CATEGORY_LABELS[cat.id];
  }
  return cat.name;
}

let tasks = createDefaultTasks();

let currentCategory = 'inbox';
let currentFilter = 'all';
let searchQuery = '';

// Load from localStorage
function loadData() {
  const savedCategories = localStorage.getItem('taskcord-categories');
  const savedTasks = localStorage.getItem('taskcord-tasks');
  
  try {
    if (savedCategories) {
      categories = JSON.parse(savedCategories);
    }
    if (savedTasks) {
      tasks = JSON.parse(savedTasks).map(t => ({
        ...t,
        createdAt: new Date(t.createdAt)
      }));
    }
  } catch (err) {
    // 저장된 데이터가 손상된 경우 기본값으로 시작
    console.error('저장된 데이터를 불러오지 못했습니다:', err);
  }
}

// Save to localStorage
function saveData() {
  try {
    localStorage.setItem('taskcord-categories', JSON.stringify(categories));
    localStorage.setItem('taskcord-tasks', JSON.stringify(tasks));
  } catch (err) {
    // 저장 공간 부족, 사생활 보호 모드 등
    console.error('데이터를 저장하지 못했습니다:', err);
  }
}

// DOM Elements
const categoryList = document.getElementById('category-list');
const taskList = document.getElementById('task-list');
const taskInput = document.getElementById('task-input');
const prioritySelect = document.getElementById('priority-select');
const addTaskBtn = document.getElementById('add-task-btn');
const searchInput = document.getElementById('search-input');
const currentCategoryEl = document.getElementById('current-category');
const progressCircle = document.getElementById('progress-circle');
const progressText = document.getElementById('progress-text');
const filterBtns = document.querySelectorAll('.filter-btn');
const addCategoryBtn = document.getElementById('add-category-btn');
const addCategoryModal = document.getElementById('add-category-modal');
const newCategoryInput = document.getElementById('new-category-input');
const cancelCategoryBtn = document.getElementById('cancel-category');
const confirmCategoryBtn = document.getElementById('confirm-category');
const mobileMenu = document.getElementById('mobile-menu');
const mobileClose = document.getElementById('mobile-close');
const categorySidebar = document.getElementById('category-sidebar');
const categoryModalTitle = document.getElementById('category-modal-title');
const settingsBtn = document.getElementById('settings-btn');
const userSettingsBtn = document.getElementById('user-settings-btn');
const settingsModal = document.getElementById('settings-modal');
const closeSettingsBtn = document.getElementById('close-settings');
const clearCompletedBtn = document.getElementById('clear-completed-btn');
const resetDataBtn = document.getElementById('reset-data-btn');
const confirmModal = document.getElementById('confirm-modal');
const confirmTitle = document.getElementById('confirm-title');
const confirmMessage = document.getElementById('confirm-message');
const confirmCancelBtn = document.getElementById('confirm-cancel');
const confirmOkBtn = document.getElementById('confirm-ok');

let editingCategoryId = null; // null이면 새 목록 만들기, 값이 있으면 이름 변경
let confirmAction = null;

// Icons
const icons = {
  inbox: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>',
  briefcase: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
  user: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  lightbulb: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.9V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.1A7 7 0 0 0 12 2z"/></svg>',
  hash: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9h16M4 15h16M10 3L8 21M16 3l-2 18"/></svg>'
};

// Render categories
function renderCategories() {
  const canDelete = categories.length > 1;
  categoryList.innerHTML = categories.map(cat => {
    const taskCount = tasks.filter(t => t.category === cat.id && !t.completed).length;
    const icon = icons[cat.icon] || icons.hash;
    const label = escapeHtml(getCategoryLabel(cat));
    const isActive = cat.id === currentCategory;
    return `
      <li class="category-item ${isActive ? 'active' : ''}" data-category="${escapeHtml(cat.id)}">
        <button type="button" class="category-select" ${isActive ? 'aria-current="true"' : ''}>
          ${icon}
          <span class="category-name">${label}</span>
          ${taskCount > 0 ? `<span class="category-count" aria-label="진행 중 ${taskCount}개">${taskCount}</span>` : ''}
        </button>
        <div class="category-actions">
          <button type="button" class="category-action rename" title="이름 변경" aria-label="${label} 이름 변경">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
          </button>
          <button type="button" class="category-action delete" title="목록 삭제" aria-label="${label} 목록 삭제" ${canDelete ? '' : 'disabled'}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      </li>
    `;
  }).join('');

  // Add click handlers
  document.querySelectorAll('.category-item').forEach(item => {
    const id = item.dataset.category;

    item.addEventListener('click', () => {
      currentCategory = id;
      updateCategoryTitle();
      renderCategories();
      renderTasks();
      closeMobileSidebar();
    });

    item.querySelector('.category-action.rename').addEventListener('click', (e) => {
      e.stopPropagation();
      openCategoryModal(id);
    });

    item.querySelector('.category-action.delete').addEventListener('click', (e) => {
      e.stopPropagation();
      requestDeleteCategory(id);
    });
  });
}

// 현재 목록 이름을 헤더에 표시
function updateCategoryTitle() {
  const cat = categories.find(c => c.id === currentCategory);
  currentCategoryEl.textContent = cat ? getCategoryLabel(cat) : currentCategory;
}

// Filter and search tasks
function getFilteredTasks() {
  return tasks.filter(task => {
    const matchesCategory = task.category === currentCategory;
    const matchesFilter = 
      currentFilter === 'all' ? true :
      currentFilter === 'active' ? !task.completed :
      task.completed;
    const matchesSearch = task.text.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesFilter && matchesSearch;
  });
}

// Render tasks
function renderTasks() {
  const filteredTasks = getFilteredTasks();
  
  if (filteredTasks.length === 0) {
    const isFiltering = searchQuery.trim() !== '' || currentFilter !== 'all';
    const emptyTitle = isFiltering ? '조건에 맞는 할 일이 없습니다' : '아직 할 일이 없습니다';
    const emptyDesc = isFiltering ? '검색어나 필터를 바꿔 보세요.' : '할 일을 추가해 시작해 보세요!';
    taskList.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M9 11l3 3L22 4"/>
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
        </svg>
        <h3>${emptyTitle}</h3>
        <p>${emptyDesc}</p>
      </div>
    `;
    return;
  }

  taskList.innerHTML = filteredTasks.map(task => `
    <div class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
      <div class="task-checkbox ${task.completed ? 'checked' : ''}" data-id="${task.id}" role="checkbox" tabindex="0" aria-checked="${task.completed ? 'true' : 'false'}" aria-label="${escapeHtml(task.text)} 완료 표시">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
      </div>
      <div class="task-content">
        <div class="task-text">${escapeHtml(task.text)}</div>
        <div class="task-meta">
          <span class="task-priority ${escapeHtml(task.priority)}">${PRIORITY_LABELS[task.priority] || escapeHtml(task.priority)}</span>
          <span class="task-date">${formatDate(task.createdAt)}</span>
        </div>
      </div>
      <button class="task-delete" data-id="${task.id}" title="할 일 삭제" aria-label="할 일 삭제">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
        </svg>
      </button>
    </div>
  `).join('');

  // Add checkbox handlers
  document.querySelectorAll('.task-checkbox').forEach(checkbox => {
    const id = parseInt(checkbox.dataset.id);
    checkbox.addEventListener('click', () => toggleTask(id));
    // 키보드(Space/Enter)로도 체크 가능
    checkbox.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        toggleTask(id, true);
      }
    });
  });

  // Add delete handlers
  document.querySelectorAll('.task-delete').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id);
      deleteTask(id);
    });
  });
}

// Update progress ring
function updateProgress() {
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
  
  const circumference = 2 * Math.PI * 16; // r=16
  const offset = circumference - (percentage / 100) * circumference;
  
  progressCircle.style.strokeDashoffset = offset;
  progressText.textContent = `${percentage}%`;
}

// Add task
function addTask() {
  const text = taskInput.value.trim();
  if (!text) return;

  const newTask = {
    id: Date.now(),
    text,
    completed: false,
    priority: prioritySelect.value,
    category: currentCategory,
    createdAt: new Date()
  };

  tasks.unshift(newTask);
  taskInput.value = '';
  saveData();
  renderTasks();
  renderCategories();
  updateProgress();
}

// Toggle task completion
function toggleTask(id, keepFocus = false) {
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    saveData();
    renderTasks();
    renderCategories();
    updateProgress();
    // 키보드 조작 시 다시 그려진 체크박스로 포커스 복원
    if (keepFocus) {
      const el = taskList.querySelector(`.task-checkbox[data-id="${id}"]`);
      if (el) el.focus();
    }
  }
}

// Delete task
function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveData();
  renderTasks();
  renderCategories();
  updateProgress();
}

// 목록 이름 중복 검사 (exceptId 목록은 제외)
function isDuplicateCategory(name, exceptId = null) {
  const id = name.replace(/\s+/g, '-');
  return categories.some(c =>
    c.id !== exceptId &&
    (c.id === id || c.name === name || getCategoryLabel(c).toLowerCase() === name)
  );
}

// 목록 만들기/이름 변경 모달 열기 (id가 없으면 새로 만들기)
function openCategoryModal(id = null) {
  const cat = id ? categories.find(c => c.id === id) : null;
  editingCategoryId = cat ? cat.id : null;
  categoryModalTitle.textContent = cat ? '목록 이름 변경' : '새 목록 만들기';
  confirmCategoryBtn.textContent = cat ? '저장' : '만들기';
  newCategoryInput.value = cat ? getCategoryLabel(cat) : '';
  addCategoryModal.classList.add('active');
  newCategoryInput.focus();
  newCategoryInput.select();
}

function closeCategoryModal() {
  addCategoryModal.classList.remove('active');
  newCategoryInput.value = '';
  editingCategoryId = null;
}

// Add / rename category
function saveCategory() {
  const name = newCategoryInput.value.trim().toLowerCase();
  if (!name) return;

  if (editingCategoryId) {
    const target = categories.find(c => c.id === editingCategoryId);
    if (!target) { closeCategoryModal(); return; }
    if (isDuplicateCategory(name, target.id)) {
      alert('이미 같은 이름의 목록이 있습니다.');
      return;
    }
    target.name = name;
  } else {
    if (isDuplicateCategory(name)) {
      alert('이미 같은 이름의 목록이 있습니다.');
      return;
    }
    categories.push({
      id: name.replace(/\s+/g, '-'),
      name,
      icon: 'hash'
    });
  }

  closeCategoryModal();
  saveData();
  renderCategories();
  updateCategoryTitle();
}

// 목록 삭제 (포함된 할 일도 함께 삭제)
function requestDeleteCategory(id) {
  const cat = categories.find(c => c.id === id);
  if (!cat || categories.length <= 1) return;
  const count = tasks.filter(t => t.category === id).length;
  openConfirm({
    title: '목록 삭제',
    message: `'${getCategoryLabel(cat)}' 목록과 포함된 할 일 ${count}개가 삭제됩니다. 이 작업은 되돌릴 수 없습니다.`,
    confirmText: '삭제',
    onConfirm: () => {
      categories = categories.filter(c => c.id !== id);
      tasks = tasks.filter(t => t.category !== id);
      if (currentCategory === id) currentCategory = categories[0].id;
      saveData();
      refreshAll();
    }
  });
}

// 확인 모달
function openConfirm({ title, message, confirmText = '확인', onConfirm }) {
  confirmTitle.textContent = title;
  confirmMessage.textContent = message;
  confirmOkBtn.textContent = confirmText;
  confirmAction = onConfirm;
  confirmModal.classList.add('active');
  confirmCancelBtn.focus();
}

function closeConfirm() {
  confirmModal.classList.remove('active');
  confirmAction = null;
}

// 전체 화면 갱신
function refreshAll() {
  updateCategoryTitle();
  renderCategories();
  renderTasks();
  updateProgress();
}

// 설정 모달
function openSettings() {
  const done = tasks.filter(t => t.completed).length;
  clearCompletedBtn.disabled = done === 0;
  clearCompletedBtn.textContent = done > 0 ? `완료한 할 일 모두 삭제 (${done}개)` : '완료한 할 일 모두 삭제';
  settingsModal.classList.add('active');
}

function closeSettings() {
  settingsModal.classList.remove('active');
}

// Helper functions
function escapeHtml(text) {
  // 속성값(")에 넣어도 안전하도록 따옴표까지 이스케이프
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(date) {
  const now = new Date();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;
  if (hours < 24) return `${hours}시간 전`;
  if (days < 7) return `${days}일 전`;
  return date.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
}

function closeMobileSidebar() {
  categorySidebar.classList.remove('open');
}

// Event listeners
addTaskBtn.addEventListener('click', addTask);

// 한글 입력(IME) 조합 중 Enter 입력 시 마지막 글자가 중복 추가되는 문제 방지
taskInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing) addTask();
});

searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderTasks();
});

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderTasks();
  });
});

addCategoryBtn.addEventListener('click', () => openCategoryModal());

cancelCategoryBtn.addEventListener('click', closeCategoryModal);

confirmCategoryBtn.addEventListener('click', saveCategory);

newCategoryInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing) saveCategory();
});

addCategoryModal.addEventListener('click', (e) => {
  if (e.target === addCategoryModal) closeCategoryModal();
});

// 설정
[settingsBtn, userSettingsBtn].forEach(btn => btn.addEventListener('click', openSettings));
settingsBtn.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    openSettings();
  }
});

closeSettingsBtn.addEventListener('click', closeSettings);
settingsModal.addEventListener('click', (e) => {
  if (e.target === settingsModal) closeSettings();
});

clearCompletedBtn.addEventListener('click', () => {
  const done = tasks.filter(t => t.completed).length;
  if (done === 0) return;
  closeSettings();
  openConfirm({
    title: '완료한 할 일 삭제',
    message: `모든 목록에서 완료한 할 일 ${done}개가 삭제됩니다. 이 작업은 되돌릴 수 없습니다.`,
    confirmText: '삭제',
    onConfirm: () => {
      tasks = tasks.filter(t => !t.completed);
      saveData();
      refreshAll();
    }
  });
});

resetDataBtn.addEventListener('click', () => {
  closeSettings();
  openConfirm({
    title: '모든 데이터 초기화',
    message: '모든 목록과 할 일이 삭제되고 처음 상태로 돌아갑니다. 이 작업은 되돌릴 수 없습니다.',
    confirmText: '초기화',
    onConfirm: () => {
      try {
        localStorage.removeItem('taskcord-categories');
        localStorage.removeItem('taskcord-tasks');
      } catch (err) {
        console.error('데이터를 초기화하지 못했습니다:', err);
      }
      categories = createDefaultCategories();
      tasks = createDefaultTasks();
      currentCategory = 'inbox';
      currentFilter = 'all';
      searchQuery = '';
      searchInput.value = '';
      filterBtns.forEach(b => b.classList.toggle('active', b.dataset.filter === 'all'));
      refreshAll();
    }
  });
});

// 확인 모달
confirmCancelBtn.addEventListener('click', closeConfirm);
confirmOkBtn.addEventListener('click', () => {
  const action = confirmAction;
  closeConfirm();
  if (action) action();
});
confirmModal.addEventListener('click', (e) => {
  if (e.target === confirmModal) closeConfirm();
});

// Esc 키로 열린 모달 닫기
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (confirmModal.classList.contains('active')) closeConfirm();
  if (settingsModal.classList.contains('active')) closeSettings();
  if (addCategoryModal.classList.contains('active')) closeCategoryModal();
});

mobileMenu.addEventListener('click', () => {
  categorySidebar.classList.add('open');
});

mobileClose.addEventListener('click', closeMobileSidebar);

// Initialize
loadData();
refreshAll();
