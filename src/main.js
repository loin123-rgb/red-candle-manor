// 《紅燭白燈洋房》第一案｜沈家洋樓驚魂夜 — v2.0 劇情向精修版核心引擎
import {
  CHARACTERS,
  SCENES,
  EVIDENCE_CATALOG,
  OBSERVATION_CATALOG,
  HERB_CODEX_ENTRIES,
  SPECIAL_HERB_ENTRIES,
  PROLOGUE_SCRIPT,
  ROOM_INTRO_SCRIPTS,
} from './data.js';
import { SoundEngine } from './audio.js';
import { AdBridge } from './ad_bridge.js';
import { PuzzleManager } from './puzzles.js';
import { AtmosphereFX } from './fx.js';
import { iconSvg } from './icons.js';
import { MemoryRoomUI } from '../memory/memory_room.js';
import {
  loadMemoryProgress,
  saveMemoryProgress,
  mergeMemoryProgress,
} from '../memory/memory_engine.js';

const SAVE_KEY = 'red_candle_manor_case1_v2';

class ManorGame {
  constructor() {
    this.puzzles = new PuzzleManager(this);
    this.fx = new AtmosphereFX(document.getElementById('fxCanvas'));
    this.state = this.createInitialState();
    this.memoryRoom = new MemoryRoomUI(
      () => this.getMemoryRoomState(),
      () => this.getMemoryProgress()
    );
    this.dialogueQueue = [];
    this.dialogueCallback = null;
    this.currentLine = null;
    this.typeTimer = null;
    this.isTyping = false;
    this.fullLineHtml = '';
    this.toastTimer = null;

    this.bindGlobalUI();
    SoundEngine.onTrackChange((name) => {
      const el = document.getElementById('hudTrackName');
      if (el && name) el.textContent = name;
    });
    SoundEngine.onPlayState((playing, trackName) => {
      const btn = document.getElementById('titleBgmBtn');
      const txt = document.getElementById('titleBgmText');
      if (!btn || !txt) return;
      if (!SoundEngine.isEnabled()) {
        btn.classList.remove('playing', 'needs-tap');
        txt.textContent = `主題曲已靜音・點此開啟`;
      } else if (playing) {
        btn.classList.add('playing');
        btn.classList.remove('needs-tap');
        txt.textContent = `正在播放主題曲${trackName}`;
      } else {
        btn.classList.remove('playing');
        btn.classList.add('needs-tap');
        txt.textContent = `點此播放主題曲${trackName}`;
      }
    });
    // 瀏覽器任何使用者點擊皆確保喚醒或接續配樂，絕不因自動播放策略靜音
    const ensureAudioGesture = (ev) => {
      if (ev.target?.closest?.('#titleBgmBtn') || ev.target?.closest?.('#btnAudio')) return;
      if (!SoundEngine.isEnabled()) return;
      if (this.state.phase === 'title') {
        SoundEngine.startAmbient('title');
      } else {
        SoundEngine.resumeIfPaused();
      }
    };
    window.addEventListener('pointerdown', ensureAudioGesture, { passive: true });
    window.addEventListener('keydown', ensureAudioGesture, { passive: true });
    this.initSDKAndBoot();
  }

  createInitialState() {
    return {
      phase: 'title',
      location: 'courtyard',
      unlockedLocations: new Set(['courtyard', 'hall', 'bridal']),
      visitedRooms: new Set(['courtyard', 'bridal']), // 序章已經歷庭院與二樓喜房門外
      evidence: new Set(),
      items: new Set(),
      observations: new Set(),
      flags: new Set(),
      cellarClues: new Set(),
      stages: {
        s2: 'open',      // 正式第一關：藥鋪殺價
        s3: 'open',      // 正式第二關：藥房還原百解劑
        s4: 'open',      // 正式第三關：帳房驗貨
        s4Bonus: 'open', // 帳房可選 25 秒加試
        s5: 'open',      // 正式第四關：地下花廳開棺
      },
      adRetriesUsed: 0,
      wanqiuRevealed: false, // 嚴格防劇透鎖
      endingReached: null,
    };
  }

  async initSDKAndBoot() {
    AdBridge.init().catch(() => {});
    this.checkContinueButton();
    this.renderTitleScreen();
  }

  saveGame() {
    if (this.state.phase !== 'explore') return;
    try {
      const payload = {
        location: this.state.location,
        unlockedLocations: [...this.state.unlockedLocations],
        visitedRooms: [...this.state.visitedRooms],
        evidence: [...this.state.evidence],
        items: [...this.state.items],
        observations: [...this.state.observations],
        flags: [...this.state.flags],
        cellarClues: [...this.state.cellarClues],
        stages: this.state.stages,
        adRetriesUsed: this.state.adRetriesUsed,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch {}
  }

  loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem('red_candle_manor_case1_v1');
      if (!raw) return false;
      const d = JSON.parse(raw);
      this.state = this.createInitialState();
      this.state.phase = 'explore';
      this.state.location = d.location || 'courtyard';
      this.state.unlockedLocations = new Set(d.unlockedLocations || ['courtyard', 'hall', 'bridal']);
      this.state.visitedRooms = new Set(d.visitedRooms || ['courtyard', 'bridal']);
      this.state.evidence = new Set(d.evidence || []);
      this.state.items = new Set(d.items || []);
      this.state.observations = new Set(d.observations || []);
      this.state.flags = new Set(d.flags || []);
      this.state.cellarClues = new Set(d.cellarClues || []);
      // 相容舊檔：忽略已移除的 s1，只保留五關有效狀態
      const oldStages = d.stages || {};
      this.state.stages = {
        s2: oldStages.s2 || 'open',
        s3: oldStages.s3 || 'open',
        s4: oldStages.s4 || 'open',
        s4Bonus: oldStages.s4Bonus || 'open',
        s5: oldStages.s5 || 'open',
      };
      this.state.adRetriesUsed = d.adRetriesUsed || 0;
      return true;
    } catch {
      return false;
    }
  }

  clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch {}
  }

  // 唯讀取得回憶室查詢用狀態：封面開啟時唯讀解析現有存檔，絕不寫入或覆蓋原存檔
  getMemoryRoomState() {
    if (this.state.phase === 'title') {
      try {
        const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem('red_candle_manor_case1_v1');
        if (!raw) return this.state;
        const d = JSON.parse(raw);
        return {
          phase: 'title',
          location: d.location || 'courtyard',
          unlockedLocations: new Set(d.unlockedLocations || ['courtyard', 'hall', 'bridal']),
          visitedRooms: new Set(d.visitedRooms || ['courtyard', 'bridal']),
          evidence: new Set(d.evidence || []),
          items: new Set(d.items || []),
          observations: new Set(d.observations || []),
          flags: new Set(d.flags || []),
          cellarClues: new Set(d.cellarClues || []),
          stages: {
            s2: d.stages?.s2 || 'open',
            s3: d.stages?.s3 || 'open',
            s4: d.stages?.s4 || 'open',
            s4Bonus: d.stages?.s4Bonus || 'open',
            s5: d.stages?.s5 || 'open',
          },
          endingReached: this.state.endingReached,
        };
      } catch {
        return this.state;
      }
    }
    return this.state;
  }

  getMemoryProgress() {
    try {
      return loadMemoryProgress(localStorage);
    } catch {
      return null;
    }
  }

  persistMemoryProgress() {
    try {
      const existing = loadMemoryProgress(localStorage);
      const merged = mergeMemoryProgress(existing, this.state);
      saveMemoryProgress(merged, localStorage);
    } catch {}
  }

  checkContinueButton() {
    const btn = document.getElementById('btnContinue');
    if (!btn) return;
    let hasSave = false;
    try { hasSave = !!localStorage.getItem(SAVE_KEY); } catch {}
    btn.classList.toggle('hidden', !hasSave);
  }

  bindGlobalUI() {
    document.getElementById('titleBgmBtn').onclick = () => {
      if (!SoundEngine.isEnabled()) {
        SoundEngine.setEnabled(true);
        SoundEngine.startAmbient('title');
      } else if (SoundEngine.isPlaying()) {
        SoundEngine.setEnabled(false);
      } else {
        SoundEngine.startAmbient('title');
      }
    };
    document.getElementById('btnNewGame').onclick = () => { SoundEngine.click(); this.startNewGame(); };
    document.getElementById('btnContinue').onclick = () => {
      SoundEngine.click();
      if (this.loadGame()) {
        AdBridge.gameplayStart();
        SoundEngine.startAmbient('manor');
        this.enterExploreMode();
      }
    };
    document.getElementById('btnHowTo').onclick = () => { SoundEngine.click(); this.openHowToModal(); };
    document.getElementById('btnTitleMemory')?.addEventListener('click', () => { SoundEngine.click(); this.memoryRoom.open(); });
    document.getElementById('btnMemoryRoom')?.addEventListener('click', () => { SoundEngine.click(); this.memoryRoom.open(); });
    document.getElementById('btnBag').onclick = () => { SoundEngine.click(); this.openEvidenceModal(); };
    document.getElementById('btnCodex').onclick = () => { SoundEngine.click(); this.openCodexModal(); };
    document.getElementById('btnHint').onclick = () => { SoundEngine.click(); this.openHintModal(); };
    document.getElementById('btnAudio').onclick = () => {
      SoundEngine.click();
      this.openAudioModal();
    };
    document.getElementById('btnRestart').onclick = () => {
      if (confirm('確定要回到序章重新開始這一輪嗎？（本輪目前的搜證與挑戰紀錄將會清空）')) {
        SoundEngine.click();
        this.clearSave();
        this.startNewGame();
      }
    };
    // 點擊對話卡本身也可加速打字或推進劇情
    document.getElementById('dlgCard').addEventListener('click', (ev) => {
      if (ev.target.closest('button')) return;
      this.handleDialogueAdvance();
    });
    document.getElementById('dlgNext').onclick = () => this.handleDialogueAdvance();
  }

  renderTitleScreen() {
    this.state.phase = 'title';
    AdBridge.gameplayStop();
    this.fx.setMode('mist');
    document.getElementById('titleScreen').classList.remove('hidden');
    document.getElementById('gameScreen').classList.add('hidden');
    document.getElementById('endingScreen').classList.add('hidden');
    this.checkContinueButton();
    // 嘗試於封面自動播放主題曲〈誰能陪我坐一晚〉；若瀏覽器阻擋自動播放，右上角會閃爍提示點一下即播
    SoundEngine.startAmbient('title');
  }

  startNewGame() {
    this.puzzles.close();
    this.state = this.createInitialState();
    this.state.phase = 'prologue';
    AdBridge.gameplayStart();
    // 離開封面進入序章：主題曲平滑淡出留白，把舞台交給對白與日後的角色配音
    SoundEngine.stopAmbient();

    document.getElementById('titleScreen').classList.add('hidden');
    document.getElementById('endingScreen').classList.add('hidden');
    document.getElementById('gameScreen').classList.remove('hidden');
    document.getElementById('exploreUI').classList.add('hidden');

    this.playDialogue(PROLOGUE_SCRIPT, () => {
      this.grantEvidence('ev_bridal_note', false);
      this.state.location = 'bridal';
      this.state.phase = 'explore';
      this.saveGame();
      this.enterExploreMode();
      this.showToast('已收下核心證物【喜房來信】。直接點擊畫中發光處或下方清單展開探查。');
    });
  }

  enterExploreMode() {
    this.state.phase = 'explore';
    document.getElementById('titleScreen').classList.add('hidden');
    document.getElementById('endingScreen').classList.add('hidden');
    document.getElementById('gameScreen').classList.remove('hidden');
    document.getElementById('dialogueLayer').classList.add('hidden');
    document.getElementById('exploreUI').classList.remove('hidden');
    this.renderCurrentRoom();
  }

  grantEvidence(id, toast = true) {
    const info = EVIDENCE_CATALOG[id];
    if (!info) return;
    const isNew = !this.state.evidence.has(id);
    this.state.evidence.add(id);
    this.state.items.add(id);
    if (isNew && toast) {
      SoundEngine.clue();
      this.showToast(`收入卷宗【${info.name}】`);
    }
    this.updateTopHud();
    this.saveGame();
  }

  grantItem(id, label = null) {
    const isNew = !this.state.items.has(id);
    this.state.items.add(id);
    if (EVIDENCE_CATALOG[id]) this.state.evidence.add(id);
    if (isNew && label) {
      SoundEngine.clue();
      this.showToast(`取得道具【${label}】`);
    }
    this.updateTopHud();
    this.saveGame();
  }

  recordObservation(obsId) {
    const info = OBSERVATION_CATALOG[obsId];
    if (!info) return;
    const isNew = !this.state.observations.has(obsId);
    this.state.observations.add(obsId);
    if (isNew) {
      SoundEngine.clue();
      this.showToast(`記入觀察筆記【${info.title}】`);
    }
    this.saveGame();
  }

  unlockLocation(locId, message = null) {
    const isNew = !this.state.unlockedLocations.has(locId);
    this.state.unlockedLocations.add(locId);
    if (isNew && message) this.showToast(message);
    this.saveGame();
  }

  showToast(msg) {
    const el = document.getElementById('toastBox');
    el.textContent = msg;
    el.classList.remove('hidden');
    el.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.classList.add('hidden'), 260);
    }, 3600);
  }

  // ==========================================================
  // 劇本殺電影級對話劇場（章節幕卡・逐字打字機・互動選項・嚴格防劇透）
  // ==========================================================
  playDialogue(lines, onComplete = null) {
    this.dialogueQueue = [...lines];
    this.dialogueCallback = onComplete;
    document.getElementById('exploreUI').classList.add('hidden');
    document.getElementById('dialogueLayer').classList.remove('hidden');
    this.nextDialogueLine();
  }

  showChapterCard(card, onDone) {
    const layer = document.getElementById('chapterOverlay');
    layer.innerHTML = `
      <div class="chapter-box">
        <div class="chapter-num">${card.num}</div>
        <div class="chapter-line"></div>
        <h2 class="chapter-title">${card.title}</h2>
        <p class="chapter-sub">${card.sub}</p>
        <div class="chapter-hint">點擊任意處繼續</div>
      </div>
    `;
    layer.classList.remove('hidden');
    SoundEngine.revealChord();

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(autoTimer);
      layer.classList.add('hidden');
      layer.onclick = null;
      onDone();
    };
    layer.onclick = finish;
    const autoTimer = setTimeout(finish, 2600);
  }

  nextDialogueLine() {
    clearInterval(this.typeTimer);
    this.isTyping = false;
    SoundEngine.stopVoice();

    if (this.dialogueQueue.length === 0) {
      this.currentLine = null;
      document.getElementById('sceneBg')?.classList.remove('fx-sepia');
      document.getElementById('dialogueLayer').classList.add('hidden');
      if (this.state.phase === 'explore') {
        document.getElementById('exploreUI').classList.remove('hidden');
        this.renderCurrentRoom();
      }
      const cb = this.dialogueCallback;
      this.dialogueCallback = null;
      if (cb) cb();
      return;
    }

    const line = this.dialogueQueue.shift();
    if (line.stopMusic) SoundEngine.stopAmbient();
    if (line.chapterCard) {
      const card = line.chapterCard;
      const lineWithoutCard = { ...line, chapterCard: null };
      this.dialogueQueue.unshift(lineWithoutCard);
      this.showChapterCard(card, () => this.nextDialogueLine());
      return;
    }

    this.currentLine = line;
    if (line.scene && SCENES[line.scene]) {
      this.setSceneBackground(line.scene);
    }
    if (line.music) SoundEngine.startAmbient(line.music);
    if (line.sfx && typeof SoundEngine[line.sfx] === 'function') {
      SoundEngine[line.sfx]();
    }
    if (line.voice) {
      SoundEngine.playVoice(line.voice);
    }
    this.applyCameraFx(line.camFx || null);

    const char = CHARACTERS[line.speaker] || CHARACTERS.narrator;
    const portraitBox = document.getElementById('dlgPortraitBox');
    const portraitImg = document.getElementById('dlgPortrait');
    const speakerEl = document.getElementById('dlgSpeaker');
    const textEl = document.getElementById('dlgText');
    const cardEl = document.getElementById('dlgCard');
    const choicesEl = document.getElementById('dlgChoices');
    const nextBtn = document.getElementById('dlgNext');

    const canShowPortrait = char.portrait && (!char.spoilerLocked || this.state.wanqiuRevealed);
    if (canShowPortrait) {
      portraitImg.src = char.portrait;
      portraitImg.alt = char.name;
      portraitBox.classList.remove('hidden');
    } else {
      portraitBox.classList.add('hidden');
    }

    if (char.name) {
      speakerEl.innerHTML = char.title ? `${char.name}<span class="dlg-role">${char.title}</span>` : char.name;
      speakerEl.classList.remove('hidden');
    } else {
      speakerEl.classList.add('hidden');
    }

    cardEl.classList.toggle('letter-style', !!line.isLetter);
    choicesEl.innerHTML = '';
    choicesEl.classList.add('hidden');

    // Typewriter reveal
    const plain = line.text;
    this.fullLineHtml = plain.replace(/\n/g, '<br>');
    textEl.innerHTML = '';
    this.isTyping = true;
    nextBtn.classList.toggle('hidden', !!line.choices);
    nextBtn.textContent = this.dialogueQueue.length > 0 ? '繼續 ▸' : '收起 ▸';

    let i = 0;
    let tickStep = 0;
    const hasVoice = !!line.voice;
    const step = () => {
      i += 2;
      tickStep += 1;
      if (!hasVoice && !line.advanceAfterTyping && tickStep % 3 === 0) SoundEngine.typeTick();
      if (i >= plain.length) {
        this.finishTyping();
        return;
      }
      textEl.innerHTML = plain.slice(0, i).replace(/\n/g, '<br>');
    };
    this.typeTimer = setInterval(step, 26);

    const replayBtn = document.getElementById('dlgReplayVoice');
    if (replayBtn) {
      replayBtn.classList.toggle('hidden', !hasVoice);
      replayBtn.onclick = (ev) => {
        ev.stopPropagation();
        if (line.voice) SoundEngine.playVoice(line.voice);
      };
    }
  }

  applyCameraFx(fxName) {
    const bg = document.getElementById('sceneBg');
    const game = document.getElementById('gameScreen');
    if (bg) bg.classList.toggle('fx-sepia', fxName === 'sepia');
    if (fxName === 'shake' && game) {
      game.classList.remove('cam-shake');
      void game.offsetWidth;
      game.classList.add('cam-shake');
      setTimeout(() => game.classList.remove('cam-shake'), 620);
    }
    if (fxName === 'crimsonFlash') {
      const fl = document.createElement('div');
      fl.className = 'crimson-flash-overlay';
      document.body.appendChild(fl);
      setTimeout(() => fl.remove(), 650);
    }
  }

  finishTyping() {
    clearInterval(this.typeTimer);
    this.isTyping = false;
    const textEl = document.getElementById('dlgText');
    textEl.innerHTML = this.fullLineHtml;

    const line = this.currentLine;
    if (line?.musicAfterTyping) SoundEngine.startAmbient(line.musicAfterTyping);
    if (line?.advanceAfterTyping) {
      this.nextDialogueLine();
      return;
    }
    const choicesEl = document.getElementById('dlgChoices');
    const nextBtn = document.getElementById('dlgNext');
    if (line && line.choices && line.choices.length > 0) {
      nextBtn.classList.add('hidden');
      choicesEl.classList.remove('hidden');
      choicesEl.innerHTML = line.choices.map((ch, idx) => `
        <button type="button" class="dlg-choice-btn" data-idx="${idx}">
          <span class="choice-diamond">◆</span> ${ch.label}
        </button>
      `).join('');
      choicesEl.querySelectorAll('.dlg-choice-btn').forEach((btn) => {
        btn.onclick = () => {
          SoundEngine.click();
          const picked = line.choices[Number(btn.dataset.idx)];
          if (picked.reply && picked.reply.length > 0) {
            this.dialogueQueue = [...picked.reply, ...this.dialogueQueue];
          }
          if (picked.onPick) picked.onPick();
          this.nextDialogueLine();
        };
      });
    }
  }

  handleDialogueAdvance() {
    if (this.isTyping) {
      this.finishTyping();
      return;
    }
    if (this.currentLine && this.currentLine.choices && this.currentLine.choices.length > 0) {
      return; // 等待玩家點選選項
    }
    SoundEngine.click();
    this.nextDialogueLine();
  }

  setSceneBackground(sceneId) {
    const sc = SCENES[sceneId];
    if (!sc) return;
    const bgEl = document.getElementById('sceneBg');
    bgEl.style.backgroundImage = `url('${sc.bg}')`;
    // 封面主題曲僅在封面播放；序章在舅舅家中保持靜謐留白，進入庭院後才淡入場景專屬配樂
    if (sc.ambient) {
      if (sceneId === 'title' && this.state.phase !== 'title') {
        SoundEngine.stopAmbient();
      } else {
        SoundEngine.startAmbient(sc.ambient);
      }
    }
    if (sc.fx) this.fx.setMode(sc.fx);
  }

  // ==========================================================
  // 全幅油畫點觸探索（Point-and-Click Pins + 極簡古風底條）
  // ==========================================================
  updateTopHud() {
    const sc = SCENES[this.state.location];
    document.getElementById('hudLocation').textContent = sc ? sc.name : '沈家洋樓';
    const coreCount = [...this.state.evidence].filter((id) => EVIDENCE_CATALOG[id]?.core).length;
    document.getElementById('hudEvidenceCount').textContent = `${coreCount} / 12`;
    document.getElementById('btnCodex').classList.toggle('hidden', !this.state.items.has('item_herb_codex'));
  }

  navigateToRoom(locId) {
    if (locId === this.state.location) return;
    SoundEngine.click();
    this.state.location = locId;
    const isFirstVisit = !this.state.visitedRooms.has(locId);
    if (isFirstVisit) this.state.visitedRooms.add(locId);
    this.saveGame();

    if (isFirstVisit && ROOM_INTRO_SCRIPTS[locId]) {
      this.playDialogue(ROOM_INTRO_SCRIPTS[locId], () => this.renderCurrentRoom());
    } else {
      this.renderCurrentRoom();
    }
  }

  renderCurrentRoom() {
    this.setSceneBackground(this.state.location);
    this.updateTopHud();
    this.renderNavBar();
    this.renderRoomHotspots();
  }

  renderNavBar() {
    const navOrder = [
      { id: 'courtyard', label: '側門門房', icon: 'lantern' },
      { id: 'hall', label: '一樓正廳', icon: 'frame' },
      { id: 'bridal', label: '二樓喜房', icon: 'candle' },
      { id: 'pharmacy', label: '東廊藥房', icon: 'mortar' },
      { id: 'shop', label: '山下藥鋪', icon: 'scale' },
      { id: 'accounting', label: '洋樓帳房', icon: 'book' },
      { id: 'cellar', label: '地下花廳', icon: 'coffin' },
    ];
    const bar = document.getElementById('roomNav');
    bar.innerHTML = navOrder.map((n) => {
      const unlocked = this.state.unlockedLocations.has(n.id);
      const active = this.state.location === n.id;
      return `
        <button type="button" class="nav-pill ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-loc="${n.id}" ${unlocked ? '' : 'disabled'}>
          ${iconSvg(unlocked ? n.icon : 'lock', 'ico-sm')}
          <span>${n.label}</span>
        </button>
      `;
    }).join('');

    bar.querySelectorAll('.nav-pill:not(:disabled)').forEach((btn) => {
      btn.onclick = () => this.navigateToRoom(btn.dataset.loc);
    });
  }

  renderRoomHotspots() {
    const loc = this.state.location;
    const actions = this.getHotspotsForRoom(loc);
    const pinsLayer = document.getElementById('scenePinsLayer');
    const strip = document.getElementById('hotspotPanel');
    const descEl = document.getElementById('roomSubtitle');

    const subtitles = {
      courtyard: '簷下泛黃白燈籠在山風裡輕晃，左側門房透出暖黃燈光，阿啞靜立石階旁。',
      hall: '挑高正廳冷清寂靜，長案上方粉牆留著一片褪色方印，彷彿被刻意拭去了什麼。',
      bridal: '緊閉的雕花木門貼著褪色紅囍，唯有門縫底下始終淌著一線不滅紅燭光。',
      pharmacy: '陳年藥草微苦氣味縈繞，書案油燈下攤著醫案與震裂的石研缽。',
      shop: '山麓老藥鋪算盤清響，燈火暖黃，藥櫃與價牌一如數年前模樣。',
      accounting: '滿架藍皮帳冊蒙塵，書案右側整齊擺著三只竹編篩盤，靜待驗貨翻帳。',
      cellar: '刺骨寒霧漫過青磚，月光直照冰棺，玻璃蓋半寸縫隙裡隱約露出一角大紅喜服。',
    };
    descEl.textContent = subtitles[loc] || '';

    // 1. 直接標定在油畫物件上的發光互動熱點（Point-and-Click！）
    pinsLayer.innerHTML = actions.map((a, idx) => `
      <button type="button" class="scene-pin ${a.variant || ''} ${a.done ? 'pin-done' : ''}" data-idx="${idx}" style="left:${a.xPct}%;top:${a.yPct}%;">
        <span class="pin-dot"></span>
        <span class="pin-label">${iconSvg(a.icon, 'ico-xs')} ${a.shortLabel || a.title}</span>
      </button>
    `).join('');

    // 2. 底部極簡古銅快捷條（不遮擋油畫，手機與鍵盤玩家也可一眼點取）
    strip.innerHTML = actions.map((a, idx) => `
      <button type="button" class="hotspot-card ${a.variant || ''} ${a.done ? 'done' : ''}" data-idx="${idx}">
        <span class="hs-icon-wrap">${iconSvg(a.icon, 'ico-sm')}</span>
        <span class="hs-title">${a.shortLabel || a.title}</span>
        <span class="hs-badge">${a.badge || '調查'}</span>
      </button>
    `).join('');

    const bindClick = (root) => {
      root.querySelectorAll('[data-idx]').forEach((btn) => {
        btn.onclick = () => {
          SoundEngine.click();
          actions[Number(btn.dataset.idx)].action();
        };
      });
    };
    bindClick(pinsLayer);
    bindClick(strip);
  }

  getHotspotsForRoom(loc) {
    const s = this.state;
    const list = [];

    if (loc === 'courtyard') {
      list.push({
        icon: 'lantern', shortLabel: '簷下破損白燈籠', title: '細看簷下破損的白燈籠',
        badge: s.observations.has('obs_white_lanterns') ? '已筆記' : '觀察',
        done: s.observations.has('obs_white_lanterns'), xPct: 77, yPct: 26,
        action: () => {
          this.recordObservation('obs_white_lanterns');
          this.playDialogue([
            { speaker: 'player', text: '這排泛黃白燈籠，正是當年表嫂晚秋過世時掛上的。幾盞紙面已被山風撕破，流蘇卻還垂著……樓下白燈冷清，二樓喜房卻有人徹夜照看紅燭，著實透著古怪。' },
          ]);
        },
      });
      list.push({
        icon: 'chat', shortLabel: '詢問阿啞', title: '與守屋人阿啞交談', badge: '對話', xPct: 58, yPct: 54,
        action: () => this.talkToAya(),
      });
      list.push({
        icon: 'key', shortLabel: '門房鑰匙木格', title: '查看門房鑰匙木格（第三格刻「藥」）',
        badge: s.items.has('item_pharmacy_key') ? '已取' : '取鑰',
        done: s.items.has('item_pharmacy_key'), xPct: 33, yPct: 55,
        action: () => this.inspectKeyRack(),
      });
      list.push({
        icon: 'book', shortLabel: '油燈旁巡更簿', title: '翻查門房桌角更夫巡更簿',
        badge: s.evidence.has('ev_watchman_log') ? '已收' : '搜證',
        done: s.evidence.has('ev_watchman_log'), xPct: 36, yPct: 68,
        action: () => {
          if (s.evidence.has('ev_watchman_log')) { this.showToast('已收下《更夫巡更簿》，可在證物卷宗詳閱。'); return; }
          this.grantEvidence('ev_watchman_log');
          this.playDialogue([
            { speaker: 'player', sfx: 'paper', text: '油燈旁壓著一本《更夫巡更簿》。我翻回表嫂出事那夜的記錄——' },
            { speaker: 'narrator', isLetter: true, text: '「亥時三刻，風緊。見二少爺沈景澄未持燈籠，自東廊藥房方向疾步上二樓，一盞茶後匆忙下樓。」' },
            { speaker: 'player', text: '沈景澄明明對外一口咬定，他只在白天探望過大嫂……夜半三更不打燈籠上二樓，他在躲什麼？' },
          ]);
        },
      });
    }

    if (loc === 'hall') {
      list.push({
        icon: 'frame', shortLabel: '牆上方印與掛鉤', title: '端詳牆上原本掛全家福的方印與掛鉤',
        badge: s.observations.has('obs_wall_mark') ? '已筆記' : '觀察',
        done: s.observations.has('obs_wall_mark'), xPct: 58, yPct: 37,
        action: () => {
          this.recordObservation('obs_wall_mark');
          this.playDialogue([
            { speaker: 'player', text: '長案正上方只剩一枚銅鉤與淺淺方印——當年這裡掛著沈家全家福。相框沒被燒掉，說不定還壓在這間正廳的某處，看看長案四周吧。' },
          ]);
        },
      });
      list.push({
        icon: 'tray', shortLabel: '長案茶盤與黑框', title: '移開茶盤、翻看黑框相片並抽出借鑰簽',
        badge: s.items.has('item_pharmacy_slip') ? '已取' : '翻查實物',
        done: s.items.has('item_pharmacy_slip'), variant: !s.items.has('item_pharmacy_slip') ? 'highlight' : '',
        xPct: 71, yPct: 58,
        action: () => this.inspectHallTeaTray(),
      });
      list.push({
        icon: 'book', shortLabel: '東廊書架《百草藥經》', title: '翻閱東廊旁書架古籍《百草藥經》',
        badge: s.items.has('item_herb_codex') ? '翻閱' : '取走',
        done: s.items.has('item_herb_codex'), xPct: 33, yPct: 56,
        action: () => {
          if (s.items.has('item_herb_codex')) { this.openCodexModal(); return; }
          this.grantItem('item_herb_codex', '《百草藥經》');
          this.playDialogue([
            { speaker: 'player', sfx: 'paper', text: '書架上放著一部蘇家世代相傳的《百草藥經》，裡頭細繪著乾品藥材圖與三類入庫印記。先帶在身上，等會去帳房驗貨一定派得上用場。' },
          ]);
        },
      });
      list.push({
        icon: 'seal', shortLabel: '沈家藥號老匾', title: '仰望正廳沈家藥號匾上的雙桂印記',
        badge: s.observations.has('obs_plaque_seal') ? '已筆記' : '觀察',
        done: s.observations.has('obs_plaque_seal'), xPct: 43, yPct: 22,
        action: () => {
          this.recordObservation('obs_plaque_seal');
          this.playDialogue([
            { speaker: 'player', text: '正廳樑下掛著沈家藥號老匾，左下角刻著一枚「雙桂印記」——這枚印記日後可拿來核對藥鋪底單與帳房冊子的封面。' },
          ]);
        },
      });
      if (s.unlockedLocations.has('cellar') || s.evidence.size >= 6) {
        list.push({
          icon: 'seal', shortLabel: '召集沈家人當眾對質', title: '喜堂對質（第五關｜迷霧散開）',
          badge: '第五關・對質', variant: 'crimson', xPct: 58, yPct: 66,
          action: () => this.puzzles.openStage6(),
        });
      }
    }

    if (loc === 'bridal') {
      list.push({
        icon: 'door', shortLabel: '緊閉喜房木門', title: '輕叩喜房木門並重讀紙條', badge: '叩門',
        xPct: 41, yPct: 45,
        action: () => {
          SoundEngine.knock();
          this.playDialogue([
            { speaker: 'narrator', text: '指節輕輕叩在冰冷的雕花木門上。門後依然寂靜無聲，再無第二張紙條滑出。你低頭重讀手裡那張落款「慕白」的紙條，心頭疑雲更重。' },
          ]);
        },
      });
      list.push({
        icon: 'candle', shortLabel: '門縫透出的紅光', title: '蹲身細看門縫底下的紅燭光',
        badge: s.observations.has('obs_red_glow') ? '已筆記' : '觀察',
        done: s.observations.has('obs_red_glow'), xPct: 45, yPct: 76,
        action: () => {
          this.recordObservation('obs_red_glow');
          this.playDialogue([
            { speaker: 'player', text: '床邊的紅燭仍在安穩燃著，火光沒有熄過——屋裡確實一直有人細心照看這盞燭火。只是門閂緊鎖，還看不出點燭的人究竟是誰。' },
          ]);
        },
      });
      list.push({
        icon: 'tray', shortLabel: '矮几送餐托盤', title: '查看門外矮几上的托盤與送餐簿',
        badge: s.evidence.has('ev_meal_log') ? '已收' : '搜證',
        done: s.evidence.has('ev_meal_log'), xPct: 59, yPct: 60,
        action: () => {
          if (s.evidence.has('ev_meal_log')) { this.showToast('已收下《喜房送餐紀錄》，可在證物卷宗詳閱。'); return; }
          this.grantEvidence('ev_meal_log');
          this.playDialogue([
            { speaker: 'player', sfx: 'paper', text: '門外矮几的送餐托盤下壓著《喜房送餐紀錄》。翻到表嫂出事那夜——' },
            { speaker: 'narrator', isLetter: true, text: '「戌時二刻送青釉安神湯一碗；酉時後無廚娘上樓。亥時末收回竟成白瓷素碗，湯汁幾未動。」' },
            { speaker: 'player', text: '正常的晚膳早已收走，可深夜卻有人換掉了青釉湯碗……必須跟巡更簿、晚秋手記和帳房紀錄互相對照！' },
          ]);
        },
      });
    }

    if (loc === 'pharmacy') {
      list.push({
        icon: 'scroll', shortLabel: '書案醫案與裂研缽', title: '翻查書案醫案、送藥簿與製藥書',
        badge: s.flags.has('searched_pharmacy_desk') ? '已查' : '重要搜證',
        done: s.flags.has('searched_pharmacy_desk'),
        variant: !s.flags.has('searched_pharmacy_desk') ? 'highlight' : '',
        xPct: 54, yPct: 60,
        action: () => this.searchPharmacyDesk(),
      });
      list.push({
        icon: 'herb', shortLabel: '百子藥櫃取料', title: '打開百子藥櫃尋找霧葉與琥珀珠',
        badge: s.items.has('mat_mist_leaf') ? '已取' : '採集',
        done: s.items.has('mat_mist_leaf'), xPct: 30, yPct: 40,
        action: () => {
          if (s.items.has('mat_mist_leaf')) { this.showToast('已從百子藥櫃收齊「霧葉」與「琥珀珠」。'); return; }
          this.grantItem('mat_mist_leaf', '霧葉（月牙紋）');
          this.grantItem('mat_amber_bead', '琥珀珠（水紋）');
          this.playDialogue([
            { speaker: 'player', text: '依製藥書記號拉開藥櫃抽屜，找到了帶月牙紋的「霧葉」與水紋的「琥珀珠」。另外兩味白星籽和青紋石，得去山下老藥鋪補齊。' },
          ]);
        },
      });
      if (s.items.has('item_recipe_book')) {
        list.push({
          icon: 'seal', shortLabel: '桌腳暗格木匣', title: '摸索桌腳木匣取定方封籤',
          badge: s.items.has('mat_seal_label') ? '已取' : '開啟',
          done: s.items.has('mat_seal_label'), xPct: 20, yPct: 76,
          action: () => {
            if (s.items.has('mat_seal_label')) { this.showToast('木匣已空，你已收下「定方封籤」。'); return; }
            this.grantItem('mat_seal_label', '定方封籤（定方印）');
            this.playDialogue([
              { speaker: 'player', sfx: 'paper', text: '果然就在製藥書末頁畫出的桌腳暗格！木匣裡靜靜躺著一張晚秋親繪的「定方封籤」。' },
            ]);
          },
        });
      }
      list.push({
        icon: 'mortar', shortLabel: '工作桌還原百解劑', title: '在工作桌還原百解劑（第二關）',
        badge: s.stages.s3 === 'passed' ? '已還原' : s.stages.s3 === 'failed' ? '可補考' : '第二關',
        done: s.stages.s3 === 'passed', variant: s.stages.s3 === 'open' && s.items.has('item_toolset') ? 'highlight' : '',
        xPct: 74, yPct: 62,
        action: () => this.puzzles.openStage3(),
      });
      if (s.items.has('item_frost_ginseng') && !s.evidence.has('ev_wanqiu_annotation')) {
        list.push({
          icon: 'herb', shortLabel: '霜紋參比對拓印', title: '以霜紋參比對製藥書封籤拓印',
          badge: '隱藏支線', variant: 'highlight', xPct: 45, yPct: 48,
          action: () => {
            this.grantEvidence('ev_wanqiu_annotation');
            this.playDialogue([
              { speaker: 'narrator', sfx: 'chime', text: '你將霜紋參表面的銀白霜紋覆上製藥書內頁拓印，夾層薄紙透出一行幾乎被歲月藏住的細字——' },
              { speaker: 'narrator', isLetter: true, voice: 'assets/voices/wanqiu_ann.mp3', text: '「當年沈伯母為救家父而亡，蘇家沒忘這份恩情。我答應沖喜，並非為了兩家聯姻，只是想把自小護著我的慕白哥哥從那碗毒湯裡拉出來。可惜……我算盡了藥性，卻沒算到他會把活路讓給我。」' },
            ]);
          },
        });
      }
    }

    if (loc === 'shop') {
      list.push({
        icon: 'chat', shortLabel: '向掌櫃出示舊物', title: '出示製藥書、裂研缽與舊收據探問',
        badge: s.flags.has('got_code_17') ? '再探問' : '重要出示',
        variant: !s.flags.has('got_code_17') ? 'highlight' : '', xPct: 60, yPct: 66,
        action: () => this.openShopPresentModal(),
      });
      list.push({
        icon: 'herb', shortLabel: '購白星籽與青紋石', title: '照價購買白星籽與青紋石',
        badge: s.items.has('mat_white_star') ? '已購' : '買藥材',
        done: s.items.has('mat_white_star'), xPct: 22, yPct: 48,
        action: () => {
          if (s.items.has('mat_white_star')) { this.showToast('已買齊「白星籽」與「青紋石」。'); return; }
          SoundEngine.abacus();
          this.grantItem('mat_white_star', '白星籽（月牙紋）');
          this.grantItem('mat_blue_stone', '青紋石（水紋）');
          this.playDialogue([
            { speaker: 'shopkeeper', voice: 'assets/voices/shop_02.mp3', text: '「白星籽跟青紋石照市價包給你。這兩味藥性極細，帶上山記得別受潮了。」' },
          ]);
        },
      });
      list.push({
        icon: 'abacus', shortLabel: '撥算盤殺價買器具', title: '與掌櫃殺價買器具組（第一關）',
        badge: s.stages.s2 === 'passed' ? '546文成交' : s.stages.s2 === 'failed' ? '可補考' : '第一關・90秒',
        done: s.stages.s2 === 'passed', variant: s.stages.s2 === 'open' ? 'highlight' : '',
        xPct: 43, yPct: 75,
        action: () => this.puzzles.openStage2(),
      });
    }

    if (loc === 'accounting') {
      list.push({
        icon: 'scale', shortLabel: '竹盤驗貨查原帳', title: '三只竹盤驗貨定位原帳（第三關）',
        badge: s.stages.s4 === 'passed' ? '已取原帳' : s.stages.s4 === 'failed' ? '可補考' : '第三關・60秒',
        done: s.stages.s4 === 'passed', variant: s.stages.s4 === 'open' ? 'highlight' : '',
        xPct: 72, yPct: 64,
        action: () => this.puzzles.openStage4(),
      });
      if (s.stages.s4 === 'passed') {
        list.push({
          icon: 'herb', shortLabel: '特殊藥材加試（25秒）', title: '支線加試：辨識霜紋參、枯節根、石紋果',
          badge: s.stages.s4Bonus === 'passed' ? '已得霜紋參' : s.stages.s4Bonus === 'failed' ? '可補考' : '25秒加試',
          done: s.stages.s4Bonus === 'passed', xPct: 48, yPct: 60,
          action: () => this.puzzles.openStage4Bonus(),
        });
      }
      list.push({
        icon: 'scroll', shortLabel: '書桌底層檢舉底稿', title: '翻查書桌底層的檢舉底稿與退貨通知',
        badge: s.flags.has('searched_accounting_desk') ? '已收' : '搜證',
        done: s.flags.has('searched_accounting_desk'),
        variant: !s.flags.has('searched_accounting_desk') ? 'highlight' : '',
        xPct: 44, yPct: 74,
        action: () => this.searchAccountingDeskBottom(),
      });
      list.push({
        icon: 'book', shortLabel: '外櫃的舊移交單', title: '翻查外櫃改往「地下花廳」的舊移交單',
        badge: s.flags.has('searched_accounting_transfer') ? '已得鑰匙' : '翻查外櫃',
        done: s.flags.has('searched_accounting_transfer'),
        variant: !s.flags.has('searched_accounting_transfer') ? 'highlight' : '',
        xPct: 24, yPct: 48,
        action: () => this.searchAccountingOldTransfer(),
      });
    }

    if (loc === 'cellar') {
      list.push({
        icon: 'coffin', shortLabel: '勘查冰棺並開棺', title: '地下花廳冰棺勘查與開棺（第四關）',
        badge: s.stages.s5 === 'passed' ? '已開棺' : s.stages.s5 === 'failed' ? '可補考' : '第四關・45秒',
        done: s.stages.s5 === 'passed', variant: s.stages.s5 === 'open' ? 'highlight' : '',
        xPct: 50, yPct: 60,
        action: () => this.puzzles.openStage5(),
      });
      if (s.stages.s5 !== 'open') {
        list.push({
          icon: 'seal', shortLabel: '回正廳準備對質', title: '返回一樓正廳（喜堂）準備最終對質',
          badge: '前往喜堂', variant: 'crimson', xPct: 64, yPct: 38,
          action: () => this.navigateToRoom('hall'),
        });
      }
    }

    return list;
  }

  // ==========================================================
  // 深度劇情互動事件
  // ==========================================================
  talkToAya() {
    const s = this.state;
    if (s.stages.s5 === 'passed') {
      this.playDialogue([
        { speaker: 'aya', text: '（阿啞低頭看著你掌心那枚缺角玉扣，向來沉靜如水的眼底微微一震。他沒有多說一字，只抬起眼，望向二樓那盞徹夜未熄的紅燭方向，輕輕點了一下頭。）' },
      ]);
      return;
    }
    if (s.items.has('item_cellar_key')) {
      this.playDialogue([
        { speaker: 'aya', text: '（阿啞瞥見你手裡的暗鐵鑰匙，指了指後院通往地底的青石階。寒風從階梯深處吹上來，帶著冷冽的霜氣。）' },
      ]);
      return;
    }
    this.playDialogue([
      { speaker: 'player', text: '「阿啞，屋裡這麼安靜，表哥平日裡都是怎麼跟你交代事情的？」' },
      { speaker: 'aya', text: '（阿啞沒有代屋裡人答話。他只安靜地撥亮油燈燈芯，把昏黃光暈照向門房裡的鑰匙木格與正廳長廊。）' },
    ]);
  }

  inspectKeyRack() {
    const s = this.state;
    if (s.items.has('item_pharmacy_key')) {
      this.showToast('你已拿到東廊藥房備鑰，可直接點下方導覽前往「東廊藥房」。');
      return;
    }
    this.grantItem('item_pharmacy_key', '東廊藥房備鑰');
    this.unlockLocation('pharmacy', '已解鎖新場景【東廊藥房】');
    if (s.items.has('item_pharmacy_slip')) {
      this.playDialogue([
        { speaker: 'player', text: '照著晚秋留在全家福背板裡的「藥房借鑰簽」，伸手探向木格第三格——果然掛著那把刻著細藥草紋的東廊藥房銅鑰匙。' },
      ]);
    } else {
      this.playDialogue([
        { speaker: 'player', text: '雖然沒找到借鑰簽，但我對照著東廊藥房門牌的刻記，逐格細看這排舊木格，一樣找出了那把刻有藥草紋的東廊藥房備鑰！' },
      ]);
    }
  }

  searchPharmacyDesk() {
    const s = this.state;
    if (s.flags.has('searched_pharmacy_desk')) {
      this.showToast('書案上的醫案、送藥簿、晚秋手記、製藥書、裂研缽與舊收據皆已收好。');
      return;
    }
    s.flags.add('searched_pharmacy_desk');
    this.grantEvidence('ev_medical_record', false);
    this.grantEvidence('ev_delivery_log', false);
    this.grantEvidence('ev_wanqiu_notes', false);
    this.grantItem('item_recipe_book');
    this.grantItem('item_cracked_mortar');
    this.grantItem('item_old_receipt');
    this.unlockLocation('shop', '已解鎖新場景【山下老藥鋪】');

    this.playDialogue([
      { speaker: 'player', sfx: 'paper', text: '翻開案頭那本工整小楷的《病程醫案》，我背脊忽然一涼——晚秋在頁眉寫著：「停用府中補湯三日，今日能站，脈象轉穩。」' },
      { speaker: 'player', text: '可同一日的《送藥簿》上，卻有人用明顯較新的墨色生硬補寫了「照常」二字，底下領藥簽收欄一片空白！表哥根本不是天生體弱……是那碗長年不間斷的「補湯」有鬼！' },
      { speaker: 'player', text: '醫案最末頁還夾著一疊《晚秋手記》，她寫下二房已起疑心、出事那夜門外湯碗氣味不對，決定服假死散暗中查實……' },
      { speaker: 'player', text: '一旁還放著《晚秋的製藥書》（末頁畫出桌腳暗格木匣）、震裂的石研缽，以及夾在書頁裡的「山麓濟仁老藥鋪」舊收據。我得下山問問那位老掌櫃！' },
    ]);
  }

  openShopPresentModal() {
    const s = this.state;
    const shell = this.puzzles.openModal(`
      <div class="puzzle-header">
        <div>
          <span class="puzzle-badge">山麓濟仁藥鋪｜出示舊物探問</span>
          <h2>向老掌櫃打聽往事與貨號</h2>
        </div>
        <button class="btn-icon" id="pzClose">✕</button>
      </div>
      <div class="puzzle-body">
        <div class="shopkeeper-bar">
          <img src="assets/portraits/char_shopkeeper.jpg" alt="老掌櫃" class="mini-portrait" />
          <div id="shopTalkText"><strong>老掌櫃推了推老花鏡：</strong>「少爺從山上沈家洋樓帶了什麼舊物件下來？拿出來讓老夫瞧瞧，知無不言。」</div>
        </div>
        <div class="present-grid">
          <button class="present-card ${s.flags.has('talk_recipe') ? 'done' : ''}" id="prRecipe">
            ${iconSvg('book', 'ico-md')}
            <div><strong>出示：晚秋的製藥書</strong><small>打聽這批解毒藥料是否記在沈家帳上</small></div>
            <span class="hs-badge">${s.flags.has('talk_recipe') ? '已詢問' : '出示'}</span>
          </button>
          <button class="present-card ${s.flags.has('talk_mortar') ? 'done' : ''}" id="prMortar">
            ${iconSvg('mortar', 'ico-md')}
            <div><strong>出示：裂研缽</strong><small>詢問從前是誰替晚秋下山換器具</small></div>
            <span class="hs-badge">${s.flags.has('talk_mortar') ? '已詢問' : '出示'}</span>
          </button>
          <button class="present-card ${s.flags.has('got_code_17') ? 'done' : 'highlight'}" id="prReceipt">
            ${iconSvg('scroll', 'ico-md')}
            <div><strong>出示：藥鋪舊收據</strong><small>請老掌櫃核對舊底簿，抄出完整貨號</small></div>
            <span class="hs-badge">${s.flags.has('got_code_17') ? '已抄貨號' : '重要出示'}</span>
          </button>
        </div>
        <div class="puzzle-footer">
          <div></div>
          <button class="btn-primary" id="pzDone">結束探問</button>
        </div>
      </div>
    `, 'shell-narrow');

    const talkEl = shell.querySelector('#shopTalkText');
    shell.querySelector('#pzClose').onclick = () => { SoundEngine.stopVoice(); this.puzzles.close(); };
    shell.querySelector('#pzDone').onclick = () => { SoundEngine.stopVoice(); this.puzzles.close(); };

    shell.querySelector('#prRecipe').onclick = () => {
      SoundEngine.paper();
      SoundEngine.playVoice('assets/voices/shop_03.mp3');
      s.flags.add('talk_recipe');
      this.saveGame();
      talkEl.innerHTML = '<strong>老掌櫃嘆了口氣：</strong>「這手娟秀小楷我記一輩子。蘇小姐那陣子常悄悄派人來配這幾味解毒藥，每一回都是自掏體己錢，<strong>從不把這批藥記在沈家大帳上</strong>，還再三交代別讓沈家帳房曉得。」';
      shell.querySelector('#prRecipe').classList.add('done');
    };
    shell.querySelector('#prMortar').onclick = () => {
      SoundEngine.clue();
      SoundEngine.playVoice('assets/voices/shop_04.mp3');
      s.flags.add('talk_mortar');
      this.saveGame();
      talkEl.innerHTML = '<strong>老掌櫃眼中泛起唏噓：</strong>「這裂研缽我認得！那天山上下著大雨，就是沈府那個不說話的瘦高漢子，用青布緊緊裹著這碎缽冒雨跑下山來換新。他講不出話，急得直用手比劃怕耽誤上山煎藥。沈家上下都輕賤地叫他啞奴，可我親耳聽見蘇小姐每回喚他搭手，都是恭恭敬敬叫他一聲<strong>『阿哥』</strong>呢。」';
      shell.querySelector('#prMortar').classList.add('done');
    };
    shell.querySelector('#prReceipt').onclick = () => {
      SoundEngine.chime();
      SoundEngine.playVoice('assets/voices/shop_05.mp3');
      s.flags.add('got_code_17');
      this.grantEvidence('ev_shop_stub');
      this.unlockLocation('accounting', '憑貨號「雙桂印第十七號」，已解鎖【洋樓帳房】');
      talkEl.innerHTML = '<strong>老掌櫃翻開發黃底簿：</strong>「對上了！這張單子在沈家商號那邊對應的隱秘貨號，叫做<strong>『雙桂印第十七號』</strong>！少爺拿這張底單去查洋樓帳房，必定能翻出當年誰在暗中調藥！」';
      shell.querySelector('#prReceipt').classList.add('done');
      this.renderNavBar();
    };
  }

  // 正廳茶盤實物互動：移開茶盤 → 翻相框得全家福 → 抽出借鑰簽（取代原正廳找碴）
  inspectHallTeaTray() {
    const s = this.state;
    if (s.items.has('item_pharmacy_slip')) {
      this.showToast('茶盤下的《舊全家福》與《藥房借鑰簽》都已收好，可在證物卷宗查看。');
      return;
    }
    this.grantEvidence('item_family_photo', false);
    this.grantItem('item_pharmacy_slip', '藥房借鑰簽');
    this.playDialogue([
      { speaker: 'player', sfx: 'creak', text: '長案右端的茶盤角微微翹起，底下竟墊著一個反扣的黑木相框，邊緣還露出一截麻繩！你輕手移開茶盤，將黑框翻轉過來——' },
      { speaker: 'player', sfx: 'paper', camFx: 'sepia', text: '裡面正是牆上消失的《舊全家福》。前排坐著面容矜持的沈老爺與笑意溫婉卻眼底微冷的柳清菊；後排立著清瘦的表哥沈慕白、身著素雅嫁衣的蘇晚秋，以及眉眼閃躲的次子沈景澄。' },
      {
        speaker: 'player', camFx: 'sepia',
        text: '仔細一看，晚秋的目光甚至沒有對準鏡頭，而是悄悄偏向身旁臉色蒼白的表哥。',
        choices: [
          {
            label: '「為何有人把這張全家福反扣藏在茶盤底下？」',
            reply: [
              { speaker: 'player', text: '不想天天對著沈家人的臉，卻又捨不得把相片裡的某個人燒掉……而且相框背板的木卡榫似乎被人動過！' },
            ],
          },
          {
            label: '「摸摸看相框背板，裡頭好像夾著紙！」',
            reply: [
              { speaker: 'player', text: '順著鬆動的背板縫隙輕輕一抽，裡頭果然藏著一張折得工工整整的紙簽！' },
            ],
          },
        ],
      },
      { speaker: 'player', sfx: 'clue', text: '抽出來的是表嫂晚秋親筆寫的《藥房借鑰簽》：「東廊藥房備鑰，置側門門房鑰匙木格第三格。」去側門門房拿鑰匙，就能打開東廊藥房了！' },
    ]);
  }

  searchAccountingDeskBottom() {
    const s = this.state;
    if (s.flags.has('searched_accounting_desk')) {
      this.showToast('書桌底層的檢舉信底稿與商號退貨記錄皆已收好。');
      return;
    }
    s.flags.add('searched_accounting_desk');
    this.grantEvidence('ev_whistleblower_draft', false);
    this.grantEvidence('ev_return_records', false);
    this.playDialogue([
      { speaker: 'player', sfx: 'paper', text: '拉開書桌最底層的暗屜，裡頭藏著一疊《未署名的檢舉信底稿》與各地藥行的《沈家商號退貨通知》，日期一封接著一封緊緊相連！' },
      { speaker: 'player', text: '沈家藥號之所以一夕崩潰，原來是有個手握內帳罪證的人，不動聲色地把沈家老底一批批寄往商會與官署……寫信人刻意不留署名，究竟是誰？' },
    ]);
  }

  searchAccountingOldTransfer() {
    const s = this.state;
    if (s.flags.has('searched_accounting_transfer')) {
      this.showToast('你已看過外櫃那張改往「地下花廳」的舊移交單，並拿到了地下花廳鑰匙。');
      return;
    }
    s.flags.add('searched_accounting_transfer');
    this.grantItem('item_cellar_slip');
    this.grantItem('item_cellar_key', '地下花廳鑰匙');
    this.unlockLocation('cellar', '已解鎖新場景【地下花廳】');
    this.playDialogue([
      { speaker: 'player', sfx: 'paper', text: '外櫃夾縫裡壓著一張舊移交單——原本寫著收件地「喜房」的兩字，被人用硃筆狠狠劃去，改寫成了「地下花廳」。' },
      { speaker: 'aya', sfx: 'clue', text: '（站在帳房門口的阿啞靜靜看著你手裡這張舊移交單。許久，他緩步走到案前，從袖中取出一把冰冷沉重的暗鐵鑰匙輕輕放在桌上，隨後無聲退了出去。）' },
      { speaker: 'player', text: '阿啞把地下花廳的鑰匙留給了我……他到底想讓我在那口冰棺裡，親眼看見什麼？' },
    ]);
  }

  // ==========================================================
  // 五關成敗結算
  // ==========================================================

  completeStage2(passed) {
    this.state.stages.s2 = passed ? 'passed' : 'failed';
    if (passed) {
      this.grantItem('item_toolset', '完整製藥器具組');
      this.playDialogue([
        { speaker: 'shopkeeper', voice: 'assets/voices/shop_06.mp3', text: '「哈哈，好眼力、好算盤！96、120、100、140、90，分毫不差正好 <strong>546 文</strong>！老夫說到做到，這套器具照實價給你包好。」' },
        { speaker: 'shopkeeper', camFx: 'sepia', voice: 'assets/voices/shop_07.mp3', text: '「說起來真是造化弄人……當年蘇小姐來這兒湊齊這批救命藥材時，身上銀錢並不寬裕。她把每一文錢都算得精打細算，臨走前還默默把原本挑好的那只新藥瓶放回了架上，只為把錢留給最後一味藥。」' },
        { speaker: 'player', text: '堂堂沈家大少奶奶，竟連買一只新藥瓶都要省下體己錢……只因為她不敢動沈家半文帳目，生怕驚動屋裡的下毒之人。' },
      ]);
    }
    this.saveGame();
    this.renderCurrentRoom();
  }

  completeStage3(passed) {
    this.state.stages.s3 = passed ? 'passed' : 'failed';
    if (passed) {
      this.grantEvidence('ev_bottle_match', false);
      this.state.flags.add('got_code_17');
      this.unlockLocation('accounting', '憑瓶籤背面「雙桂印第十七號」，已解鎖【洋樓帳房】');
      this.playDialogue([
        { speaker: 'player', camFx: 'sepia', text: '「只留一瓶。給慕白。藥苦，另備蜜餞兩顆。」……看著這行清秀的小字，兒時的記憶忽然湧上心頭。' },
        { speaker: 'player', camFx: 'sepia', text: '小時候表哥最怕喝苦藥，每回被灌完湯藥，總要皺著眉頭悄悄含兩顆甜蜜餞才肯說話。晚秋連這點小性子都記在瓶籤上，滿心滿眼只盼著把這唯一一瓶解藥留給他……' },
        { speaker: 'player', text: '可桌上的原瓶已經空了。既然瓶籤背面寫著「雙桂印第十七號」，我必須馬上進帳房，把這十年的毒帳徹底翻出來！' },
      ]);
    }
    this.saveGame();
    this.renderCurrentRoom();
  }

  completeStage4(passed) {
    this.state.stages.s4 = passed ? 'passed' : 'failed';
    if (passed) {
      this.grantEvidence('ev_ledger_17', false);
      this.grantEvidence('ev_handover_slip', false);
      this.grantEvidence('ev_night_addendum', false);
      this.playDialogue([
        { speaker: 'player', sfx: 'chime', text: '九份藥材全部驗明！順著貨號排列抽出三張底單，總算翻出了偽裝在「尋常藥材」底下的《第十七號原帳》！' },
        { speaker: 'player', sfx: 'shock', camFx: 'shake', voice: 'assets/voices/player_02.mp3', text: '翻開泛黃的內頁，我握著帳冊的手指猛然一僵——十年來慢性毒料由「陸醫生領用、柳清菊經手」，天頭上赫然蓋著沈老爺親筆硃批的兩個字——「照舊」！！' },
        { speaker: 'player', text: '表哥從小以為二娘疼他、父親掛念他，才天天乖乖喝下那碗補湯……原來親生父親早就心知肚明，竟冷血批下「照舊」，任由他們一步步毀掉長子的身子！' },
        { speaker: 'player', text: '更駭人的是夾在底單裡的《藥房夜間附頁》：表嫂出事那夜亥時二刻，竟是沈景澄親自開櫃取走了急藥！' },
        { speaker: 'narrator', text: '（帳房暗格裡另發現三味罕見藥材樣本，可自願挑戰 25 秒「特殊藥材加試」以取得珍稀的《霜紋參》。）' },
      ]);
    }
    this.saveGame();
    this.renderCurrentRoom();
  }

  completeStage4Bonus(passed) {
    this.state.stages.s4Bonus = passed ? 'passed' : 'failed';
    if (passed) {
      this.grantItem('item_frost_ginseng', '霜紋參');
      this.playDialogue([
        { speaker: 'player', text: '二十五秒內全數辨清！這株泛著銀白橫紋的「霜紋參」，帶回東廊藥房比對製藥書內的封籤拓印，或許能讀出晚秋留下的另一段心事。' },
      ]);
    }
    this.saveGame();
    this.renderCurrentRoom();
  }

  completeStage5(passed) {
    this.state.stages.s5 = passed ? 'passed' : 'failed';
    if (passed) {
      this.grantEvidence('ev_jade_clasp', false);
      this.grantEvidence('ev_wanqiu_diary', false);
      this.grantEvidence('ev_mubai_page', false);
      this.playDialogue([
        { speaker: 'narrator', sfx: 'creak', text: '「雙桂、海棠、彎月」三枚木榫喀嗒一聲接連落鎖。你咬牙推動結滿白霜的玻璃棺蓋，刺骨寒氣頓時如潮水般湧過指尖——' },
        { speaker: 'player', sfx: 'shock', camFx: 'shake', voice: 'assets/voices/player_03.mp3', text: '……不……不會吧……！！這件大紅喜服襟口緊緊扣著的，是那枚邊緣摔出月牙缺角的羊脂玉扣……' },
        { speaker: 'player', camFx: 'sepia', text: '十歲那年夏天，表哥帶我爬沈家後院矮牆摘桂花，替我擋了一下，胸前那枚玉扣硬生生在青石上磕出一道月牙缺口。他笑著拍拍我的頭說：「以後天黑看不清，摸到這道缺口就知道是表哥。」' },
        { speaker: 'player', sfx: 'heartbeat', text: '（喉頭發緊，指尖冰冷發抖）冰棺裡穿著大紅喜服、靜靜合著眼的人，根本不是表嫂蘇晚秋——是早已死去的慕白表哥！！' },
        { speaker: 'narrator', isLetter: true, voice: 'assets/voices/wanqiu_diary_01.mp3', text: '你顫抖著從棺角紅錦下取出《晚秋的夜記》與《慕白衣襟藏頁》。\n\n夜記一頁字跡被淚水暈開：\n「假死藥效未退，我聽得見房裡每一聲哭喊，身子卻像沉在冰底動彈不得。慕白以為我中了劇毒將死，抖著手撬開我牙關，把世上唯一一瓶百解劑全餵進我嘴裡……」' },
        { speaker: 'narrator', isLetter: true, voice: 'assets/voices/wanqiu_diary_02.mp3', text: '「接著我聽見他在樓下怒喝，拿著母親房契將父親與二房全趕出了洋樓。再之後，整座洋樓便靜得只剩山風。等我指尖終於能動、掙扎著爬到地下花廳冰棺旁時，他已經靠著棺木斷了氣。案頭只剩那只空藥瓶，和兩顆他始終沒捨得吃的蜜餞。」' },
        { speaker: 'player', text: '表哥為了救她，把世上最後一條活路讓了出去，自己卻孤零零死在冰棺旁……那昨晚在二樓喜房點著紅燭、從門底遞紙條給我的人，究竟是誰，答案已經呼之欲出！' },
        { speaker: 'player', text: '天就要亮了。回一樓正廳喜堂——這筆十年的血債，我要當著沈老爺、柳清菊與沈景澄的面，一筆一筆算清楚！' },
      ]);
    } else {
      this.state.flags.add('saw_red_robe_only');
      this.recordObservation('obs_coffin_robe');
    }
    this.saveGame();
    this.renderCurrentRoom();
  }

  async requestStageAdRetry(stageKey, stageTitle) {
    const wasSound = SoundEngine.isEnabled();
    const res = await AdBridge.requestRewardedRetry({
      stageTitle,
      onMute: () => { if (wasSound) SoundEngine.setEnabled(false); },
      onUnmute: () => { if (wasSound) SoundEngine.setEnabled(true); },
    });
    if (res.granted) {
      this.state.adRetriesUsed += 1;
      if (stageKey !== 's6') this.state.stages[stageKey] = 'open';
      this.saveGame();
      this.showToast(`補考資格已生效！已保留全部證物，可再次挑戰「${stageTitle}」。`);
      return true;
    }
    this.showToast('未完成觀看，暫未取得補考資格。');
    return false;
  }

  // ==========================================================
  // 第六關揭露鏡頭與雙結局（好結局〈燈下無人〉 / 壞結局〈紅燭不滅〉）
  // ==========================================================
  triggerEnding(isGood, failReason = '') {
    this.state.phase = 'ending';
    this.state.wanqiuRevealed = true; // 至此正式解鎖蘇晚秋立繪！
    this.state.endingReached = isGood ? 'good' : 'bad';
    AdBridge.gameplayStop();

    if (isGood) {
      AdBridge.happytime();
      SoundEngine.revealChord();
      const bonusLines = [];
      if (this.state.evidence.has('ev_bottle_match')) {
        bonusLines.push({
          scene: 'hall', speaker: 'player', voice: 'assets/voices/player_06.mp3',
          text: '「還有這份原瓶籤與空瓶對合紀錄——『只留一瓶，給慕白』！世上唯一能救表哥命的百解劑，全被他親手餵給了晚秋！」',
        });
      }
      if (this.state.evidence.has('ev_mubai_page')) {
        bonusLines.push({
          scene: 'hall', speaker: 'player',
          text: '「表哥臨死前藏在衣襟裡的絕筆寫得清清楚楚，他拚著最後一口氣趕走你們，只為護住這座洋樓裡最後一個真心待他的人！」',
        });
      }
      if (this.state.evidence.has('ev_wanqiu_annotation')) {
        bonusLines.push({
          scene: 'hall', speaker: 'player',
          text: '「柳清菊，妳當初以為沖喜是圖謀蘇家醫典與珍藥——可晚秋留下的批註寫得明明白白，她嫁進沈家不是為了沈家半分家產，只是為了報當年沈伯母救父之恩，為了把慕白從妳們那碗毒湯裡拉出來！」',
        });
      }

      const goodScript = [
        {
          scene: 'reveal',
          chapterCard: { num: '終章', title: '迷霧散開', sub: '這一次，鏡頭落在緊閉的喜房門內' },
          speaker: 'narrator', sfx: 'knock',
          text: '【記憶倒回昨晚你第一次敲響二樓喜房門的那一刻——隔著那扇雕花木門，屋裡並不是沈慕白。】',
        },
        {
          scene: 'reveal', speaker: 'wanqiu', sfx: 'paper',
          text: '（長燃不滅的紅燭旁，一襲月白素衣的蘇晚秋靜靜擱下毛筆。她將落款「慕白」的紙條輕折方正，眼底沉靜而哀傷，遞給了身旁的阿啞。）',
        },
        {
          scene: 'reveal', speaker: 'aya',
          text: '（阿啞無聲接過，走到緊閉的木門邊緩緩單膝跪下，順著紅燭漏出的微光，將紙條從門縫底輕輕滑了出去。這些日子留在洋樓裡、一步步把沈家罪證寄出扳倒商號的人，正是活下來的蘇晚秋，以及她一直喚作「阿哥」的阿啞。）',
        },
        {
          scene: 'hall', speaker: 'qingju', voice: 'assets/voices/qingju_02.mp3',
          text: '「一派胡言！你說我經手毒藥、說老爺知情，那本所謂的第十七號原帳究竟在哪裡？」',
        },
        {
          scene: 'hall', speaker: 'player', sfx: 'paper', voice: 'assets/voices/player_04.mp3',
          text: '（你上前一步，親手將《第十七號原帳》與交接單推到柳清菊面前。）「陸醫生領用、柳清菊經手，帳頁天頭這兩個硃筆『照舊』，沈老爺可還認得自己的手跡？」',
        },
        {
          scene: 'hall', speaker: 'qingju', voice: 'assets/voices/qingju_03.mp3',
          text: '（柳清菊臉色瞬間慘白如紙，猛地甩手指向身旁僵硬的沈老爺）「別光看我！老爺十年前就清清楚楚長子喝的是什麼湯！是他怕亡妻外家追查、又捨不得沈家產業，才睜隻眼閉隻眼批下『照舊』的！」',
        },
        {
          scene: 'hall', speaker: 'jingcheng', voice: 'assets/voices/jingcheng_01.mp3',
          text: '「那、那跟我沒關係！大嫂出事那夜我根本沒去過二樓，我只在白天探望過她——」',
        },
        {
          scene: 'hall', speaker: 'player', voice: 'assets/voices/player_05.mp3',
          text: '「亥時二刻藥房夜間附頁有你取藥的花押，亥時三刻更夫親眼見你摸黑上二樓，這是送餐紀錄換掉的湯碗與晚秋手記——沈景澄，你還要抵賴嗎？」',
        },
        {
          scene: 'hall', speaker: 'jingcheng', sfx: 'shock', camFx: 'shake', voice: 'assets/voices/jingcheng_02.mp3',
          text: '（沈景澄雙膝一軟，臉色鐵青地脫口嘶喊）「不可能……那碗湯她根本沒喝完！！」',
        },
        {
          scene: 'hall', speaker: 'qingju', voice: 'assets/voices/qingju_04.mp3',
          text: '（柳清菊徹底失態崩潰）「景澄！原來那夜是你自己偷偷去給她下藥的！」',
        },
        ...bonusLines,
        {
          scene: 'hall', speaker: 'narrator',
          text: '鐵證如山，沈老爺、柳清菊與沈景澄在滿堂目光下互相攀咬、百口莫辯。聞訊趕至的警察當場將三人戴上手銬帶離洋樓。',
        },
        {
          scene: 'endingGood',
          stopMusic: true,
          chapterCard: { num: '好結局', title: '燈下無人', sub: '晨霧散盡，焦黑門檻後已空無一人' },
          speaker: 'narrator',
          text: '幾天後的清晨，半山腰的沈家洋樓突起一場無名大火。',
        },
        {
          scene: 'endingGood', speaker: 'police', musicAfterTyping: 'endingGood',
          text: '「喜堂、二樓喜房和地下花廳都搜過了。沒有找到任何遺體。」',
        },
        {
          scene: 'endingGood', speaker: 'narrator',
          text: '那口冰棺也已經空了。蘇晚秋與阿啞去了何方、沈慕白的遺體最終安葬何處、那場火又因何而起，無人知曉。唯有微冷的晨光越過敞開的大門，靜靜落進空無一人的深廳。',
        },
      ];

      this.playDialogue(goodScript, () => this.renderEndingCard(true));
      return;
    }

    // 壞結局｜紅燭不滅
    SoundEngine.badChord();
    const badPart1 = [
      { scene: 'hall', speaker: 'narrator', text: failReason || '你的舉證未能補齊所有缺口。' },
      { scene: 'hall', speaker: 'father', voice: 'assets/voices/father_02.mp3', text: '（沈老爺冷笑拍案）「哼！殘缺不全的幾張破紙，也敢在喜堂污衊長輩？清菊，叫人把這胡言亂語的小子轟出去！」' },
      { scene: 'hall', speaker: 'qingju', voice: 'assets/voices/qingju_05.mp3', text: '「舅老爺您也親眼瞧見了，這根本就是——」' },
      { scene: 'hall', speaker: 'narrator', sfx: 'creak', camFx: 'crimsonFlash', text: '話音未落，頭頂二樓那扇緊鎖多日的喜房木門，竟在死寂中「吱呀——」緩緩推開。' },
      { scene: 'hall', speaker: 'wanqiu', sfx: 'heartbeat', text: '一襲素衣的蘇晚秋，手捧一支滴著猩紅蠟淚的長燭，一步一步緩緩走下木梯。燭火映得她面容平靜得近乎悲涼。' },
      { scene: 'hall', speaker: 'qingju', sfx: 'shock', camFx: 'shake', voice: 'assets/voices/qingju_06.mp3', text: '「晚、晚秋？！妳不是已經——啊！！我的腿……我怎麼動不了了？！」' },
      { scene: 'hall', speaker: 'narrator', text: '方才喜堂裡清甜的茶霧仍縈繞鼻尖，滿堂眾人渾身頓時像灌滿冰鉛。身旁的父親（舅舅）面色發青，猛地從紅木椅上滑摔下去！你想伸手去拉，卻驚恐發現連自己都抬不起手臂……' },
    ];

    this.playDialogue(badPart1, () => this.showGrabFatherBeat());
  }

  // 壞結局專屬特寫互動：無 Emoji，手繪暗調紅木扶手與蒼白手指無力滑落
  showGrabFatherBeat() {
    document.getElementById('exploreUI').classList.add('hidden');
    document.getElementById('dialogueLayer').classList.add('hidden');

    const overlay = document.createElement('div');
    overlay.className = 'bad-beat-overlay';
    overlay.id = 'grabFatherOverlay';
    overlay.innerHTML = `
      <div class="bad-beat-box">
        <p class="bad-beat-text" id="grabText">父親就倒在咫尺之外，你拚命想抬起右臂——</p>
        <div class="armrest-scene">
          <svg viewBox="0 0 360 150" class="armrest-svg">
            <defs>
              <linearGradient id="woodArm" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#5c3120"/>
                <stop offset="50%" stop-color="#331810"/>
                <stop offset="100%" stop-color="#190b08"/>
              </linearGradient>
              <linearGradient id="paleHand" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#d9be9f"/>
                <stop offset="100%" stop-color="#8c6951"/>
              </linearGradient>
            </defs>
            <!-- Carved Rosewood Armrest -->
            <rect x="24" y="42" width="312" height="32" rx="10" fill="url(#woodArm)" stroke="#8c553b" stroke-width="2"/>
            <line x1="42" y1="54" x2="318" y2="54" stroke="#75412b" stroke-width="1.2" opacity="0.6"/>
            <!-- Trembling Pale Hand Gripping Edge -->
            <g id="handGroup" class="hand-group">
              <path d="M138,145 C140,104 146,84 152,62 C154,50 164,50 165,62 L166,74 C168,52 178,48 180,62 L182,74 C185,52 195,50 197,64 L198,78 C202,58 212,58 212,72 L212,102 C210,122 200,136 196,148 Z" fill="url(#paleHand)" stroke="#4f3324" stroke-width="2"/>
              <path d="M156,64 Q158,76 157,86 M172,62 Q174,76 173,88 M188,64 Q190,78 189,90 M203,72 Q204,84 202,94" stroke="#6b4a38" stroke-width="1.4" fill="none"/>
            </g>
          </svg>
        </div>
        <button type="button" class="btn-grab-father" id="btnGrabFather">拉住父親</button>
      </div>
    `;
    document.body.appendChild(overlay);

    const btn = overlay.querySelector('#btnGrabFather');
    const txt = overlay.querySelector('#grabText');
    const hand = overlay.querySelector('#handGroup');

    btn.onclick = () => {
      btn.disabled = true;
      btn.classList.add('faded');
      SoundEngine.badChord();
      overlay.classList.add('tremble');
      hand.classList.add('slip-off');
      txt.textContent = '你用盡全身力氣，卻只看見自己的手指，一吋一吋從冰涼的紅木扶手上無力滑落。';

      setTimeout(() => {
        overlay.remove();
        this.playBadEndingPart2();
      }, 2200);
    };
  }

  playBadEndingPart2() {
    const badPart2 = [
      { scene: 'endingBad', speaker: 'narrator', music: 'endingBad', sfx: 'creak', text: '意識將散之際，一雙粗糙卻穩當的手架起你的雙肩——是阿啞。他拚死把動彈不得的你拖出大門，放倒在門外冰冷的石階下。' },
      { scene: 'endingBad', speaker: 'narrator', text: '你癱在青石階上，眼睜睜看著沖天火舌從二樓喜房窗口猛烈湧出，耳畔傳來屋內撕裂般的尖叫，與父親聲嘶力竭喊著你的小名。' },
      { scene: 'endingBad', speaker: 'aya', advanceAfterTyping: true, text: '阿啞站在烈火映紅的大門前，回頭深深看了你一眼。下一刻，他轉過身，大步衝回吞噬一切的火海——' },
    ];

    this.playDialogue(badPart2, () => {
      const blackout = document.createElement('div');
      blackout.className = 'hard-blackout';
      blackout.innerHTML = `<div class="blackout-caption">只有表少爺活了下來。</div>`;
      document.body.appendChild(blackout);
      SoundEngine.stopAmbient();
      setTimeout(() => {
        blackout.remove();
        this.renderEndingCard(false);
      }, 2200);
    });
  }

  renderEndingCard(isGood) {
    this.state.endingReached = isGood ? 'good' : 'bad';
    this.persistMemoryProgress();
    document.getElementById('gameScreen').classList.add('hidden');
    const screen = document.getElementById('endingScreen');
    screen.classList.remove('hidden');
    this.fx.setMode(isGood ? 'mist' : 'fire');

    const coreCount = [...this.state.evidence].filter((id) => EVIDENCE_CATALOG[id]?.core).length;
    const totalCount = this.state.evidence.size;

    screen.style.backgroundImage = `linear-gradient(180deg, rgba(8,12,15,0.58), rgba(8,12,15,0.94)), url('${isGood ? SCENES.endingGood.bg : SCENES.endingBad.bg}')`;
    screen.innerHTML = `
      <div class="ending-card ${isGood ? 'ending-good' : 'ending-bad'}">
        <div class="ending-tag">${isGood ? 'TRUE ENDING・好結局' : 'BAD ENDING・壞結局'}</div>
        <h1>${isGood ? '燈下無人' : '紅燭不滅'}</h1>
        <p class="ending-summary">
          ${isGood
            ? '沈老爺、柳清菊與沈景澄的十年毒計與當夜行兇全數坐實，依法落網。數日後洋樓大火焚盡，警方搜遍喜堂、二樓與地下花廳，未見任何遺體，冰棺亦已空了。那盞紅燭與白燈籠的餘燼，終歸沉寂。'
            : '舉證出現缺口，沈家人反咬脫罪。紅燭下樓，藥效封住滿堂去路；阿啞將你拖出門外石階，最終轉身踏回火海。那一夜，只有你活了下來。'}
        </p>
        <div class="ending-stats">
          <div><span>核心證物</span><strong>${coreCount} / 12</strong></div>
          <div><span>卷宗總數</span><strong>${totalCount} 件</strong></div>
          <div><span>廣告補考</span><strong>${this.state.adRetriesUsed} 次</strong></div>
        </div>
        <div class="btn-row ending-actions">
          ${!isGood ? `<button class="btn-ad" id="endAdRetry">${iconSvg('film', 'ico-sm')} 觀看獎勵廣告補考（回到對質前補查）</button>` : ''}
          <button class="btn-secondary" id="endMemoryRoom">進入回憶室</button>
          <button class="btn-primary" id="endReplay">從序章重玩一輪</button>
          <button class="btn-secondary" id="endTitle">返回封面</button>
        </div>
      </div>
    `;

    const adBtn = screen.querySelector('#endAdRetry');
    if (adBtn) {
      adBtn.onclick = async () => {
        SoundEngine.click();
        const ok = await this.requestStageAdRetry('s6', '第五關｜迷霧散開');
        if (ok) {
          this.state.wanqiuRevealed = false;
          this.state.endingReached = null;
          this.state.location = 'hall';
          this.enterExploreMode();
          this.showToast('已回到喜堂對質前的探索狀態，可先補查缺漏或補考前關，再行對質。');
        }
      };
    }
    screen.querySelector('#endMemoryRoom').onclick = () => { SoundEngine.click(); this.memoryRoom.open(); };
    screen.querySelector('#endReplay').onclick = () => { SoundEngine.click(); this.clearSave(); this.startNewGame(); };
    screen.querySelector('#endTitle').onclick = () => { SoundEngine.click(); SoundEngine.startAmbient('title'); this.renderTitleScreen(); };
  }

  // ==========================================================
  // 證物卷宗 / 《百草藥經》 / 探案手札 / 規則說明
  // ==========================================================
  openEvidenceModal(defaultTab = 'evidence') {
    let tab = defaultTab;
    const modal = document.getElementById('infoModal');
    const TOOL_TAGS = new Set(['鑰匙', '圖鑑工具', '探索道具', '加試獎勵']);

    const render = () => {
      const ownedIds = [...this.state.evidence];
      const coreItems = ownedIds.map((id) => EVIDENCE_CATALOG[id]).filter((e) => e && e.core);
      const auxItems = ownedIds.map((id) => EVIDENCE_CATALOG[id]).filter((e) => e && !e.core && !TOOL_TAGS.has(e.tag));
      const toolItems = [...this.state.items].map((id) => EVIDENCE_CATALOG[id]).filter((e) => e && TOOL_TAGS.has(e.tag));
      const obsItems = [...this.state.observations].map((id) => OBSERVATION_CATALOG[id]).filter(Boolean);

      const renderGroup = (title, arr) => {
        if (arr.length === 0) return `<div class="ev-group-title">${title}</div><p class="hint-muted">尚未收入。</p>`;
        return `
          <div class="ev-group-title">${title}（${arr.length}）</div>
          <div class="ev-list">
            ${arr.map((e) => `
              <div class="ev-card">
                <div class="ev-card-head">
                  <strong>${iconSvg(e.icon, 'ico-sm')} ${e.name}</strong>
                  <span class="ev-source">${e.source}</span>
                </div>
                <p class="ev-detail">${e.detail.replace(/\n/g, '<br>')}</p>
              </div>
            `).join('')}
          </div>
        `;
      };

      const bodyHtml = tab === 'evidence'
        ? `${renderGroup('核心對質證物（第五關三幅卷宗專用）', coreItems)}${renderGroup('佐證與支線證物', auxItems)}`
        : tab === 'tools'
          ? renderGroup('鑰匙、藥典與探索道具', toolItems)
          : obsItems.length === 0
            ? '<p class="hint-muted">尚未記下任何現場觀察。點擊各房間畫中物件即可記錄。</p>'
            : `<div class="ev-list">${obsItems.map((o) => `
                <div class="ev-card">
                  <div class="ev-card-head"><strong>${iconSvg('eye', 'ico-sm')} ${o.title}</strong><span class="ev-source">${o.place}</span></div>
                  <p class="ev-detail">${o.text}</p>
                </div>
              `).join('')}</div>`;

      modal.innerHTML = `
        <div class="info-shell">
          <div class="puzzle-header">
            <div>
              <span class="puzzle-badge">沈家洋樓案・證物、道具與觀察筆記（缺件絕不自動補齊）</span>
              <h2>探案卷宗（核心證物 ${coreItems.length} / 12）</h2>
            </div>
            <button class="btn-icon" id="infoClose">✕</button>
          </div>
          <div class="info-body">
            <div class="s6-tabs">
              <button class="s6-tab ${tab === 'evidence' ? 'active' : ''}" id="bagTabEv">證物袋（${coreItems.length + auxItems.length}）</button>
              <button class="s6-tab ${tab === 'tools' ? 'active' : ''}" id="bagTabTool">道具欄（${toolItems.length}）</button>
              <button class="s6-tab ${tab === 'notes' ? 'active' : ''}" id="bagTabObs">觀察筆記（${obsItems.length}）</button>
            </div>
            ${bodyHtml}
          </div>
        </div>
      `;
      modal.querySelector('#infoClose').onclick = () => modal.classList.add('hidden');
      modal.querySelector('#bagTabEv').onclick = () => { tab = 'evidence'; SoundEngine.paper(); render(); };
      modal.querySelector('#bagTabTool').onclick = () => { tab = 'tools'; SoundEngine.paper(); render(); };
      modal.querySelector('#bagTabObs').onclick = () => { tab = 'notes'; SoundEngine.paper(); render(); };
    };

    modal.classList.remove('hidden');
    render();
  }

  openCodexModal(defaultTab = 'normal') {
    let tab = defaultTab;
    const modal = document.getElementById('infoModal');
    const render = () => {
      modal.innerHTML = `
        <div class="info-shell">
          <div class="puzzle-header">
            <div>
              <span class="puzzle-badge">蘇氏祖傳圖典・帳房驗貨對照用</span>
              <h2>《百草藥經》切面與紋理圖鑑</h2>
            </div>
            <button class="btn-icon" id="infoClose">✕</button>
          </div>
          <div class="info-body">
            <div class="s6-tabs">
              <button class="s6-tab ${tab === 'normal' ? 'active' : ''}" id="cxNormal">常品九味（根莖・枝葉・果籽）</button>
              <button class="s6-tab ${tab === 'special' ? 'active' : ''}" id="cxSpecial">特品篇（25 秒加試珍稀藥材）</button>
            </div>
            <div class="codex-grid">
              ${(tab === 'normal' ? HERB_CODEX_ENTRIES : SPECIAL_HERB_ENTRIES).map((h) => `
                <div class="codex-card">
                  <div class="herb-svg-box">${h.svg}</div>
                  <div class="codex-info">
                    <div class="codex-head">
                      <strong>${h.name}</strong>
                      <span class="motif-badge">${h.categoryName || '特品'}</span>
                    </div>
                    <p>${h.trait}</p>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
      modal.querySelector('#infoClose').onclick = () => modal.classList.add('hidden');
      modal.querySelector('#cxNormal').onclick = () => { tab = 'normal'; SoundEngine.paper(); render(); };
      modal.querySelector('#cxSpecial').onclick = () => { tab = 'special'; SoundEngine.paper(); render(); };
    };
    modal.classList.remove('hidden');
    render();
  }

  openHintModal() {
    const s = this.state;
    const hints = [];
    if (!s.items.has('item_herb_codex')) hints.push('【一樓正廳】東廊旁書架上可直接帶走《百草藥經》，後面帳房驗貨必須用到。');
    if (!s.items.has('item_pharmacy_slip')) hints.push('【一樓正廳】移開長案右端茶盤、翻看黑框相片，可取回《舊全家福》並抽出《藥房借鑰簽》。');
    if (!s.evidence.has('ev_watchman_log')) hints.push('【側門門房】油燈旁壓著《更夫巡更簿》，記得收下。');
    if (!s.evidence.has('ev_meal_log')) hints.push('【二樓喜房】門外矮几托盤旁壓著《喜房送餐紀錄》，記得收下。');
    if (!s.items.has('item_pharmacy_key')) hints.push('【側門門房】查看鑰匙木格第三格（刻「藥」字）取得「東廊藥房備鑰」以解鎖藥房。');
    if (s.unlockedLocations.has('pharmacy') && !s.flags.has('searched_pharmacy_desk')) hints.push('【東廊藥房】先翻查書案上的醫案、送藥簿、晚秋手記與舊收據。');
    if (s.unlockedLocations.has('shop') && !s.flags.has('got_code_17')) hints.push('【山下老藥鋪】向老掌櫃出示「舊收據」抄得「雙桂印第十七號」，即可解鎖洋樓帳房。');
    if (s.unlockedLocations.has('accounting') && !s.flags.has('searched_accounting_desk')) hints.push('【洋樓帳房】拉開書桌底層可搜得《未署名檢舉底稿》與《商號退貨通知》。');
    if (s.unlockedLocations.has('accounting') && !s.flags.has('searched_accounting_transfer')) hints.push('【洋樓帳房】翻查外櫃改往「地下花廳」的舊移交單，阿啞會留下花廳鑰匙。');
    if (s.unlockedLocations.has('accounting') && s.stages.s4 !== 'passed') hints.push('【洋樓帳房】完成第三關 60 秒驗貨，才能調出第十七號原帳、藥材交接單與藥房夜間附頁。');
    if (s.unlockedLocations.has('cellar') && s.stages.s5 !== 'passed') hints.push('【地下花廳】先點油畫勘查三處花紋，再於 45 秒內轉動三枚卡榫推開冰棺。');
    if (hints.length === 0) hints.push('所有房間與核心證物皆已齊備，隨時可回【一樓正廳】發起第五關「迷霧散開」當眾對質。');

    const modal = document.getElementById('infoModal');
    modal.innerHTML = `
      <div class="info-shell info-sm">
        <div class="puzzle-header">
          <div>
            <span class="puzzle-badge">探案手札・零劇透提示</span>
            <h2>目前可推進的搜查方向</h2>
          </div>
          <button class="btn-icon" id="infoClose">✕</button>
        </div>
        <div class="info-body">
          <ul class="hint-list">${hints.map((h) => `<li>${h}</li>`).join('')}</ul>
        </div>
      </div>
    `;
    modal.classList.remove('hidden');
    modal.querySelector('#infoClose').onclick = () => modal.classList.add('hidden');
  }

  openAudioModal() {
    const modal = document.getElementById('infoModal');
    const vols = SoundEngine.getVolumes();
    const isMuted = !SoundEngine.isEnabled();

    modal.innerHTML = `
      <div class="info-shell info-sm">
        <div class="puzzle-header">
          <div>
            <span class="puzzle-badge">分層音訊設定・支援日後角色配音自動壓低配樂</span>
            <h2>音樂・配音・音效控制</h2>
          </div>
          <button class="btn-icon" id="infoClose">✕</button>
        </div>
        <div class="info-body">
          <div class="audio-panel">
            <div class="audio-row">
              <div class="audio-row-head"><strong>背景配樂（場景專屬・播完留白呼吸）</strong><span id="valBgm">${Math.round(vols.bgmVol * 100)}%</span></div>
              <input type="range" id="slBgm" min="0" max="100" value="${Math.round(vols.bgmVol * 100)}" />
            </div>
            <div class="audio-row">
              <div class="audio-row-head"><strong>角色配音（語音播時配樂自動閃避）</strong><span id="valVoice">${Math.round(vols.voiceVol * 100)}%</span></div>
              <input type="range" id="slVoice" min="0" max="100" value="${Math.round(vols.voiceVol * 100)}" />
            </div>
            <div class="audio-row">
              <div class="audio-row-head"><strong>互動音效（叩門・翻紙・算盤・心跳）</strong><span id="valSfx">${Math.round(vols.sfxVol * 100)}%</span></div>
              <input type="range" id="slSfx" min="0" max="100" value="${Math.round(vols.sfxVol * 100)}" />
            </div>
          </div>
          <p class="hint-muted" style="margin-top:12px;">
            封面主題曲〈誰能陪我坐一晚〉僅於封面播放；進遊戲後改由各場景配樂適時襯底，每首播畢皆會留白十餘秒，不干擾閱讀與配音。
          </p>
          <div class="puzzle-footer">
            <button class="btn-secondary" id="btnMuteAll">${isMuted ? '恢復全部聲音' : '一鍵全部靜音'}</button>
            <button class="btn-primary" id="btnAudioDone">完成設定</button>
          </div>
        </div>
      </div>
    `;

    modal.classList.remove('hidden');
    const slBgm = modal.querySelector('#slBgm');
    const slVoice = modal.querySelector('#slVoice');
    const slSfx = modal.querySelector('#slSfx');
    const valBgm = modal.querySelector('#valBgm');
    const valVoice = modal.querySelector('#valVoice');
    const valSfx = modal.querySelector('#valSfx');
    const muteBtn = modal.querySelector('#btnMuteAll');

    slBgm.oninput = () => {
      valBgm.textContent = `${slBgm.value}%`;
      SoundEngine.setVolumes({ bgm: Number(slBgm.value) / 100 });
    };
    slVoice.oninput = () => {
      valVoice.textContent = `${slVoice.value}%`;
      SoundEngine.setVolumes({ voice: Number(slVoice.value) / 100 });
    };
    slSfx.oninput = () => {
      valSfx.textContent = `${slSfx.value}%`;
      SoundEngine.setVolumes({ sfx: Number(slSfx.value) / 100 });
    };
    muteBtn.onclick = () => {
      const on = SoundEngine.toggle();
      muteBtn.textContent = on ? '一鍵全部靜音' : '恢復全部聲音';
      const el = document.getElementById('hudTrackName');
      if (el) el.textContent = on ? SoundEngine.getCurrentTrackName() : '已靜音';
    };
    modal.querySelector('#infoClose').onclick = () => modal.classList.add('hidden');
    modal.querySelector('#btnAudioDone').onclick = () => modal.classList.add('hidden');
  }

  openHowToModal() {
    const modal = document.getElementById('infoModal');
    modal.innerHTML = `
      <div class="info-shell info-sm">
        <div class="puzzle-header">
          <div>
            <span class="puzzle-badge">案件規則說明</span>
            <h2>《紅燭白燈洋房》第一案玩法</h2>
          </div>
          <button class="btn-icon" id="infoClose">✕</button>
        </div>
        <div class="info-body">
          <ul class="hint-list">
            <li><strong>整棟洋樓自由搜證＋五關解謎：</strong>直接點擊各房間油畫中的實物觀察、移開、翻面與取物，自由搜證可反覆查看，不消耗次數。</li>
            <li><strong>五個正式小遊戲（每輪一次）：</strong>藥鋪殺價、藥房還原百解劑、帳房驗貨（含可選 25 秒加試）、地下花廳開棺、喜堂對質「迷霧散開」。</li>
            <li><strong>失敗不封死探索，但留下真實缺口：</strong>前四關失敗仍能繼續前進，但缺漏的核心證物絕不會在最終對質自動補齊。</li>
            <li><strong>完全免費・零課金：</strong>失敗關卡可選擇重玩，或自願觀看一支獎勵廣告補考（完整保留既有證物與道具）。</li>
          </ul>
        </div>
      </div>
    `;
    modal.classList.remove('hidden');
    modal.querySelector('#infoClose').onclick = () => modal.classList.add('hidden');
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__manorGame = new ManorGame();
});
