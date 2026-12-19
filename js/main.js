/* «Сборка» — интерактив лендинга */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  const CONFIG = {
    telegram: 'sborka_agency',
    email: 'hello@sborka.agency',
  };
  const REQUESTS_KEY = 'sborka_lead_requests';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  /* ---------- Год и шапка ---------- */

  $$('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  const header = $('#siteHeader');
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 18);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Мобильное меню ---------- */

  const navToggle = $('#navToggle');
  const navMenu = $('#navMenu');

  const closeMenu = () => {
    if (!navToggle || !navMenu) return;
    navMenu.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Открыть меню');
  };

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const isOpen = navMenu.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
      navToggle.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
    });

    $$('a', navMenu).forEach((link) => link.addEventListener('click', closeMenu));

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu();
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 920) closeMenu();
    });

    document.addEventListener('click', (event) => {
      if (!navMenu.classList.contains('is-open')) return;
      if (!navMenu.contains(event.target) && !navToggle.contains(event.target)) closeMenu();
    });
  }

  /* ---------- Появление блоков ---------- */

  const revealItems = $$('.reveal');

  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    revealItems.forEach((el, index) => {
      el.style.transitionDelay = `${Math.min(index % 4, 3) * 55}ms`;
      observer.observe(el);
    });
  }

  /* ---------- FAQ ---------- */

  const faqItems = $$('.faq-item');

  const closeFaq = (item) => {
    const button = $('.faq-q', item);
    const panel = $('.faq-a', item);
    item.classList.remove('is-open');
    button.setAttribute('aria-expanded', 'false');
    panel.style.maxHeight = '0px';
  };

  const openFaq = (item) => {
    const button = $('.faq-q', item);
    const panel = $('.faq-a', item);
    item.classList.add('is-open');
    button.setAttribute('aria-expanded', 'true');
    panel.style.maxHeight = `${panel.scrollHeight}px`;
  };

  faqItems.forEach((item) => {
    const button = $('.faq-q', item);
    if (!button) return;

    button.addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');
      faqItems.forEach((other) => {
        if (other !== item && other.classList.contains('is-open')) closeFaq(other);
      });
      if (isOpen) {
        closeFaq(item);
      } else {
        openFaq(item);
      }
    });
  });

  window.addEventListener('resize', () => {
    faqItems.forEach((item) => {
      if (!item.classList.contains('is-open')) return;
      const panel = $('.faq-a', item);
      panel.style.maxHeight = `${panel.scrollHeight}px`;
    });
  });

  /* ---------- Форма заявки ---------- */

  const form = $('#leadForm');
  const formSuccess = $('#formSuccess');

  if (form && formSuccess) {
    const fields = {
      name: $('#leadName'),
      company: $('#leadCompany'),
      contact: $('#leadContact'),
      task: $('#leadTask'),
      budget: $('#leadBudget'),
      message: $('#leadMessage'),
      consent: $('#leadConsent'),
    };

    const setFieldError = (input, message) => {
      if (!input) return;
      const wrapper = input.closest('.field');
      const errorEl = wrapper ? $('.field-error', wrapper) : null;
      if (wrapper) wrapper.classList.toggle('has-error', Boolean(message));
      if (errorEl) errorEl.textContent = message || '';
    };

    const setConsentError = (message) => {
      const el = $('#consentError');
      if (!el) return;
      el.textContent = message || '';
      el.style.display = message ? 'block' : 'none';
    };

    Object.values(fields).forEach((input) => {
      if (!input) return;
      const clear = () => {
        if (input === fields.consent) {
          setConsentError('');
        } else {
          setFieldError(input, '');
        }
      };
      input.addEventListener('input', clear);
      input.addEventListener('change', clear);
    });

    const validate = () => {
      let firstInvalid = null;
      const errors = [];

      const name = fields.name.value.trim();
      if (name.length < 2) {
        setFieldError(fields.name, 'Напишите, как к вам обращаться.');
        errors.push(fields.name);
      } else {
        setFieldError(fields.name, '');
      }

      const contact = fields.contact.value.trim();
      if (contact.length < 3) {
        setFieldError(fields.contact, 'Оставьте телефон, Telegram или e-mail для ответа.');
        errors.push(fields.contact);
      } else {
        setFieldError(fields.contact, '');
      }

      if (!fields.task.value) {
        setFieldError(fields.task, 'Выберите, что нужно сделать.');
        errors.push(fields.task);
      } else {
        setFieldError(fields.task, '');
      }

      if (!fields.consent.checked) {
        setConsentError('Нужно согласие на обратную связь по этой задаче.');
        errors.push(fields.consent);
      } else {
        setConsentError('');
      }

      if (!firstInvalid && errors.length) firstInvalid = errors[0];
      return { valid: errors.length === 0, firstInvalid };
    };

    const buildRequest = () => ({
      id: Date.now(),
      name: fields.name.value.trim(),
      company: fields.company.value.trim(),
      contact: fields.contact.value.trim(),
      task: fields.task.value,
      budget: fields.budget.value || 'Обсудим по задаче',
      message: fields.message.value.trim(),
      createdAt: new Date().toISOString(),
    });

    const showSuccess = (data) => {
      const lines = [
        `Имя: ${data.name}`,
        data.company ? `Компания: ${data.company}` : null,
        `Контакт: ${data.contact}`,
        `Задача: ${data.task}`,
        `Бюджет: ${data.budget}`,
        data.message ? `Комментарий: ${data.message}` : null,
      ].filter(Boolean);

      $('#successSummary').textContent = lines.join('\n');
      $('#successText').textContent =
        `${data.name}, спасибо! Заявка на «${data.task}» сохранена. Свяжусь с вами в течение рабочего дня — или напишите в Telegram, чтобы ускорить ответ.`;

      const telegramText =
        `Здравствуйте! Оставил(а) заявку на сайте «Сборка».\n` +
        lines.join('\n');
      const prefill = $('#telegramPrefill');
      if (prefill) {
        prefill.href = `https://t.me/${CONFIG.telegram}?text=${encodeURIComponent(telegramText)}`;
      }

      form.hidden = true;
      formSuccess.hidden = false;

      try {
        const stored = JSON.parse(localStorage.getItem(REQUESTS_KEY) || '[]');
        const next = Array.isArray(stored) ? stored : [];
        next.unshift(data);
        localStorage.setItem(REQUESTS_KEY, JSON.stringify(next.slice(0, 50)));
      } catch (error) {
        /* localStorage может быть недоступен — заявка всё равно показана пользователю */
      }

      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      formSuccess.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    };

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const result = validate();
      if (!result.valid) {
        if (result.firstInvalid) result.firstInvalid.focus({ preventScroll: false });
        return;
      }
      showSuccess(buildRequest());
    });

    const newRequestBtn = $('#newRequestBtn');
    if (newRequestBtn) {
      newRequestBtn.addEventListener('click', () => {
        form.reset();
        $$('.field', form).forEach((field) => field.classList.remove('has-error'));
        $$('.field-error', form).forEach((el) => {
          el.textContent = '';
        });
        setConsentError('');
        formSuccess.hidden = true;
        form.hidden = false;
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
        fields.name.focus({ preventScroll: true });
      });
    }
  }

  /* ---------- Профилактика случайных якорей-пустышек ---------- */
  $$('a[href="#"]').forEach((link) => {
    link.addEventListener('click', (event) => event.preventDefault());
  });
})();
