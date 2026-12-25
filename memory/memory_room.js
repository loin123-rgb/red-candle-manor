// 《紅燭白燈洋房》正式遊戲回憶室 UI 控制器
// 僅依實際遊戲狀態（adaptMainGameState）唯讀顯示。

import { CHAPTERS } from './memory_data.js';
import {
  adaptMainGameState,
  getAllMemoryViews,
  getEndingViews,
  getMemoirSummary,
  buildPlaybackQueue,
  MemoryPlayerController,
} from './memory_engine.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class MemoryRoomUI {
  constructor(getGameState, getCrossRunProgress = null) {
    this.getGameState = getGameState;
    this.getCrossRunProgress = getCrossRunProgress;
    this.activeTab = 'memories';
    this.player = new MemoryPlayerController();
    this.autoTimer = null;
    this.lineTimer = null;
    this.isOpen = false;
    this.mounted = false;

    this.onKeyDown = (ev) => {
      if (!this.isOpen) return;
      if (this.player.isOpen) {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          this.closePlayer();
        } else if (ev.key === ' ') {
          ev.preventDefault();
          this.togglePlay();
        } else if (ev.key === 'ArrowRight') {
          ev.preventDefault();
          this.nextShot();
        } else if (ev.key === 'ArrowLeft') {
          ev.preventDefault();
          this.prevShot();
        }
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        this.close();
      }
    };
  }

  mount() {
    if (this.mounted) return;
    this.mounted = true;

    const overlay = document.createElement('section');
    overlay.id = 'memoryRoomOverlay';
    overlay.className = 'mr-overlay hidden';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '回憶室');
    overlay.innerHTML = `
      <div class="mr-shell">
        <header class="mr-header">
          <div class="mr-title-group">
            <div>
              <h2 class="mr-title">回憶室</h2>
              <p class="mr-subtitle">依實際搜證與結局進度逐段點亮</p>
            </div>
          </div>
          <div class="mr-header-actions">
            <span id="mrProgressPill" class="mr-progress-pill">0 / 20</span>
            <button id="mrBtnCompleteMemoir" class="mr-btn mr-btn-primary" type="button" disabled>完整回憶錄</button>
            <button id="mrBtnClose" class="mr-btn" type="button">返回遊戲</button>
          </div>
        </header>
        <nav class="mr-tabs" aria-label="回憶室分類">
          <button class="mr-tab active" data-tab="memories" type="button">回憶錄（01–20）</button>
          <button class="mr-tab" data-tab="endings" type="button">結局回顧</button>
        </nav>
        <div id="mrBody" class="mr-body"></div>
      </div>
    `;

    const player = document.createElement('section');
    player.id = 'mrPlayer';
    player.className = 'mr-player hidden';
    player.setAttribute('role', 'dialog');
    player.setAttribute('aria-modal', 'true');
    player.setAttribute('aria-label', '回憶播放');
    player.innerHTML = `
      <div class="mr-player-top">
        <div>
          <div id="mrPlayerTitle" class="mr-player-title"></div>
          <div id="mrPlayerProgress" class="mr-player-progress"></div>
        </div>
        <button id="mrBtnPlayerExit" class="mr-btn" type="button">返回清單</button>
      </div>
      <div class="mr-player-bar"><div id="mrPlayerBarFill" class="mr-player-bar-fill"></div></div>
      <div id="mrStage" class="mr-stage"></div>
      <div class="mr-player-sub">
        <div id="mrSubSpeaker" class="mr-sub-speaker"></div>
        <p id="mrSubText" class="mr-sub-text"></p>
      </div>
      <div class="mr-player-controls">
        <button id="mrBtnPrev" class="mr-btn" type="button">上一鏡</button>
        <button id="mrBtnPlayToggle" class="mr-btn mr-btn-primary" type="button">暫停</button>
        <button id="mrBtnNext" class="mr-btn" type="button">下一鏡</button>
      </div>
    `;

    document.body.appendChild(overlay);
    document.body.appendChild(player);

    this.overlayEl = overlay;
    this.playerEl = player;

    overlay.querySelector('#mrBtnClose').addEventListener('click', () => this.close());
    overlay.querySelector('#mrBtnCompleteMemoir').addEventListener('click', () => {
      const simState = this.getLiveState();
      const queue = buildPlaybackQueue('complete_memoir', null, simState);
      if (queue) this.openPlayer(queue);
    });
    overlay.querySelectorAll('.mr-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab;
        this.render();
      });
    });

    player.querySelector('#mrBtnPlayerExit').addEventListener('click', () => this.closePlayer());
    player.querySelector('#mrBtnPrev').addEventListener('click', () => this.prevShot());
    player.querySelector('#mrBtnNext').addEventListener('click', () => this.nextShot());
    player.querySelector('#mrBtnPlayToggle').addEventListener('click', () => this.togglePlay());

    window.addEventListener('keydown', this.onKeyDown);
  }

  getLiveState() {
    const raw = typeof this.getGameState === 'function' ? this.getGameState() : {};
    const progress = typeof this.getCrossRunProgress === 'function' ? this.getCrossRunProgress() : null;
    return adaptMainGameState(raw, progress);
  }

  open() {
    this.mount();
    this.isOpen = true;
    this.overlayEl.classList.remove('hidden');
    this.render();
  }

  close() {
    this.closePlayer();
    this.isOpen = false;
    if (this.overlayEl) this.overlayEl.classList.add('hidden');
  }

  render() {
    const simState = this.getLiveState();
    const summary = getMemoirSummary(simState);

    const pill = this.overlayEl.querySelector('#mrProgressPill');
    if (pill) pill.textContent = `${summary.unlockedCount} / ${summary.totalCount}`;

    const memoirBtn = this.overlayEl.querySelector('#mrBtnCompleteMemoir');
    if (memoirBtn) memoirBtn.disabled = !summary.canPlayCompleteMemoir;

    this.overlayEl.querySelectorAll('.mr-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === this.activeTab);
    });

    const body = this.overlayEl.querySelector('#mrBody');
    if (!body) return;

    if (this.activeTab === 'memories') {
      const views = getAllMemoryViews(simState);
      body.innerHTML = CHAPTERS.map((ch) => {
        const chViews = views.filter((v) => v.chapterId === ch.id);
        const cardsHtml = chViews.map((v) => {
          if (!v.unlocked) {
            const hint = v.missingRequirements.slice(0, 2).join('、');
            return `
              <div class="mr-card locked" aria-disabled="true">
                <div class="mr-card-thumb">
                  <span class="mr-card-thumb-empty">尚未解鎖</span>
                </div>
                <div class="mr-card-meta">
                  <div class="mr-card-head">
                    <span class="mr-card-num">${escapeHtml(v.number)}</span>
                    <span class="mr-card-badge">未開啟</span>
                  </div>
                  <h4 class="mr-card-name">${escapeHtml(v.title)}</h4>
                  <p class="mr-card-hint">${escapeHtml(hint)}</p>
                </div>
              </div>
            `;
          }
          const thumbHtml = v.coverImage
            ? `<img src="${escapeHtml(v.coverImage)}" alt="${escapeHtml(v.title)}" loading="lazy" />`
            : `<span class="mr-card-thumb-empty">暗場獨白</span>`;
          return `
            <button class="mr-card" data-memory-id="${escapeHtml(v.id)}" type="button">
              <div class="mr-card-thumb">${thumbHtml}</div>
              <div class="mr-card-meta">
                <div class="mr-card-head">
                  <span class="mr-card-num">${escapeHtml(v.number)}</span>
                  <span class="mr-card-badge">已解鎖</span>
                </div>
                <h4 class="mr-card-name">${escapeHtml(v.title)}</h4>
                <p class="mr-card-hint">${escapeHtml(v.perspective || '')}</p>
              </div>
            </button>
          `;
        }).join('');
        return `
          <section class="mr-chapter">
            <h3 class="mr-chapter-title">${escapeHtml(ch.numeral)}・${escapeHtml(ch.title)}</h3>
            <div class="mr-grid">${cardsHtml}</div>
          </section>
        `;
      }).join('');

      body.querySelectorAll('[data-memory-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.memoryId;
          const queue = buildPlaybackQueue('memory', id, this.getLiveState());
          if (queue) this.openPlayer(queue);
        });
      });
    } else {
      const endings = getEndingViews(simState);
      body.innerHTML = `<div class="mr-grid">${endings.map((e) => {
        if (!e.unlocked) {
          return `
            <div class="mr-card locked" aria-disabled="true">
              <div class="mr-card-thumb">
                <span class="mr-card-thumb-empty">尚未達成</span>
              </div>
              <div class="mr-card-meta">
                <div class="mr-card-head">
                  <span class="mr-card-num">${escapeHtml(e.code)}</span>
                </div>
                <h4 class="mr-card-name">${escapeHtml(e.title)}</h4>
                <p class="mr-card-hint">${escapeHtml(e.requirementText)}</p>
              </div>
            </div>
          `;
        }
        const thumbHtml = e.coverImage
          ? `<img src="${escapeHtml(e.coverImage)}" alt="${escapeHtml(e.title)}" loading="lazy" />`
          : `<span class="mr-card-thumb-empty">結局回顧</span>`;
        return `
          <button class="mr-card" data-ending-id="${escapeHtml(e.id)}" type="button">
            <div class="mr-card-thumb">${thumbHtml}</div>
            <div class="mr-card-meta">
              <div class="mr-card-head">
                <span class="mr-card-num">${escapeHtml(e.code)}</span>
                <span class="mr-card-badge">已達成</span>
              </div>
              <h4 class="mr-card-name">${escapeHtml(e.title)}</h4>
              <p class="mr-card-hint">${escapeHtml(e.subtitle || '')}</p>
            </div>
          </button>
        `;
      }).join('')}</div>`;

      body.querySelectorAll('[data-ending-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const queue = buildPlaybackQueue('ending', btn.dataset.endingId, this.getLiveState());
          if (queue) this.openPlayer(queue);
        });
      });
    }
  }

  clearTimers() {
    if (this.autoTimer) {
      clearTimeout(this.autoTimer);
      this.autoTimer = null;
    }
    if (this.lineTimer) {
      clearTimeout(this.lineTimer);
      this.lineTimer = null;
    }
  }

  openPlayer(queue) {
    if (!this.player.open(queue)) return;
    this.playerEl.classList.remove('hidden');
    this.renderPlayerShot();
  }

  closePlayer() {
    this.clearTimers();
    this.player.close();
    if (this.playerEl) this.playerEl.classList.add('hidden');
  }

  togglePlay() {
    this.clearTimers();
    this.player.togglePlay();
    this.renderPlayerShot();
  }

  nextShot() {
    this.clearTimers();
    const res = this.player.next();
    if (res.finished) {
      this.renderPlayerControls();
      return;
    }
    this.renderPlayerShot();
  }

  prevShot() {
    this.clearTimers();
    this.player.prev();
    this.renderPlayerShot();
  }

  renderPlayerControls() {
    const toggleBtn = this.playerEl.querySelector('#mrBtnPlayToggle');
    if (toggleBtn) {
      if (this.player.isFinished) toggleBtn.textContent = '重播';
      else toggleBtn.textContent = this.player.isPlaying ? '暫停' : '播放';
    }
    const prevBtn = this.playerEl.querySelector('#mrBtnPrev');
    if (prevBtn) prevBtn.disabled = this.player.index <= 0;
  }

  renderPlayerShot() {
    this.clearTimers();
    const item = this.player.getCurrentItem();
    if (!item) return;

    const progress = this.player.getProgress();
    this.playerEl.querySelector('#mrPlayerTitle').textContent = this.player.queue.title;
    this.playerEl.querySelector('#mrPlayerProgress').textContent = `鏡 ${progress.current} / ${progress.total}`;
    this.playerEl.querySelector('#mrPlayerBarFill').style.width = `${progress.pct}%`;

    const stage = this.playerEl.querySelector('#mrStage');
    const isDark = item.assetStatus === 'blackout' || item.assetStatus === 'dark_stage' || !item.image;
    let stageHtml = '';
    if (isDark) {
      stageHtml = `<div class="mr-stage-dark" aria-hidden="true"></div>`;
    } else {
      const fxClass = item.visualFx === 'faded' ? ' fx-faded' : '';
      stageHtml = `<img class="mr-stage-img${fxClass}" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.memoryTitle || '')}" />`;
      if (item.overlayText) {
        stageHtml += `<div class="mr-label-overlay">${escapeHtml(item.overlayText)}</div>`;
      }
    }
    stage.innerHTML = stageHtml;

    const speakerEl = this.playerEl.querySelector('#mrSubSpeaker');
    const textEl = this.playerEl.querySelector('#mrSubText');

    // 12-04 雙句原文依序切換，不虛構配音
    if (Array.isArray(item.subtitleLines) && item.subtitleLines.length >= 2) {
      speakerEl.textContent = item.subtitleLines[0].speaker || item.speaker || '';
      textEl.textContent = item.subtitleLines[0].text;
      const halfMs = Math.max(2000, Math.floor((item.durationMs || 7000) / 2));
      this.lineTimer = setTimeout(() => {
        if (!this.player.isOpen) return;
        speakerEl.textContent = item.subtitleLines[1].speaker || item.speaker || '';
        textEl.textContent = item.subtitleLines[1].text;
      }, halfMs);
    } else {
      speakerEl.textContent = item.speaker || '';
      textEl.textContent = item.subtitle || '';
    }

    this.renderPlayerControls();

    if (this.player.isPlaying) {
      this.autoTimer = setTimeout(() => {
        const res = this.player.next();
        if (res.finished) {
          this.renderPlayerControls();
        } else {
          this.renderPlayerShot();
        }
      }, item.durationMs || 7000);
    }
  }
}
