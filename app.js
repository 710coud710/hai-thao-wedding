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

    const lightbox = initLightbox(
      slides.map((s) => s.querySelector('img')),
      (idx) => goTo(idx) // đồng bộ album theo ảnh đang xem khi đóng lightbox
    );

    slides.forEach((slide, idx) => {
      slide.addEventListener('click', () => {
        if (idx === activeIndex) {
          lightbox.open(idx);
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

    render();
  }

  /* ------------------------------------------------------------------------
     Lightbox: vuốt ngang chuyển ảnh, vuốt xuống / chạm nền / Esc để đóng
     ------------------------------------------------------------------------ */
  function initLightbox(images, onClose) {
    const dialog = document.getElementById('lightboxModal');
    const stage = document.getElementById('lightboxStage');
    const track = document.getElementById('lightboxTrack');
    const counter = document.getElementById('lightboxCounter');
    const total = images.length;
    const CLOSE_MS = 320;

    let index = 0;
    let closing = false;

    // Dựng sẵn các slide
    const lbImgs = images.map((src) => {
      const slide = document.createElement('div');
      slide.className = 'lb-slide';
      const img = document.createElement('img');
      img.alt = src.alt || '';
      img.draggable = false;
      img.decoding = 'async';
      slide.appendChild(img);
      track.appendChild(slide);
      return img;
    });

    function ensureLoaded(i) {
      const img = lbImgs[i];
      if (img && !img.src) img.src = images[i].currentSrc || images[i].src;
    }

    function setTrack(dx = 0, animate = true) {
      track.style.transition = animate ? '' : 'none';
      track.style.transform = `translate3d(calc(${-index * 100}% + ${dx}px), 0, 0)`;
    }

    function update(animate = true) {
      setTrack(0, animate);
      counter.textContent = `${index + 1} / ${total}`;
      dialog.classList.toggle('is-first', index === 0);
      dialog.classList.toggle('is-last', index === total - 1);
      [index - 1, index, index + 1].forEach(ensureLoaded);
    }

    function go(i) {
      index = Math.max(0, Math.min(total - 1, i));
      update(true);
    }

    function open(i) {
      index = i;
      closing = false;
      update(false);
      stage.style.transform = '';
      dialog.style.removeProperty('--lb-bg');
      document.documentElement.classList.add('lb-lock');
      dialog.showModal();
      void dialog.offsetWidth; // ép trình duyệt áp trạng thái ban đầu để hiệu ứng mở chạy
      dialog.classList.add('is-open');
    }

    function close(fromSwipe = false) {
      if (closing || !dialog.open) return;
      closing = true;
      dialog.classList.remove('is-open');
      stage.style.transition = '';
      // Vuốt xuống: ảnh tiếp tục trôi xuống; còn lại: thu nhỏ nhẹ về vị trí cũ
      stage.style.transform = fromSwipe
        ? `translate3d(0, ${Math.round(window.innerHeight * 0.5)}px, 0) scale(0.8)`
        : '';
      setTimeout(() => {
        dialog.close();
        document.documentElement.classList.remove('lb-lock');
        closing = false;
        onClose?.(index);
      }, CLOSE_MS);
    }

    document.getElementById('lightboxClose').addEventListener('click', () => close());
    document.getElementById('lightboxPrev').addEventListener('click', () => go(index - 1));
    document.getElementById('lightboxNext').addEventListener('click', () => go(index + 1));

    // Esc → đóng có hiệu ứng thay vì đóng ngay
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      close();
    });

    dialog.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') go(index - 1);
      else if (e.key === 'ArrowRight') go(index + 1);
    });

    // Kéo / vuốt bằng pointer events (chạy cả cảm ứng lẫn chuột)
    let drag = null;

    stage.addEventListener('pointerdown', (e) => {
      if (closing || (e.pointerType === 'mouse' && e.button !== 0)) return;
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        t: performance.now(),
        dx: 0,
        dy: 0,
        axis: null,
        target: e.target
      };
      stage.setPointerCapture(e.pointerId);
    });

    stage.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag.dx = e.clientX - drag.x;
      drag.dy = e.clientY - drag.y;

      if (!drag.axis) {
        if (Math.abs(drag.dx) < 8 && Math.abs(drag.dy) < 8) return;
        drag.axis = Math.abs(drag.dx) > Math.abs(drag.dy) ? 'x' : 'y';
      }

      if (drag.axis === 'x') {
        // Lực cản ở ảnh đầu / cuối
        const atEdge = (index === 0 && drag.dx > 0) || (index === total - 1 && drag.dx < 0);
        setTrack(atEdge ? drag.dx * 0.3 : drag.dx, false);
      } else {
        const dy = Math.max(0, drag.dy);
        const progress = Math.min(dy / 300, 1);
        stage.style.transition = 'none';
        stage.style.transform = `translate3d(0, ${dy}px, 0) scale(${1 - progress * 0.15})`;
        dialog.style.setProperty('--lb-bg', String(0.92 * (1 - progress)));
      }
    });

    function endDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const { dx, dy, axis, target } = drag;
      const dt = Math.max(1, performance.now() - drag.t);
      drag = null;

      if (!axis) {
        // Chạm nhẹ vào vùng nền (không phải ảnh) → đóng
        if (e.type === 'pointerup' && target.tagName !== 'IMG') close();
        return;
      }

      if (axis === 'x') {
        const width = stage.clientWidth;
        const fast = Math.abs(dx) / dt > 0.45;
        if (Math.abs(dx) > width * 0.18 || (fast && Math.abs(dx) > 30)) {
          go(index + (dx < 0 ? 1 : -1));
        } else {
          update(true);
        }
      } else {
        const fast = dy / dt > 0.5;
        if (dy > 110 || (fast && dy > 40)) {
          close(true);
        } else {
          stage.style.transition = '';
          stage.style.transform = '';
          dialog.style.removeProperty('--lb-bg');
        }
      }
    }

    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    return { open, close };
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
     7. Guestbook (Sổ lưu bút lưu vào Google Sheet qua Apps Script & Gợi ý lời chúc)
     ======================================================================== */
  // Dán Web app URL sau khi deploy apps-script/Code.gs
  const WISHES_API_URL = 'https://script.google.com/macros/s/AKfycbwTRf_05hi9bJ2DKOHZiWIODF_tuOeM9ZoAbO6NzndGevNPOrOhZmI8KL3l0n2AqS1f/exec';



  function initGuestbook() {
    const listEl = document.getElementById('wishesList');
    const form = document.getElementById('wishForm');
    if (!listEl || !form) return;
    const nameInput = document.getElementById('wishName');
    const contentInput = document.getElementById('wishContent');
    const suggestBtn = document.getElementById('suggestWishBtn');

    const sampleSuggestions = [
      'Chúc hai bạn trăm năm hạnh phúc, mãi luôn yêu thương và đồng hành cùng nhau trên mọi chặng đường!',
      'Chúc mừng ngày trọng đại của Thế Hải & Thanh Thảo! Chúc gia đình nhỏ luôn tràn ngập tiếng cười.',
      'Happy Wedding! Chúc hai bạn sớm có tin vui và luôn giữ mãi ngọn lửa ấm áp như ngày hôm nay.',
      'Chúc Hải & Thảo bách niên giai lão, sắt son một lòng, cùng nhau xây dựng tổ ấm thật viên mãn.',
      'Chúc cô dâu chú rể mãi hạnh phúc như ngày hôm nay, cùng nắm tay nhau đi qua mọi thăng trầm của cuộc sống.',
      'Chúc mừng hạnh phúc! Mong hai bạn luôn thấu hiểu, sẻ chia và yêu thương nhau nhiều hơn mỗi ngày.',
      'Chúc hai bạn có một đám cưới thật đẹp, một cuộc hôn nhân thật bền và một gia đình thật ấm êm.',
      'Từ nay đã có đôi có cặp rồi nhé! Chúc vợ chồng son sớm đón thiên thần nhỏ thật xinh xắn.',
      'Chúc mừng hai bạn đã tìm thấy một nửa của mình. Chúc cho tình yêu ấy mãi ngọt ngào và vững bền theo năm tháng.',
      'Chúc gia đình nhỏ luôn đầy ắp tiếng cười, sức khỏe dồi dào, công việc thuận lợi và tài lộc đủ đầy.',
      'Chúc Thế Hải & Thanh Thảo hạnh phúc trọn đời, mãi là chỗ dựa vững chắc cho nhau trong mọi hoàn cảnh.',
      'Congratulations on your wedding! Wishing you a lifetime of love, laughter and happiness together.',
      'Chúc mừng hai em nên duyên vợ chồng. Chúc hai em thuận vợ thuận chồng, tát biển Đông cũng cạn!'
    ];

    const submitBtn = form.querySelector('button[type="submit"]');
    const apiReady = !WISHES_API_URL.includes('PASTE_DEPLOYMENT_ID_HERE');

    async function loadWishes() {
      if (!apiReady) return;
      try {
        const res = await fetch(WISHES_API_URL);
        const data = await res.json();
        if (data.ok && Array.isArray(data.wishes)) {
          wishes = data.wishes;
          renderWishes(wishes);
        }
      } catch (err) {
        console.warn('Không tải được lời chúc:', err);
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

    let wishes = [];
    loadWishes();

    // Random kiểu "xáo bài": hiện hết các mẫu rồi mới lặp lại, không trùng 2 lần liền nhau
    let suggestBag = [];
    let lastSuggestion = null;
    suggestBtn.addEventListener('click', () => {
      if (!suggestBag.length) {
        suggestBag = sampleSuggestions.slice();
        for (let i = suggestBag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [suggestBag[i], suggestBag[j]] = [suggestBag[j], suggestBag[i]];
        }
        if (suggestBag.length > 1 && suggestBag[suggestBag.length - 1] === lastSuggestion) {
          suggestBag.unshift(suggestBag.pop());
        }
      }
      lastSuggestion = suggestBag.pop();
      contentInput.value = lastSuggestion;
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = nameInput.value.trim();
      const text = contentInput.value.trim();
      if (!name || !text) return;

      if (!apiReady) {
        showToast('Chưa cấu hình Google Sheet (WISHES_API_URL).');
        return;
      }

      submitBtn.disabled = true;
      const oldLabel = submitBtn.textContent;
      submitBtn.textContent = 'Đang gửi...';
      try {
        // text/plain để tránh CORS preflight (Apps Script không hỗ trợ OPTIONS)
        const res = await fetch(WISHES_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ name, text })
        });
        const data = await res.json();
        if (!data.ok) throw new Error(data.error || 'Gửi thất bại');

        wishes = [{ name, text }, ...wishes];
        renderWishes(wishes);
        form.reset();
        showToast('Đã gửi lời chúc thành công!');
      } catch (err) {
        console.error(err);
        showToast('Gửi lời chúc thất bại, vui lòng thử lại!');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = oldLabel;
      }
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
