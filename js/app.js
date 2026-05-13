// ===== STATE =====
let tasks = JSON.parse(localStorage.getItem('oui-tasks-v2') || '[]');
let activeCol = 'todo';

// ===== SELECTORS =====
const taskInput    = document.getElementById('taskInput');
const addBtn       = document.getElementById('addBtn');
const openModal    = document.getElementById('openModal');
const cancelModal  = document.getElementById('cancelModal');
const modalOverlay = document.getElementById('modalOverlay');

const lists  = { todo: document.getElementById('list-todo'),  doing: document.getElementById('list-doing'),  done: document.getElementById('list-done') };
const counts = { todo: document.getElementById('count-todo'), doing: document.getElementById('count-doing'), done: document.getElementById('count-done') };
const empties= { todo: document.getElementById('empty-todo'), doing: document.getElementById('empty-doing'), done: document.getElementById('empty-done') };
const views  = { todo: document.getElementById('view-todo'),  doing: document.getElementById('view-doing'),  done: document.getElementById('view-done') };
const dots   = { todo: document.getElementById('dot-todo'),   doing: document.getElementById('dot-doing'),   done: document.getElementById('dot-done') };
const navBtns = document.querySelectorAll('.nav-btn');

// Double-arrow drag icon SVG
const DRAG_ICON_SVG = `<svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M8 2L5 5.5H11L8 2Z" fill="currentColor"/>
  <path d="M8 14L5 10.5H11L8 14Z" fill="currentColor"/>
  <line x1="8" y1="4.5" x2="8" y2="11.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
</svg>`;

// ===== IS DESKTOP? =====
function isDesktop() {
  return window.innerWidth >= 700;
}

// ===== SAVE =====
function save() {
  localStorage.setItem('oui-tasks-v2', JSON.stringify(tasks));
}

// ===== RENDER =====
function render() {
  ['todo','doing','done'].forEach(col => {
    lists[col].innerHTML = '';
    const colTasks = tasks.filter(t => t.col === col);

    empties[col].classList.toggle('hidden', colTasks.length > 0);
    counts[col].textContent = colTasks.length;
    if (dots[col]) dots[col].classList.toggle('visible', colTasks.length > 0);

    colTasks.forEach(t => {
      const li = document.createElement('li');
      li.className = 'task-item';
      li.dataset.id = t.id;
      li.draggable = true;

      const buttonsByCol = {
        todo: `
          <button class="action-btn btn-right-orange" title="Mover para Fazendo">→</button>
          <button class="action-btn btn-check-green"  title="Mover para Feito">✔</button>
          <button class="action-btn btn-x-dark"       title="Remover">✕</button>
        `,
        doing: `
          <button class="action-btn btn-left-red"    title="Voltar para A fazer">←</button>
          <button class="action-btn btn-right-green" title="Mover para Feito">→</button>
          <button class="action-btn btn-x-red"       title="Remover">✕</button>
        `,
        done: `
          <button class="action-btn btn-left-yellow" title="Voltar para Fazendo">←</button>
          <button class="action-btn btn-x-red"       title="Remover">✕</button>
        `,
      };

      li.innerHTML = `
        <div class="drag-handle" title="Arrastar para reordenar">${DRAG_ICON_SVG}</div>
        <span class="task-text">${escapeHtml(t.text)}</span>
        <div class="task-actions">${buttonsByCol[col]}</div>
      `;

      const q = s => li.querySelector(s);
      if (col === 'todo') {
        q('.btn-right-orange').addEventListener('click', () => moveTask(t.id, 'doing'));
        q('.btn-check-green').addEventListener('click',  () => moveTask(t.id, 'done'));
        q('.btn-x-dark').addEventListener('click',       () => deleteTask(t.id));
      } else if (col === 'doing') {
        q('.btn-left-red').addEventListener('click',    () => moveTask(t.id, 'todo'));
        q('.btn-right-green').addEventListener('click', () => moveTask(t.id, 'done'));
        q('.btn-x-red').addEventListener('click',       () => deleteTask(t.id));
      } else {
        q('.btn-left-yellow').addEventListener('click', () => moveTask(t.id, 'doing'));
        q('.btn-x-red').addEventListener('click',       () => deleteTask(t.id));
      }

      li.addEventListener('dragstart', onDragStart);
      li.addEventListener('dragend',   onDragEnd);
      li.addEventListener('dragover',  onDragOver);
      li.addEventListener('drop',      onDrop);
      q('.drag-handle').addEventListener('touchstart', onTouchStart, { passive: false });

      lists[col].appendChild(li);
    });
  });
}

// ===== HELPERS =====
function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// ===== ACTIONS =====
function addTask() {
  const text = taskInput.value.trim();
  if (!text) return;
  tasks.unshift({ id: uid(), text, col: 'todo' });
  taskInput.value = '';
  save();
  render();
  closeModal();
  if (!isDesktop()) switchTab('todo');
}

function moveTask(id, toCol) {
  const t = tasks.find(t => t.id === id);
  if (t) { t.col = toCol; save(); render(); }
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  save();
  render();
}

function clearCol(col) {
  if (!tasks.some(t => t.col === col)) return;
  tasks = tasks.filter(t => t.col !== col);
  save();
  render();
}

// ===== DRAG & DROP (desktop HTML5) =====
let dragSrcId = null;

function onDragStart(e) {
  dragSrcId = this.dataset.id;
  this.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
}

function onDragEnd() {
  this.classList.remove('dragging');
  document.querySelectorAll('.task-item').forEach(el => el.classList.remove('drag-over-top','drag-over-bottom'));
}

function onDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  document.querySelectorAll('.task-item').forEach(el => el.classList.remove('drag-over-top','drag-over-bottom'));
  const mid = this.getBoundingClientRect().top + this.getBoundingClientRect().height / 2;
  this.classList.add(e.clientY < mid ? 'drag-over-top' : 'drag-over-bottom');
}

function onDrop(e) {
  e.preventDefault();
  const targetId = this.dataset.id;
  if (!dragSrcId || dragSrcId === targetId) return;
  const mid = this.getBoundingClientRect().top + this.getBoundingClientRect().height / 2;
  reorderTask(dragSrcId, targetId, e.clientY < mid);
}

function reorderTask(srcId, targetId, insertBefore) {
  const srcIdx = tasks.findIndex(t => t.id === srcId);
  if (srcIdx === -1) return;
  const [moved] = tasks.splice(srcIdx, 1);
  const newIdx  = tasks.findIndex(t => t.id === targetId);
  if (newIdx === -1) { tasks.push(moved); } 
  else tasks.splice(insertBefore ? newIdx : newIdx + 1, 0, moved);
  save(); render();
}

// ===== TOUCH DRAG (mobile) =====
let touchDragId = null, touchClone = null, touchOffsetY = 0, touchLastOver = null, touchInsertBefore = true;

function onTouchStart(e) {
  const li = this.closest('.task-item');
  if (!li) return;
  e.preventDefault();
  touchDragId  = li.dataset.id;
  const touch  = e.touches[0];
  const rect   = li.getBoundingClientRect();
  touchOffsetY = touch.clientY - rect.top;

  touchClone = li.cloneNode(true);
  touchClone.style.cssText = `position:fixed;z-index:999;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;opacity:0.85;pointer-events:none;box-shadow:0 8px 28px rgba(76,87,169,0.22);transform:scale(1.02);border-radius:12px;`;
  document.body.appendChild(touchClone);
  li.classList.add('dragging');
  document.addEventListener('touchmove', onTouchMove, { passive: false });
  document.addEventListener('touchend',  onTouchEnd);
}

function onTouchMove(e) {
  e.preventDefault();
  const touch = e.touches[0];
  if (touchClone) touchClone.style.top = (touch.clientY - touchOffsetY) + 'px';

  touchClone.style.display = 'none';
  const el = document.elementFromPoint(touch.clientX, touch.clientY);
  touchClone.style.display = '';
  const targetLi = el ? el.closest('.task-item') : null;

  document.querySelectorAll('.task-item').forEach(x => x.classList.remove('drag-over-top','drag-over-bottom'));

  if (targetLi && targetLi.dataset.id !== touchDragId) {
    touchLastOver = targetLi.dataset.id;
    const rect = targetLi.getBoundingClientRect();
    touchInsertBefore = touch.clientY < rect.top + rect.height / 2;
    targetLi.classList.add(touchInsertBefore ? 'drag-over-top' : 'drag-over-bottom');
  } else { touchLastOver = null; }
}

function onTouchEnd() {
  document.removeEventListener('touchmove', onTouchMove);
  document.removeEventListener('touchend',  onTouchEnd);
  if (touchClone) { touchClone.remove(); touchClone = null; }
  document.querySelectorAll('.task-item').forEach(el => el.classList.remove('dragging','drag-over-top','drag-over-bottom'));
  if (touchDragId && touchLastOver && touchDragId !== touchLastOver) reorderTask(touchDragId, touchLastOver, touchInsertBefore);
  touchDragId = null; touchLastOver = null;
}

// ===== MOBILE TABS =====
function switchTab(col) {
  if (isDesktop()) return;
  activeCol = col;
  Object.keys(views).forEach(c => {
    views[c].classList.toggle('mobile-hidden', c !== col);
  });
  navBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.col === col));
  document.getElementById('mainContent').scrollTop = 0;
}

// ===== MODAL =====
function openModalFn() {
  modalOverlay.classList.remove('hidden');
  setTimeout(() => taskInput.focus(), 100);
}
function closeModal() {
  modalOverlay.classList.add('hidden');
  taskInput.value = '';
}

// ===== RESPONSIVE SWITCH =====
function applyLayout() {
  if (isDesktop()) {
    // Show all columns
    Object.values(views).forEach(v => v.classList.remove('mobile-hidden'));
    document.getElementById('bottomNav').style.display = 'none';
  } else {
    // Restore mobile tab state
    Object.keys(views).forEach(c => views[c].classList.toggle('mobile-hidden', c !== activeCol));
    document.getElementById('bottomNav').style.display = '';
  }
}

// ===== EVENTS =====
openModal.addEventListener('click', openModalFn);
cancelModal.addEventListener('click', closeModal);
addBtn.addEventListener('click', addTask);
taskInput.addEventListener('keydown', e => { if (e.key === 'Enter') addTask(); });
modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });

navBtns.forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.col)));

['todo','doing','done'].forEach(col => {
  const btn = document.getElementById('clear-' + col);
  if (btn) btn.addEventListener('click', () => clearCol(col));
});

window.addEventListener('resize', () => { applyLayout(); render(); });

// ===== INIT =====
applyLayout();
render();
