(function (global) {
  'use strict';

  var state = {
    initialized: false,
    format: 'story', // 'story' (9:16) | 'post' (1:1)
    theme: 'neon',   // 'neon' | 'violet' | 'coral' | 'gold' | 'ficha'
    phrase: 'Estratega de la Palabra',
    customPhrase: '',
    getSelectedStudent: function () { return null; },
    onSelectStudent: function () {},
    onSoundFx: function () {},
    feedbackTimer: null
  };

  var dom = {};

  function getData() {
    return global.WRAPPED_DATA || null;
  }

  function qs(id) {
    return document.getElementById(id);
  }

  function showFeedback(msg) {
    if (!dom.cardFeedback) return;
    dom.cardFeedback.textContent = msg;
    dom.cardFeedback.classList.add('is-visible');
    clearTimeout(state.feedbackTimer);
    state.feedbackTimer = setTimeout(function () {
      if (dom.cardFeedback) {
        dom.cardFeedback.classList.remove('is-visible');
      }
    }, 2800);
  }

  function getActiveStudent() {
    return typeof state.getSelectedStudent === 'function' ? state.getSelectedStudent() : null;
  }

  function getDisplayName() {
    var typed = dom.cardCustomName ? dom.cardCustomName.value.trim() : '';
    if (typed) return typed;
    var st = getActiveStudent();
    return st ? st.full : 'Comisión 2° Año';
  }

  function getActivePhrase() {
    var custom = dom.cardCustomPhrase ? dom.cardCustomPhrase.value.trim() : '';
    if (custom) return custom;
    return state.phrase || 'Estratega de la Palabra';
  }

  function getActiveThemeConfig() {
    var data = getData();
    var themes = data && data.cardThemes ? data.cardThemes : {};
    return themes[state.theme] || themes.neon || {
      id: 'neon',
      name: 'Neón',
      c1: '#0b1f14',
      c2: '#123b24',
      c3: '#0a0a10',
      accent: '#1ed760',
      accentSoft: '#8affb5',
      textPrimary: '#ffffff',
      textSecondary: 'rgba(255,255,255,0.72)',
      border: 'rgba(30,215,96,0.52)',
      isCatalogCard: false
    };
  }

  function getActiveArchetype() {
    var data = getData();
    var st = getActiveStudent();
    if (data && typeof data.getArchetypeForStudent === 'function') {
      return data.getArchetypeForStudent(st);
    }
    return {
      id: 'estratega',
      name: 'Estratega Transmedia',
      cdu: 'CDU 025.04',
      emoji: '✨',
      accent: '#1ed760'
    };
  }

  function el(tag, styles, text) {
    var node = document.createElement(tag);
    if (styles) {
      Object.keys(styles).forEach(function (k) {
        node.style[k] = styles[k];
      });
    }
    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }
    return node;
  }

  function updateFormatButtons() {
    var isStory = state.format === 'story';
    if (dom.cardFormatStory) {
      dom.cardFormatStory.setAttribute('aria-pressed', String(isStory));
      dom.cardFormatStory.classList.toggle('is-active', isStory);
    }
    if (dom.cardFormatPost) {
      dom.cardFormatPost.setAttribute('aria-pressed', String(!isStory));
      dom.cardFormatPost.classList.toggle('is-active', !isStory);
    }
    if (dom.downloadCardBtn) {
      var labelSpan = dom.downloadCardBtn.querySelector('[data-download-label]');
      var labelText = isStory ? 'Descargar Story 9:16 (PNG)' : 'Descargar Post 1:1 (PNG)';
      if (labelSpan) {
        labelSpan.textContent = labelText;
      } else {
        dom.downloadCardBtn.setAttribute('aria-label', labelText);
      }
    }
  }

  function updateThemeButtons() {
    if (!dom.cardThemeGrid) return;
    var btns = dom.cardThemeGrid.querySelectorAll('[data-theme]');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      var active = b.getAttribute('data-theme') === state.theme;
      b.setAttribute('aria-pressed', String(active));
      b.classList.toggle('is-active', active);
    }
  }

  function buildStandardPreview(container, cfg, isStory, name, phrase, archetype) {
    container.style.background = 'linear-gradient(155deg, ' + cfg.c1 + ' 0%, ' + cfg.c2 + ' 48%, ' + cfg.c3 + ' 100%)';
    container.style.borderColor = cfg.border;
    container.style.color = '#ffffff';

    // Top bar
    var topRow = el('div', {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '6px',
      fontSize: isStory ? '8.5px' : '9px',
      fontFamily: "'JetBrains Mono', monospace",
      letterSpacing: '0.08em',
      textTransform: 'uppercase',
      color: 'rgba(255,255,255,0.72)'
    });
    topRow.appendChild(el('span', null, archetype.cdu + ' · 2° U'));
    topRow.appendChild(el('span', {
      padding: '2px 6px',
      borderRadius: '999px',
      background: 'rgba(255,255,255,0.12)',
      color: cfg.accentSoft,
      fontWeight: '700'
    }, isStory ? '9:16' : '1:1'));
    container.appendChild(topRow);

    // Center block
    var center = el('div', {
      flex: '1',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
      gap: isStory ? '6px' : '4px',
      padding: isStory ? '6px 4px' : '2px 4px'
    });

    center.appendChild(el('div', {
      fontSize: isStory ? '9px' : '9px',
      fontWeight: '700',
      letterSpacing: '0.1em',
      textTransform: 'uppercase',
      color: 'rgba(255,255,255,0.68)'
    }, 'Comunicación en Bibliotecas'));

    var gradeBox = el('div', {
      fontFamily: "'Syne', 'Inter', sans-serif",
      fontSize: isStory ? '54px' : '46px',
      fontWeight: '900',
      lineHeight: '0.92',
      letterSpacing: '-0.05em',
      color: cfg.accent,
      textShadow: '0 6px 22px ' + cfg.accent + '66'
    }, '10');
    center.appendChild(gradeBox);

    center.appendChild(el('div', {
      fontSize: isStory ? '12.5px' : '13px',
      fontWeight: '800',
      color: '#ffffff',
      maxWidth: '100%',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    }, name));

    center.appendChild(el('div', {
      fontSize: '9.5px',
      fontWeight: '700',
      color: cfg.accentSoft,
      maxWidth: '100%',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    }, archetype.emoji + ' ' + archetype.name));

    center.appendChild(el('div', {
      marginTop: '2px',
      padding: '3px 9px',
      borderRadius: '999px',
      background: cfg.accent,
      color: '#09090d',
      fontSize: '8.5px',
      fontWeight: '900',
      textTransform: 'uppercase',
      letterSpacing: '0.04em',
      maxWidth: '96%',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    }, phrase));

    container.appendChild(center);

    // Footer
    var footer = el('div', {
      borderTop: '1px solid rgba(255,255,255,0.14)',
      paddingTop: '6px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      fontSize: '8.5px',
      color: 'rgba(255,255,255,0.68)'
    });
    footer.appendChild(el('span', null, 'Instituto FEB · 36/36'));
    footer.appendChild(el('span', { fontWeight: '800', color: '#ffffff' }, '2026'));
    container.appendChild(footer);
  }

  function buildFichaPreview(container, cfg, isStory, name, phrase, archetype) {
    container.style.background =
      'repeating-linear-gradient(to bottom, transparent 0px, transparent 15px, rgba(65,118,178,0.22) 15px, rgba(65,118,178,0.22) 16px), ' +
      cfg.paperBg;
    container.style.borderColor = cfg.accent;
    container.style.color = cfg.paperInk;

    // Red top rule + left margin rule
    var redTop = el('div', {
      position: 'absolute',
      top: '24px',
      left: '0',
      right: '0',
      height: '1.5px',
      background: 'rgba(214, 59, 82, 0.55)',
      pointerEvents: 'none'
    });
    var redLeft = el('div', {
      position: 'absolute',
      top: '0',
      bottom: '0',
      left: '18px',
      width: '1.5px',
      background: 'rgba(214, 59, 82, 0.45)',
      pointerEvents: 'none'
    });
    container.appendChild(redTop);
    container.appendChild(redLeft);

    // Header
    var header = el('div', {
      position: 'relative',
      zIndex: '1',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingLeft: '14px',
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: '8px',
      fontWeight: '700',
      color: '#1d1b18'
    });
    header.appendChild(el('span', null, archetype.cdu));
    header.appendChild(el('span', {
      color: '#0f9d58',
      fontWeight: '800'
    }, isStory ? 'FICHA 9:16' : 'FICHA 1:1'));
    container.appendChild(header);

    // Body
    var body = el('div', {
      position: 'relative',
      zIndex: '1',
      flex: '1',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      gap: isStory ? '6px' : '4px',
      paddingLeft: '14px',
      paddingRight: '4px',
      textAlign: 'left'
    });

    body.appendChild(el('div', {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: '7.5px',
      textTransform: 'uppercase',
      letterSpacing: '0.06em',
      color: 'rgba(29,27,24,0.65)'
    }, 'Comunicación en Bibliotecas · 2° U'));

    body.appendChild(el('div', {
      fontFamily: "'Syne', 'Inter', sans-serif",
      fontSize: isStory ? '13px' : '12.5px',
      fontWeight: '800',
      lineHeight: '1.15',
      color: '#141311',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    }, name));

    body.appendChild(el('div', {
      fontSize: '9px',
      fontWeight: '700',
      color: '#2b2824',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    }, archetype.emoji + ' ' + archetype.name));

    body.appendChild(el('div', {
      fontSize: '8.5px',
      fontStyle: 'italic',
      color: 'rgba(29,27,24,0.78)',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap'
    }, '«' + phrase + '»'));

    // Tilted stamp
    var stampWrap = el('div', {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: isStory ? '6px' : '2px',
      gap: '6px'
    });

    var stamp = el('div', {
      display: 'inline-block',
      padding: '3px 8px',
      border: '2px solid #0f9d58',
      borderRadius: '4px',
      color: '#0f9d58',
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: '9.5px',
      fontWeight: '900',
      letterSpacing: '0.06em',
      transform: 'rotate(-5deg)',
      background: 'rgba(30,215,96,0.12)'
    }, 'APROBADO · 10');
    stampWrap.appendChild(stamp);

    // Decorative barcode mini
    var barcode = el('div', {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: '7.5px',
      fontWeight: '700',
      color: '#1d1b18',
      textAlign: 'right',
      letterSpacing: '0.05em'
    });
    barcode.appendChild(el('div', {
      height: '12px',
      width: '54px',
      marginLeft: 'auto',
      marginBottom: '2px',
      background: 'repeating-linear-gradient(90deg, #1d1b18 0px, #1d1b18 2px, transparent 2px, transparent 4px, #1d1b18 4px, #1d1b18 5px, transparent 5px, transparent 8px)'
    }));
    barcode.appendChild(el('span', null, 'FEB-2026-10'));
    stampWrap.appendChild(barcode);

    body.appendChild(stampWrap);
    container.appendChild(body);

    // Classic bottom punch hole
    var punch = el('div', {
      position: 'relative',
      zIndex: '1',
      width: '14px',
      height: '14px',
      borderRadius: '999px',
      background: '#111218',
      border: '1.5px solid rgba(29,27,24,0.35)',
      margin: '2px auto 0',
      flexShrink: '0'
    });
    container.appendChild(punch);
  }

  function updatePreview() {
    if (!dom.posterPreview) return;
    var cfg = getActiveThemeConfig();
    var isStory = state.format === 'story';
    var name = getDisplayName();
    var phrase = getActivePhrase();
    var archetype = getActiveArchetype();

    dom.posterPreview.setAttribute('data-format', state.format);
    dom.posterPreview.setAttribute('data-theme', state.theme);
    dom.posterPreview.style.aspectRatio = isStory ? '9 / 16' : '1 / 1';
    dom.posterPreview.style.position = 'relative';
    dom.posterPreview.style.overflow = 'hidden';
    dom.posterPreview.style.display = 'flex';
    dom.posterPreview.style.flexDirection = 'column';
    dom.posterPreview.style.justifyContent = 'space-between';
    dom.posterPreview.style.padding = isStory ? '10px 11px' : '10px 12px';

    dom.posterPreview.textContent = '';

    if (cfg.isCatalogCard) {
      buildFichaPreview(dom.posterPreview, cfg, isStory, name, phrase, archetype);
    } else {
      buildStandardPreview(dom.posterPreview, cfg, isStory, name, phrase, archetype);
    }
  }

  function waitForFonts() {
    if (!document.fonts || !document.fonts.ready) {
      return Promise.resolve();
    }
    return Promise.race([
      document.fonts.ready.catch(function () {}),
      new Promise(function (resolve) { setTimeout(resolve, 1500); })
    ]);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function fitTextSize(ctx, text, maxW, startSize, minSize, weight, family) {
    var fam = family || 'Inter, system-ui, sans-serif';
    var size = startSize;
    while (size > minSize) {
      ctx.font = weight + ' ' + size + 'px ' + fam;
      if (ctx.measureText(text).width <= maxW) break;
      size -= 2;
    }
    return size;
  }

  function drawGlow(ctx, x, y, r, color) {
    var g = ctx.createRadialGradient(x, y, 20, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBarcode(ctx, x, y, w, h, color) {
    var pattern = [3, 1, 2, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 3, 2, 1, 2, 2, 1, 3, 1, 2, 2, 1, 2, 3, 1];
    var totalUnits = 0;
    var i;
    for (i = 0; i < pattern.length; i++) totalUnits += pattern[i];
    var unitW = w / totalUnits;
    var cx = x;
    ctx.fillStyle = color;
    for (i = 0; i < pattern.length; i++) {
      var barW = pattern[i] * unitW;
      if (i % 2 === 0) {
        ctx.fillRect(cx, y, Math.max(1, barW - 0.5), h);
      }
      cx += barW;
    }
  }

  function renderStandardCanvas(ctx, W, H, isStory, cfg, name, phrase, archetype, meta) {
    var grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, cfg.c1);
    grad.addColorStop(0.5, cfg.c2);
    grad.addColorStop(1, cfg.c3);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    drawGlow(ctx, 210, isStory ? 320 : 180, 440, cfg.accent + '44');
    drawGlow(ctx, 870, isStory ? 1560 : 900, 460, cfg.accentSoft + '33');

    ctx.textAlign = 'center';

    if (isStory) {
      // Top pill
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      roundRect(ctx, 90, 96, 900, 74, 37);
      ctx.fill();
      ctx.fillStyle = cfg.accentSoft;
      ctx.font = '700 25px "JetBrains Mono", monospace';
      ctx.fillText(archetype.cdu + '  ·  CÁTEDRA WRAPPED ' + meta.year, 540, 142);

      // Subject title
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 72px "Syne", "Inter", sans-serif';
      ctx.fillText('Comunicación', 540, 280);
      ctx.fillText('en Bibliotecas', 540, 362);

      ctx.fillStyle = 'rgba(255,255,255,0.76)';
      ctx.font = '600 30px "Inter", sans-serif';
      ctx.fillText(meta.career + ' · ' + meta.division, 540, 424);

      // Main grade card
      ctx.fillStyle = 'rgba(0,0,0,0.44)';
      roundRect(ctx, 96, 488, 888, 690, 52);
      ctx.fill();
      ctx.strokeStyle = cfg.accent + '88';
      ctx.lineWidth = 4;
      roundRect(ctx, 96, 488, 888, 690, 52);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.fillText('CALIFICACIÓN FINAL DE CURSADA', 540, 568);

      ctx.fillStyle = cfg.accent;
      ctx.font = '900 340px "Syne", "Inter", sans-serif';
      ctx.fillText('10', 540, 892);

      var nameSize = fitTextSize(ctx, name, 800, 48, 28, '800', '"Inter", sans-serif');
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 ' + nameSize + 'px "Inter", sans-serif';
      ctx.fillText(name, 540, 1020);

      var archText = archetype.emoji + '  ' + archetype.name;
      var archSize = fitTextSize(ctx, archText, 780, 32, 22, '700', '"Inter", sans-serif');
      ctx.fillStyle = cfg.accentSoft;
      ctx.font = '700 ' + archSize + 'px "Inter", sans-serif';
      ctx.fillText(archText, 540, 1100);

      // Stats row
      var stats = [
        { val: '100%', lbl: 'DESAFÍOS' },
        { val: '0%', lbl: 'RUIDO' },
        { val: meta.totalStudents + '/' + meta.totalStudents, lbl: 'NOTA 10' }
      ];
      stats.forEach(function (st, idx) {
        var bx = 96 + idx * 306;
        ctx.fillStyle = 'rgba(255,255,255,0.09)';
        roundRect(ctx, bx, 1236, 276, 174, 32);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 50px "Syne", "Inter", sans-serif';
        ctx.fillText(st.val, bx + 138, 1320);
        ctx.fillStyle = cfg.accentSoft;
        ctx.font = '700 22px "JetBrains Mono", monospace';
        ctx.fillText(st.lbl, bx + 138, 1370);
      });

      // Phrase pill
      ctx.fillStyle = cfg.accent;
      roundRect(ctx, 140, 1476, 800, 88, 44);
      ctx.fill();
      ctx.fillStyle = '#09090d';
      var phraseUp = phrase.toUpperCase();
      var phraseSize = fitTextSize(ctx, phraseUp, 730, 30, 20, '800', '"Inter", sans-serif');
      ctx.font = '800 ' + phraseSize + 'px "Inter", sans-serif';
      ctx.fillText(phraseUp, 540, 1531);

      // Footer
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.font = '600 27px "Inter", sans-serif';
      ctx.fillText(meta.professors.join(' & '), 540, 1710);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '600 23px "JetBrains Mono", monospace';
      ctx.fillText(meta.institution + ' · ' + meta.city + ' · ' + meta.year, 540, 1766);
    } else {
      // 1:1 Post layout (1080x1080)
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      roundRect(ctx, 130, 48, 820, 56, 28);
      ctx.fill();
      ctx.fillStyle = cfg.accentSoft;
      ctx.font = '700 21px "JetBrains Mono", monospace';
      ctx.fillText(archetype.cdu + '  ·  CÁTEDRA WRAPPED ' + meta.year + ' · ' + meta.institution.toUpperCase(), 540, 84);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 50px "Syne", "Inter", sans-serif';
      ctx.fillText(meta.course, 540, 168);

      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '600 24px "Inter", sans-serif';
      ctx.fillText(meta.career + ' · ' + meta.division, 540, 210);

      // Main card
      ctx.fillStyle = 'rgba(0,0,0,0.44)';
      roundRect(ctx, 88, 248, 904, 470, 44);
      ctx.fill();
      ctx.strokeStyle = cfg.accent + '88';
      ctx.lineWidth = 4;
      roundRect(ctx, 88, 248, 904, 470, 44);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.fillText('NOTA FINAL DE CURSADA', 540, 306);

      ctx.fillStyle = cfg.accent;
      ctx.font = '900 230px "Syne", "Inter", sans-serif';
      ctx.fillText('10', 540, 522);

      var postNameSize = fitTextSize(ctx, name, 820, 42, 26, '800', '"Inter", sans-serif');
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 ' + postNameSize + 'px "Inter", sans-serif';
      ctx.fillText(name, 540, 610);

      var postArch = archetype.emoji + '  ' + archetype.name;
      var postArchSize = fitTextSize(ctx, postArch, 800, 27, 20, '700', '"Inter", sans-serif');
      ctx.fillStyle = cfg.accentSoft;
      ctx.font = '700 ' + postArchSize + 'px "Inter", sans-serif';
      ctx.fillText(postArch, 540, 672);

      // Phrase pill
      ctx.fillStyle = cfg.accent;
      roundRect(ctx, 170, 756, 740, 72, 36);
      ctx.fill();
      ctx.fillStyle = '#09090d';
      var postPhraseUp = phrase.toUpperCase();
      var postPhraseSize = fitTextSize(ctx, postPhraseUp, 680, 26, 18, '800', '"Inter", sans-serif');
      ctx.font = '800 ' + postPhraseSize + 'px "Inter", sans-serif';
      ctx.fillText(postPhraseUp, 540, 802);

      // Metrics & footer
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '700 23px "JetBrains Mono", monospace';
      ctx.fillText('100% DESAFÍOS · 0% RUIDO · ' + meta.totalStudents + '/' + meta.totalStudents + ' NOTA 10', 540, 904);

      ctx.fillStyle = 'rgba(255,255,255,0.58)';
      ctx.font = '600 21px "Inter", sans-serif';
      ctx.fillText(meta.professors.join(' & ') + ' · ' + meta.city + ' ' + meta.year, 540, 968);
    }
  }

  function renderFichaCanvas(ctx, W, H, isStory, cfg, name, phrase, archetype, meta) {
    // Dark desk background with subtle retro-neon glow
    var bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#0d1412');
    bgGrad.addColorStop(0.5, '#12131a');
    bgGrad.addColorStop(1, '#0b0c10');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    drawGlow(ctx, 200, isStory ? 260 : 150, 420, 'rgba(30,215,96,0.28)');
    drawGlow(ctx, 880, isStory ? 1600 : 920, 420, 'rgba(0,245,212,0.22)');

    // Outer header label
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8affb5';
    ctx.font = '700 ' + (isStory ? 26 : 22) + 'px "JetBrains Mono", monospace';
    ctx.fillText('CÁTEDRA WRAPPED ' + meta.year + ' · FICHA CATALOGRÁFICA OFICIAL', 540, isStory ? 115 : 74);

    // Paper card geometry
    var cardX = 76;
    var cardY = isStory ? 170 : 112;
    var cardW = W - 152;
    var cardH = isStory ? 1480 : 816;

    // Card shadow + neon rim
    ctx.save();
    ctx.shadowColor = 'rgba(30, 215, 96, 0.32)';
    ctx.shadowBlur = 44;
    ctx.fillStyle = cfg.paperBg;
    roundRect(ctx, cardX, cardY, cardW, cardH, 28);
    ctx.fill();
    ctx.restore();

    // Clip to card for ruled lines
    ctx.save();
    roundRect(ctx, cardX, cardY, cardW, cardH, 28);
    ctx.clip();

    // Horizontal ruled lines
    var lineStep = isStory ? 66 : 52;
    var topRuleY = cardY + (isStory ? 136 : 96);
    ctx.strokeStyle = cfg.ruleLine;
    ctx.lineWidth = 2;
    for (var ly = topRuleY + lineStep; ly < cardY + cardH - 120; ly += lineStep) {
      ctx.beginPath();
      ctx.moveTo(cardX, ly);
      ctx.lineTo(cardX + cardW, ly);
      ctx.stroke();
    }

    // Red top rule & left margin rule
    ctx.strokeStyle = cfg.marginRed;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cardX, topRuleY);
    ctx.lineTo(cardX + cardW, topRuleY);
    ctx.stroke();

    var leftRuleX = cardX + 94;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(leftRuleX, cardY);
    ctx.lineTo(leftRuleX, cardY + cardH);
    ctx.stroke();

    // Card content (left aligned after margin)
    var contentX = leftRuleX + 34;
    var maxContentW = cardX + cardW - contentX - 42;
    ctx.textAlign = 'left';

    // Top row: CDU + Book/Act
    ctx.fillStyle = cfg.paperInk;
    ctx.font = '800 ' + (isStory ? 34 : 26) + 'px "JetBrains Mono", monospace';
    ctx.fillText(archetype.cdu, contentX, cardY + (isStory ? 86 : 62));

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(29,27,24,0.68)';
    ctx.font = '700 ' + (isStory ? 24 : 20) + 'px "JetBrains Mono", monospace';
    ctx.fillText(meta.bookNumber.toUpperCase() + ' · ' + meta.division, cardX + cardW - 42, cardY + (isStory ? 84 : 60));

    ctx.textAlign = 'left';

    // Student / Author entry
    var yCursor = topRuleY + (isStory ? 74 : 54);
    ctx.fillStyle = 'rgba(29,27,24,0.62)';
    ctx.font = '700 ' + (isStory ? 22 : 18) + 'px "JetBrains Mono", monospace';
    ctx.fillText('ESTUDIANTE / AUTORÍA', contentX, yCursor);

    yCursor += isStory ? 62 : 46;
    var fNameSize = fitTextSize(ctx, name, maxContentW, isStory ? 54 : 44, 28, '800', '"Syne", "Inter", sans-serif');
    ctx.fillStyle = '#141311';
    ctx.font = '800 ' + fNameSize + 'px "Syne", "Inter", sans-serif';
    ctx.fillText(name, contentX, yCursor);

    // Subject entry
    yCursor += isStory ? 82 : 58;
    ctx.fillStyle = 'rgba(29,27,24,0.62)';
    ctx.font = '700 ' + (isStory ? 22 : 18) + 'px "JetBrains Mono", monospace';
    ctx.fillText('ASIGNATURA Y CARRERA', contentX, yCursor);

    yCursor += isStory ? 48 : 38;
    ctx.fillStyle = '#1d1b18';
    ctx.font = '700 ' + (isStory ? 34 : 27) + 'px "Inter", sans-serif';
    ctx.fillText(meta.course, contentX, yCursor);

    yCursor += isStory ? 42 : 34;
    ctx.fillStyle = 'rgba(29,27,24,0.75)';
    ctx.font = '600 ' + (isStory ? 26 : 21) + 'px "Inter", sans-serif';
    ctx.fillText(meta.career + ' · ' + meta.institution, contentX, yCursor);

    // Archetype entry
    yCursor += isStory ? 86 : 58;
    ctx.fillStyle = 'rgba(29,27,24,0.62)';
    ctx.font = '700 ' + (isStory ? 22 : 18) + 'px "JetBrains Mono", monospace';
    ctx.fillText('PERFIL BIBLIOTECARIO 2026', contentX, yCursor);

    yCursor += isStory ? 50 : 40;
    var fArchText = archetype.emoji + '  ' + archetype.name;
    var fArchSize = fitTextSize(ctx, fArchText, maxContentW, isStory ? 38 : 30, 22, '800', '"Inter", sans-serif');
    ctx.fillStyle = '#141311';
    ctx.font = '800 ' + fArchSize + 'px "Inter", sans-serif';
    ctx.fillText(fArchText, contentX, yCursor);

    // Phrase note
    yCursor += isStory ? 74 : 52;
    var fPhrase = '«' + phrase + '»';
    var fPhraseSize = fitTextSize(ctx, fPhrase, maxContentW, isStory ? 32 : 25, 20, '600', '"Inter", sans-serif');
    ctx.fillStyle = '#2d2a25';
    ctx.font = 'italic 600 ' + fPhraseSize + 'px "Inter", sans-serif';
    ctx.fillText(fPhrase, contentX, yCursor);

    // Tilted rubber stamp "APROBADO · 10"
    var stampCenterX = isStory ? 540 : 410;
    var stampCenterY = isStory ? cardY + 995 : cardY + 622;
    ctx.save();
    ctx.translate(stampCenterX, stampCenterY);
    ctx.rotate(-0.1);
    var sw = isStory ? 560 : 420;
    var sh = isStory ? 176 : 126;

    ctx.fillStyle = 'rgba(15, 157, 88, 0.1)';
    roundRect(ctx, -sw / 2, -sh / 2, sw, sh, 18);
    ctx.fill();

    ctx.strokeStyle = cfg.stampColor;
    ctx.lineWidth = 7;
    roundRect(ctx, -sw / 2, -sh / 2, sw, sh, 18);
    ctx.stroke();

    ctx.lineWidth = 2.5;
    roundRect(ctx, -sw / 2 + 12, -sh / 2 + 12, sw - 24, sh - 24, 10);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = cfg.stampColor;
    ctx.font = '800 ' + (isStory ? 54 : 40) + 'px "JetBrains Mono", monospace';
    ctx.fillText('APROBADO · 10', 0, isStory ? 12 : 8);

    ctx.font = '700 ' + (isStory ? 22 : 17) + 'px "JetBrains Mono", monospace';
    ctx.fillText('VEREDICTO UNÁNIME · 36/36', 0, isStory ? 56 : 40);
    ctx.restore();

    // Barcode block
    var bcW = isStory ? 340 : 240;
    var bcH = isStory ? 74 : 58;
    var bcX = isStory ? (540 - bcW / 2) : (cardX + cardW - bcW - 44);
    var bcY = isStory ? (cardY + cardH - 275) : (cardY + cardH - 186);
    drawBarcode(ctx, bcX, bcY, bcW, bcH, '#1d1b18');

    ctx.textAlign = 'center';
    ctx.fillStyle = '#1d1b18';
    ctx.font = '700 ' + (isStory ? 24 : 20) + 'px "JetBrains Mono", monospace';
    ctx.fillText('FEB-2026-10', bcX + bcW / 2, bcY + bcH + 30);

    // Classic catalog punch-hole at bottom center
    var holeR = isStory ? 38 : 28;
    var holeY = cardY + cardH - (isStory ? 78 : 56);
    ctx.beginPath();
    ctx.arc(540, holeY, holeR, 0, Math.PI * 2);
    ctx.fillStyle = '#0e1015';
    ctx.fill();
    ctx.strokeStyle = 'rgba(29,27,24,0.35)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.restore(); // end clip

    // Neon border around card
    ctx.strokeStyle = 'rgba(30,215,96,0.72)';
    ctx.lineWidth = 4;
    roundRect(ctx, cardX, cardY, cardW, cardH, 28);
    ctx.stroke();

    // Outer footer
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = '600 ' + (isStory ? 27 : 22) + 'px "Inter", sans-serif';
    ctx.fillText(meta.professors.join(' & '), 540, isStory ? 1748 : 990);
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.font = '600 ' + (isStory ? 22 : 19) + 'px "JetBrains Mono", monospace';
    ctx.fillText(meta.institution + ' · ' + meta.city + ' · ' + meta.year, 540, isStory ? 1800 : 1032);
  }

  function buildCanvas() {
    var data = getData();
    var meta = (data && data.meta) || {
      course: 'Comunicación en Bibliotecas',
      division: '2° U',
      institution: 'Instituto FEB',
      career: 'Tecnicatura Superior en Bibliotecología',
      city: 'La Plata',
      year: 2026,
      bookNumber: 'Libro 20',
      professors: ['Prof. Eduardo Ruiz Chaves', 'Prof. Emiliano Coria'],
      totalStudents: 36
    };

    var isStory = state.format === 'story';
    var canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = isStory ? 1920 : 1080;
    var ctx = canvas.getContext('2d');

    var cfg = getActiveThemeConfig();
    var name = getDisplayName();
    var phrase = getActivePhrase();
    var archetype = getActiveArchetype();

    if (cfg.isCatalogCard) {
      renderFichaCanvas(ctx, canvas.width, canvas.height, isStory, cfg, name, phrase, archetype, meta);
    } else {
      renderStandardCanvas(ctx, canvas.width, canvas.height, isStory, cfg, name, phrase, archetype, meta);
    }
    return canvas;
  }

  function buildFilename() {
    var data = getData();
    var normalize = data && data.normalizeStr ? data.normalizeStr : function (s) { return String(s || '').toLowerCase(); };
    var safeName = normalize(getDisplayName()).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'comision';
    return 'catedra-wrapped-2026-' + state.format + '-' + state.theme + '-' + safeName + '.png';
  }

  function buildShareText() {
    var name = getDisplayName();
    var phrase = getActivePhrase();
    var archetype = getActiveArchetype();
    return name + ' · ¡Cerramos Comunicación en Bibliotecas (2° U · Instituto FEB) con un 10 unánime! ' +
      archetype.emoji + ' ' + archetype.name + ' (' + archetype.cdu + ') · "' + phrase + '". #CátedraWrapped2026 #Bibliotecología';
  }

  function canvasToBlob(canvas) {
    return new Promise(function (resolve, reject) {
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (blob) resolve(blob);
          else reject(new Error('No se pudo generar el PNG'));
        }, 'image/png');
      } else {
        try {
          var dataUrl = canvas.toDataURL('image/png');
          var parts = dataUrl.split(',');
          var bin = atob(parts[1]);
          var arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          resolve(new Blob([arr], { type: 'image/png' }));
        } catch (err) {
          reject(err);
        }
      }
    });
  }

  function triggerBlobDownload(blob, filename) {
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.download = filename;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);
  }

  function downloadCard() {
    state.onSoundFx('click');
    return waitForFonts()
      .then(function () {
        var canvas = buildCanvas();
        return canvasToBlob(canvas);
      })
      .then(function (blob) {
        triggerBlobDownload(blob, buildFilename());
        var fmtLabel = state.format === 'story' ? 'Story 9:16' : 'Post 1:1';
        showFeedback('Tarjeta ' + fmtLabel + ' descargada en PNG');
      })
      .catch(function () {
        showFeedback('No se pudo generar la imagen PNG');
      });
  }

  function shareCard() {
    state.onSoundFx('click');
    var filename = buildFilename();
    var text = buildShareText();
    var title = 'Cátedra Wrapped 2026 · Comunicación en Bibliotecas';

    return waitForFonts()
      .then(function () {
        var canvas = buildCanvas();
        return canvasToBlob(canvas);
      })
      .then(function (blob) {
        var canUseFiles = false;
        var file = null;
        if (typeof File === 'function' && navigator.share) {
          file = new File([blob], filename, { type: 'image/png' });
          if (navigator.canShare) {
            try {
              canUseFiles = navigator.canShare({ files: [file] });
            } catch (e) {
              canUseFiles = false;
            }
          }
        }

        if (canUseFiles && file) {
          return navigator.share({
            files: [file],
            title: title,
            text: text
          }).then(function () {
            showFeedback('Tarjeta compartida');
          });
        }

        // Graceful fallback: download PNG + copy share text
        triggerBlobDownload(blob, filename);
        copyText(true);
        showFeedback('PNG descargado y texto copiado para compartir');
      })
      .catch(function (err) {
        if (err && err.name === 'AbortError') return;
        showFeedback('No se pudo compartir; probá descargar el PNG');
      });
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(silent) {
    var text = buildShareText();
    if (!silent) state.onSoundFx('click');

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (!silent) showFeedback('Mensaje copiado al portapapeles');
      }).catch(function () {
        var ok = fallbackCopy(text);
        if (!silent) showFeedback(ok ? 'Mensaje copiado al portapapeles' : 'No se pudo copiar automáticamente');
      });
    } else {
      var ok = fallbackCopy(text);
      if (!silent) showFeedback(ok ? 'Mensaje copiado al portapapeles' : 'No se pudo copiar automáticamente');
    }
  }

  function populateSelects() {
    var data = getData();
    if (!data) return;

    if (dom.cardStudentSelect && dom.cardStudentSelect.options.length <= 1) {
      if (dom.cardStudentSelect.options.length === 0) {
        var placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'Comisión 2° Año (grupal)';
        dom.cardStudentSelect.appendChild(placeholder);
      }
      data.students.forEach(function (st) {
        var opt = document.createElement('option');
        opt.value = String(st.id);
        opt.textContent = st.label;
        dom.cardStudentSelect.appendChild(opt);
      });
    }

    if (dom.cardPhraseSelect && dom.cardPhraseSelect.options.length <= 1) {
      dom.cardPhraseSelect.textContent = '';
      data.phrases.forEach(function (ph) {
        var opt = document.createElement('option');
        opt.value = ph;
        opt.textContent = ph;
        dom.cardPhraseSelect.appendChild(opt);
      });
      var customOpt = document.createElement('option');
      customOpt.value = '__custom__';
      customOpt.textContent = 'Escribir frase propia...';
      dom.cardPhraseSelect.appendChild(customOpt);
    }

    if (dom.cardThemeGrid) {
      var existing = dom.cardThemeGrid.querySelectorAll('[data-theme]');
      if (existing.length === 0 && data.cardThemes) {
        Object.keys(data.cardThemes).forEach(function (key) {
          var cfg = data.cardThemes[key];
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.setAttribute('data-theme', cfg.id);
          btn.className = 'theme-chip';
          btn.setAttribute('aria-pressed', String(cfg.id === state.theme));
          btn.title = cfg.label || cfg.name;

          var dot = el('span', {
            display: 'inline-block',
            width: '10px',
            height: '10px',
            borderRadius: '999px',
            background: cfg.swatch || cfg.accent,
            marginRight: '6px',
            flexShrink: '0'
          });
          btn.appendChild(dot);
          btn.appendChild(document.createTextNode(cfg.name));
          dom.cardThemeGrid.appendChild(btn);
        });
      }
    }
  }

  function setFormat(fmt) {
    if (fmt !== 'story' && fmt !== 'post') return;
    state.format = fmt;
    updateFormatButtons();
    updatePreview();
  }

  function setTheme(themeId) {
    var data = getData();
    if (data && data.cardThemes && !data.cardThemes[themeId]) return;
    state.theme = themeId;
    updateThemeButtons();
    updatePreview();
  }

  function syncStudent(student) {
    if (dom.cardStudentSelect) {
      dom.cardStudentSelect.value = student ? String(student.id) : '';
    }
    if (dom.cardCustomName) {
      dom.cardCustomName.value = student ? student.full : '';
    }
    updatePreview();
  }

  function bindEvents() {
    if (dom.cardFormatStory) {
      dom.cardFormatStory.addEventListener('click', function () {
        state.onSoundFx('click');
        setFormat('story');
      });
    }

    if (dom.cardFormatPost) {
      dom.cardFormatPost.addEventListener('click', function () {
        state.onSoundFx('click');
        setFormat('post');
      });
    }

    if (dom.cardStudentSelect) {
      dom.cardStudentSelect.addEventListener('change', function () {
        var raw = dom.cardStudentSelect.value;
        var id = raw ? Number(raw) : null;
        state.onSoundFx('select');
        // Notifica al controlador principal para mantener Slide 1 y toda la app sincronizados
        state.onSelectStudent(id);
        var data = getData();
        var found = id && data ? data.getStudentById(id) : null;
        if (dom.cardCustomName) {
          dom.cardCustomName.value = found ? found.full : '';
        }
        updatePreview();
      });
    }

    if (dom.cardCustomName) {
      dom.cardCustomName.addEventListener('input', function () {
        updatePreview();
      });
    }

    if (dom.cardPhraseSelect) {
      dom.cardPhraseSelect.addEventListener('change', function () {
        var val = dom.cardPhraseSelect.value;
        if (val === '__custom__') {
          if (dom.cardCustomPhrase) {
            dom.cardCustomPhrase.classList.remove('hidden');
            dom.cardCustomPhrase.focus();
          }
        } else {
          state.phrase = val;
          if (dom.cardCustomPhrase) {
            dom.cardCustomPhrase.value = '';
          }
          updatePreview();
        }
      });
    }

    if (dom.cardCustomPhrase) {
      dom.cardCustomPhrase.addEventListener('input', function () {
        state.customPhrase = dom.cardCustomPhrase.value;
        if (dom.cardPhraseSelect && dom.cardCustomPhrase.value.trim()) {
          dom.cardPhraseSelect.value = '__custom__';
        }
        updatePreview();
      });
    }

    if (dom.cardThemeGrid) {
      dom.cardThemeGrid.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('[data-theme]') : null;
        if (!btn) return;
        state.onSoundFx('click');
        setTheme(btn.getAttribute('data-theme'));
      });
    }

    if (dom.downloadCardBtn) {
      dom.downloadCardBtn.addEventListener('click', function () {
        downloadCard();
      });
    }

    if (dom.shareCardBtn) {
      dom.shareCardBtn.addEventListener('click', function () {
        shareCard();
      });
    }

    if (dom.copyTextBtn) {
      dom.copyTextBtn.addEventListener('click', function () {
        copyText(false);
      });
    }
  }

  function init(options) {
    var opts = options || {};
    if (typeof opts.getSelectedStudent === 'function') {
      state.getSelectedStudent = opts.getSelectedStudent;
    }
    if (typeof opts.onSelectStudent === 'function') {
      state.onSelectStudent = opts.onSelectStudent;
    }
    if (typeof opts.onSoundFx === 'function') {
      state.onSoundFx = opts.onSoundFx;
    }

    dom.cardFormatStory = qs('cardFormatStory');
    dom.cardFormatPost = qs('cardFormatPost');
    dom.posterPreview = qs('posterPreview');
    dom.cardStudentSelect = qs('cardStudentSelect');
    dom.cardCustomName = qs('cardCustomName');
    dom.cardPhraseSelect = qs('cardPhraseSelect');
    dom.cardCustomPhrase = qs('cardCustomPhrase');
    dom.cardThemeGrid = qs('cardThemeGrid');
    dom.downloadCardBtn = qs('downloadCardBtn');
    dom.shareCardBtn = qs('shareCardBtn');
    dom.copyTextBtn = qs('copyTextBtn');
    dom.cardFeedback = qs('cardFeedback');

    populateSelects();

    if (!state.initialized) {
      bindEvents();
      state.initialized = true;
    }

    // Sincronizar con estudiante actual si ya fue elegido
    syncStudent(getActiveStudent());
    updateFormatButtons();
    updateThemeButtons();
    updatePreview();
  }

  global.CardStudio = {
    init: init,
    syncStudent: syncStudent,
    updatePreview: updatePreview,
    setFormat: setFormat,
    setTheme: setTheme
  };
})(window);
