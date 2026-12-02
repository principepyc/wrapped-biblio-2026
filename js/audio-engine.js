/**
 * Cátedra Wrapped 2026 — Procedural Web Audio Engine
 * 8 original slide soundtracks + interactive Channel Tuner + Countdown Riser/Drop + SFX + AnalyserNode
 * Classic defer script (no ES modules) exposing window.AudioEngine
 */
(function (global) {
  'use strict';

  var MIN_GAIN = 0.0001;
  var CROSSFADE_SEC = 0.72;
  var MUTE_FADE_SEC = 0.12;
  var SCHEDULER_INTERVAL_MS = 25;
  var SCHEDULE_AHEAD_SEC = 0.11;

  // MIDI note to Hz helper
  function mtof(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // Track metadata & musical configuration (0..7)
  var TRACKS = [
    {
      index: 0,
      title: 'Apertura 2° U',
      genre: 'Lo-Fi Synthwave',
      bpm: 94,
      gain: 0.72
    },
    {
      index: 1,
      title: 'Sin Esquivar Ninguno',
      genre: 'Nu-Disco · Synth-Pop',
      bpm: 116,
      gain: 0.76
    },
    {
      index: 2,
      title: 'Señal Pura',
      genre: 'Minimal Electro',
      bpm: 120,
      gain: 0.78
    },
    {
      index: 3,
      title: 'Top 5 en Bucle',
      genre: 'Future Funk · Indie Pop',
      bpm: 124,
      gain: 0.78
    },
    {
      index: 4,
      title: 'Aura de la Palabra',
      genre: 'Ambient Dream-Pop',
      bpm: 84,
      gain: 0.74
    },
    {
      index: 5,
      title: 'Acta Sellada',
      genre: 'Cinematic Tension',
      bpm: 76,
      gain: 0.75
    },
    {
      index: 6,
      title: 'Diez Unánime (Anthem 2026)',
      genre: 'Euphoric Electro-Pop',
      bpm: 128,
      gain: 0.84
    },
    {
      index: 7,
      title: 'Créditos & Recuerdo',
      genre: 'Warm Chillhop Outro',
      bpm: 92,
      gain: 0.54 // -3dB approx for comfortable card editing
    }
  ];

  // Engine state
  var ctx = null;
  var masterGain = null;
  var musicGain = null;
  var sfxGain = null;
  var modalFilter = null;
  var compressor = null;
  var analyser = null;
  var delayNode = null;
  var delayFeedback = null;
  var delayWet = null;
  var noiseBuffer = null;

  // Slide 3 radio static chain
  var staticSource = null;
  var staticFilter = null;
  var staticGain = null;

  // Dual decks for smooth crossfading
  var decks = [null, null];
  var activeDeckIdx = 0;

  var schedulerTimer = null;
  var freqData = null;
  var timeData = null;

  var isUnlocked = false;
  var muted = false;
  var volume = 0.75;
  var currentSlide = 0;
  var desiredSlide = 0;
  var hasSlideBeenSet = false;
  var channelClarity = 1.0; // 0..1 (Slide 3)
  var modalDucking = false;
  var pendingDrop = false;
  var activeCountdownCancel = null;
  var wasPlayingBeforeHide = false;

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function safeGain(v) {
    return Math.max(MIN_GAIN, v);
  }

  function rampGain(param, target, duration, now) {
    if (!ctx || !param) return;
    var t = now !== undefined ? now : ctx.currentTime;
    var current = safeGain(param.value);
    var dest = safeGain(target);
    try {
      param.cancelScheduledValues(t);
      param.setValueAtTime(current, t);
      if (duration <= 0.005) {
        param.setValueAtTime(dest, t);
      } else {
        param.exponentialRampToValueAtTime(dest, t + duration);
      }
    } catch (e) {
      try {
        param.setValueAtTime(dest, t);
      } catch (_) {}
    }
  }

  function rampLinear(param, target, duration, now) {
    if (!ctx || !param) return;
    var t = now !== undefined ? now : ctx.currentTime;
    try {
      param.cancelScheduledValues(t);
      param.setValueAtTime(param.value, t);
      if (duration <= 0.005) {
        param.setValueAtTime(target, t);
      } else {
        param.linearRampToValueAtTime(target, t + duration);
      }
    } catch (e) {}
  }

  function createNoiseBuffer(audioCtx) {
    var length = Math.floor(audioCtx.sampleRate * 2.0);
    var buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  function createDeck(audioCtx) {
    var filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 20000;
    filter.Q.value = 0.7;

    var gain = audioCtx.createGain();
    gain.gain.value = MIN_GAIN;

    filter.connect(gain);
    gain.connect(modalFilter);

    return {
      filter: filter,
      gain: gain,
      active: false,
      trackIndex: -1,
      step: 0,
      nextNoteTime: 0,
      stopAt: 0
    };
  }

  function ensureGraph() {
    if (ctx) return true;
    var AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      ctx = new AudioCtx();
    } catch (e) {
      return false;
    }

    noiseBuffer = createNoiseBuffer(ctx);

    // Master chain: [music/sfx] -> masterGain -> compressor -> analyser -> destination
    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? MIN_GAIN : safeGain(volume);

    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.16;

    analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.8;
    freqData = new Uint8Array(analyser.frequencyBinCount);
    timeData = new Uint8Array(analyser.fftSize);

    masterGain.connect(compressor);
    compressor.connect(analyser);
    analyser.connect(ctx.destination);

    // Music bus with modal lowpass filter
    musicGain = ctx.createGain();
    musicGain.gain.value = 1.0;

    modalFilter = ctx.createBiquadFilter();
    modalFilter.type = 'lowpass';
    modalFilter.frequency.value = modalDucking ? 1800 : 20000;
    modalFilter.Q.value = 0.8;

    modalFilter.connect(musicGain);
    musicGain.connect(masterGain);

    // SFX bus
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.92;
    sfxGain.connect(masterGain);

    // Shared ambient shimmer delay send (used by Slide 5 & SFX)
    delayNode = ctx.createDelay(1.0);
    delayNode.delayTime.value = 0.357; // dotted-eighth feel at 84 BPM
    delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.35;
    delayWet = ctx.createGain();
    delayWet.gain.value = 0.28;

    var delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 3400;

    delayNode.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayFilter.connect(delayWet);
    delayWet.connect(modalFilter);

    // Dual decks
    decks[0] = createDeck(ctx);
    decks[1] = createDeck(ctx);

    // Slide 3 persistent radio static chain (silent unless on Slide 3 with clarity < 1)
    staticFilter = ctx.createBiquadFilter();
    staticFilter.type = 'bandpass';
    staticFilter.frequency.value = 1600;
    staticFilter.Q.value = 1.8;

    staticGain = ctx.createGain();
    staticGain.gain.value = MIN_GAIN;

    staticSource = ctx.createBufferSource();
    staticSource.buffer = noiseBuffer;
    staticSource.loop = true;
    staticSource.connect(staticFilter);
    staticFilter.connect(staticGain);
    staticGain.connect(modalFilter);
    staticSource.start(ctx.currentTime);

    return true;
  }

  // ---------------------------------------------------------------------------
  // Synthesis Voices
  // ---------------------------------------------------------------------------
  function playKick(dest, time, vel, pitchStart, pitchEnd, decay) {
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitchStart || 135, time);
    osc.frequency.exponentialRampToValueAtTime(pitchEnd || 42, time + (decay || 0.14));

    g.gain.setValueAtTime(MIN_GAIN, time);
    g.gain.linearRampToValueAtTime(vel || 0.45, time + 0.004);
    g.gain.exponentialRampToValueAtTime(MIN_GAIN, time + (decay || 0.18) + 0.04);

    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + (decay || 0.18) + 0.06);
  }

  function playSnare(dest, time, vel, toneFreq, decay) {
    var d = decay || 0.13;
    // Noise snap
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    var filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1400, time);
    var ng = ctx.createGain();
    ng.gain.setValueAtTime(MIN_GAIN, time);
    ng.gain.linearRampToValueAtTime((vel || 0.25) * 0.85, time + 0.003);
    ng.gain.exponentialRampToValueAtTime(MIN_GAIN, time + d);

    src.connect(filter);
    filter.connect(ng);
    ng.connect(dest);
    src.start(time);
    src.stop(time + d + 0.02);

    // Body tone
    var osc = ctx.createOscillator();
    var og = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(toneFreq || 195, time);
    osc.frequency.exponentialRampToValueAtTime(110, time + 0.07);
    og.gain.setValueAtTime((vel || 0.25) * 0.55, time);
    og.gain.exponentialRampToValueAtTime(MIN_GAIN, time + 0.09);
    osc.connect(og);
    og.connect(dest);
    osc.start(time);
    osc.stop(time + 0.11);
  }

  function playHiHat(dest, time, vel, open) {
    var d = open ? 0.18 : 0.042;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    var filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(open ? 6800 : 8200, time);

    var g = ctx.createGain();
    g.gain.setValueAtTime(MIN_GAIN, time);
    g.gain.linearRampToValueAtTime(vel || 0.11, time + 0.002);
    g.gain.exponentialRampToValueAtTime(MIN_GAIN, time + d);

    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(time);
    src.stop(time + d + 0.02);
  }

  function playClap(dest, time, vel) {
    var offsets = [0, 0.012, 0.024];
    for (var i = 0; i < offsets.length; i++) {
      var t = time + offsets[i];
      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1250, t);
      bp.Q.value = 1.4;

      var g = ctx.createGain();
      var dur = i === 2 ? 0.14 : 0.03;
      g.gain.setValueAtTime(MIN_GAIN, t);
      g.gain.linearRampToValueAtTime((vel || 0.24) * (i === 2 ? 1.0 : 0.65), t + 0.003);
      g.gain.exponentialRampToValueAtTime(MIN_GAIN, t + dur);

      src.connect(bp);
      bp.connect(g);
      g.connect(dest);
      src.start(t);
      src.stop(t + dur + 0.02);
    }
  }

  function playRimshot(dest, time, vel) {
    var osc = ctx.createOscillator();
    var bp = ctx.createBiquadFilter();
    var g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, time);
    osc.frequency.exponentialRampToValueAtTime(340, time + 0.025);
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100, time);
    bp.Q.value = 2.0;

    g.gain.setValueAtTime(MIN_GAIN, time);
    g.gain.linearRampToValueAtTime(vel || 0.22, time + 0.002);
    g.gain.exponentialRampToValueAtTime(MIN_GAIN, time + 0.045);

    osc.connect(bp);
    bp.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.06);
  }

  function playPadChord(dest, time, midiNotes, duration, vel, cutoff, detuneCents, sendDelay) {
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff || 950, time);
    filter.Q.value = 0.8;

    var g = ctx.createGain();
    var attack = Math.min(0.28, duration * 0.28);
    var release = Math.min(0.45, duration * 0.35);
    g.gain.setValueAtTime(MIN_GAIN, time);
    g.gain.linearRampToValueAtTime(vel || 0.14, time + attack);
    g.gain.setValueAtTime(vel || 0.14, time + Math.max(attack + 0.02, duration - release));
    g.gain.exponentialRampToValueAtTime(MIN_GAIN, time + duration + 0.08);

    filter.connect(g);
    g.connect(dest);
    if (sendDelay && delayNode) {
      g.connect(delayNode);
    }

    var detune = detuneCents || 6;
    for (var i = 0; i < midiNotes.length; i++) {
      var freq = mtof(midiNotes[i]);
      for (var d = -1; d <= 1; d += 2) {
        var osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, time);
        osc.detune.setValueAtTime(d * detune, time);
        osc.connect(filter);
        osc.start(time);
        osc.stop(time + duration + 0.12);
      }
    }
  }

  function playEPChord(dest, time, midiNotes, duration, vel) {
    var perNoteVel = (vel || 0.16) / Math.max(1, midiNotes.length * 0.72);
    for (var i = 0; i < midiNotes.length; i++) {
      var freq = mtof(midiNotes[i]);
      // Fundamental
      var osc1 = ctx.createOscillator();
      var g1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, time);
      g1.gain.setValueAtTime(MIN_GAIN, time);
      g1.gain.linearRampToValueAtTime(perNoteVel, time + 0.012);
      g1.gain.exponentialRampToValueAtTime(perNoteVel * 0.45, time + duration * 0.55);
      g1.gain.exponentialRampToValueAtTime(MIN_GAIN, time + duration + 0.06);
      osc1.connect(g1);
      g1.connect(dest);
      osc1.start(time);
      osc1.stop(time + duration + 0.09);

      // Soft bell tine (2nd harmonic)
      var osc2 = ctx.createOscillator();
      var g2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, time);
      g2.gain.setValueAtTime(MIN_GAIN, time);
      g2.gain.linearRampToValueAtTime(perNoteVel * 0.24, time + 0.008);
      g2.gain.exponentialRampToValueAtTime(MIN_GAIN, time + Math.min(0.26, duration * 0.4));
      osc2.connect(g2);
      g2.connect(dest);
      osc2.start(time);
      osc2.stop(time + Math.min(0.3, duration * 0.45));
    }
  }

  function playBass(dest, time, midi, duration, vel, wave, cutoff, envPeak) {
    var freq = mtof(midi);
    var osc = ctx.createOscillator();
    var filter = ctx.createBiquadFilter();
    var g = ctx.createGain();

    osc.type = wave || 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(envPeak || (cutoff || 450) * 2.2, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, cutoff || 360), time + Math.min(0.18, duration));

    g.gain.setValueAtTime(MIN_GAIN, time);
    g.gain.linearRampToValueAtTime(vel || 0.28, time + 0.008);
    g.gain.exponentialRampToValueAtTime(MIN_GAIN, time + duration + 0.04);

    osc.connect(filter);
    filter.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + duration + 0.06);
  }

  function playPluck(dest, time, midi, duration, vel, wave, cutoff, sendDelay) {
    var freq = mtof(midi);
    var osc = ctx.createOscillator();
    var filter = ctx.createBiquadFilter();
    var g = ctx.createGain();

    osc.type = wave || 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff || 3200, time);
    filter.frequency.exponentialRampToValueAtTime(650, time + duration);

    g.gain.setValueAtTime(MIN_GAIN, time);
    g.gain.linearRampToValueAtTime(vel || 0.16, time + 0.006);
    g.gain.exponentialRampToValueAtTime(MIN_GAIN, time + duration + 0.03);

    osc.connect(filter);
    filter.connect(g);
    g.connect(dest);
    if (sendDelay && delayNode) {
      g.connect(delayNode);
    }
    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  function playLead(dest, time, midi, duration, vel) {
    var freq = mtof(midi);
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(4200, time);
    filter.frequency.exponentialRampToValueAtTime(1900, time + duration);

    var g = ctx.createGain();
    g.gain.setValueAtTime(MIN_GAIN, time);
    g.gain.linearRampToValueAtTime(vel || 0.13, time + 0.012);
    g.gain.exponentialRampToValueAtTime(MIN_GAIN, time + duration + 0.05);

    filter.connect(g);
    g.connect(dest);

    var detunes = [-9, 0, 9];
    for (var i = 0; i < detunes.length; i++) {
      var osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime(detunes[i], time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.07);
    }
  }

  function playCrash(dest, time, vel, duration) {
    var d = duration || 1.1;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    var hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(3600, time);

    var g = ctx.createGain();
    g.gain.setValueAtTime(MIN_GAIN, time);
    g.gain.linearRampToValueAtTime(vel || 0.22, time + 0.01);
    g.gain.exponentialRampToValueAtTime(MIN_GAIN, time + d);

    src.connect(hp);
    hp.connect(g);
    g.connect(dest);
    src.start(time);
    src.stop(time + d + 0.05);
  }

  // ---------------------------------------------------------------------------
  // 8 Original Slide Patterns (64-step / 4-bar 16th-note loops)
  // ---------------------------------------------------------------------------
  function scheduleStep(deck, step, time) {
    var dest = deck.filter;
    var trackIdx = deck.trackIndex;
    var bpm = TRACKS[trackIdx].bpm;
    var s16 = 60 / bpm / 4; // duration of one 16th note
    var bar = Math.floor(step / 16); // 0..3
    var beatStep = step % 16; // 0..15

    switch (trackIdx) {
      // SLIDE 0: "Apertura 2° U" — Lo-Fi Synthwave · 94 BPM · Am9 -> Fmaj7 -> Cmaj7 -> G6
      case 0: {
        var chords0 = [
          [57, 60, 64, 67, 71], // Am9
          [53, 57, 60, 64],     // Fmaj7
          [60, 64, 67, 71],     // Cmaj7
          [55, 59, 62, 64]      // G6
        ];
        var bass0 = [45, 41, 48, 43];
        if (beatStep === 0) {
          playPadChord(dest, time, chords0[bar], s16 * 15.5, 0.11, 860, 7, false);
          playEPChord(dest, time, chords0[bar].slice(0, 4), s16 * 7.5, 0.14);
          playBass(dest, time, bass0[bar], s16 * 10, 0.22, 'sine', 260, 420);
        }
        if (beatStep === 10) {
          playEPChord(dest, time, chords0[bar].slice(1, 4), s16 * 5, 0.09);
        }
        // Soft lo-fi pulse
        if (beatStep === 0 || beatStep === 10) {
          playKick(dest, time, 0.26, 105, 42, 0.16);
        }
        if (beatStep === 4 || beatStep === 12) {
          playSnare(dest, time, 0.1, 175, 0.11);
        }
        if (beatStep % 2 === 0) {
          playHiHat(dest, time, beatStep % 4 === 0 ? 0.05 : 0.03, false);
        }
        // Subtle crystalline top notes
        var mel0 = [76, null, null, 74, null, null, 72, null, 71, null, null, 67, null, null, 69, null];
        if (mel0[beatStep] && (bar === 1 || bar === 3)) {
          playPluck(dest, time, mel0[beatStep], s16 * 2.5, 0.075, 'sine', 2800, true);
        }
        break;
      }

      // SLIDE 1: "Sin Esquivar Ninguno" — Nu-Disco / Synth-Pop · 116 BPM · Em7 -> Cmaj7 -> G -> D
      case 1: {
        var chords1 = [
          [64, 67, 71, 74], // Em7
          [60, 64, 67, 71], // Cmaj7
          [55, 59, 62, 67], // G
          [57, 62, 66, 69]  // D
        ];
        var bassRoot1 = [40, 48, 43, 38];
        // Four-on-the-floor disco kick
        if (beatStep % 4 === 0) {
          playKick(dest, time, 0.42, 138, 44, 0.14);
        }
        if (beatStep === 4 || beatStep === 12) {
          playSnare(dest, time, 0.22, 200, 0.13);
        }
        if (beatStep % 2 === 0) {
          playHiHat(dest, time, beatStep % 4 === 2 ? 0.095 : 0.045, beatStep === 14);
        }
        // Funky syncopated bass
        var bassPattern1 = [0, null, 0, 12, null, 0, null, 7, 0, null, 12, null, 0, null, 7, null];
        if (bassPattern1[beatStep] !== null) {
          playBass(dest, time, bassRoot1[bar] + bassPattern1[beatStep], s16 * 1.6, 0.25, 'sawtooth', 420, 1650);
        }
        // Staccato synth-pop chords
        if (beatStep === 0 || beatStep === 6 || beatStep === 12) {
          playEPChord(dest, time, chords1[bar], s16 * 2.6, 0.14);
        }
        // Bright arpeggio lift
        var arp1 = chords1[bar];
        if (beatStep % 2 === 1) {
          playPluck(dest, time, arp1[(beatStep >> 1) % arp1.length] + 12, s16 * 1.4, 0.065, 'triangle', 3400, false);
        }
        break;
      }

      // SLIDE 2: "Señal Pura" — Minimal Electro · 120 BPM · Dm9 -> Bbmaj7 -> C -> Dm9
      case 2: {
        var chords2 = [
          [62, 65, 69, 72, 76], // Dm9
          [58, 62, 65, 69],     // Bbmaj7
          [60, 64, 67, 72],     // C
          [62, 65, 69, 72]      // Dm7
        ];
        var bass2 = [38, 46, 48, 38];
        if (beatStep % 4 === 0) {
          playKick(dest, time, 0.4, 130, 42, 0.13);
        }
        if (beatStep === 4 || beatStep === 12) {
          playRimshot(dest, time, 0.2);
        }
        if (beatStep % 2 === 1) {
          playHiHat(dest, time, 0.08, beatStep === 15);
        }
        // Clean round sub-bass on offbeats
        if (beatStep === 0 || beatStep === 3 || beatStep === 6 || beatStep === 10 || beatStep === 14) {
          playBass(dest, time, bass2[bar] + (beatStep === 14 ? 12 : 0), s16 * 1.8, 0.26, 'sine', 240, 480);
        }
        // Crystal triangle arpeggio (great spectrum for 9-bar AnalyserNode!)
        var arp2 = chords2[bar];
        if (beatStep % 2 === 0) {
          var noteIdx = (beatStep / 2 + bar) % arp2.length;
          playPluck(dest, time, arp2[noteIdx], s16 * 1.8, 0.13, 'triangle', 4600, false);
        }
        if (beatStep === 0) {
          playPadChord(dest, time, chords2[bar].slice(0, 3), s16 * 14, 0.08, 1200, 4, false);
        }
        break;
      }

      // SLIDE 3: "Top 5 en Bucle" — Future Funk / Indie Pop · 124 BPM · Fmaj7 -> Gm7 -> Am7 -> Bbmaj7
      case 3: {
        var chords3 = [
          [65, 69, 72, 76], // Fmaj7
          [67, 70, 74, 77], // Gm7
          [69, 72, 76, 79], // Am7
          [70, 74, 77, 81]  // Bbmaj7
        ];
        var bass3 = [41, 43, 45, 46];
        if (beatStep % 4 === 0) {
          playKick(dest, time, 0.42, 145, 46, 0.13);
        }
        if (beatStep === 4 || beatStep === 12) {
          playClap(dest, time, 0.22);
        }
        if (beatStep % 2 === 0) {
          playHiHat(dest, time, beatStep % 4 === 2 ? 0.085 : 0.04, false);
        }
        // Bouncy octave bass
        if (beatStep % 2 === 0) {
          var oct = (beatStep % 4 === 2) ? 12 : 0;
          playBass(dest, time, bass3[bar] + oct, s16 * 1.5, 0.24, 'sawtooth', 480, 1800);
        }
        // Synth-brass stabs
        if (beatStep === 0 || beatStep === 3 || beatStep === 8 || beatStep === 11) {
          playPadChord(dest, time, chords3[bar].slice(0, 3), s16 * 2.2, 0.095, 2200, 8, false);
        }
        // Catchy marimba/pluck melody
        var melPattern3 = [0, null, 2, null, 3, null, 2, 1, 0, null, 3, null, 2, null, 1, null];
        if (melPattern3[beatStep] !== null) {
          playPluck(dest, time, chords3[bar][melPattern3[beatStep]], s16 * 1.5, 0.11, 'sine', 3800, false);
        }
        break;
      }

      // SLIDE 4: "Aura de la Palabra" — Ambient Dream-Pop · 84 BPM · Ebmaj7 -> Gm7 -> Fadd9 -> Ebmaj7
      case 4: {
        var chords4 = [
          [63, 67, 70, 74], // Ebmaj7
          [67, 70, 74, 77], // Gm7
          [65, 69, 72, 79], // Fadd9
          [63, 67, 70, 74]  // Ebmaj7
        ];
        var bass4 = [39, 43, 41, 39];
        // Soft heartbeat sub-pulse to drive .aura-orb
        if (beatStep === 0 || beatStep === 8) {
          playKick(dest, time, 0.28, 88, 38, 0.26);
        }
        if (beatStep === 0) {
          playPadChord(dest, time, chords4[bar], s16 * 15.5, 0.13, 1050, 10, true);
          playBass(dest, time, bass4[bar], s16 * 14, 0.22, 'sine', 200, 300);
        }
        // Ethereal shimmer bells into DelayNode
        var bellSteps = [2, 6, 11, 14];
        if (bellSteps.indexOf(beatStep) !== -1) {
          var notes4 = chords4[bar];
          var pick = notes4[(bar + beatStep) % notes4.length] + 12;
          playPluck(dest, time, pick, s16 * 4.5, 0.09, 'sine', 4200, true);
        }
        break;
      }

      // SLIDE 5: "Acta Sellada" — Cinematic Tension · 76 BPM · C pedal + heartbeat + Csus4
      case 5: {
        // Double heartbeat lub-dub
        if (beatStep === 0) {
          playKick(dest, time, 0.42, 82, 34, 0.24);
        }
        if (beatStep === 3) {
          playKick(dest, time, 0.28, 74, 34, 0.18);
        }
        // Subtle metallic clock tick-tock
        if (beatStep % 4 === 0) {
          playHiHat(dest, time, beatStep % 8 === 0 ? 0.065 : 0.04, false);
        }
        // Dark sub-drone & suspended pad
        if (beatStep === 0 && (bar === 0 || bar === 2)) {
          playBass(dest, time, 36, s16 * 30, 0.26, 'sawtooth', 160, 260); // Low C2
          playPadChord(dest, time, [60, 65, 67, 72], s16 * 30, 0.095, 680, 9, false); // Csus4
        }
        if (beatStep === 12 && bar === 3) {
          playPluck(dest, time, 79, s16 * 3, 0.06, 'triangle', 1800, true);
        }
        break;
      }

      // SLIDE 6: "Diez Unánime (Anthem 2026)" — Euphoric Electro-Pop · 128 BPM · C -> G -> Am -> F
      case 6: {
        var chords6 = [
          [60, 64, 67, 72], // C
          [55, 59, 62, 67], // G
          [57, 60, 64, 69], // Am
          [53, 57, 60, 65]  // F
        ];
        var bass6 = [48, 43, 45, 41];
        // Festival four-on-the-floor
        if (beatStep % 4 === 0) {
          playKick(dest, time, 0.48, 152, 46, 0.13);
        }
        if (beatStep === 4 || beatStep === 12) {
          playClap(dest, time, 0.25);
          playSnare(dest, time, 0.16, 220, 0.11);
        }
        if (beatStep % 2 === 0) {
          playHiHat(dest, time, beatStep % 4 === 2 ? 0.1 : 0.045, beatStep === 14);
        }
        // Driving energetic bass
        if (beatStep % 2 === 0) {
          playBass(dest, time, bass6[bar] + (beatStep % 4 === 2 ? 12 : 0), s16 * 1.4, 0.26, 'sawtooth', 540, 2100);
        }
        // Pumping supersaw chords (offbeat sidechain feel)
        if (beatStep === 0 || beatStep === 6 || beatStep === 10) {
          playPadChord(dest, time, chords6[bar], s16 * 4.5, 0.12, 2800, 12, false);
        }
        // Euphoric anthem lead melody
        var anthemMel = [
          // Bar 0 (C)
          [72, null, 76, null, 79, null, 76, null, 84, null, null, 79, 76, null, 74, null],
          // Bar 1 (G)
          [74, null, 79, null, 83, null, 79, null, 86, null, null, 83, 79, null, 76, null],
          // Bar 2 (Am)
          [76, null, 81, null, 84, null, 81, null, 88, null, null, 84, 81, null, 79, null],
          // Bar 3 (F)
          [77, null, 81, null, 84, null, 81, null, 84, null, 83, null, 79, null, 76, null]
        ];
        var leadNote = anthemMel[bar][beatStep];
        if (leadNote) {
          playLead(dest, time, leadNote, s16 * 2.1, 0.11);
        }
        break;
      }

      // SLIDE 7: "Créditos & Recuerdo" — Warm Chillhop Outro · 92 BPM · Cmaj7 -> Am7 -> Fmaj7 -> G6
      case 7: {
        var chords7 = [
          [60, 64, 67, 71], // Cmaj7
          [57, 60, 64, 67], // Am7
          [53, 57, 60, 64], // Fmaj7
          [55, 59, 62, 64]  // G6
        ];
        var bass7 = [48, 45, 41, 43];
        if (beatStep === 0) {
          playEPChord(dest, time, chords7[bar], s16 * 12, 0.16);
          playBass(dest, time, bass7[bar], s16 * 10, 0.2, 'sine', 240, 360);
        }
        if (beatStep === 10) {
          playEPChord(dest, time, chords7[bar].slice(1, 4), s16 * 5, 0.1);
        }
        if (beatStep === 0 || beatStep === 10) {
          playKick(dest, time, 0.24, 100, 42, 0.16);
        }
        if (beatStep === 4 || beatStep === 12) {
          playSnare(dest, time, 0.09, 180, 0.1);
        }
        if (beatStep % 2 === 0) {
          playHiHat(dest, time, 0.035, false);
        }
        // Callback to Slide 0 melody, now resolved in bright C major
        var mel7 = [76, null, null, 79, null, null, 84, null, 79, null, null, 76, null, null, 74, null];
        if (mel7[beatStep] && (bar === 0 || bar === 2)) {
          playPluck(dest, time, mel7[beatStep], s16 * 3.0, 0.075, 'sine', 2600, true);
        }
        break;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Lookahead Scheduler Loop
  // ---------------------------------------------------------------------------
  function schedulerTick() {
    if (!ctx || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    var horizon = now + SCHEDULE_AHEAD_SEC;

    for (var i = 0; i < 2; i++) {
      var deck = decks[i];
      if (!deck || !deck.active || deck.trackIndex < 0) continue;

      if (deck.stopAt > 0 && now >= deck.stopAt) {
        deck.active = false;
        deck.trackIndex = -1;
        deck.stopAt = 0;
        continue;
      }

      var s16 = 60 / TRACKS[deck.trackIndex].bpm / 4;
      // Guard against tab-sleep catchup storms
      if (deck.nextNoteTime < now - 0.25) {
        deck.nextNoteTime = now + 0.02;
      }

      while (deck.nextNoteTime < horizon) {
        if (deck.stopAt > 0 && deck.nextNoteTime >= deck.stopAt) {
          break;
        }
        scheduleStep(deck, deck.step, deck.nextNoteTime);
        deck.nextNoteTime += s16;
        deck.step = (deck.step + 1) % 64;
      }
    }
  }

  function startScheduler() {
    if (schedulerTimer) return;
    schedulerTimer = setInterval(schedulerTick, SCHEDULER_INTERVAL_MS);
  }

  function stopScheduler() {
    if (!schedulerTimer) return;
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }

  // ---------------------------------------------------------------------------
  // Slide 3 Clarity & Radio Static Control
  // ---------------------------------------------------------------------------
  function applyChannelClarity(immediate) {
    if (!ctx || !staticGain) return;
    var now = ctx.currentTime;
    var dur = immediate ? 0.02 : 0.08;
    var onSlide3 = currentSlide === 2;

    if (!onSlide3) {
      rampGain(staticGain.gain, MIN_GAIN, 0.25, now);
      return;
    }

    // At clarity=0: audible radio static (0.14) & muffled deck lowpass (950 Hz)
    // At clarity=1: static silent (MIN_GAIN) & crystal-clear deck (19000 Hz)
    var noiseLevel = Math.pow(1 - channelClarity, 1.5) * 0.14;
    rampGain(staticGain.gain, noiseLevel, dur, now);

    var deck = decks[activeDeckIdx];
    if (deck && deck.trackIndex === 2) {
      var cutoff = 950 * Math.pow(20, channelClarity); // 950 Hz -> 19000 Hz
      try {
        deck.filter.frequency.cancelScheduledValues(now);
        deck.filter.frequency.setValueAtTime(Math.max(200, deck.filter.frequency.value), now);
        deck.filter.frequency.exponentialRampToValueAtTime(clamp(cutoff, 200, 20000), now + dur);
      } catch (e) {}
    }
  }

  // ---------------------------------------------------------------------------
  // Deck Crossfade
  // ---------------------------------------------------------------------------
  function startSlideOnDeck(index, instantDrop) {
    if (!ctx || !decks[0]) return;
    var now = ctx.currentTime;
    var outDeck = decks[activeDeckIdx];
    var nextDeckIdx = activeDeckIdx === 0 ? 1 : 0;
    var inDeck = decks[nextDeckIdx];

    var fadeOutDur = instantDrop ? 0.02 : CROSSFADE_SEC;
    var fadeInDur = instantDrop ? 0.015 : CROSSFADE_SEC;

    // Fade out current deck
    if (outDeck.active) {
      rampGain(outDeck.gain.gain, MIN_GAIN, fadeOutDur, now);
      outDeck.stopAt = now + fadeOutDur + 0.05;
    }

    // Prepare incoming deck
    inDeck.trackIndex = index;
    inDeck.step = 0;
    inDeck.nextNoteTime = now + 0.02;
    inDeck.stopAt = 0;
    inDeck.active = true;

    // Reset deck filter
    try {
      inDeck.filter.frequency.cancelScheduledValues(now);
      inDeck.filter.frequency.setValueAtTime(
        index === 2 ? clamp(950 * Math.pow(20, channelClarity), 200, 20000) : 20000,
        now
      );
    } catch (e) {}

    var targetGain = TRACKS[index].gain;
    inDeck.gain.gain.cancelScheduledValues(now);
    inDeck.gain.gain.setValueAtTime(MIN_GAIN, now);
    rampGain(inDeck.gain.gain, targetGain, fadeInDur, now);

    activeDeckIdx = nextDeckIdx;
    currentSlide = index;
    applyChannelClarity(false);
    startScheduler();

    // If entering Slide 7 (index 6) from the Countdown Drop, fire triumphant impact!
    if (index === 6 && instantDrop) {
      playDropImpact(now + 0.015);
    }
  }

  function playDropImpact(time) {
    if (!ctx || !sfxGain) return;
    // Crash + bright triumphant C major fanfare
    playCrash(sfxGain, time, 0.28, 1.35);
    playKick(sfxGain, time, 0.55, 165, 42, 0.22);
    var fanfare = [72, 76, 79, 84]; // C5, E5, G5, C6
    for (var i = 0; i < fanfare.length; i++) {
      playPluck(sfxGain, time + i * 0.055, fanfare[i], 0.65, 0.16, 'triangle', 5200, true);
    }
  }

  function duckMusicBriefly(durationSec) {
    if (!ctx || !musicGain) return;
    var now = ctx.currentTime;
    var base = modalDucking ? 0.72 : 1.0;
    rampGain(musicGain.gain, base * 0.52, 0.05, now);
    rampGain(musicGain.gain, base, 0.28, now + (durationSec || 0.35));
  }

  // ---------------------------------------------------------------------------
  // Visibility Handling (pause on tab hide / phone lock)
  // ---------------------------------------------------------------------------
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', function () {
      if (!ctx) return;
      if (document.hidden) {
        wasPlayingBeforeHide = ctx.state === 'running';
        stopScheduler();
        if (ctx.state === 'running') {
          ctx.suspend().catch(function () {});
        }
      } else {
        if (wasPlayingBeforeHide && isUnlocked && !muted) {
          ctx.resume().then(function () {
            startScheduler();
          }).catch(function () {});
        }
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------
  var AudioEngine = {
    unlock: function () {
      if (!ensureGraph()) return false;

      // Synchronous unlock for iOS Safari
      try {
        if (ctx.state === 'suspended') {
          ctx.resume();
        }
        // Play a 1-sample silent buffer to fully unlock iOS Web Audio
        var silentBuf = ctx.createBuffer(1, 1, 22050);
        var src = ctx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(ctx.destination);
        src.start(0);
      } catch (e) {}

      var wasAlreadyUnlocked = isUnlocked;
      isUnlocked = true;

      if (!wasAlreadyUnlocked || !decks[activeDeckIdx].active) {
        startSlideOnDeck(desiredSlide, false);
      } else {
        startScheduler();
      }

      return ctx.state === 'running' || isUnlocked;
    },

    setSlide: function (index) {
      var idx = clamp(Math.floor(Number(index) || 0), 0, TRACKS.length - 1);
      desiredSlide = idx;
      hasSlideBeenSet = true;

      // If a countdown was running and user jumps away (except completing into slide 6)
      if (activeCountdownCancel && !(idx === 6 && pendingDrop)) {
        activeCountdownCancel();
      }

      var useDrop = pendingDrop && idx === 6;
      pendingDrop = false;

      if (!ctx || !isUnlocked) {
        currentSlide = idx;
        return;
      }

      // Restore musicGain if it was silenced by countdown
      if (musicGain) {
        var base = modalDucking ? 0.72 : 1.0;
        rampGain(musicGain.gain, base, useDrop ? 0.01 : 0.2, ctx.currentTime);
      }

      if (decks[activeDeckIdx] && decks[activeDeckIdx].active && decks[activeDeckIdx].trackIndex === idx) {
        currentSlide = idx;
        applyChannelClarity(false);
        return;
      }

      startSlideOnDeck(idx, useDrop);
    },

    getTrackInfo: function (index) {
      var idx = index === undefined ? desiredSlide : clamp(Math.floor(Number(index) || 0), 0, TRACKS.length - 1);
      var t = TRACKS[idx];
      return {
        title: t.title,
        genre: t.genre,
        bpm: t.bpm
      };
    },

    setMuted: function (bool) {
      muted = Boolean(bool);
      if (!ctx || !masterGain) return muted;
      var now = ctx.currentTime;
      if (muted) {
        rampGain(masterGain.gain, MIN_GAIN, MUTE_FADE_SEC, now);
      } else {
        if (ctx.state === 'suspended') {
          ctx.resume().catch(function () {});
        }
        rampGain(masterGain.gain, safeGain(volume), MUTE_FADE_SEC, now);
        startScheduler();
      }
      return muted;
    },

    toggleMute: function () {
      if (!muted) {
        return this.setMuted(true);
      }
      if (!isUnlocked) {
        this.unlock();
      }
      return this.setMuted(false);
    },

    isMuted: function () {
      return muted;
    },

    setVolume: function (val) {
      volume = clamp(Number(val), 0, 1);
      if (isNaN(volume)) volume = 0.75;
      if (!ctx || !masterGain || muted) return volume;
      rampGain(masterGain.gain, safeGain(volume), 0.08, ctx.currentTime);
      return volume;
    },

    getVolume: function () {
      return volume;
    },

    setChannelClarity: function (val) {
      channelClarity = clamp(Number(val), 0, 1);
      if (isNaN(channelClarity)) channelClarity = 1;
      applyChannelClarity(false);
    },

    setModalDucking: function (active) {
      modalDucking = Boolean(active);
      if (!ctx || !modalFilter || !musicGain) return;
      var now = ctx.currentTime;
      try {
        modalFilter.frequency.cancelScheduledValues(now);
        modalFilter.frequency.setValueAtTime(Math.max(200, modalFilter.frequency.value), now);
        modalFilter.frequency.exponentialRampToValueAtTime(modalDucking ? 1800 : 20000, now + 0.35);
      } catch (e) {}
      rampGain(musicGain.gain, modalDucking ? 0.72 : 1.0, 0.35, now);
    },

    playCountdownSequence: function (onStep, onComplete) {
      if (activeCountdownCancel) {
        activeCountdownCancel();
      }

      var cancelled = false;
      var timers = [];
      var riserNodes = [];

      function cleanupRiser() {
        for (var i = 0; i < riserNodes.length; i++) {
          try {
            if (riserNodes[i].stop) riserNodes[i].stop();
            if (riserNodes[i].disconnect) riserNodes[i].disconnect();
          } catch (e) {}
        }
        riserNodes = [];
      }

      var cancel = function () {
        if (cancelled) return;
        cancelled = true;
        activeCountdownCancel = null;
        pendingDrop = false;
        for (var i = 0; i < timers.length; i++) {
          clearTimeout(timers[i]);
        }
        timers = [];
        cleanupRiser();
        if (ctx && musicGain) {
          rampGain(musicGain.gain, modalDucking ? 0.72 : 1.0, 0.25, ctx.currentTime);
        }
      };

      activeCountdownCancel = cancel;

      // Launch Web Audio riser + hits if unlocked
      if (ctx && isUnlocked && sfxGain && musicGain) {
        var now = ctx.currentTime;
        var totalRiseSec = 2.16; // 3 * 0.72s

        // Duck background music softly while riser builds
        rampGain(musicGain.gain, 0.25, 0.3, now);
        // Cut to absolute silence at 2.16s for 80ms before drop
        rampGain(musicGain.gain, MIN_GAIN, 0.02, now + totalRiseSec - 0.02);

        // 1) Continuous bandpass white noise riser (200 Hz -> 4200 Hz)
        var rSrc = ctx.createBufferSource();
        rSrc.buffer = noiseBuffer;
        rSrc.loop = true;

        var rFilter = ctx.createBiquadFilter();
        rFilter.type = 'bandpass';
        rFilter.Q.value = 3.2;
        rFilter.frequency.setValueAtTime(200, now);
        rFilter.frequency.exponentialRampToValueAtTime(4200, now + totalRiseSec - 0.02);

        var rGain = ctx.createGain();
        rGain.gain.setValueAtTime(MIN_GAIN, now);
        rGain.gain.exponentialRampToValueAtTime(0.28, now + totalRiseSec - 0.03);
        rGain.gain.setValueAtTime(MIN_GAIN, now + totalRiseSec);

        rSrc.connect(rFilter);
        rFilter.connect(rGain);
        rGain.connect(sfxGain);
        rSrc.start(now);
        rSrc.stop(now + totalRiseSec + 0.02);
        riserNodes.push(rSrc, rGain);

        // 2) Ascending synth pitch sweep
        var sweepOsc = ctx.createOscillator();
        var sweepGain = ctx.createGain();
        sweepOsc.type = 'sawtooth';
        sweepOsc.frequency.setValueAtTime(130.81, now); // C3
        sweepOsc.frequency.exponentialRampToValueAtTime(523.25, now + totalRiseSec - 0.02); // C5

        var sweepFilter = ctx.createBiquadFilter();
        sweepFilter.type = 'lowpass';
        sweepFilter.frequency.setValueAtTime(450, now);
        sweepFilter.frequency.exponentialRampToValueAtTime(3200, now + totalRiseSec - 0.02);

        sweepGain.gain.setValueAtTime(MIN_GAIN, now);
        sweepGain.gain.exponentialRampToValueAtTime(0.14, now + totalRiseSec - 0.03);
        sweepGain.gain.setValueAtTime(MIN_GAIN, now + totalRiseSec);

        sweepOsc.connect(sweepFilter);
        sweepFilter.connect(sweepGain);
        sweepGain.connect(sfxGain);
        sweepOsc.start(now);
        sweepOsc.stop(now + totalRiseSec + 0.02);
        riserNodes.push(sweepOsc, sweepGain);
      }

      function playHit(stepNum) {
        if (!ctx || !isUnlocked || !sfxGain) return;
        var t = ctx.currentTime;
        var roots = { 3: 48, 2: 50, 1: 55 }; // C3 -> D3 -> G3
        var fifths = { 3: 55, 2: 57, 1: 62 };
        var intensity = stepNum === 3 ? 0.36 : stepNum === 2 ? 0.44 : 0.54;
        playKick(sfxGain, t, intensity, 115, 38, 0.24);
        playPluck(sfxGain, t, roots[stepNum] + 12, 0.38, 0.16, 'triangle', 2400, false);
        playPluck(sfxGain, t + 0.01, fifths[stepNum] + 12, 0.35, 0.11, 'sine', 3000, false);
      }

      // Step 3 (t = 0)
      playHit(3);
      if (typeof onStep === 'function') onStep(3);

      // Step 2 (t = 720ms)
      timers.push(setTimeout(function () {
        if (cancelled) return;
        playHit(2);
        if (typeof onStep === 'function') onStep(2);
      }, 720));

      // Step 1 (t = 1440ms)
      timers.push(setTimeout(function () {
        if (cancelled) return;
        playHit(1);
        if (typeof onStep === 'function') onStep(1);
      }, 1440));

      // Complete after 2160ms + 80ms absolute silence = 2240ms
      timers.push(setTimeout(function () {
        if (cancelled) return;
        activeCountdownCancel = null;
        cleanupRiser();
        pendingDrop = true;
        if (typeof onComplete === 'function') onComplete();
      }, 2240));

      return cancel;
    },

    playSfx: function (name) {
      if (!ctx || !isUnlocked || !sfxGain || muted) return;
      var now = ctx.currentTime;

      switch (name) {
        case 'select':
          // Warm crystalline arpeggio (A4 -> C5 -> E5)
          playPluck(sfxGain, now, 69, 0.22, 0.13, 'triangle', 3600, false);
          playPluck(sfxGain, now + 0.055, 72, 0.24, 0.13, 'triangle', 3800, false);
          playPluck(sfxGain, now + 0.11, 76, 0.34, 0.14, 'sine', 4200, true);
          break;

        case 'chime100':
          // Celebratory ascending G major shimmer
          duckMusicBriefly(0.35);
          [79, 83, 86, 91].forEach(function (note, idx) {
            playPluck(sfxGain, now + idx * 0.055, note, 0.42, 0.13, 'sine', 5000, true);
          });
          break;

        case 'confetti':
          // Bright C major stinger + sparkle burst
          duckMusicBriefly(0.3);
          playCrash(sfxGain, now, 0.12, 0.45);
          [72, 76, 79, 84].forEach(function (note, idx) {
            playPluck(sfxGain, now + idx * 0.045, note, 0.48, 0.14, 'triangle', 5200, true);
          });
          break;

        case 'click':
          // Subtle crisp UI tick
          playPluck(sfxGain, now, 81, 0.055, 0.08, 'sine', 2400, false);
          break;

        case 'seal':
          // Dramatic seal unlock thud + resonance
          playKick(sfxGain, now, 0.45, 110, 36, 0.22);
          playPluck(sfxGain, now + 0.03, 60, 0.4, 0.15, 'triangle', 2200, true);
          playPluck(sfxGain, now + 0.08, 67, 0.45, 0.13, 'sine', 3000, true);
          break;

        case 'easteregg':
          // Magical golden fanfare (CDU 020 / Secret Colophon)
          duckMusicBriefly(0.75);
          [72, 76, 79, 83, 84, 88, 91].forEach(function (note, idx) {
            playPluck(sfxGain, now + idx * 0.065, note, 0.55, 0.14, 'triangle', 5600, true);
          });
          break;

        default:
          playPluck(sfxGain, now, 74, 0.12, 0.09, 'sine', 2800, false);
          break;
      }
    },

    getAudioLevel: function () {
      var zeroBars = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      if (!ctx || !analyser || !isUnlocked || muted || ctx.state !== 'running') {
        return { rms: 0, bass: 0, bars: zeroBars };
      }

      analyser.getByteFrequencyData(freqData);
      analyser.getByteTimeDomainData(timeData);

      // Compute RMS (0..1)
      var sumSq = 0;
      for (var i = 0; i < timeData.length; i++) {
        var norm = (timeData[i] - 128) / 128;
        sumSq += norm * norm;
      }
      var rms = clamp(Math.sqrt(sumSq / timeData.length) * 2.4, 0, 1);

      // Compute Bass energy (bins 0..4)
      var bassSum = 0;
      for (var b = 0; b < 5; b++) {
        bassSum += freqData[b] / 255;
      }
      var bass = clamp((bassSum / 5) * 1.15, 0, 1);

      // Map 64 frequency bins into 9 musical equalizer bars (log-spaced)
      var ranges = [
        [0, 2],
        [2, 4],
        [4, 7],
        [7, 11],
        [11, 16],
        [16, 23],
        [23, 32],
        [32, 44],
        [44, 60]
      ];
      var bars = [];
      for (var r = 0; r < ranges.length; r++) {
        var start = ranges[r][0];
        var end = ranges[r][1];
        var acc = 0;
        for (var k = start; k < end; k++) {
          acc += freqData[k] / 255;
        }
        // Slight boost on higher bars so visual EQ looks lively across all 9 bands
        var boost = 1 + r * 0.06;
        bars.push(clamp((acc / (end - start)) * boost, 0, 1));
      }

      return {
        rms: rms,
        bass: bass,
        bars: bars
      };
    }
  };

  global.AudioEngine = AudioEngine;
})(window);
