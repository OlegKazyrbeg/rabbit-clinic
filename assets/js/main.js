/* ==========================================================================
   Стоматология «Кролик» — интерактивность
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (selector, context) {
    return (context || document).querySelector(selector);
  };
  var $$ = function (selector, context) {
    return Array.prototype.slice.call((context || document).querySelectorAll(selector));
  };
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* ------------------------------------------------------------------------
     Шапка, прогресс прокрутки, активный пункт меню, кнопка «наверх»
     ------------------------------------------------------------------------ */
  var header = $('#site-header');
  var progressBar = $('#scroll-progress-bar');
  var toTop = $('#to-top');
  var navLinks = $$('.main-nav__link');
  var spyIds = ['services', 'about', 'doctors', 'reviews', 'contacts'];
  var spySections = spyIds.map(function (id) { return document.getElementById(id); }).filter(Boolean);
  var scrollTicking = false;

  function updateOnScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    var progress = docHeight > 0 ? Math.min(Math.max(y / docHeight, 0), 1) : 0;

    if (header) header.classList.toggle('is-scrolled', y > 24);
    if (progressBar) progressBar.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
    if (toTop) toTop.classList.toggle('is-visible', y > 620);

    var activeId = '';
    spySections.forEach(function (section) {
      if (section.getBoundingClientRect().top <= window.innerHeight * 0.38) {
        activeId = section.id;
      }
    });

    navLinks.forEach(function (link) {
      var isActive = link.getAttribute('href') === '#' + activeId;
      link.classList.toggle('is-active', isActive);
      if (isActive) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    scrollTicking = false;
  }

  function requestScrollUpdate() {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateOnScroll);
    }
  }

  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate);
  updateOnScroll();

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    });
  }

  /* ------------------------------------------------------------------------
     Мобильное меню
     ------------------------------------------------------------------------ */
  var burger = $('#burger');
  var mobileMenu = $('#mobile-menu');

  function isMenuOpen() {
    return !!(mobileMenu && mobileMenu.classList.contains('is-open'));
  }

  function setMenu(open, returnFocus) {
    if (!burger || !mobileMenu) return;
    burger.classList.toggle('is-active', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    if (header) header.classList.toggle('is-menu-open', open);
    document.body.classList.toggle('is-locked', open);

    if (open) {
      window.setTimeout(function () {
        var firstLink = $('a', mobileMenu);
        if (firstLink) firstLink.focus({ preventScroll: true });
      }, 380);
    } else if (returnFocus !== false) {
      burger.focus({ preventScroll: true });
    }
  }

  if (burger && mobileMenu) {
    burger.addEventListener('click', function () {
      setMenu(!isMenuOpen());
    });

    $$('a', mobileMenu).forEach(function (link) {
      link.addEventListener('click', function () {
        setMenu(false, false);
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && isMenuOpen()) {
        setMenu(false);
      }
    });

    mobileMenu.addEventListener('keydown', function (event) {
      if (event.key !== 'Tab' || !isMenuOpen()) return;
      var focusable = $$('a, button', mobileMenu).filter(function (el) {
        return el.offsetParent !== null;
      });
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 1080 && isMenuOpen()) {
        setMenu(false, false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Появление блоков при прокрутке
     ------------------------------------------------------------------------ */
  var revealElements = $$('.reveal');

  function showAllReveals() {
    revealElements.forEach(function (el) { el.classList.add('is-visible'); });
  }

  if (reducedMotion.matches || !('IntersectionObserver' in window)) {
    showAllReveals();
  } else {
    var revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

    revealElements.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ------------------------------------------------------------------------
     3D-наклон hero-карточки
     ------------------------------------------------------------------------ */
  var heroVisual = $('#hero-visual');
  var heroTilt = $('#hero-tilt');

  if (heroVisual && heroTilt && finePointer.matches && !reducedMotion.matches) {
    var tiltFrame = null;
    var tiltX = 0;
    var tiltY = 0;

    var applyTilt = function () {
      tiltFrame = null;
      heroTilt.style.setProperty('--rx', tiltX.toFixed(2) + 'deg');
      heroTilt.style.setProperty('--ry', tiltY.toFixed(2) + 'deg');
    };

    heroVisual.addEventListener('pointermove', function (event) {
      if (event.pointerType === 'touch') return;
      var rect = heroVisual.getBoundingClientRect();
      var px = (event.clientX - rect.left) / rect.width - 0.5;
      var py = (event.clientY - rect.top) / rect.height - 0.5;
      tiltY = px * 10;
      tiltX = py * -8;
      if (!tiltFrame) tiltFrame = window.requestAnimationFrame(applyTilt);
    });

    heroVisual.addEventListener('pointerleave', function () {
      tiltX = 0;
      tiltY = 0;
      if (!tiltFrame) tiltFrame = window.requestAnimationFrame(applyTilt);
    });
  }

  /* ------------------------------------------------------------------------
     Подсветка карточек услуг за курсором
     ------------------------------------------------------------------------ */
  $$('[data-spotlight]').forEach(function (card) {
    card.addEventListener('pointermove', function (event) {
      if (event.pointerType === 'touch') return;
      var rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', (event.clientX - rect.left).toFixed(1) + 'px');
      card.style.setProperty('--my', (event.clientY - rect.top).toFixed(1) + 'px');
    });
  });

  /* ------------------------------------------------------------------------
     Анимированные счётчики
     ------------------------------------------------------------------------ */
  var counters = $$('[data-count]');

  function formatCounter(value, decimals) {
    if (decimals > 0) return value.toFixed(decimals);
    return Math.round(value).toLocaleString('ru-RU').replace(/\u00A0/g, ' ');
  }

  function animateCounter(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    if (isNaN(target)) return;
    if (reducedMotion.matches) {
      el.textContent = formatCounter(target, decimals);
      return;
    }
    var duration = 1500;
    var startTime = null;

    function step(timestamp) {
      if (startTime === null) startTime = timestamp;
      var progress = Math.min((timestamp - startTime) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = formatCounter(target * eased, decimals);
      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        el.textContent = formatCounter(target, decimals);
      }
    }

    window.requestAnimationFrame(step);
  }

  if (!reducedMotion.matches && 'IntersectionObserver' in window) {
    var counterObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { counterObserver.observe(el); });
  }

  /* ------------------------------------------------------------------------
     Слайдер отзывов
     ------------------------------------------------------------------------ */
  var reviewsSlider = $('.reviews__slider');
  var reviewsTrack = $('#reviews-track');

  if (reviewsSlider && reviewsTrack) {
    var slides = $$('.review-card', reviewsTrack);
    var viewport = $('#reviews-viewport');
    var dotsWrap = $('#review-dots');
    var prevBtn = $('#review-prev');
    var nextBtn = $('#review-next');
    var dots = [];
    var currentIndex = 0;
    var autoplayTimer = null;
    var AUTOPLAY_DELAY = 7000;
    var sliderInView = true;
    var sliderPaused = false;

    slides.forEach(function (slide, i) {
      slide.setAttribute('aria-roledescription', 'слайд');
      slide.setAttribute('aria-label', 'Отзыв ' + (i + 1) + ' из ' + slides.length);
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'reviews__dot';
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', 'Показать отзыв ' + (i + 1));
      dot.addEventListener('click', function () {
        goTo(i);
        restartAutoplay();
      });
      if (dotsWrap) dotsWrap.appendChild(dot);
      dots.push(dot);
    });

    function renderSlider() {
      reviewsTrack.style.transform = 'translate3d(-' + (currentIndex * 100) + '%, 0, 0)';
      slides.forEach(function (slide, i) {
        var active = i === currentIndex;
        slide.setAttribute('aria-hidden', String(!active));
        if (active) {
          slide.removeAttribute('inert');
        } else {
          slide.setAttribute('inert', '');
        }
      });
      dots.forEach(function (dot, i) {
        var active = i === currentIndex;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', String(active));
        dot.tabIndex = active ? 0 : -1;
      });
    }

    function goTo(index) {
      currentIndex = (index + slides.length) % slides.length;
      renderSlider();
    }

    function nextSlide() { goTo(currentIndex + 1); }
    function prevSlide() { goTo(currentIndex - 1); }

    function stopAutoplay() {
      if (autoplayTimer !== null) {
        window.clearInterval(autoplayTimer);
        autoplayTimer = null;
      }
    }

    function startAutoplay() {
      stopAutoplay();
      if (reducedMotion.matches || sliderPaused || !sliderInView || document.hidden) return;
      autoplayTimer = window.setInterval(function () {
        nextSlide();
      }, AUTOPLAY_DELAY);
    }

    function restartAutoplay() {
      startAutoplay();
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { prevSlide(); restartAutoplay(); });
    if (nextBtn) nextBtn.addEventListener('click', function () { nextSlide(); restartAutoplay(); });

    if (viewport) {
      viewport.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          nextSlide();
          restartAutoplay();
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault();
          prevSlide();
          restartAutoplay();
        }
      });

      /* Свайп на тач-устройствах */
      var touchStartX = 0;
      var touchStartY = 0;
      var touchTracking = false;

      viewport.addEventListener('pointerdown', function (event) {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        touchTracking = true;
        touchStartX = event.clientX;
        touchStartY = event.clientY;
      });

      viewport.addEventListener('pointerup', function (event) {
        if (!touchTracking) return;
        touchTracking = false;
        var dx = event.clientX - touchStartX;
        var dy = event.clientY - touchStartY;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          if (dx < 0) nextSlide(); else prevSlide();
          restartAutoplay();
        }
      });

      viewport.addEventListener('pointercancel', function () { touchTracking = false; });
    }

    reviewsSlider.addEventListener('mouseenter', function () {
      sliderPaused = true;
      stopAutoplay();
    });
    reviewsSlider.addEventListener('mouseleave', function () {
      sliderPaused = false;
      startAutoplay();
    });
    reviewsSlider.addEventListener('focusin', function () {
      sliderPaused = true;
      stopAutoplay();
    });
    reviewsSlider.addEventListener('focusout', function (event) {
      if (!reviewsSlider.contains(event.relatedTarget)) {
        sliderPaused = false;
        startAutoplay();
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopAutoplay(); else startAutoplay();
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        sliderInView = entries[0].isIntersecting;
        if (sliderInView) startAutoplay(); else stopAutoplay();
      }, { threshold: 0.2 }).observe(reviewsSlider);
    }

    renderSlider();
    startAutoplay();
  }

  /* ------------------------------------------------------------------------
     Форма обратного звонка
     ------------------------------------------------------------------------ */
  var form = $('#callback-form');

  if (form) {
    var nameInput = $('#name');
    var phoneInput = $('#phone');
    var serviceSelect = $('#service');
    var consentInput = $('#consent');
    var submitBtn = $('#callback-submit');
    var formSuccess = $('#form-success');
    var successText = $('#form-success-text');
    var successSummary = $('#form-success-summary');
    var resetBtn = $('#form-reset');
    var formContext = $('#form-context');
    var formContextText = $('#form-context-text');
    var formContextClear = $('#form-context-clear');
    var selectedDoctor = '';
    var formTouched = { name: false, phone: false, consent: false };

    function setFieldError(fieldName, message) {
      var wrap = $('[data-field="' + fieldName + '"]', form);
      var errorEl = $('#' + fieldName + '-error', form);
      var input = $('#' + fieldName, form);
      if (wrap) {
        wrap.classList.toggle('has-error', !!message);
        wrap.classList.toggle('is-valid', !message && fieldName !== 'service' && !!input && input.value.trim() !== '');
      }
      if (errorEl) {
        errorEl.textContent = message || '';
        errorEl.classList.toggle('is-visible', !!message);
      }
      if (input) input.setAttribute('aria-invalid', String(!!message));
    }

    function setConsentError(message) {
      var label = consentInput ? consentInput.closest('.checkbox') : null;
      var errorEl = $('#consent-error', form);
      if (label) label.classList.toggle('has-error', !!message);
      if (errorEl) {
        errorEl.textContent = message || '';
        errorEl.classList.toggle('is-visible', !!message);
      }
      if (consentInput) consentInput.setAttribute('aria-invalid', String(!!message));
    }

    function validateName(silent) {
      var value = nameInput ? nameInput.value.trim() : '';
      var message = '';
      if (value.length === 1) message = 'Имя должно содержать хотя бы 2 буквы';
      if (!silent) setFieldError('name', message);
      return message;
    }

    function validatePhone(silent) {
      var digits = phoneInput ? phoneInput.value.replace(/\D/g, '') : '';
      var message = '';
      if (!digits) {
        message = 'Укажите номер телефона';
      } else if (digits.length !== 11 || digits.charAt(0) !== '7') {
        message = 'Введите номер в формате +7 (999) 123-45-67';
      }
      if (!silent) setFieldError('phone', message);
      return message;
    }

    function validateConsent(silent) {
      var message = consentInput && consentInput.checked ? '' : 'Необходимо согласие на обработку данных';
      if (!silent) setConsentError(message);
      return message;
    }

    function formatPhone(raw) {
      var digits = String(raw || '').replace(/\D/g, '');
      if (!digits) return '';
      if (digits.charAt(0) === '8') digits = '7' + digits.slice(1);
      if (digits.charAt(0) !== '7') digits = '7' + digits;
      digits = digits.slice(0, 11);
      if (digits.length === 1) return '+7 (';
      var rest = digits.slice(1);
      var result = '+7 (' + rest.slice(0, 3);
      if (rest.length >= 4) result += ') ' + rest.slice(3, 6);
      if (rest.length >= 7) result += '-' + rest.slice(6, 8);
      if (rest.length >= 9) result += '-' + rest.slice(8, 10);
      return result;
    }

    function showContext(text) {
      if (!formContext || !formContextText) return;
      formContextText.textContent = text;
      formContext.hidden = false;
    }

    function showFormAgain() {
      if (!formSuccess || formSuccess.hidden) return;
      formSuccess.hidden = true;
      form.hidden = false;
    }

    /* Переходы из карточек услуг, врачей, шапки и подвала */
    $$('[data-service]').forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        var service = trigger.getAttribute('data-service') || '';
        var doctor = trigger.getAttribute('data-doctor') || '';
        if (serviceSelect && service) {
          var hasOption = Array.prototype.some.call(serviceSelect.options, function (option) {
            return option.value === service;
          });
          if (hasOption) serviceSelect.value = service;
        }
        selectedDoctor = doctor;
        if (doctor) {
          showContext('Запись к врачу: ' + doctor + (service ? ' · ' + service : ''));
        } else if (service) {
          showContext(service === 'Консультация' ? 'Консультация специалиста' : 'Выбранная услуга: ' + service);
        } else if (formContext) {
          formContext.hidden = true;
        }
        setFieldError('service', '');
        showFormAgain();
      });
    });

    if (formContextClear) {
      formContextClear.addEventListener('click', function () {
        formContext.hidden = true;
        selectedDoctor = '';
        if (serviceSelect) serviceSelect.value = '';
      });
    }

    if (serviceSelect) {
      serviceSelect.addEventListener('change', function () {
        if (selectedDoctor && serviceSelect.value) {
          showContext('Запись к врачу: ' + selectedDoctor + ' · ' + serviceSelect.value);
        } else if (serviceSelect.value) {
          selectedDoctor = '';
          showContext(serviceSelect.value === 'Консультация' ? 'Консультация специалиста' : 'Выбранная услуга: ' + serviceSelect.value);
        } else if (formContext) {
          formContext.hidden = true;
        }
      });
    }

    if (phoneInput) {
      phoneInput.addEventListener('focus', function () {
        if (!phoneInput.value.trim()) phoneInput.value = '+7 (';
      });

      phoneInput.addEventListener('input', function () {
        var raw = phoneInput.value;
        var digits = raw.replace(/\D/g, '');
        phoneInput.value = digits ? formatPhone(raw) : '';
        if (formTouched.phone) validatePhone();
      });

      phoneInput.addEventListener('blur', function () {
        formTouched.phone = true;
        if (phoneInput.value.replace(/\D/g, '').length <= 1) {
          phoneInput.value = '';
        }
        validatePhone();
        if (!phoneInput.value) setFieldError('phone', '');
      });
    }

    if (nameInput) {
      nameInput.addEventListener('input', function () {
        if (formTouched.name) validateName();
      });
      nameInput.addEventListener('blur', function () {
        formTouched.name = true;
        validateName();
        if (!nameInput.value.trim()) setFieldError('name', '');
      });
    }

    if (consentInput) {
      consentInput.addEventListener('change', function () {
        formTouched.consent = true;
        validateConsent();
      });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      formTouched = { name: true, phone: true, consent: true };
      var nameError = validateName(true);
      var phoneError = validatePhone(true);
      var consentError = validateConsent(true);

      setFieldError('name', nameError);
      setFieldError('phone', phoneError);
      setConsentError(consentError);

      if (nameError || phoneError || consentError) {
        var firstInvalid = nameError ? nameInput : (phoneError ? phoneInput : consentInput);
        if (firstInvalid) firstInvalid.focus({ preventScroll: false });
        return;
      }

      if (submitBtn) {
        submitBtn.classList.add('is-loading');
        submitBtn.disabled = true;
      }

      /* Демо-режим: здесь можно подключить отправку заявки на сервер */
      window.setTimeout(function () {
        var nameValue = nameInput.value.trim();
        var serviceValue = serviceSelect ? serviceSelect.value : '';
        var phoneValue = phoneInput.value;

        if (successText) {
          successText.textContent = nameValue
            ? 'Спасибо, ' + nameValue + '! Администратор перезвонит вам в ближайшее время и подберёт удобное время приёма.'
            : 'Спасибо! Администратор перезвонит вам в ближайшее время и подберёт удобное время приёма.';
        }

        if (successSummary) {
          var parts = [];
          if (phoneValue) parts.push('Телефон: ' + phoneValue);
          if (serviceValue) parts.push('Услуга: ' + serviceValue);
          if (selectedDoctor) parts.push('Врач: ' + selectedDoctor);
          successSummary.textContent = parts.join(' · ');
        }

        if (submitBtn) {
          submitBtn.classList.remove('is-loading');
          submitBtn.disabled = false;
        }
        form.hidden = true;
        if (formSuccess) {
          formSuccess.hidden = false;
          if (typeof formSuccess.scrollIntoView === 'function') {
            formSuccess.scrollIntoView({
              behavior: reducedMotion.matches ? 'auto' : 'smooth',
              block: 'center'
            });
          }
        }
      }, 950);
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        selectedDoctor = '';
        formTouched = { name: false, phone: false, consent: false };
        formContext.hidden = true;
        setFieldError('name', '');
        setFieldError('phone', '');
        setFieldError('service', '');
        setConsentError('');
        ['name', 'phone'].forEach(function (fieldName) {
          var wrap = $('[data-field="' + fieldName + '"]', form);
          if (wrap) wrap.classList.remove('is-valid');
        });
        if (formSuccess) formSuccess.hidden = true;
        form.hidden = false;
        if (typeof form.scrollIntoView === 'function') {
          form.scrollIntoView({
            behavior: reducedMotion.matches ? 'auto' : 'smooth',
            block: 'center'
          });
        }
        if (nameInput) nameInput.focus({ preventScroll: true });
      });
    }
  }

  /* ------------------------------------------------------------------------
     Модальное окно политики конфиденциальности
     ------------------------------------------------------------------------ */
  var privacyDialog = $('#privacy-dialog');

  if (privacyDialog) {
    $$('[data-open-privacy]').forEach(function (trigger) {
      trigger.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        if (typeof privacyDialog.showModal === 'function') {
          if (!privacyDialog.open) privacyDialog.showModal();
        } else {
          privacyDialog.setAttribute('open', '');
        }
      });
    });

    $$('[data-close-privacy]', privacyDialog).forEach(function (button) {
      button.addEventListener('click', function () {
        if (typeof privacyDialog.close === 'function') {
          privacyDialog.close();
        } else {
          privacyDialog.removeAttribute('open');
        }
      });
    });

    privacyDialog.addEventListener('click', function (event) {
      if (event.target === privacyDialog) {
        if (typeof privacyDialog.close === 'function') {
          privacyDialog.close();
        } else {
          privacyDialog.removeAttribute('open');
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     Карта: масштабирование
     ------------------------------------------------------------------------ */
  var mapCanvas = $('#map-canvas');

  if (mapCanvas) {
    var mapScale = 1;
    var MAP_MIN = 1;
    var MAP_MAX = 1.8;
    var MAP_STEP = 0.2;
    var zoomInBtn = $('#map-zoom-in');
    var zoomOutBtn = $('#map-zoom-out');
    var mapResetBtn = $('#map-reset');

    var applyMapScale = function () {
      mapCanvas.style.setProperty('--map-scale', mapScale.toFixed(2));
      if (zoomInBtn) zoomInBtn.disabled = mapScale >= MAP_MAX - 0.001;
      if (zoomOutBtn) zoomOutBtn.disabled = mapScale <= MAP_MIN + 0.001;
    };

    if (zoomInBtn) {
      zoomInBtn.addEventListener('click', function () {
        mapScale = Math.min(MAP_MAX, +(mapScale + MAP_STEP).toFixed(2));
        applyMapScale();
      });
    }
    if (zoomOutBtn) {
      zoomOutBtn.addEventListener('click', function () {
        mapScale = Math.max(MAP_MIN, +(mapScale - MAP_STEP).toFixed(2));
        applyMapScale();
      });
    }
    if (mapResetBtn) {
      mapResetBtn.addEventListener('click', function () {
        mapScale = 1;
        applyMapScale();
      });
    }
    applyMapScale();
  }

  /* ------------------------------------------------------------------------
     Статус клиники (открыто / закрыто) по московскому времени
     ------------------------------------------------------------------------ */
  var statusPill = $('#clinic-status');

  if (statusPill) {
    var statusText = $('span', statusPill);
    var formatMinutes = function (minutes) {
      var h = Math.floor(minutes / 60);
      var m = minutes % 60;
      return h + ':' + (m < 10 ? '0' + m : m);
    };

    var updateClinicStatus = function () {
      var now = new Date();
      /* Краснодар живёт по московскому времени (UTC+3) */
      var msk = new Date(now.getTime() + now.getTimezoneOffset() * 60000 + 3 * 3600000);
      var day = msk.getDay();
      var minutes = msk.getHours() * 60 + msk.getMinutes();
      var openAt = 8 * 60;
      var closeAt = 20 * 60;

      if (day === 6) closeAt = 15 * 60;
      if (day === 0) closeAt = 14 * 60;

      if (!statusText) return;
      if (minutes >= openAt && minutes < closeAt) {
        statusPill.classList.remove('is-closed');
        statusText.textContent = 'Открыто до ' + formatMinutes(closeAt);
      } else {
        statusPill.classList.add('is-closed');
        statusText.textContent = minutes < openAt
          ? 'Откроемся в ' + formatMinutes(openAt)
          : 'Откроемся завтра в ' + formatMinutes(openAt);
      }
    };

    updateClinicStatus();
    window.setInterval(updateClinicStatus, 60000);
  }

  /* ------------------------------------------------------------------------
     Уведомление о cookie
     ------------------------------------------------------------------------ */
  var cookieBanner = $('#cookie-banner');
  var cookieAccept = $('#cookie-accept');
  var COOKIE_KEY = 'rabbit-clinic-cookie-consent';

  if (cookieBanner && cookieAccept) {
    var cookieAccepted = false;
    try {
      cookieAccepted = window.localStorage.getItem(COOKIE_KEY) === '1';
    } catch (error) {
      cookieAccepted = false;
    }

    if (!cookieAccepted) {
      window.setTimeout(function () {
        cookieBanner.hidden = false;
        document.body.classList.add('has-cookie');
        window.setTimeout(function () {
          cookieBanner.classList.add('is-visible');
        }, 30);
      }, 1500);
    }

    cookieAccept.addEventListener('click', function () {
      try {
        window.localStorage.setItem(COOKIE_KEY, '1');
      } catch (error) {
        /* localStorage может быть недоступен — просто скрываем уведомление */
      }
      cookieBanner.classList.remove('is-visible');
      document.body.classList.remove('has-cookie');
      window.setTimeout(function () {
        cookieBanner.hidden = true;
      }, 500);
    });
  }
})();
