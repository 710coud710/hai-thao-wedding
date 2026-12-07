(() => {
  'use strict';

  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  /* ========================================================================
     0. Intro Splash (Save The Date 20.12.2026)
     ======================================================================== */
  function initIntroSplash() {
    const splash = document.getElementById('introSplash');
    if (!splash) return;

    const dismiss = () => {
      splash.classList.add('is-done');
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dismiss();
      return;
    }

    const timer = setTimeout(dismiss, 1800);
    splash.addEventListener('click', () => {
      clearTimeout(timer);
      dismiss();
    }, { once: true });
  }

  /* ========================================================================
     1. Scroll Reveal (IntersectionObserver)
     ======================================================================== */
  function initScrollReveal() {
    const items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16, rootMargin: '0px 0px -36px 0px' }
    );

    items.forEach((el) => observer.observe(el));
  }

  /* ========================================================================
     2. 3D Coverflow Album + Touch Swipe + Lightbox
     ======================================================================== */
  function initCoverflow() {
    const stage = document.getElementById('coverflowStage');
    const slides = Array.from(stage.querySelectorAll('.coverflow-slide'));
    const dotsContainer = document.getElementById('coverflowDots');
    const prevBtn = document.getElementById('prevSlide');
    const nextBtn = document.getElementById('nextSlide');
    const lightbox = document.getElementById('lightboxModal');
    const lightboxImg = document.getElementById('lightboxImg');

    let activeIndex = 0;
    const total = slides.length;

    // Create pagination dots
    const dots = slides.map((_, idx) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'coverflow-dot';
      dot.setAttribute('aria-label', `Xem ảnh ${idx + 1}`);
      dot.addEventListener('click', () => goTo(idx));
      dotsContainer.appendChild(dot);
      return dot;
    });

    function render() {
      slides.forEach((slide, idx) => {
        let offset = idx - activeIndex;
        // Wrap around for circular feel
        if (offset > total / 2) offset -= total;
        if (offset < -total / 2) offset += total;

        const abs = Math.abs(offset);
        if (abs > 2) {
          slide.style.opacity = '0';
          slide.style.pointerEvents = 'none';
          slide.style.transform = `translate3d(${offset * 110}px, 0, 0) scale(0.7)`;
          slide.style.zIndex = '0';
        } else {
          const translateX = offset * 118;
          const scale = offset === 0 ? 1 : abs === 1 ? 0.84 : 0.7;
          const rotateY = offset === 0 ? 0 : offset > 0 ? -24 : 24;
          const opacity = offset === 0 ? 1 : abs === 1 ? 0.78 : 0.38;

          slide.style.opacity = String(opacity);
          slide.style.pointerEvents = 'auto';
          slide.style.zIndex = String(10 - abs);
          slide.style.transform = `translate3d(${translateX}px, 0, 0) scale(${scale}) rotateY(${rotateY}deg)`;
        }
      });

      dots.forEach((dot, idx) => {
        dot.classList.toggle('active', idx === activeIndex);
      });
    }

    function goTo(index) {
      activeIndex = (index + total) % total;
      render();
    }

    slides.forEach((slide, idx) => {
      slide.addEventListener('click', () => {
        if (idx === activeIndex) {
          const img = slide.querySelector('img');
          lightboxImg.src = img.currentSrc || img.src;
          lightbox.showModal();
        } else {
          goTo(idx);
        }
      });
    });

    prevBtn.addEventListener('click', () => goTo(activeIndex - 1));
    nextBtn.addEventListener('click', () => goTo(activeIndex + 1));

    // Touch swipe support
    let touchStartX = 0;
    stage.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });

    stage.addEventListener('touchend', (e) => {
      const diff = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(diff) > 36) {
        goTo(diff < 0 ? activeIndex + 1 : activeIndex - 1);
      }
    }, { passive: true });

    lightbox.addEventListener('click', () => lightbox.close());
    render();
  }

  /* ========================================================================
     3. Calendar Renderer (Tháng 12 / 2026 - Highlight ngày 19 & 20)
     ======================================================================== */
  function initCalendar() {
    const grid = document.getElementById('calendarGrid');
    const year = 2026;
    const monthIndex = 11; // 0-based: 11 = December
    const weddingDays = [19, 20];

    // Convert JS getDay() (0=Sun..6=Sat) to Mon-first index (0=Mon..6=Sun)
    const firstWeekday = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

    for (let i = 0; i < firstWeekday; i++) {
      const empty = document.createElement('div');
      empty.className = 'cal-day muted';
      grid.appendChild(empty);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const cell = document.createElement('div');
      cell.className = 'cal-day' + (weddingDays.includes(d) ? ' is-wedding' : '');
      cell.innerHTML = `<span>${d}</span>`;
      grid.appendChild(cell);
    }
  }

  /* ========================================================================
     4. Smooth Auto-Scroll Engine (requestAnimationFrame)
     ======================================================================== */
  let isAutoScrolling = false;
  let lastFrameTime = 0;
  const SCROLL_SPEED_PX_PER_SEC = 46;
  const autoScrollBtn = document.getElementById('autoScrollBtn');

  function setAutoScroll(active) {
    if (active && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    isAutoScrolling = active;
    autoScrollBtn?.classList.toggle('is-active', active);
    if (active) {
      lastFrameTime = performance.now();
      requestAnimationFrame(autoScrollStep);
    }
  }

  function autoScrollStep(now) {
    if (!isAutoScrolling) return;
    const dt = (now - lastFrameTime) / 1000;
    lastFrameTime = now;

    // Temporarily override smooth scroll so rAF steps stay crisp
    window.scrollBy({ top: SCROLL_SPEED_PX_PER_SEC * dt, behavior: 'instant' });

    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if (atBottom) {
      setAutoScroll(false);
    } else {
      requestAnimationFrame(autoScrollStep);
    }
  }

  function initAutoScrollControls() {
    let userInteracted = false;

    const markInteracted = () => {
      userInteracted = true;
      if (isAutoScrolling) setAutoScroll(false);
    };

    // Start auto-scroll automatically after 2s if the user hasn't interacted yet
    const idleTimer = setTimeout(() => {
      if (!userInteracted) {
        setAutoScroll(true);
      }
    }, 5000);

    window.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) >= 20) {
        clearTimeout(idleTimer);
        markInteracted();
      }
    }, { passive: true });

    window.addEventListener('touchstart', (e) => {
      if (!e.target.closest('#musicBtn')) {
        clearTimeout(idleTimer);
        markInteracted();
      }
    }, { passive: true });

    window.addEventListener('keydown', () => {
      clearTimeout(idleTimer);
      markInteracted();
    }, { passive: true });
  }

  /* ========================================================================
     5. Background Music Player
     ======================================================================== */
  const musicEl = document.getElementById('bgMusic');
  const musicBtn = document.getElementById('musicBtn');
  const playIcon = document.getElementById('play-icon');
  const pauseIcon = document.getElementById('pause-icon');

  function syncMusicUi(playing) {
    musicBtn?.classList.toggle('is-playing', playing);
    musicBtn?.classList.toggle('is-active', playing);
    if (playIcon) playIcon.style.display = playing ? 'none' : 'block';
    if (pauseIcon) pauseIcon.style.display = playing ? 'block' : 'none';
  }

  function toggleMusic(forcePlay = false) {
    if (!forcePlay && !musicEl.paused) {
      musicEl.pause();
      syncMusicUi(false);
      return;
    }

    musicEl.play()
      .then(() => {
        syncMusicUi(true);
      })
      .catch(() => {
        syncMusicUi(false);
        showToast('Không thể phát nhạc nền, hãy kiểm tra file nhạc');
      });
  }

  function initMusicAndHeroStart() {
    if (!musicEl) return;

    const tryAutoplay = () => {
      musicEl.play()
        .then(() => {
          syncMusicUi(true);
        })
        .catch(() => {
          syncMusicUi(false);
          // Fallback: if browser blocks unmuted autoplay, unlock on first valid gesture
          const events = ['click', 'touchend', 'pointerdown', 'keydown'];
          const unlockOnGesture = (e) => {
            if (e.target.closest('#musicBtn')) return;
            musicEl.play()
              .then(() => {
                syncMusicUi(true);
                events.forEach((evt) => document.removeEventListener(evt, unlockOnGesture));
              })
              .catch(() => { });
          };
          events.forEach((evt) => {
            document.addEventListener(evt, unlockOnGesture, { passive: true });
          });
        });
    };

    tryAutoplay();

    musicBtn?.addEventListener('click', () => toggleMusic(false));

    document.getElementById('startJourneyBtn')?.addEventListener('click', () => {
      toggleMusic(true);
      setAutoScroll(true);
    });
  }

  /* ========================================================================
     6. Modals (RSVP & Gift QR) + Copy STK
     ======================================================================== */
  function initModals() {
    const rsvpModal = document.getElementById('rsvpModal');
    const giftModal = document.getElementById('giftModal');

    document.querySelectorAll('.js-open-rsvp').forEach((btn) => {
      btn.addEventListener('click', () => {
        setAutoScroll(false);
        rsvpModal.showModal();
      });
    });

    const openGiftBtn = document.getElementById('openGiftBtn');
    openGiftBtn.addEventListener('click', () => {
      setAutoScroll(false);
      giftModal.showModal();
    });
    openGiftBtn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        giftModal.showModal();
      }
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.closeModal).close();
      });
    });

    // Close modal when clicking backdrop
    [rsvpModal, giftModal].filter(Boolean).forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.close();
      });
    });

    // RSVP submit
    document.getElementById('rsvpForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('rsvpName').value.trim();
      const status = document.getElementById('rsvpStatus').value;
      rsvpModal?.close();
      e.target.reset();
      showToast(`Cảm ơn ${name}! Đã ghi nhận: ${status}`);
    });

    // Copy bank account number
    document.querySelectorAll('.js-copy-stk').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(btn.dataset.stk);
          showToast(`Đã copy số tài khoản: ${btn.dataset.stk}`);
        } catch {
          showToast(`Số tài khoản: ${btn.dataset.stk}`);
        }
      });
    });
  }

  /* ========================================================================
     7. Guestbook (Sổ lưu bút với localStorage & Gợi ý lời chúc)
     ======================================================================== */
  function initGuestbook() {
    const STORAGE_KEY = 'wedding_wishes_v1';
    const listEl = document.getElementById('wishesList');
    const form = document.getElementById('wishForm');
    if (!listEl || !form) return;
    const nameInput = document.getElementById('wishName');
    const contentInput = document.getElementById('wishContent');
    const suggestBtn = document.getElementById('suggestWishBtn');

    const sampleSuggestions = [
      'Chúc hai bạn trăm năm hạnh phúc, mãi luôn yêu thương và đồng hành cùng nhau trên mọi chặng đường!',
      'Chúc mừng ngày trọng đại của Thế Hải & Thanh Thảo! Chúc gia đình nhỏ luôn tràn ngập tiếng cười.',
      'Happy Wedding! Chúc hai bạn sớm có tin vui và luôn giữ mãi ngọn lửa ấm áp như ngày hôm nay.'
    ];

    const defaultWishes = [
      // { name: 'Anh Tuấn & Chị Lan', text: 'Chúc hai em trăm năm hạnh phúc, bên nhau trọn đời!' },
      // { name: 'Nhóm bạn Đại học', text: 'Quá đẹp đôi! Hẹn gặp hai bạn tại White Palace ngày 20/12 nhé!' }
    ];

    function loadWishes() {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        return Array.isArray(saved) && saved.length ? saved : defaultWishes;
      } catch {
        return defaultWishes;
      }
    }

    function renderWishes(wishes) {
      listEl.innerHTML = '';
      wishes.forEach((w) => {
        const card = document.createElement('div');
        card.className = 'wish-item';
        const author = document.createElement('p');
        author.className = 'wish-author';
        author.textContent = w.name;
        const text = document.createElement('p');
        text.className = 'wish-text';
        text.textContent = w.text;
        card.append(author, text);
        listEl.appendChild(card);
      });
    }

    let wishes = loadWishes();
    renderWishes(wishes);

    let suggestIdx = 0;
    suggestBtn.addEventListener('click', () => {
      contentInput.value = sampleSuggestions[suggestIdx % sampleSuggestions.length];
      suggestIdx++;
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = nameInput.value.trim();
      const text = contentInput.value.trim();
      if (!name || !text) return;

      wishes = [{ name, text }, ...wishes];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(wishes));
      } catch {
        // Ignore storage quota errors
      }
      renderWishes(wishes);
      form.reset();
      showToast('Đã gửi lời chúc thành công!');
    });
  }

  /* ========================================================================
     Boot
     ======================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    initIntroSplash();
    initScrollReveal();
    initCoverflow();
    initCalendar();
    initAutoScrollControls();
    initMusicAndHeroStart();
    initModals();
    initGuestbook();
  });
})();
