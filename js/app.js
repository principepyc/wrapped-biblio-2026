(function () {
  'use strict';

  const DATA = window.WRAPPED_DATA;
  if (!DATA) {
    console.error('[Wrapped] window.WRAPPED_DATA no está disponible.');
    return;
  }

  const TOTAL_SLIDES = 8;
  const AUTO_DURATION_MS = 7200;
  const AUTO_SLIDES = new Set([1, 2, 3, 4]);
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const SLIDE_THEMES = [
    { bg: 'linear-gradient(var(--grad-angle), #0c1f14 0%, #09090f 55%, #160c24 100%)', b1: '#1ed760', b2: '#9b5de5', ambient: 'radial-gradient(circle at 20% 20%, rgba(30,215,96,0.24), #08080e 65%)' },
    { bg: 'linear-gradient(var(--grad-angle), #251042 0%, #12091f 55%, #38112b 100%)', b1: '#9b5de5', b2: '#ff4d6d', ambient: 'radial-gradient(circle at 80% 20%, rgba(155,93,229,0.28), #08080e 65%)' },
    { bg: 'linear-gradient(var(--grad-angle), #062129 0%, #09111a 55%, #0a291c 100%)', b1: '#00f5d4', b2: '#1ed760', ambient: 'radial-gradient(circle at 30% 80%, rgba(0,245,212,0.24), #08080e 65%)' },
    { bg: 'linear-gradient(var(--grad-angle), #2b0b1d 0%, #120912 55%, #2b160d 100%)', b1: '#ff4d6d', b2: '#ffbe0b', ambient: 'radial-gradient(circle at 75% 70%, rgba(255,77,109,0.24), #08080e 65%)' },
    { bg: 'linear-gradient(var(--grad-angle), #0f2136 0%, #120d26 55%, #0b2419 100%)', b1: '#00bbf9', b2: '#d9ff70', ambient: 'radial-gradient(circle at 50% 25%, rgba(0,187,249,0.24), #08080e 65%)' },
    { bg: 'linear-gradient(var(--grad-angle), #0b0b12 0%, #141421 55%, #0b1a12 100%)', b1: '#1ed760', b2: '#3a86ff', ambient: 'radial-gradient(circle at 50% 50%, rgba(30,215,96,0.2), #08080e 65%)' },
    { bg: 'linear-gradient(var(--grad-angle), #0c2b18 0%, #0b1210 50%, #241e09 100%)', b1: '#1ed760', b2: '#ffe66d', ambient: 'radial-gradient(circle at 50% 35%, rgba(30,215,96,0.34), #08080e 68%)' },
    { bg: 'linear-gradient(var(--grad-angle), #10131f 0%, #0a0a10 55%, #0e2418 100%)', b1: '#1ed760', b2: '#9b5de5', ambient: 'radial-gradient(circle at 25% 75%, rgba(30,215,96,0.22), #08080e 65%)' }
  ];

  // App state
  let currentSlide = 0;
  let selectedStudent = null;
  let autoPlayEnabled = true;
  let isHoldPaused = false;
  let progressValue = 0;
  let progressTimer = null;
  let percentAnimFrame = null;
  let rollerInterval = null;
  let isCountingDown = false;
  let cancelCountdownFn = null;
  let audioUnlocked = false;
  let tunerValue = 18;
  let tunerTouched = false;
  let tunerAutoTimer = null;
  let tunerAnimFrame = null;
  let creditsAnimFrame = null;
  let creditsRunning = false;
  let logoTapCount = 0;
  let logoTapTimer = null;
  let legendaryUnlocked = false;
  let visualizerFrame = null;

  // Pointer / Swipe / Hold state
  let ptrStartX = 0;
  let ptrStartY = 0;
  let ptrStartTime = 0;
  let holdTimer = null;
  let pointerTracking = false;

  // DOM references
  const storyShell = document.getElementById('storyShell');
  const slidesContainer = document.getElementById('slidesContainer');
  const slides = Array.from(document.querySelectorAll('.slide'));
  const progressBarContainer = document.getElementById('progressBarContainer');
  const bgLayer = document.getElementById('bgLayer');
  const blob1 = document.getElementById('blob1');
  const blob2 = document.getElementById('blob2');
  const revealFlash = document.getElementById('revealFlash');
  const holdIndicator = document.getElementById('holdIndicator');
  const headerSub = document.getElementById('headerSub');
  const slideCounter = document.getElementById('slideCounter');
  const toastEl = document.getElementById('toast');

  // Header controls
  const brandLogoBtn = document.getElementById('brandLogoBtn');
  const projectorBtn = document.getElementById('projectorBtn');
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const autoPlayBtn = document.getElementById('autoPlayBtn');
  const autoPlayIcon = document.getElementById('autoPlayIcon');
  const soundBtn = document.getElementById('soundBtn');
  const soundIcon = document.getElementById('soundIcon');
  const volumeToggleBtn = document.getElementById('volumeToggleBtn');
  const volumePopover = document.getElementById('volumePopover');
  const volumeSlider = document.getElementById('volumeSlider');
  const volumePct = document.getElementById('volumePct');
  const nowPlayingPill = document.getElementById('nowPlayingPill');
  const nowPlayingText = document.getElementById('nowPlayingText');

  // Navigation buttons
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const desktopPrev = document.getElementById('desktopPrev');
  const desktopNext = document.getElementById('desktopNext');
  const startBtn = document.getElementById('startBtn');
  const startBtnText = document.getElementById('startBtnText');
  const replayBtn = document.getElementById('replayBtn');

  // Slide 1
  const introTitle = document.getElementById('introTitle');
  const rosterSearchInput = document.getElementById('rosterSearchInput');
  const rosterList = document.getElementById('rosterList');
  const selectedStudentPill = document.getElementById('selectedStudentPill');
  const selectedStudentLabel = document.getElementById('selectedStudentLabel');
  const selectedInitials = document.getElementById('selectedInitials');
  const clearStudentBtn = document.getElementById('clearStudentBtn');
  const colophonBtn = document.getElementById('colophonBtn');

  // Slide 2
  const slide2Headline = document.getElementById('slide2Headline');
  const slide2Copy = document.getElementById('slide2Copy');
  const counterPercent = document.getElementById('counterPercent');
  const vocabMarqueeTrack = document.getElementById('vocabMarqueeTrack');
  const vocabQuoteBox = document.getElementById('vocabQuoteBox');

  // Slide 3
  const slide3Headline = document.getElementById('slide3Headline');
  const tunerStage = document.getElementById('tunerStage');
  const eqBars = Array.from(document.querySelectorAll('#eqBarsWrap .eq-bar'));
  const channelTunerSlider = document.getElementById('channelTunerSlider');
  const tunerFreqLabel = document.getElementById('tunerFreqLabel');
  const autoTuneBtn = document.getElementById('autoTuneBtn');
  const noisePctText = document.getElementById('noisePctText');
  const signalPctText = document.getElementById('signalPctText');
  const metricNoiseBox = document.getElementById('metricNoiseBox');
  const metricSignalBox = document.getElementById('metricSignalBox');
  const slide3Footnote = document.getElementById('slide3Footnote');

  // Slide 4
  const top5List = document.getElementById('top5List');

  // Slide 5
  const slide5Headline = document.getElementById('slide5Headline');
  const holoCard = document.getElementById('holoCard');
  const auraOrb = document.getElementById('auraOrb');
  const archetypeCdu = document.getElementById('archetypeCdu');
  const archetypeEmoji = document.getElementById('archetypeEmoji');
  const archetypeName = document.getElementById('archetypeName');
  const archetypeTagline = document.getElementById('archetypeTagline');
  const archetypeDesc = document.getElementById('archetypeDesc');

  // Slide 6 & 7
  const slide6Badge = document.getElementById('slide6Badge');
  const slide6Headline = document.getElementById('slide6Headline');
  const slide6Sub = document.getElementById('slide6Sub');
  const revealTriggerWrap = document.getElementById('revealTriggerWrap');
  const revealGradeBtn = document.getElementById('revealGradeBtn');
  const revealBtnLabel = document.getElementById('revealBtnLabel');
  const countdownBox = document.getElementById('countdownBox');
  const countdownDisplay = document.getElementById('countdownDisplay');
  const countdownCaption = document.getElementById('countdownCaption');
  const slide7Label = document.getElementById('slide7Label');
  const bigTen = document.getElementById('bigTen');
  const slide7Headline = document.getElementById('slide7Headline');
  const slide7Copy = document.getElementById('slide7Copy');
  const goToCardBtn = document.getElementById('goToCardBtn');
  const openHonorRollBtn = document.getElementById('openHonorRollBtn');
  const confettiAgainBtn = document.getElementById('confettiAgainBtn');

  // Dialogs
  const honorModal = document.getElementById('honorModal');
  const closeHonorModalBtn = document.getElementById('closeHonorModalBtn');
  const honorRollList = document.getElementById('honorRollList');
  const creditsModeBtn = document.getElementById('creditsModeBtn');
  const colophonModal = document.getElementById('colophonModal');
  const closeColophonBtn = document.getElementById('closeColophonBtn');

  // =========================================================================
  // HELPERS: AUDIO BRIDGE, TOAST, CONFETTI
  // =========================================================================
  function safeAudio(method) {
    const engine = window.AudioEngine;
    if (!engine || typeof engine[method] !== 'function') return undefined;
    const args = Array.prototype.slice.call(arguments, 1);
    try {
      return engine[method].apply(engine, args);
    } catch (e) {
      return undefined;
    }
  }

  function unlockAudioSync() {
    if (!window.AudioEngine) return;
    const ok = safeAudio('unlock');
    if (ok && !audioUnlocked) {
      audioUnlocked = true;
      safeAudio('setSlide', currentSlide);
      if (currentSlide === 2) {
        safeAudio('setChannelClarity', tunerValue / 100);
      }
      updateNowPlayingUI();
    }
  }

  function updateNowPlayingUI() {
    const info = safeAudio('getTrackInfo', currentSlide) || { title: 'Banda Sonora 2026', genre: 'Original', bpm: 100 };
    const muted = Boolean(safeAudio('isMuted'));
    if (!audioUnlocked) {
      nowPlayingText.textContent = 'Tocá para activar música · ' + info.title;
      nowPlayingPill.classList.remove('is-playing');
    } else if (muted) {
      nowPlayingText.textContent = 'Silenciado · ' + info.title;
      nowPlayingPill.classList.remove('is-playing');
    } else {
      nowPlayingText.textContent = 'Sonando: ' + info.title + ' · ' + info.bpm + ' BPM';
      nowPlayingPill.classList.add('is-playing');
    }
  }

  function updateSoundIcon() {
    const muted = Boolean(safeAudio('isMuted'));
    soundBtn.setAttribute('aria-pressed', String(!muted));
    soundIcon.innerHTML = muted
      ? '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>'
      : '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>';
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
      toastEl.classList.remove('show');
    }, 2600);
  }

  function getInitials(fullName) {
    const parts = (fullName || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'CB';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function fireGrandConfetti(goldenOnly) {
    if (prefersReducedMotion.matches || typeof window.confetti !== 'function') return;
    const palette = goldenOnly
      ? ['#ffd166', '#ffe8a3', '#f4a261', '#ffffff']
      : ['#1ed760', '#ffe66d', '#00f5d4', '#ff4d6d', '#ffffff'];

    let bookShape = null;
    try {
      if (typeof window.confetti.shapeFromText === 'function') {
        bookShape = window.confetti.shapeFromText({ text: '📚', scalar: 2 });
      }
    } catch (e) {}

    window.confetti({
      particleCount: 95,
      spread: 78,
      origin: { y: 0.56 },
      colors: palette
    });

    if (bookShape) {
      window.confetti({
        particleCount: 16,
        spread: 90,
        scalar: 1.8,
        shapes: [bookShape],
        origin: { y: 0.52 }
      });
    }

    setTimeout(function () {
      if (typeof window.confetti !== 'function') return;
      window.confetti({ particleCount: 50, angle: 60, spread: 55, origin: { x: 0.08, y: 0.65 }, colors: palette });
      window.confetti({ particleCount: 50, angle: 120, spread: 55, origin: { x: 0.92, y: 0.65 }, colors: palette });
    }, 260);
  }

  function fireMiniApplause() {
    if (prefersReducedMotion.matches || typeof window.confetti !== 'function') return;
    window.confetti({
      particleCount: 32,
      spread: 58,
      startVelocity: 26,
      origin: { y: 0.68 },
      colors: ['#1ed760', '#ffe66d', '#00f5d4', '#ffffff']
    });
  }

  // =========================================================================
  // PROGRESS TABS (ACCESSIBLE role="tab")
  // =========================================================================
  const progressFills = [];
  const progressTabs = [];
  for (let i = 0; i < TOTAL_SLIDES; i++) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.id = 'tab-' + i;
    tab.className = 'progress-track';
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    tab.setAttribute('aria-controls', 'slide-' + i);
    tab.setAttribute('aria-label', 'Ir a placa ' + (i + 1) + ' de ' + TOTAL_SLIDES);

    const fill = document.createElement('div');
    fill.className = 'progress-fill';
    tab.appendChild(fill);

    tab.addEventListener('click', function () {
      unlockAudioSync();
      safeAudio('playSfx', 'click');
      goToSlide(i);
    });

    progressBarContainer.appendChild(tab);
    progressTabs.push(tab);
    progressFills.push(fill);
  }

  function updateProgressBars() {
    for (let i = 0; i < TOTAL_SLIDES; i++) {
      if (i < currentSlide) {
        progressFills[i].style.width = '100%';
      } else if (i > currentSlide) {
        progressFills[i].style.width = '0%';
      } else {
        progressFills[i].style.width = AUTO_SLIDES.has(currentSlide) ? progressValue + '%' : '100%';
      }
    }
  }

  function stopProgressInterval() {
    if (progressTimer) {
      clearInterval(progressTimer);
      progressTimer = null;
    }
  }

  // Starts or resumes autoplay WITHOUT resetting progressValue to 0
  function syncAutoAdvanceTimer() {
    stopProgressInterval();
    updateProgressBars();

    if (!autoPlayEnabled || isHoldPaused || !AUTO_SLIDES.has(currentSlide)) {
      return;
    }

    const stepMs = 80;
    const stepPct = (stepMs / AUTO_DURATION_MS) * 100;

    progressTimer = setInterval(function () {
      if (!autoPlayEnabled || isHoldPaused) return;
      progressValue += stepPct;
      if (progressValue >= 100) {
        progressValue = 100;
        updateProgressBars();
        stopProgressInterval();
        if (currentSlide < TOTAL_SLIDES - 1) {
          goToSlide(currentSlide + 1);
        }
      } else {
        updateProgressBars();
      }
    }, stepMs);
  }

  // =========================================================================
  // RENDER STATIC + DYNAMIC CONTENT (ROSTER, VOCAB, TOP 5, ARCHETYPE)
  // =========================================================================
  function renderRosterList(query) {
    const raw = (query || '').trim();
    if (raw === '020') {
      unlockLegendaryMode();
    }

    const q = DATA.normalizeStr(raw);
    const filtered = DATA.students.filter(function (st) {
      if (!q) return true;
      return DATA.normalizeStr(st.full).includes(q) || DATA.normalizeStr(st.label).includes(q);
    });

    rosterList.textContent = '';
    if (filtered.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'micro-hint';
      empty.style.padding = '10px 4px';
      empty.textContent = raw === '020'
        ? '📚 ¡Código CDU 020 desbloqueado! Modo Bibliotecarix Legendarix.'
        : 'No encontramos ese nombre en la comisión.';
      rosterList.appendChild(empty);
      return;
    }

    filtered.forEach(function (st) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = selectedStudent && selectedStudent.id === st.id;
      btn.className = 'roster-item' + (isSelected ? ' is-selected' : '');
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');

      const nameSpan = document.createElement('span');
      nameSpan.textContent = st.label;
      nameSpan.style.overflow = 'hidden';
      nameSpan.style.textOverflow = 'ellipsis';
      nameSpan.style.whiteSpace = 'nowrap';
      btn.appendChild(nameSpan);

      if (isSelected) {
        const badge = document.createElement('span');
        badge.textContent = 'ELEGIDO';
        badge.style.fontFamily = 'var(--font-mono)';
        badge.style.fontSize = '10px';
        btn.appendChild(badge);
      }

      btn.addEventListener('click', function () {
        unlockAudioSync();
        safeAudio('playSfx', 'select');
        selectStudent(st, false);
      });
      rosterList.appendChild(btn);
    });
  }

  function renderVocabularyMarquee() {
    vocabMarqueeTrack.textContent = '';
    const items = DATA.vocabulary || [];
    // Duplicate list for seamless infinite marquee
    const doubled = items.concat(items);
    doubled.forEach(function (item, idx) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vocab-chip';
      btn.textContent = item.term;
      if (idx >= items.length) {
        btn.setAttribute('tabindex', '-1');
        btn.setAttribute('aria-hidden', 'true');
      }
      btn.addEventListener('click', function () {
        unlockAudioSync();
        safeAudio('playSfx', 'click');
        vocabMarqueeTrack.querySelectorAll('.vocab-chip.is-active').forEach(function (c) {
          c.classList.remove('is-active');
        });
        btn.classList.add('is-active');
        vocabQuoteBox.textContent = '“' + item.term + '”: ' + item.quote;
      });
      vocabMarqueeTrack.appendChild(btn);
    });
  }

  function renderTop5() {
    top5List.textContent = '';
    const rankColors = ['#ff4d6d', '#ff8fab', '#ffb3c6', '#ffe66d', '#1ed760'];
    (DATA.top5 || []).forEach(function (item, idx) {
      const li = document.createElement('li');
      li.className = 'reveal d-' + (idx + 2) + ' top5-item';

      const rank = document.createElement('span');
      rank.className = 'top5-rank';
      rank.style.color = rankColors[idx % rankColors.length];
      rank.textContent = String(idx + 1);

      const textWrap = document.createElement('div');
      textWrap.style.minWidth = '0';

      const title = document.createElement('p');
      title.className = 'top5-title';
      title.textContent = item.title;

      const sub = document.createElement('p');
      sub.className = 'top5-sub';
      sub.textContent = item.subtitle || item.sub || '';

      textWrap.appendChild(title);
      textWrap.appendChild(sub);
      li.appendChild(rank);
      li.appendChild(textWrap);
      top5List.appendChild(li);
    });
  }

  function updateArchetypeCard() {
    const arch = DATA.getArchetypeForStudent(selectedStudent);
    if (!arch) return;
    archetypeCdu.textContent = arch.cdu;
    archetypeEmoji.textContent = arch.emoji || '✨';
    archetypeName.textContent = arch.name;
    archetypeTagline.textContent = arch.tagline;
    archetypeDesc.textContent = arch.description;
    if (arch.gradient) {
      auraOrb.style.background = arch.gradient;
    }
    if (arch.accent) {
      archetypeCdu.style.color = arch.accent;
      archetypeTagline.style.color = arch.accent;
    }
  }

  function selectStudentById(id, fromCardStudio) {
    const st = id ? DATA.getStudentById(Number(id)) : null;
    selectStudent(st, fromCardStudio);
  }

  function selectStudent(st, fromCardStudio) {
    selectedStudent = st || null;

    if (selectedStudent) {
      selectedStudentPill.hidden = false;
      clearStudentBtn.hidden = false;
      selectedStudentLabel.textContent = selectedStudent.full;
      selectedInitials.textContent = getInitials(selectedStudent.full);
      rosterSearchInput.value = '';
      rosterList.hidden = true;
      showToast('Wrapped personalizado para ' + selectedStudent.first);
    } else {
      selectedStudentPill.hidden = true;
      clearStudentBtn.hidden = true;
      rosterList.hidden = false;
    }

    applyPersonalization();
    renderRosterList(rosterSearchInput.value);

    if (!fromCardStudio && window.CardStudio && typeof window.CardStudio.syncStudent === 'function') {
      window.CardStudio.syncStudent(selectedStudent);
    }
  }

  function applyPersonalization() {
    if (selectedStudent) {
      const fn = selectedStudent.first;
      headerSub.textContent = selectedStudent.full + ' · 2° U';
      introTitle.textContent = '';
      introTitle.appendChild(document.createTextNode('Hola, '));
      const spanName = document.createElement('span');
      spanName.className = 'accent-text';
      spanName.textContent = fn;
      introTitle.appendChild(spanName);
      introTitle.appendChild(document.createElement('br'));
      introTitle.appendChild(document.createTextNode('Tu año en'));
      introTitle.appendChild(document.createElement('br'));
      introTitle.appendChild(document.createTextNode('Comunicación'));

      startBtnText.textContent = 'Ver mi Wrapped, ' + fn;
      slide2Headline.textContent = fn + ', no esquivaste ni un solo desafío.';
      slide2Copy.textContent = 'Tu aporte en cada consigna y debate ayudó a construir una comisión de 2° año brillante.';
      slide3Headline.textContent = fn + ', sintonizá tu canal 2026';
      slide5Headline.textContent = fn + ', tu arquetipo bibliotecario es...';
      slide6Badge.textContent = 'ACTA 20/2026 · ' + selectedStudent.full.toUpperCase();
      slide6Headline.textContent = fn + ', queda un último dato por desbloquear';
      slide6Sub.textContent = 'Evaluamos tu recorrido completo, tus entregas y cada desafío que superaste en Comunicación en Bibliotecas.';
      slide7Label.textContent = 'Tu calificación final · ' + selectedStudent.full;
      slide7Headline.textContent = '¡Felicitaciones, ' + fn + '!';

      slide7Copy.textContent = '';
      slide7Copy.appendChild(document.createTextNode('Superaste todos los desafíos con excelencia. Y hay una sorpresa más: '));
      const strong1 = document.createElement('strong');
      strong1.className = 'accent-text';
      strong1.textContent = 'los 36 estudiantes de la comisión';
      slide7Copy.appendChild(strong1);
      slide7Copy.appendChild(document.createTextNode(' cerraron con '));
      const strong2 = document.createElement('strong');
      strong2.className = 'accent-text';
      strong2.textContent = '10';
      slide7Copy.appendChild(strong2);
      slide7Copy.appendChild(document.createTextNode('.'));
    } else {
      headerSub.textContent = 'Comunicación en Bibliotecas · 2° U';
      introTitle.textContent = '';
      introTitle.appendChild(document.createTextNode('Tu año en'));
      introTitle.appendChild(document.createElement('br'));
      const spanCom = document.createElement('span');
      spanCom.className = 'accent-text';
      spanCom.textContent = 'Comunicación';
      introTitle.appendChild(spanCom);
      introTitle.appendChild(document.createElement('br'));
      introTitle.appendChild(document.createTextNode('en Bibliotecas'));

      startBtnText.textContent = 'Comenzar mi Wrapped 2026';
      slide2Headline.textContent = 'No esquivaron ni un solo desafío.';
      slide2Copy.textContent = 'Cada consigna, debate y producción volvió más sólida a toda la comisión.';
      slide3Headline.textContent = 'Sintonizá el canal de la comisión';
      slide5Headline.textContent = 'Su arquetipo bibliotecario es...';
      slide6Badge.textContent = 'ACTA 20/2026 · 3 DE DICIEMBRE';
      slide6Headline.textContent = 'Queda un último dato por desbloquear';
      slide6Sub.textContent = 'Evaluamos el recorrido completo, el compromiso de grupo y cada desafío superado.';
      slide7Label.textContent = 'Nota final de toda la comisión';
      slide7Headline.textContent = '¡Felicitaciones, 2° año!';

      slide7Copy.textContent = '';
      slide7Copy.appendChild(document.createTextNode('Trabajaron de manera brillante, se acompañaron y superaron todos los desafíos del año. ¡Los '));
      const s1 = document.createElement('strong');
      s1.className = 'accent-text';
      s1.textContent = '36 estudiantes';
      slide7Copy.appendChild(s1);
      slide7Copy.appendChild(document.createTextNode(' cerraron con '));
      const s2 = document.createElement('strong');
      s2.className = 'accent-text';
      s2.textContent = '10';
      slide7Copy.appendChild(s2);
      slide7Copy.appendChild(document.createTextNode('!'));
    }

    updateArchetypeCard();
  }

  // =========================================================================
  // SLIDE 2: COUNTER 0 -> 100%
  // =========================================================================
  function animateCounterTo100() {
    cancelAnimationFrame(percentAnimFrame);
    if (prefersReducedMotion.matches) {
      counterPercent.textContent = '100';
      return;
    }
    const start = performance.now();
    const duration = 1100;
    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      counterPercent.textContent = String(Math.round(eased * 100));
      if (t < 1) {
        percentAnimFrame = requestAnimationFrame(tick);
      } else {
        safeAudio('playSfx', 'chime100');
      }
    }
    percentAnimFrame = requestAnimationFrame(tick);
  }

  // =========================================================================
  // SLIDE 3: SINTONIZADOR DE CANAL
  // =========================================================================
  function applyTunerValue(val, triggerChime) {
    const prev = tunerValue;
    tunerValue = Math.max(0, Math.min(100, Math.round(val)));
    channelTunerSlider.value = String(tunerValue);

    const noise = 100 - tunerValue;
    noisePctText.textContent = noise + '%';
    signalPctText.textContent = tunerValue + '%';

    const freq = (88.0 + (tunerValue / 100) * 14.0).toFixed(1);
    const tuned = tunerValue >= 100;

    tunerFreqLabel.textContent = tuned ? '102.0 MHz · Señal Pura 2° U' : freq + ' MHz · Estática';
    tunerStage.classList.toggle('has-noise', !tuned && !prefersReducedMotion.matches);
    metricNoiseBox.classList.toggle('is-tuned', tuned);
    metricSignalBox.classList.toggle('is-tuned', tuned);
    noisePctText.style.color = tuned ? '#00f5d4' : '#ff8fab';

    slide3Footnote.textContent = tuned
      ? '¡0% ruido · 100% señal clara y empática! De emisor a receptor sin interferencias.'
      : 'Shannon & Weaver estarían orgullosos: ajustá el dial hasta lograr 0% ruido.';

    safeAudio('setChannelClarity', tunerValue / 100);

    if (tuned && prev < 100 && triggerChime) {
      safeAudio('playSfx', 'chime100');
      showToast('📡 Frecuencia 2° U sintonizada · 0% ruido');
    }
  }

  function animateTunerTo100() {
    cancelAnimationFrame(tunerAnimFrame);
    const from = tunerValue;
    if (from >= 100) return;
    if (prefersReducedMotion.matches) {
      applyTunerValue(100, true);
      return;
    }
    const start = performance.now();
    const duration = 900;
    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      applyTunerValue(from + (100 - from) * eased, true);
      if (t < 1) {
        tunerAnimFrame = requestAnimationFrame(step);
      }
    }
    tunerAnimFrame = requestAnimationFrame(step);
  }

  function initSlide3Tuner() {
    clearTimeout(tunerAutoTimer);
    cancelAnimationFrame(tunerAnimFrame);
    tunerTouched = false;
    applyTunerValue(18, false);

    // Auto-tune gently if in Projector mode or Autoplay so the class sees the transition
    tunerAutoTimer = setTimeout(function () {
      if (currentSlide === 2 && !tunerTouched) {
        animateTunerTo100();
      }
    }, 2400);
  }

  // =========================================================================
  // AUDIO-REACTIVE VISUALIZER LOOP (SLIDE 3 EQ + SLIDE 5 AURA ORB)
  // =========================================================================
  function startVisualizerLoop() {
    if (visualizerFrame) return;
    function frame(now) {
      const level = safeAudio('getAudioLevel');
      const isPlaying = audioUnlocked && !safeAudio('isMuted') && level;

      if (currentSlide === 2) {
        const bars = isPlaying && Array.isArray(level.bars) ? level.bars : null;
        const clarity = tunerValue / 100;
        for (let i = 0; i < eqBars.length; i++) {
          let h;
          if (bars && bars.length >= eqBars.length) {
            const raw = bars[i];
            const jitter = (1 - clarity) * (Math.random() * 0.45);
            h = 12 + Math.min(1, raw + jitter) * 50;
          } else {
            // Smooth fallback animation when muted/not yet unlocked
            const wave = Math.abs(Math.sin(now * 0.004 + i * 0.65));
            const noise = (1 - clarity) * Math.random() * 0.5;
            h = 12 + Math.min(1, wave * 0.7 + noise) * 44;
          }
          eqBars[i].style.height = Math.round(h) + 'px';
        }
      }

      if (currentSlide === 4) {
        const bass = isPlaying ? (level.bass || 0) : (Math.sin(now * 0.003) * 0.15 + 0.15);
        document.documentElement.style.setProperty('--audio-bass', bass.toFixed(3));
      }

      visualizerFrame = requestAnimationFrame(frame);
    }
    visualizerFrame = requestAnimationFrame(frame);
  }

  // =========================================================================
  // SLIDE 5: 3D HOLOGRAPHIC FOIL INTERACTION
  // =========================================================================
  function bindHoloCard() {
    holoCard.addEventListener('pointermove', function (e) {
      if (prefersReducedMotion.matches) return;
      const rect = holoCard.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rotY = (px - 0.5) * 16;
      const rotX = (0.5 - py) * 14;
      holoCard.style.transform = 'rotateX(' + rotX.toFixed(2) + 'deg) rotateY(' + rotY.toFixed(2) + 'deg)';
      holoCard.style.setProperty('--foil-x', Math.round(px * 100) + '%');
      holoCard.style.setProperty('--foil-y', Math.round(py * 100) + '%');
    });

    holoCard.addEventListener('pointerleave', function () {
      holoCard.style.transform = 'rotateX(0deg) rotateY(0deg)';
      holoCard.style.setProperty('--foil-x', '50%');
      holoCard.style.setProperty('--foil-y', '50%');
    });
  }

  // =========================================================================
  // SLIDE 6 -> 7: REVEAL COUNTDOWN + FAST ROLLER TO 10
  // =========================================================================
  function resetCountdownUI() {
    isCountingDown = false;
    if (typeof cancelCountdownFn === 'function') {
      cancelCountdownFn();
      cancelCountdownFn = null;
    }
    countdownBox.hidden = true;
    revealTriggerWrap.hidden = false;
    countdownDisplay.textContent = '3';
    countdownCaption.textContent = 'Desclasificando Acta Final...';
  }

  function runRevealCountdown() {
    if (isCountingDown) return;
    isCountingDown = true;
    unlockAudioSync();
    stopProgressInterval();
    safeAudio('playSfx', 'seal');

    if (navigator.vibrate && !prefersReducedMotion.matches) {
      try { navigator.vibrate([40, 35, 65]); } catch (e) {}
    }

    revealTriggerWrap.hidden = true;
    countdownBox.hidden = false;

    const captions = {
      3: 'Abriendo Libro 20...',
      2: 'Verificando 36 actas...',
      1: '¡Preparate para la nota!'
    };

    function onStep(n) {
      countdownDisplay.textContent = String(n);
      countdownCaption.textContent = captions[n] || 'Desclasificando...';
      // Retrigger pop animation
      countdownDisplay.style.animation = 'none';
      void countdownDisplay.offsetWidth;
      countdownDisplay.style.animation = '';
    }

    function onComplete() {
      isCountingDown = false;
      cancelCountdownFn = null;
      goToSlide(6, true);
    }

    if (window.AudioEngine && typeof window.AudioEngine.playCountdownSequence === 'function') {
      cancelCountdownFn = window.AudioEngine.playCountdownSequence(onStep, onComplete);
    } else {
      // Graceful fallback if audio engine unavailable
      let step = 3;
      let cancelled = false;
      let endTimer = null;
      onStep(step);
      const t = setInterval(function () {
        if (cancelled) return;
        step -= 1;
        if (step > 0) {
          onStep(step);
        } else {
          clearInterval(t);
          endTimer = setTimeout(function () {
            if (!cancelled) onComplete();
          }, 80);
        }
      }, 720);
      cancelCountdownFn = function () {
        cancelled = true;
        clearInterval(t);
        clearTimeout(endTimer);
      };
    }
  }

  function playTenRevealEffect() {
    clearInterval(rollerInterval);

    if (prefersReducedMotion.matches) {
      bigTen.textContent = '10';
      return;
    }

    // Fast slot-machine roller braking into 10
    const seq = ['7', '8', '9', '8', '9', '10'];
    let idx = 0;
    bigTen.textContent = seq[0];
    rollerInterval = setInterval(function () {
      idx += 1;
      if (idx < seq.length - 1) {
        bigTen.textContent = seq[idx];
      } else {
        clearInterval(rollerInterval);
        rollerInterval = null;
        bigTen.textContent = '10';
        bigTen.style.animation = 'none';
        void bigTen.offsetWidth;
        bigTen.style.animation = '';

        // Flash + micro-shake + confetti
        revealFlash.classList.remove('flash-go');
        void revealFlash.offsetWidth;
        revealFlash.classList.add('flash-go');

        storyShell.classList.remove('screen-shake');
        void storyShell.offsetWidth;
        storyShell.classList.add('screen-shake');

        fireGrandConfetti(legendaryUnlocked);
      }
    }, 65);
  }

  // =========================================================================
  // SLIDE NAVIGATION WITH VIEW TRANSITIONS API + INERT
  // =========================================================================
  function commitSlideChange(index, fromReveal) {
    currentSlide = index;
    progressValue = 0;

    slides.forEach(function (el, i) {
      const active = i === currentSlide;
      el.classList.toggle('active', active);
      if (active) {
        el.removeAttribute('inert');
        el.removeAttribute('aria-hidden');
        el.scrollTop = 0;
      } else {
        el.setAttribute('inert', '');
        el.setAttribute('aria-hidden', 'true');
      }
    });

    progressTabs.forEach(function (tab, i) {
      tab.setAttribute('aria-selected', i === currentSlide ? 'true' : 'false');
    });

    const theme = SLIDE_THEMES[currentSlide];
    bgLayer.style.background = theme.bg;
    blob1.style.background = legendaryUnlocked ? '#ffd166' : theme.b1;
    blob2.style.background = legendaryUnlocked ? '#f4a261' : theme.b2;
    if (!legendaryUnlocked) {
      document.documentElement.style.setProperty('--bg-ambient', theme.ambient);
    }

    slideCounter.textContent = (currentSlide + 1) + ' / ' + TOTAL_SLIDES;
    const isFirst = currentSlide === 0;
    const isLast = currentSlide === TOTAL_SLIDES - 1;
    prevBtn.disabled = isFirst;
    desktopPrev.disabled = isFirst;
    nextBtn.disabled = isLast;
    desktopNext.disabled = isLast;

    // Audio scene sync
    if (audioUnlocked) {
      safeAudio('setSlide', currentSlide);
    }
    updateNowPlayingUI();

    // Slide-specific triggers
    if (currentSlide === 1) {
      animateCounterTo100();
    }
    if (currentSlide === 2) {
      initSlide3Tuner();
    } else {
      clearTimeout(tunerAutoTimer);
      cancelAnimationFrame(tunerAnimFrame);
    }
    if (currentSlide === 4) {
      updateArchetypeCard();
    }
    if (currentSlide === 5) {
      resetCountdownUI();
    }
    if (currentSlide === 6) {
      playTenRevealEffect();
      if (!fromReveal) {
        safeAudio('playSfx', 'confetti');
      }
    }

    syncAutoAdvanceTimer();
  }

  function goToSlide(index, fromReveal) {
    if (index < 0 || index >= TOTAL_SLIDES) return;
    stopProgressInterval();
    if (isCountingDown && !fromReveal) {
      resetCountdownUI();
    }

    if (typeof document.startViewTransition === 'function' && !prefersReducedMotion.matches) {
      document.startViewTransition(function () {
        commitSlideChange(index, fromReveal);
      });
    } else {
      commitSlideChange(index, fromReveal);
    }
  }

  // =========================================================================
  // CUADRO DE HONOR (<dialog>) + MODO CRÉDITOS + COLOFÓN
  // =========================================================================
  function renderHonorRoll() {
    honorRollList.textContent = '';
    DATA.students.forEach(function (st, idx) {
      const isMe = selectedStudent && selectedStudent.id === st.id;
      const arch = DATA.getArchetypeForStudent(st);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'honor-row' + (isMe ? ' is-me' : '');

      const left = document.createElement('div');
      left.style.display = 'flex';
      left.style.alignItems = 'center';
      left.style.gap = '10px';
      left.style.minWidth = '0';

      const num = document.createElement('span');
      num.style.fontFamily = 'var(--font-mono)';
      num.style.fontSize = '11px';
      num.style.color = 'var(--text-muted)';
      num.style.width = '22px';
      num.style.textAlign = 'right';
      num.textContent = String(idx + 1).padStart(2, '0');

      const info = document.createElement('div');
      info.style.minWidth = '0';

      const nameEl = document.createElement('div');
      nameEl.style.fontSize = '13px';
      nameEl.style.fontWeight = '700';
      nameEl.style.whiteSpace = 'nowrap';
      nameEl.style.overflow = 'hidden';
      nameEl.style.textOverflow = 'ellipsis';
      nameEl.textContent = st.full + (isMe ? ' (Vos)' : '');

      const archEl = document.createElement('div');
      archEl.style.fontSize = '11px';
      archEl.style.color = 'var(--text-muted)';
      archEl.textContent = arch ? (arch.emoji + ' ' + arch.name + ' · ' + arch.cdu) : '';

      info.appendChild(nameEl);
      info.appendChild(archEl);
      left.appendChild(num);
      left.appendChild(info);

      const grade = document.createElement('span');
      grade.className = 'honor-grade';
      grade.textContent = '10';

      btn.appendChild(left);
      btn.appendChild(grade);

      btn.addEventListener('click', function () {
        unlockAudioSync();
        safeAudio('playSfx', 'confetti');
        fireMiniApplause();
        showToast('👏 ¡Aplauso para ' + st.first + '!');
      });

      honorRollList.appendChild(btn);
    });
  }

  function stopCreditsScroll() {
    creditsRunning = false;
    cancelAnimationFrame(creditsAnimFrame);
    creditsModeBtn.setAttribute('aria-pressed', 'false');
    creditsModeBtn.textContent = '🎬 Modo Créditos (Proyector)';
  }

  function toggleCreditsScroll() {
    if (creditsRunning) {
      stopCreditsScroll();
      return;
    }
    creditsRunning = true;
    creditsModeBtn.setAttribute('aria-pressed', 'true');
    creditsModeBtn.textContent = '⏸ Pausar Créditos';
    honorRollList.scrollTop = 0;

    let lastTs = performance.now();
    function tick(now) {
      if (!creditsRunning) return;
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      honorRollList.scrollTop += 42 * dt;
      if (honorRollList.scrollTop + honorRollList.clientHeight >= honorRollList.scrollHeight - 2) {
        stopCreditsScroll();
        fireMiniApplause();
        showToast('🏆 ¡36 de 36! Aplauso para toda la comisión 2° U');
        return;
      }
      creditsAnimFrame = requestAnimationFrame(tick);
    }
    creditsAnimFrame = requestAnimationFrame(tick);
  }

  function enableLightDismiss(dialogEl) {
    dialogEl.addEventListener('click', function (e) {
      if (e.target === dialogEl) {
        dialogEl.close();
      }
    });
  }

  // =========================================================================
  // EASTER EGG: MODO BIBLIOTECARIX LEGENDARIX (020 / 5 TAPS LOGO)
  // =========================================================================
  function unlockLegendaryMode() {
    if (legendaryUnlocked) return;
    legendaryUnlocked = true;
    document.body.classList.add('legendary-mode');
    blob1.style.background = '#ffd166';
    blob2.style.background = '#f4a261';
    safeAudio('playSfx', 'easteregg');
    fireGrandConfetti(true);
    showToast('📚✨ Código 020: ¡Modo Bibliotecarix Legendarix desbloqueado!');
  }

  // =========================================================================
  // MODO PROYECTOR & FULLSCREEN
  // =========================================================================
  function toggleProjectorMode() {
    const active = document.body.classList.toggle('projector-mode');
    projectorBtn.classList.toggle('is-active', active);
    projectorBtn.setAttribute('aria-pressed', String(active));
    showToast(active ? '📽️ Modo Proyector 16:9 activado' : '📱 Modo Individual activado');
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(function () {
          showToast('No se pudo activar pantalla completa');
        });
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
  }

  // =========================================================================
  // EVENT LISTENERS
  // =========================================================================
  rosterSearchInput.addEventListener('input', function () {
    rosterList.hidden = false;
    renderRosterList(rosterSearchInput.value);
  });

  rosterSearchInput.addEventListener('focus', function () {
    if (!selectedStudent) rosterList.hidden = false;
  });

  clearStudentBtn.addEventListener('click', function () {
    selectStudent(null, false);
    rosterSearchInput.focus();
  });

  brandLogoBtn.addEventListener('click', function () {
    unlockAudioSync();
    logoTapCount += 1;
    clearTimeout(logoTapTimer);
    logoTapTimer = setTimeout(function () { logoTapCount = 0; }, 1600);
    if (logoTapCount >= 5) {
      logoTapCount = 0;
      unlockLegendaryMode();
    }
  });

  colophonBtn.addEventListener('click', function () {
    unlockAudioSync();
    safeAudio('playSfx', 'chime100');
    if (!prefersReducedMotion.matches && typeof window.confetti === 'function') {
      window.confetti({
        particleCount: 22,
        spread: 54,
        startVelocity: 22,
        origin: { y: 0.86 },
        colors: ['#ffe66d', '#8affb5', '#00f5d4', '#ffffff']
      });
    }
    colophonModal.showModal();
  });

  closeColophonBtn.addEventListener('click', function () {
    colophonModal.close();
  });

  // Slide 3 tuner events
  channelTunerSlider.addEventListener('input', function () {
    unlockAudioSync();
    tunerTouched = true;
    clearTimeout(tunerAutoTimer);
    cancelAnimationFrame(tunerAnimFrame);
    applyTunerValue(Number(channelTunerSlider.value), true);
  });

  autoTuneBtn.addEventListener('click', function () {
    unlockAudioSync();
    tunerTouched = true;
    clearTimeout(tunerAutoTimer);
    animateTunerTo100();
  });

  // Navigation buttons
  startBtn.addEventListener('click', function () {
    unlockAudioSync();
    safeAudio('playSfx', 'click');
    goToSlide(1);
  });

  prevBtn.addEventListener('click', function () {
    unlockAudioSync();
    goToSlide(currentSlide - 1);
  });

  nextBtn.addEventListener('click', function () {
    unlockAudioSync();
    if (currentSlide === 5) runRevealCountdown();
    else goToSlide(currentSlide + 1);
  });

  desktopPrev.addEventListener('click', function () {
    unlockAudioSync();
    goToSlide(currentSlide - 1);
  });

  desktopNext.addEventListener('click', function () {
    unlockAudioSync();
    if (currentSlide === 5) runRevealCountdown();
    else goToSlide(currentSlide + 1);
  });

  revealGradeBtn.addEventListener('click', runRevealCountdown);

  goToCardBtn.addEventListener('click', function () {
    unlockAudioSync();
    safeAudio('playSfx', 'click');
    goToSlide(7);
  });

  confettiAgainBtn.addEventListener('click', function () {
    unlockAudioSync();
    safeAudio('playSfx', 'confetti');
    fireGrandConfetti(legendaryUnlocked);
  });

  replayBtn.addEventListener('click', function () {
    unlockAudioSync();
    safeAudio('playSfx', 'click');
    goToSlide(0);
  });

  // Honor modal
  openHonorRollBtn.addEventListener('click', function () {
    unlockAudioSync();
    renderHonorRoll();
    safeAudio('setModalDucking', true);
    honorModal.showModal();
  });

  closeHonorModalBtn.addEventListener('click', function () {
    honorModal.close();
  });

  honorModal.addEventListener('close', function () {
    stopCreditsScroll();
    safeAudio('setModalDucking', false);
  });

  creditsModeBtn.addEventListener('click', toggleCreditsScroll);
  enableLightDismiss(honorModal);
  enableLightDismiss(colophonModal);

  // Header controls
  projectorBtn.addEventListener('click', function () {
    unlockAudioSync();
    toggleProjectorMode();
  });

  fullscreenBtn.addEventListener('click', function () {
    unlockAudioSync();
    toggleFullscreen();
  });

  document.addEventListener('fullscreenchange', function () {
    const isFs = Boolean(document.fullscreenElement);
    fullscreenBtn.classList.toggle('is-active', isFs);
    fullscreenBtn.setAttribute('aria-pressed', String(isFs));
  });

  autoPlayBtn.addEventListener('click', function () {
    unlockAudioSync();
    autoPlayEnabled = !autoPlayEnabled;
    autoPlayBtn.setAttribute('aria-pressed', String(autoPlayEnabled));
    autoPlayBtn.setAttribute('aria-label', autoPlayEnabled ? 'Pausar avance automático' : 'Reanudar avance automático');
    autoPlayIcon.innerHTML = autoPlayEnabled
      ? '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>'
      : '<polygon points="6 4 20 12 6 20 6 4"/>';
    // Resumes/pauses WITHOUT resetting progressValue to 0
    syncAutoAdvanceTimer();
    showToast(autoPlayEnabled ? 'Avance automático reanudado' : 'Avance automático en pausa');
  });

  soundBtn.addEventListener('click', function () {
    unlockAudioSync();
    safeAudio('toggleMute');
    updateSoundIcon();
    updateNowPlayingUI();
    showToast(safeAudio('isMuted') ? 'Audio silenciado' : 'Audio activado');
  });

  nowPlayingPill.addEventListener('click', function () {
    if (!audioUnlocked) {
      unlockAudioSync();
      showToast('🎵 Banda sonora original activada');
    } else {
      safeAudio('toggleMute');
      updateSoundIcon();
      updateNowPlayingUI();
    }
  });

  volumeToggleBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    unlockAudioSync();
    const willOpen = volumePopover.hidden;
    volumePopover.hidden = !willOpen;
    volumeToggleBtn.setAttribute('aria-expanded', String(willOpen));
  });

  volumeSlider.addEventListener('input', function () {
    unlockAudioSync();
    const v = Number(volumeSlider.value);
    volumePct.textContent = v + '%';
    safeAudio('setVolume', v / 100);
    if (v > 0 && safeAudio('isMuted')) {
      safeAudio('setMuted', false);
    }
    updateSoundIcon();
    updateNowPlayingUI();
  });

  document.addEventListener('click', function (e) {
    if (!volumePopover.hidden && !volumePopover.contains(e.target) && e.target !== volumeToggleBtn) {
      volumePopover.hidden = true;
      volumeToggleBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // Keyboard navigation (clean WCAG handling: Space never hijacks focused buttons)
  document.addEventListener('keydown', function (e) {
    if (honorModal.open || colophonModal.open) return;

    const activeEl = document.activeElement;
    const tag = activeEl ? activeEl.tagName : '';
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

    if (e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      toggleProjectorMode();
      return;
    }
    if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      toggleFullscreen();
      return;
    }
    if (e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      unlockAudioSync();
      safeAudio('toggleMute');
      updateSoundIcon();
      updateNowPlayingUI();
      return;
    }

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      unlockAudioSync();
      if (currentSlide === 5) runRevealCountdown();
      else if (currentSlide < TOTAL_SLIDES - 1) goToSlide(currentSlide + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      unlockAudioSync();
      if (currentSlide > 0) goToSlide(currentSlide - 1);
    } else if (e.key === ' ') {
      const isInteractive = tag === 'BUTTON' || tag === 'A' || (activeEl && activeEl.getAttribute('role') === 'tab');
      if (isInteractive) return;
      e.preventDefault();
      unlockAudioSync();
      if (currentSlide === 5) runRevealCountdown();
      else if (currentSlide < TOTAL_SLIDES - 1) goToSlide(currentSlide + 1);
    }
  });

  // =========================================================================
  // IG STORIES TAP EDGES + SWIPE + HOLD-TO-PAUSE
  // =========================================================================
  function isInteractiveTarget(el) {
    return Boolean(el && el.closest('button, input, select, textarea, a, label, [role="tab"], .vocab-chip, .tuner-slider, .holo-card, .glass-panel'));
  }

  slidesContainer.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (isInteractiveTarget(e.target)) return;

    pointerTracking = true;
    ptrStartX = e.clientX;
    ptrStartY = e.clientY;
    ptrStartTime = performance.now();

    clearTimeout(holdTimer);
    if (AUTO_SLIDES.has(currentSlide) && autoPlayEnabled) {
      holdTimer = setTimeout(function () {
        if (!pointerTracking) return;
        isHoldPaused = true;
        holdIndicator.classList.add('visible');
        syncAutoAdvanceTimer();
      }, 220);
    }
  });

  function endPointerGesture(e, isCancel) {
    clearTimeout(holdTimer);
    const wasHold = isHoldPaused;
    if (isHoldPaused) {
      isHoldPaused = false;
      holdIndicator.classList.remove('visible');
      syncAutoAdvanceTimer();
    }

    if (!pointerTracking || isCancel) {
      pointerTracking = false;
      return;
    }
    pointerTracking = false;

    const dx = e.clientX - ptrStartX;
    const dy = e.clientY - ptrStartY;
    const elapsed = performance.now() - ptrStartTime;

    // Horizontal swipe
    if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      unlockAudioSync();
      if (dx < 0 && currentSlide < TOTAL_SLIDES - 1) {
        if (currentSlide === 5) runRevealCountdown();
        else goToSlide(currentSlide + 1);
      } else if (dx > 0 && currentSlide > 0) {
        goToSlide(currentSlide - 1);
      }
      return;
    }

    // Quick edge tap (IG Stories style)
    if (!wasHold && elapsed < 260 && Math.abs(dx) < 14 && Math.abs(dy) < 14) {
      const rect = slidesContainer.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      if (relX < 0.24 && currentSlide > 0) {
        unlockAudioSync();
        goToSlide(currentSlide - 1);
      } else if (relX > 0.76 && currentSlide < TOTAL_SLIDES - 1) {
        unlockAudioSync();
        if (currentSlide === 5) runRevealCountdown();
        else goToSlide(currentSlide + 1);
      }
    }
  }

  slidesContainer.addEventListener('pointerup', function (e) { endPointerGesture(e, false); });
  slidesContainer.addEventListener('pointercancel', function (e) { endPointerGesture(e, true); });

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  renderRosterList('');
  renderVocabularyMarquee();
  renderTop5();
  bindHoloCard();
  applyPersonalization();
  updateSoundIcon();
  updateNowPlayingUI();

  if (window.CardStudio && typeof window.CardStudio.init === 'function') {
    window.CardStudio.init({
      getSelectedStudent: function () { return selectedStudent; },
      onSelectStudent: function (id) { selectStudentById(id, true); },
      onSoundFx: function (name) {
        unlockAudioSync();
        safeAudio('playSfx', name || 'click');
      }
    });
  }

  commitSlideChange(0, true);
  startVisualizerLoop();
})();
