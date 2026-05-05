// Gastei - Expense Tracker App
(function() {
  'use strict';

  const STORAGE_KEY = 'gastei_expenses';
  const CATEGORIES = {
    'Alimentação': 'alimentacao',
    'Transporte': 'transporte',
    'Saúde': 'saude',
    'Moradia': 'moradia',
    'Lazer': 'lazer',
    'Educação': 'educacao',
    'Compras': 'compras',
    'Outros': 'outros'
  };

  // Storage helpers
  function getExpenses() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch { return []; }
  }

  function saveExpenses(expenses) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  }

  function addExpense(expense) {
    const expenses = getExpenses();
    expense.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    expenses.push(expense);
    saveExpenses(expenses);
    return expense;
  }

  function deleteExpense(id) {
    const expenses = getExpenses().filter(e => e.id !== id);
    saveExpenses(expenses);
  }

  // Format helpers
  function formatCurrency(value) {
    return 'R$ ' + Number(value).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function formatDate(dateStr) {
    const [y, m, d] = dateStr.split('-');
    return d + '/' + m + '/' + y;
  }

  function getCategoryBadge(category) {
    const cls = CATEGORIES[category] || 'outros';
    return '<span class="category-badge badge-' + cls + '">' + category + '</span>';
  }

  function todayStr() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function showToast(msg) {
    let toast = document.querySelector('.toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('visible');
    setTimeout(() => toast.classList.remove('visible'), 2500);
  }

  // Sidebar mobile toggle
  function initSidebar() {
    const toggle = document.querySelector('.mobile-toggle');
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    if (!toggle) return;
    toggle.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      overlay.classList.toggle('open');
    });
    if (overlay) {
      overlay.addEventListener('click', () => {
        sidebar.classList.remove('open');
        overlay.classList.remove('open');
      });
    }
  }

  // INDEX PAGE — Expense submission form
  function initIndexPage() {
    const form = document.getElementById('expense-form');
    if (!form) return;

    // Set today's date
    const dateInput = document.getElementById('expense-date');
    if (dateInput) dateInput.value = todayStr();

    // Input mode tabs
    const tabs = document.querySelectorAll('.input-tab');
    const modes = document.querySelectorAll('.input-mode');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        modes.forEach(m => m.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById('mode-' + tab.dataset.mode).classList.add('active');
      });
    });

    // Dropzone
    const dropzone = document.querySelector('.dropzone');
    const fileInput = document.getElementById('file-input');
    const preview = document.querySelector('.file-preview');
    const previewImg = document.getElementById('preview-img');
    const fileName = document.getElementById('file-name');
    const fileSize = document.getElementById('file-size');
    const fileRemove = document.getElementById('file-remove');

    if (dropzone) {
      ['dragover', 'dragenter'].forEach(evt => {
        dropzone.addEventListener(evt, e => { e.preventDefault(); dropzone.classList.add('dragover'); });
      });
      ['dragleave', 'drop'].forEach(evt => {
        dropzone.addEventListener(evt, () => dropzone.classList.remove('dragover'));
      });
      dropzone.addEventListener('drop', e => {
        e.preventDefault();
        if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
      });
      if (fileInput) {
        fileInput.addEventListener('change', () => {
          if (fileInput.files.length) handleFile(fileInput.files[0]);
        });
      }
      if (fileRemove) {
        fileRemove.addEventListener('click', () => {
          preview.classList.remove('visible');
          if (fileInput) fileInput.value = '';
        });
      }
    }

    function handleFile(file) {
      if (preview && fileName && fileSize) {
        fileName.textContent = file.name;
        fileSize.textContent = (file.size / 1024).toFixed(1) + ' KB';
        if (file.type.startsWith('image/') && previewImg) {
          const reader = new FileReader();
          reader.onload = e => { previewImg.src = e.target.result; };
          reader.readAsDataURL(file);
          previewImg.style.display = 'block';
        } else if (previewImg) {
          previewImg.style.display = 'none';
        }
        preview.classList.add('visible');
      }
    }

    // Form submission
    form.addEventListener('submit', e => {
      e.preventDefault();

      const activeMode = document.querySelector('.input-mode.active');
      let description = '';
      if (activeMode && activeMode.id === 'mode-text') {
        description = document.getElementById('expense-text').value.trim();
      } else {
        const fn = fileName ? fileName.textContent : '';
        description = fn || 'Comprovante enviado';
      }

      const valor = parseFloat(document.getElementById('expense-valor').value);
      if (!valor || valor <= 0) {
        showToast('Informe um valor valido');
        return;
      }

      const expense = {
        description: description || 'Gasto sem descricao',
        amount: valor,
        category: document.getElementById('expense-category').value,
        date: document.getElementById('expense-date').value || todayStr(),
        notes: document.getElementById('expense-notes').value.trim()
      };

      addExpense(expense);
      showToast('Gasto salvo com sucesso!');
      form.reset();
      dateInput.value = todayStr();
      if (preview) preview.classList.remove('visible');
    });
  }

  // GASTOS PAGE — Expense list
  function initGastosPage() {
    const list = document.getElementById('expenses-list');
    if (!list) return;

    const searchInput = document.getElementById('filter-search');
    const categoryFilter = document.getElementById('filter-category');
    const totalValue = document.getElementById('total-value');
    const exportBtn = document.getElementById('export-btn');

    function render() {
      let expenses = getExpenses();
      const search = searchInput ? searchInput.value.toLowerCase() : '';
      const cat = categoryFilter ? categoryFilter.value : '';

      if (search) expenses = expenses.filter(e => e.description.toLowerCase().includes(search) || (e.notes && e.notes.toLowerCase().includes(search)));
      if (cat) expenses = expenses.filter(e => e.category === cat);

      expenses.sort((a, b) => b.date.localeCompare(a.date));

      if (expenses.length === 0) {
        list.innerHTML = '<div class="empty-state"><div class="empty-icon">📋</div><div class="empty-text">Nenhum gasto encontrado</div><div class="empty-sub">Adicione seu primeiro gasto na pagina inicial</div></div>';
        if (totalValue) totalValue.textContent = 'R$ 0,00';
        return;
      }

      let html = '';
      let total = 0;
      expenses.forEach(e => {
        total += e.amount;
        html += '<div class="expense-item">'
          + '<span class="expense-date">' + formatDate(e.date) + '</span>'
          + '<div class="expense-desc">' + escapeHtml(e.description)
          + (e.notes ? '<div class="expense-notes">' + escapeHtml(e.notes) + '</div>' : '')
          + '</div>'
          + getCategoryBadge(e.category)
          + '<span class="expense-amount">' + formatCurrency(e.amount) + '</span>'
          + '<button class="btn-danger" data-id="' + e.id + '" title="Excluir">✕</button>'
          + '</div>';
      });

      list.innerHTML = html;
      if (totalValue) totalValue.textContent = formatCurrency(total);

      list.querySelectorAll('.btn-danger').forEach(btn => {
        btn.addEventListener('click', () => {
          deleteExpense(btn.dataset.id);
          render();
          showToast('Gasto excluido');
        });
      });
    }

    if (searchInput) searchInput.addEventListener('input', render);
    if (categoryFilter) categoryFilter.addEventListener('change', render);

    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const expenses = getExpenses();
        if (!expenses.length) { showToast('Nenhum gasto para exportar'); return; }
        let csv = 'Data,Descricao,Categoria,Valor,Notas\n';
        expenses.forEach(e => {
          csv += '"' + formatDate(e.date) + '","' + e.description.replace(/"/g, '""') + '","' + e.category + '",' + e.amount.toFixed(2) + ',"' + (e.notes || '').replace(/"/g, '""') + '"\n';
        });
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'gastei_gastos.csv';
        a.click();
        URL.revokeObjectURL(a.href);
        showToast('CSV exportado!');
      });
    }

    render();
  }

  // DASHBOARD PAGE
  function initDashboardPage() {
    const heroValue = document.getElementById('hero-total');
    const countEl = document.getElementById('stat-count');
    const avgEl = document.getElementById('stat-avg');
    const recentList = document.getElementById('recent-list');
    const chartCanvas = document.getElementById('category-chart');

    if (!heroValue) return;

    const expenses = getExpenses();
    const now = new Date();
    const currentMonth = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    const monthExpenses = expenses.filter(e => e.date.startsWith(currentMonth));
    const monthTotal = monthExpenses.reduce((s, e) => s + e.amount, 0);

    heroValue.textContent = formatCurrency(monthTotal);
    if (countEl) countEl.textContent = monthExpenses.length;
    if (avgEl) avgEl.textContent = monthExpenses.length ? formatCurrency(monthTotal / monthExpenses.length) : 'R$ 0,00';

    // Recent expenses
    if (recentList) {
      const sorted = [...expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
      if (sorted.length === 0) {
        recentList.innerHTML = '<div class="empty-state"><div class="empty-icon">📊</div><div class="empty-text">Sem gastos ainda</div><div class="empty-sub">Comece adicionando seus gastos</div></div>';
      } else {
        recentList.innerHTML = sorted.map(e =>
          '<div class="expense-item">'
          + '<span class="expense-date">' + formatDate(e.date) + '</span>'
          + '<div class="expense-desc">' + escapeHtml(e.description) + '</div>'
          + getCategoryBadge(e.category)
          + '<span class="expense-amount">' + formatCurrency(e.amount) + '</span>'
          + '</div>'
        ).join('');
      }
    }

    // Chart
    if (chartCanvas && typeof Chart !== 'undefined') {
      const catTotals = {};
      monthExpenses.forEach(e => {
        catTotals[e.category] = (catTotals[e.category] || 0) + e.amount;
      });

      const labels = Object.keys(catTotals);
      const data = Object.values(catTotals);
      const colors = {
        'Alimentação': '#f59e0b',
        'Transporte': '#3b82f6',
        'Saúde': '#ec4899',
        'Moradia': '#6366f1',
        'Lazer': '#10b981',
        'Educação': '#8b5cf6',
        'Compras': '#ef4444',
        'Outros': '#6b7280'
      };

      if (labels.length === 0) {
        chartCanvas.parentElement.innerHTML = '<div class="empty-state"><div class="empty-icon">📈</div><div class="empty-text">Sem dados este mes</div><div class="empty-sub">Adicione gastos para ver o grafico</div></div>';
      } else {
        new Chart(chartCanvas, {
          type: 'doughnut',
          data: {
            labels: labels,
            datasets: [{
              data: data,
              backgroundColor: labels.map(l => colors[l] || '#6b7280'),
              borderWidth: 2,
              borderColor: '#fff'
            }]
          },
          options: {
            responsive: true,
            plugins: {
              legend: {
                position: 'bottom',
                labels: { padding: 16, usePointStyle: true, font: { family: 'Inter', size: 13 } }
              },
              tooltip: {
                callbacks: {
                  label: function(ctx) {
                    return ctx.label + ': ' + formatCurrency(ctx.raw);
                  }
                }
              }
            }
          }
        });
      }
    }
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // Init
  document.addEventListener('DOMContentLoaded', () => {
    initSidebar();
    initIndexPage();
    initGastosPage();
    initDashboardPage();
  });
})();
