document.addEventListener('DOMContentLoaded', () => {
      const taskInput = document.getElementById('task-input');
      const addBtn = document.getElementById('add-btn');
      const taskList = document.getElementById('task-list');
      const filterBtns = document.querySelectorAll('.filter-btn');
      const clearBtn = document.getElementById('clear-completed');
      const taskCount = document.getElementById('task-count');
      const emptyState = document.getElementById('empty-state');
      const searchInput = document.getElementById('search-input');
      const prioritySelect = document.getElementById('priority-select');
      const categorySelect = document.getElementById('category-select');
      const dateInput = document.getElementById('date-input');
      const themeToggle = document.getElementById('theme-toggle');
      const statsBtn = document.getElementById('stats-btn');
      const statsModal = document.getElementById('stats-modal');
      const closeModal = document.getElementById('close-modal');
      const exportBtn = document.getElementById('export-btn');
      const progressFill = document.getElementById('progress-fill');
      const progressPercent = document.getElementById('progress-percent');
      const progressText = document.getElementById('progress-text');
      const toast = document.getElementById('toast');
      const toastMessage = document.getElementById('toast-message');
      const toastUndo = document.getElementById('toast-undo');

      let tasks = JSON.parse(localStorage.getItem('tasks_ultimate')) || [];
      let currentFilter = 'all';
      let lastDeletedTask = null;
      let toastTimeout = null;

      // Тема
      const savedTheme = localStorage.getItem('theme') || 'light';
      document.documentElement.setAttribute('data-theme', savedTheme);
      themeToggle.textContent = savedTheme === 'dark' ? '☀️' : '🌙';

      themeToggle.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        const newTheme = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        themeToggle.textContent = newTheme === 'dark' ? '☀️' : '🌙';
        localStorage.setItem('theme', newTheme);
      });

      function saveTasks() {
        localStorage.setItem('tasks_ultimate', JSON.stringify(tasks));
      }

      const categoryLabels = {
        general: '📌 Общее',
        work: '💼 Работа',
        personal: '🏠 Личное',
        study: '📚 Учеба',
        health: '💪 Здоровье',
        shopping: '🛒 Покупки'
      };

      function isOverdue(dateStr) {
        if (!dateStr) return false;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const due = new Date(dateStr);
        return due < today;
      }

      function formatDate(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
      }

      function renderTasks() {
        taskList.innerHTML = '';
        const searchQuery = searchInput.value.toLowerCase().trim();

        let filteredTasks = tasks.filter(task => {
          if (currentFilter === 'active') return !task.completed;
          if (currentFilter === 'completed') return task.completed;
          if (currentFilter === 'high') return task.priority === 'high' && !task.completed;
          return true;
        });

        if (searchQuery) {
          filteredTasks = filteredTasks.filter(t =>
            t.text.toLowerCase().includes(searchQuery) ||
            (categoryLabels[t.category] || '').toLowerCase().includes(searchQuery)
          );
        }

        if (filteredTasks.length === 0) {
          emptyState.classList.add('visible');
        } else {
          emptyState.classList.remove('visible');
        }

        filteredTasks.forEach((task, index) => {
          const li = document.createElement('li');
          li.className = `task-item priority-${task.priority || 'medium'} ${task.completed ? 'completed' : ''}`;
          li.dataset.id = task.id;
          li.draggable = true;
          li.style.animationDelay = `${index * 0.04}s`;

          const overdue = !task.completed && isOverdue(task.dueDate);
          const dateDisplay = task.dueDate ? `<span class="task-date ${overdue ? 'overdue' : ''}">📅 ${formatDate(task.dueDate)}${overdue ? ' ⚠️' : ''}</span>` : '';
          const categoryDisplay = task.category && task.category !== 'general' ? `<span class="task-tag">${categoryLabels[task.category]}</span>` : '';

          li.innerHTML = `
                    <div class="task-checkbox" onclick="toggleTask(${task.id})"></div>
                    <div class="task-content">
                        <span class="task-text" ondblclick="editTask(${task.id}, this)">${escapeHtml(task.text)}</span>
                        <div class="task-meta">
                            ${categoryDisplay}
                            ${dateDisplay}
                        </div>
                    </div>
                    <div class="task-actions">
                        <button class="icon-btn edit" onclick="editTask(${task.id}, this.closest('.task-item').querySelector('.task-text'))" title="Редактировать">✏️</button>
                        <button class="icon-btn delete" onclick="deleteTask(${task.id})" title="Удалить">🗑️</button>
                    </div>
                `;

          // Drag & Drop
          li.addEventListener('dragstart', handleDragStart);
          li.addEventListener('dragend', handleDragEnd);
          li.addEventListener('dragover', handleDragOver);
          li.addEventListener('drop', handleDrop);
          li.addEventListener('dragleave', handleDragLeave);

          taskList.appendChild(li);
        });

        updateStats();
      }

      function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
      }

      function addTask() {
        const text = taskInput.value.trim();
        if (!text) {
          taskInput.style.animation = 'shake 0.4s';
          setTimeout(() => taskInput.style.animation = '', 400);
          return;
        }

        const newTask = {
          id: Date.now(),
          text: text,
          completed: false,
          priority: prioritySelect.value,
          category: categorySelect.value,
          dueDate: dateInput.value,
          createdAt: new Date().toISOString()
        };

        tasks.unshift(newTask);
        saveTasks();
        renderTasks();
        taskInput.value = '';
        dateInput.value = '';

        addBtn.style.transform = 'scale(0.95)';
        setTimeout(() => addBtn.style.transform = '', 100);
      }

      window.toggleTask = function (id) {
        const task = tasks.find(t => t.id === id);
        if (task) {
          task.completed = !task.completed;
          saveTasks();
          renderTasks();
        }
      }

      window.deleteTask = function (id) {
        const item = document.querySelector(`.task-item[data-id="${id}"]`);
        if (item) {
          const task = tasks.find(t => t.id === id);
          lastDeletedTask = { task, index: tasks.indexOf(task) };

          item.classList.add('removing');
          setTimeout(() => {
            tasks = tasks.filter(t => t.id !== id);
            saveTasks();
            renderTasks();
            showToast('Задача удалена');
          }, 400);
        }
      }

      window.editTask = function (id, element) {
        if (element.tagName === 'INPUT') return;
        const task = tasks.find(t => t.id === id);
        if (!task) return;

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'task-edit-input';
        input.value = task.text;

        element.replaceWith(input);
        input.focus();
        input.select();

        const save = () => {
          const newText = input.value.trim();
          if (newText) {
            task.text = newText;
            saveTasks();
          }
          renderTasks();
        };

        input.addEventListener('blur', save);
        input.addEventListener('keypress', (e) => {
          if (e.key === 'Enter') input.blur();
        });
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') {
            input.value = task.text;
            input.blur();
          }
        });
      }

      // Drag & Drop
      let draggedItem = null;

      function handleDragStart(e) {
        draggedItem = this;
        this.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
      }

      function handleDragEnd() {
        this.classList.remove('dragging');
        document.querySelectorAll('.task-item').forEach(i => i.classList.remove('drag-over'));
        draggedItem = null;
      }

      function handleDragOver(e) {
        e.preventDefault();
        if (this !== draggedItem) {
          this.classList.add('drag-over');
        }
      }

      function handleDragLeave() {
        this.classList.remove('drag-over');
      }

      function handleDrop(e) {
        e.preventDefault();
        this.classList.remove('drag-over');
        if (this === draggedItem) return;

        const fromId = parseInt(draggedItem.dataset.id);
        const toId = parseInt(this.dataset.id);
        const fromIdx = tasks.findIndex(t => t.id === fromId);
        const toIdx = tasks.findIndex(t => t.id === toId);

        const [moved] = tasks.splice(fromIdx, 1);
        tasks.splice(toIdx, 0, moved);
        saveTasks();
        renderTasks();
      }

      function updateStats() {
        const total = tasks.length;
        const completed = tasks.filter(t => t.completed).length;
        const active = total - completed;
        const overdue = tasks.filter(t => !t.completed && isOverdue(t.dueDate)).length;
        const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

        const word = getTaskWord(active);
        taskCount.textContent = `${active} ${word}`;

        progressFill.style.width = percent + '%';
        progressPercent.textContent = percent + '%';
        progressText.textContent = `Выполнено ${completed} из ${total}`;

        // Обновляем модалку
        document.getElementById('stat-total').textContent = total;
        document.getElementById('stat-completed').textContent = completed;
        document.getElementById('stat-active').textContent = active;
        document.getElementById('stat-overdue').textContent = overdue;
      }

      function getTaskWord(count) {
        const cases = [2, 0, 1, 1, 1, 2];
        const words = ['задача', 'задачи', 'задач'];
        return words[(count % 100 > 4 && count % 100 < 20) ? 2 : cases[Math.min(count % 10, 5)]];
      }

      function showToast(message) {
        toastMessage.textContent = message;
        toast.classList.add('show');
        if (toastTimeout) clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
          toast.classList.remove('show');
          lastDeletedTask = null;
        }, 4000);
      }

      toastUndo.addEventListener('click', () => {
        if (lastDeletedTask) {
          tasks.splice(lastDeletedTask.index, 0, lastDeletedTask.task);
          saveTasks();
          renderTasks();
          lastDeletedTask = null;
          toast.classList.remove('show');
          if (toastTimeout) clearTimeout(toastTimeout);
        }
      });

      // Слушатели
      addBtn.addEventListener('click', addTask);
      taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
      });

      searchInput.addEventListener('input', renderTasks);

      filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          filterBtns.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          currentFilter = btn.dataset.filter;
          renderTasks();
        });
      });

      clearBtn.addEventListener('click', () => {
        const completedCount = tasks.filter(t => t.completed).length;
        if (completedCount === 0) {
          showToast('Нет выполненных задач');
          return;
        }
        if (confirm(`Удалить ${completedCount} выполненных задач?`)) {
          tasks = tasks.filter(t => !t.completed);
          saveTasks();
          renderTasks();
          showToast('Выполненные задачи удалены');
        }
      });

      statsBtn.addEventListener('click', () => {
        statsModal.classList.add('active');
      });

      closeModal.addEventListener('click', () => {
        statsModal.classList.remove('active');
      });

      statsModal.addEventListener('click', (e) => {
        if (e.target === statsModal) statsModal.classList.remove('active');
      });

      exportBtn.addEventListener('click', () => {
        const data = JSON.stringify(tasks, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `tasks-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Задачи экспортированы!');
      });

      // Горячие клавиши
      document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
          e.preventDefault();
          taskInput.focus();
        }
        if (e.key === '/' && document.activeElement !== taskInput && document.activeElement !== searchInput) {
          e.preventDefault();
          searchInput.focus();
        }
        if (e.key === 'Escape') {
          statsModal.classList.remove('active');
          toast.classList.remove('show');
          taskInput.blur();
          searchInput.blur();
        }
      });

      // Добавим анимацию shake
      const style = document.createElement('style');
      style.textContent = `
            @keyframes shake {
                0%, 100% { transform: translateX(0); }
                25% { transform: translateX(-8px); }
                75% { transform: translateX(8px); }
            }
        `;
      document.head.appendChild(style);

      renderTasks();
    });
