/* «Сборка» — штаб запуска: роли, лиды, цели, экспорт */
(function () {
  'use strict';

  const STORAGE_KEY = 'sborka_playbook_v1';
  const GOALS = { companies: 50, calls: 100, offers: 20 };
  const STATUSES = ['Новый', 'Звонок', 'Диалог', 'КП отправлено', 'Переговоры', 'Клиент', 'Отказ'];
  const OFFER_STATUSES = ['КП отправлено', 'Переговоры', 'Клиент'];
  const STATUS_CLASS = {
    'Новый': 'new',
    'Звонок': 'call',
    'Диалог': 'talk',
    'КП отправлено': 'offer',
    'Переговоры': 'nego',
    'Клиент': 'client',
    'Отказ': 'fail',
  };

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  document.documentElement.classList.add('js');

  /* ---------- Утилиты ---------- */

  const escapeHtml = (value) =>
    String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[char]));

  const isoPlusDays = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString().slice(0, 10);
  };

  const formatDate = (value) => {
    if (!value) return '';
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
    return match ? `${match[3]}.${match[2]}` : String(value);
  };

  const todayStamp = () => new Date().toISOString().slice(0, 10);

  /* ---------- Демо-данные ---------- */

  const buildDemoLeads = () => [
    {
      id: 'demo-1',
      company: 'Стоматология «Улыбка+»',
      niche: 'Медицина и клиники',
      person: 'Ирина, администратор',
      contact: '+7 (900) 111-22-33',
      channel: 'Карты и каталоги',
      status: 'Звонок',
      calls: 1,
      nextStep: 'Уточнить, кто отвечает за сайт, и попросить контакт владельца',
      nextDate: isoPlusDays(1),
      note: 'На сайте нет онлайн-записи, только телефон.',
    },
    {
      id: 'demo-2',
      company: 'Онлайн-школа «ЛогоСтарт»',
      niche: 'Онлайн-школы и образование',
      person: 'Максим, руководитель',
      contact: '@logo_start',
      channel: 'Telegram',
      status: 'Диалог',
      calls: 2,
      nextStep: 'Отправить примеры Telegram-ботов и договориться о созвоне',
      nextDate: isoPlusDays(2),
      note: 'Хотят автоматизировать запись на пробные занятия.',
    },
    {
      id: 'demo-3',
      company: 'Производство «МеталлПрофи»',
      niche: 'B2B и производство',
      person: 'Сергей, коммерческий директор',
      contact: 's.metall@example.com',
      channel: 'Холодный звонок',
      status: 'КП отправлено',
      calls: 3,
      nextStep: 'Уточнить обратную связь по КП и предложить короткое демо',
      nextDate: isoPlusDays(3),
      note: 'Нужен каталог продукции с расчётом стоимости.',
    },
    {
      id: 'demo-4',
      company: 'Студия «Форма»',
      niche: 'Услуги и локальный бизнес',
      person: 'Анна, владелец',
      contact: '@forma_studio',
      channel: 'Avito',
      status: 'Новый',
      calls: 0,
      nextStep: 'Написать в чат Avito с идеей онлайн-записи',
      nextDate: isoPlusDays(1),
      note: 'Объявление есть, сайта нет.',
    },
  ];

  /* ---------- Состояние ---------- */

  const loadState = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          leads: Array.isArray(parsed.leads)
            ? parsed.leads.filter((lead) => lead && lead.company).map((lead) => ({
              id: String(lead.id ?? Date.now()),
              company: String(lead.company || ''),
              niche: String(lead.niche || ''),
              person: String(lead.person || ''),
              contact: String(lead.contact || ''),
              channel: String(lead.channel || 'Другое'),
              status: STATUSES.includes(lead.status) ? lead.status : 'Новый',
              calls: Math.max(0, parseInt(lead.calls, 10) || 0),
              nextStep: String(lead.nextStep || ''),
              nextDate: String(lead.nextDate || ''),
              note: String(lead.note || ''),
            }))
            : [],
          roles: parsed.roles && typeof parsed.roles === 'object' ? parsed.roles : {},
          seeded: Boolean(parsed.seeded),
        };
      }
    } catch (error) {
      /* localStorage может быть недоступен */
    }
    return { leads: buildDemoLeads(), roles: {}, seeded: true };
  };

  let state = loadState();

  const saveState = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      /* игнорируем: работаем в памяти страницы */
    }
  };

  saveState();

  /* ---------- Тост ---------- */

  const toastEl = $('#toast');
  let toastTimer = null;

  const showToast = (message) => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), 2800);
  };

  /* ---------- Роли ---------- */

  const roleInputs = $$('.role-owner');

  const initRoles = () => {
    roleInputs.forEach((input) => {
      const key = input.dataset.role;
      input.value = state.roles[key] || '';
      input.addEventListener('input', () => {
        state.roles[key] = input.value;
        saveState();
      });
    });
  };

  /* ---------- Цели ---------- */

  const updateGoals = () => {
    const companies = state.leads.length;
    const calls = state.leads.reduce((sum, lead) => sum + (Number(lead.calls) || 0), 0);
    const offers = state.leads.filter((lead) => OFFER_STATUSES.includes(lead.status)).length;
    const clients = state.leads.filter((lead) => lead.status === 'Клиент').length;

    const values = { companies, calls, offers };
    const currentMap = { companies: $('[data-goal-current="companies"]'), calls: $('[data-goal-current="calls"]'), offers: $('[data-goal-current="offers"]') };
    const barMap = { companies: $('[data-goal-bar="companies"]'), calls: $('[data-goal-bar="calls"]'), offers: $('[data-goal-bar="offers"]') };

    Object.keys(GOALS).forEach((key) => {
      const target = GOALS[key];
      const value = values[key];
      if (currentMap[key]) currentMap[key].textContent = String(value);
      if (barMap[key]) {
        const percent = Math.min(100, Math.round((value / target) * 100));
        barMap[key].setAttribute('aria-valuenow', String(Math.min(value, target)));
        const fill = $('span', barMap[key]);
        if (fill) fill.style.width = `${percent}%`;
      }
    });

    const clientsEl = $('[data-clients]');
    if (clientsEl) clientsEl.textContent = String(clients);
  };

  /* ---------- Трекер ---------- */

  const tbody = $('#leadsBody');
  const tableWrap = $('#leadTableWrap');
  const emptyEl = $('#leadsEmpty');
  const searchInput = $('#leadSearch');
  const statusFilter = $('#leadStatusFilter');
  const seedNote = $('#seedNote');

  const buildStatusOptions = (current) =>
    STATUSES.map((status) => `<option value="${escapeHtml(status)}"${status === current ? ' selected' : ''}>${escapeHtml(status)}</option>`).join('');

  const renderLeads = () => {
    if (!tbody || !tableWrap || !emptyEl) return;

    updateSeedNote();

    const query = (searchInput?.value || '').trim().toLowerCase();
    const filterStatus = statusFilter?.value || '';

    const filtered = state.leads.filter((lead) => {
      if (filterStatus && lead.status !== filterStatus) return false;
      if (!query) return true;
      const haystack = [
        lead.company, lead.niche, lead.person, lead.contact,
        lead.channel, lead.status, lead.nextStep, lead.note,
      ].join(' ').toLowerCase();
      return haystack.includes(query);
    });

    if (!filtered.length) {
      tableWrap.hidden = true;
      emptyEl.hidden = false;
      emptyEl.textContent = state.leads.length
        ? 'По вашему запросу ничего не найдено. Попробуйте изменить поиск или фильтр по статусу.'
        : 'В базе пока нет компаний. Нажмите «+ Добавить компанию» и заполните первую запись — или начните с демо-примеров.';
      return;
    }

    tableWrap.hidden = false;
    emptyEl.hidden = true;

    tbody.innerHTML = filtered.map((lead) => {
      const statusClass = STATUS_CLASS[lead.status] || 'new';
      const calls = Math.max(0, parseInt(lead.calls, 10) || 0);
      return `
        <tr data-id="${escapeHtml(lead.id)}">
          <td>
            <div class="lead-company">
              <strong>${escapeHtml(lead.company)}</strong>
              ${lead.niche ? `<small>${escapeHtml(lead.niche)}</small>` : ''}
              ${lead.note ? `<small title="${escapeHtml(lead.note)}">${escapeHtml(lead.note)}</small>` : ''}
            </div>
          </td>
          <td>
            <div class="lead-contact">
              <span>${escapeHtml(lead.person || '—')}</span>
              ${lead.contact ? `<small>${escapeHtml(lead.contact)}</small>` : ''}
            </div>
          </td>
          <td><span class="pill">${escapeHtml(lead.channel || '—')}</span></td>
          <td>
            <select class="input status-select status-${statusClass}" data-action="status" aria-label="Статус компании ${escapeHtml(lead.company)}">
              ${buildStatusOptions(lead.status)}
            </select>
          </td>
          <td>
            <input class="input calls-input" type="number" min="0" step="1" value="${calls}" data-action="calls" aria-label="Количество звонков: ${escapeHtml(lead.company)}">
          </td>
          <td>
            <div class="lead-next">
              <span>${escapeHtml(lead.nextStep || '—')}</span>
              ${lead.nextDate ? `<small>следующий шаг: ${escapeHtml(formatDate(lead.nextDate))}</small>` : ''}
            </div>
          </td>
          <td>
            <div class="row-actions">
              <button type="button" class="icon-btn" data-action="edit" title="Редактировать" aria-label="Редактировать компанию ${escapeHtml(lead.company)}">✎</button>
              <button type="button" class="icon-btn icon-btn--danger" data-action="delete" title="Удалить" aria-label="Удалить компанию ${escapeHtml(lead.company)}">✕</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  };

  /* ---------- Форма лида ---------- */

  const form = $('#leadForm');
  const addToggle = $('#addLeadToggle');
  const editIdInput = $('#leadEditId');
  const fields = {
    company: $('#leadCompany'),
    niche: $('#leadNiche'),
    person: $('#leadPerson'),
    contact: $('#leadContact'),
    channel: $('#leadChannel'),
    status: $('#leadStatus'),
    calls: $('#leadCalls'),
    nextStep: $('#leadNextStep'),
    nextDate: $('#leadNextDate'),
    note: $('#leadNote'),
  };
  const saveLeadBtn = $('#saveLeadBtn');

  const resetFormFields = () => {
    if (!form) return;
    form.reset();
    if (editIdInput) editIdInput.value = '';
    if (fields.calls) fields.calls.value = '0';
    if (fields.status) fields.status.value = 'Новый';
  };

  const closeForm = () => {
    if (!form) return;
    resetFormFields();
    form.hidden = true;
    if (addToggle) addToggle.setAttribute('aria-expanded', 'false');
  };

  const openForm = (lead = null) => {
    if (!form) return;
    resetFormFields();
    if (addToggle) addToggle.setAttribute('aria-expanded', 'true');

    if (lead) {
      if (editIdInput) editIdInput.value = lead.id;
      if (fields.company) fields.company.value = lead.company;
      if (fields.niche) fields.niche.value = lead.niche;
      if (fields.person) fields.person.value = lead.person;
      if (fields.contact) fields.contact.value = lead.contact;
      if (fields.channel) fields.channel.value = lead.channel;
      if (fields.status) fields.status.value = lead.status;
      if (fields.calls) fields.calls.value = String(lead.calls);
      if (fields.nextStep) fields.nextStep.value = lead.nextStep;
      if (fields.nextDate) fields.nextDate.value = lead.nextDate;
      if (fields.note) fields.note.value = lead.note;
      if (saveLeadBtn) saveLeadBtn.textContent = 'Сохранить изменения';
    } else if (saveLeadBtn) {
      saveLeadBtn.textContent = 'Сохранить компанию';
    }

    form.hidden = false;
    if (lead) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
    }
    if (fields.company) fields.company.focus({ preventScroll: Boolean(lead) });
  };

  if (addToggle && form) {
    addToggle.addEventListener('click', () => {
      if (form.hidden) {
        openForm();
      } else {
        closeForm();
      }
    });
  }

  const cancelBtn = $('#cancelLeadBtn');
  if (cancelBtn) cancelBtn.addEventListener('click', closeForm);

  if (form) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const callsValue = Math.max(0, parseInt(fields.calls?.value, 10) || 0);
      const leadData = {
        company: (fields.company?.value || '').trim(),
        niche: (fields.niche?.value || '').trim(),
        person: (fields.person?.value || '').trim(),
        contact: (fields.contact?.value || '').trim(),
        channel: fields.channel?.value || 'Другое',
        status: STATUSES.includes(fields.status?.value) ? fields.status.value : 'Новый',
        calls: callsValue,
        nextStep: (fields.nextStep?.value || '').trim(),
        nextDate: fields.nextDate?.value || '',
        note: (fields.note?.value || '').trim(),
      };

      const editingId = editIdInput?.value || '';

      if (editingId) {
        const lead = state.leads.find((item) => String(item.id) === editingId);
        if (lead) Object.assign(lead, leadData);
        state.seeded = state.seeded && state.leads.some((item) => String(item.id).startsWith('demo-'));
        saveState();
        closeForm();
        renderLeads();
        updateGoals();
        showToast('Компания обновлена');
        return;
      }

      state.leads.unshift({
        id: String(Date.now()),
        ...leadData,
      });
      saveState();
      renderLeads();
      updateGoals();

      resetFormFields();
      if (saveLeadBtn) saveLeadBtn.textContent = 'Сохранить компанию';
      if (fields.company) fields.company.focus();
      showToast('Компания добавлена в базу');
    });
  }

  /* ---------- События таблицы ---------- */

  if (tbody) {
    tbody.addEventListener('change', (event) => {
      const target = event.target;
      const action = target.dataset.action;
      const row = target.closest('tr');
      if (!row) return;
      const lead = state.leads.find((item) => String(item.id) === row.dataset.id);
      if (!lead) return;

      if (action === 'status') {
        lead.status = STATUSES.includes(target.value) ? target.value : 'Новый';
        saveState();
        renderLeads();
        updateGoals();
      }

      if (action === 'calls') {
        const value = Math.max(0, parseInt(target.value, 10) || 0);
        lead.calls = value;
        target.value = String(value);
        saveState();
        updateGoals();
      }
    });

    tbody.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-action]');
      if (!button) return;
      const row = button.closest('tr');
      if (!row) return;
      const lead = state.leads.find((item) => String(item.id) === row.dataset.id);
      if (!lead) return;

      if (button.dataset.action === 'edit') {
        openForm(lead);
      }

      if (button.dataset.action === 'delete') {
        if (!window.confirm(`Удалить компанию «${lead.company}» из базы?`)) return;
        state.leads = state.leads.filter((item) => String(item.id) !== String(lead.id));
        saveState();
        renderLeads();
        updateGoals();
        showToast('Компания удалена');
      }
    });
  }

  if (searchInput) searchInput.addEventListener('input', renderLeads);
  if (statusFilter) statusFilter.addEventListener('change', renderLeads);

  /* ---------- Очистка и экспорт ---------- */

  const clearBtn = $('#clearLeads');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (!state.leads.length) {
        showToast('База уже пуста');
        return;
      }
      if (!window.confirm('Очистить всю базу компаний? Данные хранятся только в этом браузере, отменить действие будет нельзя.')) return;
      state.leads = [];
      state.seeded = false;
      saveState();
      closeForm();
      renderLeads();
      updateGoals();
      showToast('База очищена — можно добавлять реальные компании');
    });
  }

  const csvCell = (value) => {
    const text = String(value ?? '').replace(/\r?\n/g, ' ').trim();
    return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };

  const exportBtn = $('#exportLeads');
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      if (!state.leads.length) {
        showToast('Нечего экспортировать: база пуста');
        return;
      }
      const header = ['Компания', 'Ниша', 'Контактное лицо', 'Контакт', 'Канал', 'Статус', 'Звонков', 'Следующий шаг', 'Дата следующего шага', 'Заметка'];
      const rows = state.leads.map((lead) => [
        lead.company, lead.niche, lead.person, lead.contact, lead.channel,
        lead.status, lead.calls, lead.nextStep, lead.nextDate, lead.note,
      ]);
      const csv = [header, ...rows].map((row) => row.map(csvCell).join(';')).join('\r\n');
      const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `sborka-leads-${todayStamp()}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('CSV с базой компаний скачан');
    });
  }

  /* ---------- Копирование скрипта ---------- */

  const copyScriptBtn = $('#copyScriptBtn');
  if (copyScriptBtn) {
    copyScriptBtn.addEventListener('click', async () => {
      const scriptEl = $('#callScript');
      if (!scriptEl) return;
      const text = scriptEl.innerText.replace(/\n{3,}/g, '\n\n').trim();

      const fallbackCopy = () => {
        const area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        try {
          document.execCommand('copy');
          showToast('Скрипт скопирован');
        } catch (error) {
          showToast('Не удалось скопировать — выделите текст вручную');
        }
        area.remove();
      };

      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(text);
          showToast('Скрипт скопирован');
        } catch (error) {
          fallbackCopy();
        }
      } else {
        fallbackCopy();
      }
    });
  }

  /* ---------- Год и сид-заметка ---------- */

  $$('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  const updateSeedNote = () => {
    if (!seedNote) return;
    seedNote.hidden = !(state.seeded && state.leads.some((lead) => String(lead.id).startsWith('demo-')));
  };

  /* ---------- Старт ---------- */

  initRoles();
  updateSeedNote();
  renderLeads();
  updateGoals();
})();
