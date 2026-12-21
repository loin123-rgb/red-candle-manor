// 《紅燭白燈洋房》分層音訊引擎：
// 1. 封面主題曲（bgm_title.mp3）僅於封面播放，進遊戲後平滑淡出交給各場景專屬配樂。
// 2. 場景配樂（bgm_scene_*.mp3 / bgm_ending_*.mp3）播完一輪後自動「靜謐留白 15 秒」再淡入，避免音樂無間斷轟炸。
// 3. 獨立配音通道（playVoice / stopVoice）：後期加入角色配音（assets/voices/*.mp3）時，
//    背景配樂自動平滑閃避壓低（Audio Ducking），語音結束自動回升！
// 4. 獨立三軌音量控制：配樂 (bgmVol)、語音 (voiceVol)、音效 (sfxVol)。

export const TRACK_NAMES = {
  title: '〈誰能陪我坐一晚〉',
  manor: '〈深宅舊塵〉',
  warm: '〈藥香舊憶〉',
  cellar: '〈冰棺寒霧〉',
  climax: '〈紅燭對質〉',
  endingGood: '〈燈下無人〉',
  endingBad: '〈紅燭不滅〉',
  silent: '（靜謐無樂）',
};

const TRACK_FILES = {
  title: 'assets/audio/bgm_title.mp3',
  manor: 'assets/audio/bgm_scene_manor.mp3',
  warm: 'assets/audio/bgm_scene_warm.mp3',
  cellar: 'assets/audio/bgm_scene_cellar.mp3',
  climax: 'assets/audio/bgm_scene_climax.mp3',
  endingGood: 'assets/audio/bgm_ending_good.mp3',
  endingBad: 'assets/audio/bgm_ending_bad.mp3',
};

// 場景配樂每次播完後的留白秒數（封面與終章對質不留白，其餘場景給予懸疑靜謐呼吸感）
const REST_GAP_MS = {
  title: 0,
  manor: 16000,
  warm: 14000,
  cellar: 18000,
  climax: 0,
  endingGood: 0,
  endingBad: 0,
};

const FADE_MS = 1000;
const DUCK_FACTOR = 0.28; // 有角色配音說話時，背景配樂自動壓低為 28%

export const SoundEngine = (() => {
  let ctx = null;
  let masterGain = null;
  let enabled = true;
  let bgmVol = 0.42;   // 柔和襯底音量，不搶戲
  let voiceVol = 1.0;  // 預留後期角色配音主音量
  let sfxVol = 0.78;   // 互動音效音量

  let currentMode = null;
  let activeAudio = null;
  let activeVoice = null;
  let isDucking = false;
  let restTimer = null;
  let fadeTimers = new Set();
  let onTrackChangeCb = null;
  let onPlayStateCb = null;
  const audioPool = new Map();

  function targetBgmLevel() {
    if (!enabled || bgmVol <= 0.001) return 0;
    return bgmVol * (isDucking ? DUCK_FACTOR : 1);
  }

  function notifyPlayState(isPlaying) {
    if (onPlayStateCb) onPlayStateCb(isPlaying, TRACK_NAMES[currentMode] || '〈誰能陪我坐一晚〉');
  }

  function ensureCtx() {
    if (!enabled || sfxVol <= 0.001) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = sfxVol;
      masterGain.connect(ctx.destination);
    }
    if (masterGain) masterGain.gain.value = sfxVol;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function getOrCreateAudio(mode) {
    if (audioPool.has(mode)) return audioPool.get(mode);
    const src = TRACK_FILES[mode] || TRACK_FILES.manor;
    const el = new Audio(src);
    el.loop = REST_GAP_MS[mode] === 0;
    el.preload = 'auto';
    el.volume = 0;

    // 有留白設定的場景：播完一輪後靜謐留白數秒，再柔和淡入下一輪
    if (REST_GAP_MS[mode] > 0) {
      el.addEventListener('ended', () => {
        if (activeAudio !== el || currentMode !== mode || !enabled) return;
        clearTimeout(restTimer);
        restTimer = setTimeout(() => {
          if (activeAudio === el && currentMode === mode && enabled && bgmVol > 0.001) {
            try { el.currentTime = 0; el.volume = 0; } catch {}
            el.play()
              .then(() => fadeVolume(el, targetBgmLevel(), FADE_MS))
              .catch(() => {});
          }
        }, REST_GAP_MS[mode]);
      });
    }

    audioPool.set(mode, el);
    return el;
  }

  function fadeVolume(audioEl, toVol, durationMs, onDone = null) {
    if (!audioEl) {
      if (onDone) onDone();
      return;
    }
    if (audioEl._fadeTimer) {
      clearInterval(audioEl._fadeTimer);
      fadeTimers.delete(audioEl._fadeTimer);
      audioEl._fadeTimer = null;
    }
    const fromVol = audioEl.volume;
    const start = performance.now();
    const timer = setInterval(() => {
      const p = Math.min(1, (performance.now() - start) / Math.max(50, durationMs));
      const v = fromVol + (toVol - fromVol) * p;
      try { audioEl.volume = Math.max(0, Math.min(1, v)); } catch {}
      if (p >= 1) {
        clearInterval(timer);
        fadeTimers.delete(timer);
        if (audioEl._fadeTimer === timer) audioEl._fadeTimer = null;
        if (onDone) onDone();
      }
    }, 30);
    audioEl._fadeTimer = timer;
    fadeTimers.add(timer);
  }

  function stopAmbient() {
    clearTimeout(restTimer);
    if (activeAudio) {
      const old = activeAudio;
      activeAudio = null;
      fadeVolume(old, 0, 650, () => {
        try { old.pause(); } catch {}
      });
    }
    currentMode = 'silent';
    if (onTrackChangeCb) onTrackChangeCb(TRACK_NAMES.silent);
    notifyPlayState(false);
  }

  function startAmbient(mode = 'manor') {
    if (mode === 'silent') {
      stopAmbient();
      return;
    }
    const target = TRACK_FILES[mode] ? mode : 'manor';
    if (currentMode === target && activeAudio && !activeAudio.paused) {
      fadeVolume(activeAudio, targetBgmLevel(), 450);
      return;
    }

    clearTimeout(restTimer);
    currentMode = target;
    if (onTrackChangeCb) onTrackChangeCb(TRACK_NAMES[target] || '');
    if (!enabled || bgmVol <= 0.001) {
      notifyPlayState(false);
      return;
    }

    const nextEl = getOrCreateAudio(target);
    const prevEl = activeAudio;
    if (prevEl === nextEl) {
      try { nextEl.volume = Math.min(0.16, targetBgmLevel()); } catch {}
      nextEl.play()
        .then(() => { fadeVolume(nextEl, targetBgmLevel(), FADE_MS); notifyPlayState(true); })
        .catch(() => notifyPlayState(false));
      return;
    }

    if (prevEl) {
      fadeVolume(prevEl, 0, FADE_MS * 0.8, () => {
        if (activeAudio !== prevEl) {
          try { prevEl.pause(); } catch {}
        }
      });
    }

    activeAudio = nextEl;
    try { nextEl.volume = Math.min(0.16, targetBgmLevel()); } catch {}
    nextEl.play()
      .then(() => {
        if (activeAudio === nextEl && enabled) {
          fadeVolume(nextEl, targetBgmLevel(), FADE_MS);
          notifyPlayState(true);
        }
      })
      .catch(() => notifyPlayState(false));
  }

  function resumeIfPaused() {
    if (!enabled || bgmVol <= 0.001 || !currentMode || currentMode === 'silent') return;
    if (!activeAudio) {
      startAmbient(currentMode);
      return;
    }
    if (activeAudio.paused) {
      try { activeAudio.volume = Math.min(0.16, targetBgmLevel()); } catch {}
      activeAudio.play()
        .then(() => { fadeVolume(activeAudio, targetBgmLevel(), 600); notifyPlayState(true); })
        .catch(() => notifyPlayState(false));
    }
  }

  // ===================== 獨立角色配音通道（支援自動閃避壓低配樂） =====================
  function setDucking(flag) {
    if (isDucking === flag) return;
    isDucking = flag;
    if (activeAudio && !activeAudio.paused && enabled) {
      fadeVolume(activeAudio, targetBgmLevel(), flag ? 260 : 520);
    }
  }

  function stopVoice() {
    if (activeVoice) {
      try { activeVoice.pause(); activeVoice.currentTime = 0; } catch {}
      activeVoice = null;
    }
    setDucking(false);
  }

  function playVoice(url) {
    stopVoice();
    if (!enabled || voiceVol <= 0.001 || !url) return;
    const v = new Audio(url);
    v.volume = Math.max(0, Math.min(1, voiceVol));
    activeVoice = v;
    setDucking(true);
    const done = () => {
      if (activeVoice === v) {
        activeVoice = null;
        setDucking(false);
      }
    };
    v.addEventListener('ended', done);
    v.addEventListener('error', done);
    v.play().catch(done);
  }

  // ===================== 互動音效（Web Audio） =====================
  function playTone(freq, duration = 0.18, type = 'sine', gainVal = 0.08, slideTo = null) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function playNoise(duration = 0.14, filterFreq = 800, gainVal = 0.055) {
    const c = ensureCtx();
    if (!c) return;
    const bufSize = Math.max(1, Math.floor(c.sampleRate * duration));
    const buf = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.6;
    const g = c.createGain();
    const now = c.currentTime;
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    src.start(now);
  }

  function playPluck(freq, vol = 0.09, dur = 1.4) {
    const c = ensureCtx();
    if (!c || !freq) return;
    const now = c.currentTime;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3600, freq * 5.5), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.4), now + dur * 0.75);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    const o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(freq, now);
    o.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    o.start(now);
    o.stop(now + dur + 0.04);
  }

  function playHeartbeat(vol = 0.16) {
    const c = ensureCtx();
    if (!c) return;
    const hit = (delay, f0, amp) => {
      const now = c.currentTime + delay;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f0, now);
      o.frequency.exponentialRampToValueAtTime(34, now + 0.18);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      o.connect(g);
      g.connect(masterGain);
      o.start(now);
      o.stop(now + 0.24);
    };
    hit(0, 72, vol);
    hit(0.24, 58, vol * 0.72);
  }

  return {
    isEnabled() { return enabled; },
    isPlaying() { return !!(enabled && activeAudio && !activeAudio.paused); },
    getVolumes() { return { bgmVol, voiceVol, sfxVol }; },
    setVolumes({ bgm, voice, sfx }) {
      if (typeof bgm === 'number') {
        bgmVol = Math.max(0, Math.min(1, bgm));
        if (activeAudio) {
          if (bgmVol <= 0.001) {
            try { activeAudio.pause(); } catch {}
            notifyPlayState(false);
          } else if (enabled) {
            if (activeAudio.paused && currentMode && currentMode !== 'silent') {
              activeAudio.play().catch(() => {});
            }
            fadeVolume(activeAudio, targetBgmLevel(), 200);
            notifyPlayState(true);
          }
        }
      }
      if (typeof voice === 'number') {
        voiceVol = Math.max(0, Math.min(1, voice));
        if (activeVoice) try { activeVoice.volume = voiceVol; } catch {}
      }
      if (typeof sfx === 'number') {
        sfxVol = Math.max(0, Math.min(1, sfx));
        if (masterGain) masterGain.gain.value = sfxVol;
      }
    },
    onTrackChange(cb) { onTrackChangeCb = cb; },
    onPlayState(cb) { onPlayStateCb = cb; },
    getCurrentTrackName() { return TRACK_NAMES[currentMode] || '〈誰能陪我坐一晚〉'; },
    setEnabled(v) {
      enabled = !!v;
      if (!enabled) {
        clearTimeout(restTimer);
        stopVoice();
        if (activeAudio) { try { activeAudio.pause(); } catch {} }
        notifyPlayState(false);
      } else if (currentMode && currentMode !== 'silent') {
        const m = currentMode;
        currentMode = null;
        startAmbient(m);
      }
    },
    toggle() {
      this.setEnabled(!enabled);
      return enabled;
    },
    startAmbient,
    stopAmbient,
    resumeIfPaused,
    playVoice,
    stopVoice,
    typeTick() { playTone(560 + Math.random() * 80, 0.022, 'triangle', 0.012); },
    click() { playTone(390, 0.065, 'triangle', 0.042, 280); },
    paper() { playNoise(0.22, 1750, 0.052); },
    knock() {
      playNoise(0.09, 250, 0.18);
      setTimeout(() => playNoise(0.09, 235, 0.16), 210);
      setTimeout(() => playNoise(0.11, 215, 0.15), 430);
    },
    abacus() {
      playTone(960, 0.055, 'triangle', 0.058, 700);
      setTimeout(() => playTone(1180, 0.05, 'triangle', 0.045, 880), 45);
    },
    chime() {
      playPluck(293.66, 0.085, 1.3);
      setTimeout(() => playPluck(440.0, 0.085, 1.5), 110);
      setTimeout(() => playPluck(587.33, 0.095, 1.8), 220);
    },
    clue() {
      playPluck(329.63, 0.075, 1.1);
      setTimeout(() => playPluck(440.0, 0.085, 1.4), 105);
    },
    dial() { playTone(195, 0.1, 'sawtooth', 0.042, 140); },
    creak() {
      playTone(128, 0.65, 'sawtooth', 0.042, 86);
      playNoise(0.55, 390, 0.048);
    },
    error() {
      playTone(185, 0.18, 'sawtooth', 0.062, 128);
      setTimeout(() => playTone(138, 0.3, 'sawtooth', 0.062, 94), 165);
    },
    tick() { playTone(720, 0.036, 'square', 0.02); },
    heartbeat() { playHeartbeat(0.18); },
    shock() {
      playHeartbeat(0.22);
      playTone(92, 0.9, 'sawtooth', 0.058, 58);
      playPluck(349.23, 0.095, 1.6);
    },
    revealChord() {
      [146.83, 220.0, 293.66, 329.63, 440.0].forEach((f, i) => {
        setTimeout(() => playPluck(f, 0.08, 2.0), i * 95);
      });
    },
    badChord() {
      playHeartbeat(0.2);
      [146.83, 174.61, 220.0].forEach((f, i) => {
        setTimeout(() => playTone(f, 1.3, 'sawtooth', 0.04), i * 110);
      });
    },
  };
})();
