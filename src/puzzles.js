// 五大正式解謎小遊戲 + 25 秒特殊藥材加試 + 斷籤拼合演出 + 激勵廣告補考機制
import {
  STAGE2_ITEMS,
  STAGE3_MATERIALS,
  STAGE3_RECIPES,
  HERB_CODEX_ENTRIES,
  SPECIAL_HERB_ENTRIES,
  STAGE5_CLUES,
  STAGE5_MOTIFS,
  STAGE5_SOLUTION,
  STAGE6_BOARDS,
  EVIDENCE_CATALOG,
} from './data.js';
import { SoundEngine } from './audio.js';
import { iconSvg } from './icons.js';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatTimer(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

export class PuzzleManager {
  constructor(app) {
    this.app = app;
    this.activeTimer = null;
  }

  clearTimer() {
    if (this.activeTimer) {
      clearInterval(this.activeTimer);
      this.activeTimer = null;
    }
  }

  close() {
    this.clearTimer();
    const modal = document.getElementById('puzzleModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.innerHTML = '';
    }
  }

  openModal(html, extraClass = '') {
    this.clearTimer();
    const modal = document.getElementById('puzzleModal');
    modal.innerHTML = `<div class="puzzle-shell ${extraClass}">${html}</div>`;
    modal.classList.remove('hidden');
    return modal.querySelector('.puzzle-shell');
  }

  renderFailedGate(stageKey, stageTitle, consequenceText, onRetryNow) {
    const shell = this.openModal(`
      <div class="puzzle-header">
        <div>
          <span class="puzzle-badge badge-fail">本輪正式機會已用畢</span>
          <h2>${stageTitle}</h2>
        </div>
        <button class="btn-icon" id="pzClose" aria-label="關閉">✕</button>
      </div>
      <div class="puzzle-body center-box">
        <p class="story-quote">${consequenceText}</p>
        <p class="hint-muted">每輪每關僅有一次免費正式機會。你可以帶著現有線索繼續往前探案，或自願觀看一支獎勵廣告申請補考（<strong>保留已取得的全部證物與道具</strong>，僅重置本關）。</p>
        <div class="btn-row">
          <button class="btn-secondary" id="pzLeave">帶著現況繼續探索</button>
          <button class="btn-ad" id="pzAdRetry">${iconSvg('film', 'ico-sm')} 觀看獎勵廣告補考本關</button>
        </div>
      </div>
    `, 'shell-narrow');
    shell.querySelector('#pzClose').onclick = () => this.close();
    shell.querySelector('#pzLeave').onclick = () => this.close();
    shell.querySelector('#pzAdRetry').onclick = async () => {
      SoundEngine.click();
      const ok = await this.app.requestStageAdRetry(stageKey, stageTitle);
      if (ok) onRetryNow();
    };
  }

  // ==========================================================
  // 正式第一關｜藥鋪殺價（90 秒・580 文 → 546 文・木牌帳簿風格）
  // ==========================================================
  openStage2() {
    const st = this.app.state.stages.s2;
    if (st === 'passed') {
      this.app.showToast('你已以 546 文實價購得完整製藥器具組。');
      return;
    }
    if (st === 'failed') {
      this.renderFailedGate(
        's2',
        '第一關｜藥鋪殺價',
        '沒能在限時內算清這五張木牌價籤，老掌櫃笑著收起了器具組（不扣貨款）。你仍可向掌櫃另買白星籽與青紋石，並出示舊物問出貨號查帳房。',
        () => this.openStage2(),
      );
      return;
    }

    let started = false;
    let remain = 90;

    const rowsHtml = STAGE2_ITEMS.map((item, idx) => `
      <div class="bargain-row wood-tag" data-id="${item.id}">
        <div class="bargain-info">
          <div class="bargain-name"><span class="num-seal">${['壹', '貳', '參', '肆', '伍'][idx]}</span> ${item.name}</div>
          <div class="bargain-rule">${item.rule}</div>
        </div>
        <div class="bargain-input-wrap">
          <input type="number" min="0" max="999" inputmode="numeric" class="bargain-input" id="s2_${item.id}" placeholder="—" disabled />
          <span class="unit">文</span>
        </div>
      </div>
    `).join('');

    const shell = this.openModal(`
      <div class="puzzle-header">
        <div>
          <span class="puzzle-badge">第一關｜限時 90 秒・答錯可在剩餘時間內修正</span>
          <h2>山麓老藥鋪：五張木牌核價</h2>
        </div>
        <div class="timer-pill" id="s2Timer">1:30</div>
        <button class="btn-icon" id="pzClose">✕</button>
      </div>
      <div class="puzzle-body">
        <div class="shopkeeper-bar">
          <img src="assets/portraits/char_shopkeeper.jpg" alt="老掌櫃" class="mini-portrait" />
          <div>
            <strong>老掌櫃撥響算盤：</strong>「少爺要配齊這套器具，老夫開價整數 <strong>580 文</strong>！嫌貴？那您照著架上五張價牌一筆筆算清，只要低於 580 文且分毫不差，老夫分文不多收！」
          </div>
        </div>
        <div class="bargain-list">${rowsHtml}</div>
        <div class="bargain-feedback" id="s2Feedback">按下「撥動算盤」啟動 90 秒計時；每輪僅有一次正式議價機會。</div>
        <div class="puzzle-footer">
          <div class="status-pill">目前合計：<strong id="s2Sum">0</strong> 文 <span class="hint-muted">（開價 580 文）</span></div>
          <div class="btn-row">
            <button class="btn-primary" id="s2Start">${iconSvg('abacus', 'ico-sm')} 撥動算盤・開始殺價（90 秒）</button>
            <button class="btn-primary hidden" id="s2Confirm">${iconSvg('seal', 'ico-sm')} 核對成交</button>
          </div>
        </div>
      </div>
    `);

    const timerEl = shell.querySelector('#s2Timer');
    const sumEl = shell.querySelector('#s2Sum');
    const fbEl = shell.querySelector('#s2Feedback');
    const startBtn = shell.querySelector('#s2Start');
    const confirmBtn = shell.querySelector('#s2Confirm');
    const closeBtn = shell.querySelector('#pzClose');
    const inputs = STAGE2_ITEMS.map((it) => shell.querySelector(`#s2_${it.id}`));

    const updateSum = () => {
      const total = inputs.reduce((acc, el) => acc + (parseInt(el.value, 10) || 0), 0);
      sumEl.textContent = total;
      return total;
    };
    inputs.forEach((el) => {
      el.addEventListener('input', () => {
        el.classList.remove('input-wrong', 'input-right');
        updateSum();
      });
    });

    closeBtn.onclick = () => {
      if (started) {
        if (!confirm('殺價已開始，現在離開將視同本次議價失敗。確定離開嗎？')) return;
        this.clearTimer();
        this.app.completeStage2(false);
      }
      this.close();
    };

    startBtn.onclick = () => {
      started = true;
      SoundEngine.abacus();
      startBtn.classList.add('hidden');
      confirmBtn.classList.remove('hidden');
      inputs.forEach((el) => { el.disabled = false; });
      inputs[0].focus();
      fbEl.textContent = '計時開始！若某筆算錯，仍可在剩餘時間內修正後再次核對成交。';

      this.activeTimer = setInterval(() => {
        remain -= 1;
        timerEl.textContent = formatTimer(remain);
        if (remain <= 15) {
          timerEl.classList.add('timer-urgent');
          SoundEngine.tick();
        }
        if (remain <= 0) {
          this.clearTimer();
          SoundEngine.error();
          this.app.completeStage2(false);
          this.openStage2();
        }
      }, 1000);
    };

    confirmBtn.onclick = () => {
      if (!started) return;
      SoundEngine.abacus();
      const wrongNames = [];
      STAGE2_ITEMS.forEach((item, idx) => {
        const val = parseInt(inputs[idx].value, 10);
        if (val === item.answer) {
          inputs[idx].classList.remove('input-wrong');
          inputs[idx].classList.add('input-right');
        } else {
          inputs[idx].classList.remove('input-right');
          inputs[idx].classList.add('input-wrong');
          wrongNames.push(item.name);
        }
      });
      const total = updateSum();
      if (wrongNames.length === 0 && total === 546) {
        this.clearTimer();
        SoundEngine.chime();
        this.app.completeStage2(true);
        this.close();
      } else {
        SoundEngine.error();
        fbEl.innerHTML = `<span class="text-danger">老掌櫃搖搖頭：「<strong>${wrongNames.join('、')}</strong>這幾筆帳沒算準，趁時間還沒走完再撥一次算盤！」</span>`;
      }
    };
  }

  // ==========================================================
  // 第三關｜藥房還原百解劑（記號配伍 ＋ 空瓶斷籤兩半拼合動畫）
  // ==========================================================
  openStage3() {
    const st = this.app.state.stages.s3;
    if (st === 'passed') {
      this.app.showToast('你已還原百解劑樣品，並記下原瓶籤與空瓶的對合紀錄。');
      return;
    }
    if (st === 'failed') {
      this.renderFailedGate(
        's3',
        '第二關｜藥房還原百解劑',
        '方才配伍失準，藥粉未能成劑。你已找到的醫案、製藥書與藥鋪貨號不受影響，仍可憑貨號查帳房，或看廣告補考還原。',
        () => this.openStage3(),
      );
      return;
    }

    const inv = this.app.state.items;
    const missing = [];
    if (!inv.has('item_toolset')) missing.push('完整製藥器具組（山下老藥鋪殺價取得）');
    if (!inv.has('mat_mist_leaf')) missing.push('霧葉（東廊藥房百子藥櫃）');
    if (!inv.has('mat_amber_bead')) missing.push('琥珀珠（東廊藥房百子藥櫃）');
    if (!inv.has('mat_white_star')) missing.push('白星籽（山下老藥鋪購買）');
    if (!inv.has('mat_blue_stone')) missing.push('青紋石（山下老藥鋪購買）');
    if (!inv.has('mat_seal_label')) missing.push('定方封籤（閱覽製藥書末頁後於桌腳暗格木匣取得）');

    if (missing.length > 0) {
      const shell = this.openModal(`
        <div class="puzzle-header">
          <div>
            <span class="puzzle-badge">第二關｜藥案尚未備齊（不消耗次數）</span>
            <h2>東廊藥房工作桌：還原百解劑</h2>
          </div>
          <button class="btn-icon" id="pzClose">✕</button>
        </div>
        <div class="puzzle-body">
          <p class="story-quote">工作桌上尚缺以下器具或藥料，備齊後即可著手依製藥書還原：</p>
          <ul class="missing-list">${missing.map((m) => `<li>${m}</li>`).join('')}</ul>
          <div class="puzzle-footer">
            <div></div>
            <button class="btn-primary" id="pzBack">先去備齊藥料</button>
          </div>
        </div>
      `, 'shell-narrow');
      shell.querySelector('#pzClose').onclick = () => this.close();
      shell.querySelector('#pzBack').onclick = () => this.close();
      return;
    }

    const allPool = [
      'mat_mist_leaf', 'mat_white_star', 'mat_blue_stone', 'mat_amber_bead', 'mat_seal_label',
      'mid_powder', 'mid_catalyst', 'mid_unsealed',
    ];
    const stepDefs = [
      { title: '壹・研磨得【初成藥末】', hint: '兩件帶「☽ 月牙紋」的材料相合', a: null, b: null },
      { title: '貳・濾出【澄清藥引】', hint: '兩件帶「〰 水紋」的材料相合', a: null, b: null },
      { title: '參・合得【未封的百解劑】', hint: '藥末與藥引合入淨瓶', a: null, b: null },
      { title: '肆・封得【完整百解劑還原樣品】', hint: '貼上定方封籤落印', a: null, b: null },
    ];
    let selectedSlot = { stepIdx: 0, side: 'a' };

    const shell = this.openModal(`
      <div class="puzzle-header">
        <div>
          <span class="puzzle-badge">第二關｜記號配伍（預排不限時・按「正式製作」送出）</span>
          <h2>藥房工作桌：依記號還原百解劑</h2>
        </div>
        <button class="btn-icon" id="pzClose">✕</button>
      </div>
      <div class="puzzle-body">
        <p class="puzzle-instruction">
          依晚秋製藥書所記之<strong>月牙紋、水紋與定方印</strong>，點擊下方空格再選入材料預排。可反覆修改，確認無誤再按<strong>「正式製作」</strong>。<br>
          <span class="hint-muted">（當年真正的百解劑始終只有那一瓶，此番還原是為了對合瓶籤。）</span>
        </p>
        <div class="alchemy-steps" id="s3Steps"></div>
        <div class="alchemy-pool-title">藥案備料與半成品（點選放入目前選取格）：</div>
        <div class="alchemy-pool" id="s3Pool"></div>
        <div class="puzzle-footer">
          <button class="btn-secondary" id="s3Reset">清空預排</button>
          <button class="btn-primary" id="s3Submit" disabled>${iconSvg('mortar', 'ico-sm')} 正式製作</button>
        </div>
      </div>
    `);

    const stepsEl = shell.querySelector('#s3Steps');
    const poolEl = shell.querySelector('#s3Pool');
    const submitBtn = shell.querySelector('#s3Submit');

    const render = () => {
      stepsEl.innerHTML = stepDefs.map((s, idx) => {
        const mA = s.a ? STAGE3_MATERIALS[s.a] : null;
        const mB = s.b ? STAGE3_MATERIALS[s.b] : null;
        const activeA = selectedSlot.stepIdx === idx && selectedSlot.side === 'a' ? 'slot-active' : '';
        const activeB = selectedSlot.stepIdx === idx && selectedSlot.side === 'b' ? 'slot-active' : '';
        return `
          <div class="alchemy-step-card">
            <div class="alchemy-step-head">
              <strong>${s.title}</strong>
              <span class="hint-muted">${s.hint}</span>
            </div>
            <div class="alchemy-equation">
              <button type="button" class="alchemy-slot ${activeA} ${mA ? 'filled' : ''}" data-step="${idx}" data-side="a">
                ${mA ? `<span>${mA.name}</span><small>${mA.symbolMark} ${mA.symbol}</small>` : '選入材料'}
              </button>
              <span class="eq-op">＋</span>
              <button type="button" class="alchemy-slot ${activeB} ${mB ? 'filled' : ''}" data-step="${idx}" data-side="b">
                ${mB ? `<span>${mB.name}</span><small>${mB.symbolMark} ${mB.symbol}</small>` : '選入材料'}
              </button>
            </div>
          </div>
        `;
      }).join('');

      stepsEl.querySelectorAll('.alchemy-slot').forEach((btn) => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.step);
          const side = btn.dataset.side;
          if (selectedSlot.stepIdx === idx && selectedSlot.side === side && stepDefs[idx][side]) {
            stepDefs[idx][side] = null;
          } else {
            selectedSlot = { stepIdx: idx, side };
          }
          SoundEngine.click();
          render();
        };
      });

      poolEl.innerHTML = allPool.map((id) => {
        const m = STAGE3_MATERIALS[id];
        return `
          <button type="button" class="mat-chip" data-id="${id}">
            <strong>${m.name}</strong>
            <span>${m.symbolMark} ${m.symbol}</span>
          </button>
        `;
      }).join('');

      poolEl.querySelectorAll('.mat-chip').forEach((btn) => {
        btn.onclick = () => {
          const id = btn.dataset.id;
          stepDefs[selectedSlot.stepIdx][selectedSlot.side] = id;
          SoundEngine.clue();
          if (selectedSlot.side === 'a') selectedSlot.side = 'b';
          else if (selectedSlot.stepIdx < stepDefs.length - 1) selectedSlot = { stepIdx: selectedSlot.stepIdx + 1, side: 'a' };
          render();
        };
      });

      submitBtn.disabled = !stepDefs.every((s) => s.a && s.b);
    };

    shell.querySelector('#s3Reset').onclick = () => {
      stepDefs.forEach((s) => { s.a = null; s.b = null; });
      selectedSlot = { stepIdx: 0, side: 'a' };
      SoundEngine.click();
      render();
    };
    shell.querySelector('#pzClose').onclick = () => this.close();

    submitBtn.onclick = () => {
      const pairMatches = (step, targetPair) => {
        const set = new Set([step.a, step.b]);
        return set.size === 2 && targetPair.every((p) => set.has(p));
      };
      const ok = STAGE3_RECIPES.every((r, idx) => pairMatches(stepDefs[idx], r.pair));
      if (ok) {
        SoundEngine.chime();
        this.showStage3LabelMatch();
      } else {
        SoundEngine.error();
        this.app.completeStage3(false);
        this.openStage3();
      }
    };

    render();
  }

  // 第三關成功專屬視覺演出：兩半斷籤拼合
  showStage3LabelMatch() {
    const shell = this.openModal(`
      <div class="puzzle-header">
        <div>
          <span class="puzzle-badge">還原完成・瓶籤對合</span>
          <h2>原瓶籤與空瓶頸斷籤嚴絲合縫</h2>
        </div>
      </div>
      <div class="puzzle-body center-box">
        <div class="torn-label-stage" id="tornStage">
          <div class="label-half label-left">
            <div class="label-tag">空瓶頸殘留半籤</div>
            <div class="label-ink">只留一瓶。<br><small>藥苦，另備</small></div>
          </div>
          <div class="label-half label-right">
            <div class="label-tag">匣內原定方籤</div>
            <div class="label-ink">給慕白<br><small>蜜餞兩顆</small></div>
          </div>
        </div>
        <div class="label-back-note">背面硃印：<strong>雙桂印・第十七號</strong></div>
        <p class="story-quote">兩截撕口絲毫不差。當年真正的百解劑始終只有那一瓶，可案頭的原瓶已見了底——那晚喝下它的人，究竟是誰？</p>
        <button class="btn-primary" id="s3LabelDone">收起對合紀錄</button>
      </div>
    `, 'shell-narrow');

    setTimeout(() => {
      const stg = shell.querySelector('#tornStage');
      if (stg) stg.classList.add('joined');
    }, 120);

    shell.querySelector('#s3LabelDone').onclick = () => {
      SoundEngine.paper();
      this.app.completeStage3(true);
      this.close();
    };
  }

  // ==========================================================
  // 第四關｜帳房驗貨（試分練習 + 60 秒 9 味藥材實體三竹盤）
  // ==========================================================
  openStage4() {
    const st = this.app.state.stages.s4;
    if (st === 'passed') {
      this.app.showToast('你已完成帳房驗貨，取得第十七號原帳、藥材交接單與夜間附頁。');
      return;
    }
    if (st === 'failed') {
      this.renderFailedGate(
        's4',
        '第三關｜帳房驗貨',
        '這輪沒能按貨號驗清九份藥材，未能調出第十七號原帳、交接單與夜間附頁（缺原帳將無法在喜堂坐實沈老爺與清菊的責任）。房內其他底稿與舊移交單仍可自由搜查。',
        () => this.openStage4(),
      );
      return;
    }

    if (!this.app.state.items.has('item_herb_codex')) {
      const shell = this.openModal(`
        <div class="puzzle-header">
          <div>
            <span class="puzzle-badge">第三關｜需攜帶圖鑑（不消耗次數）</span>
            <h2>帳房驗貨：辨識九味藥材</h2>
          </div>
          <button class="btn-icon" id="pzClose">✕</button>
        </div>
        <div class="puzzle-body center-box">
          <p class="story-quote">對外帳把這批貨統寫作「尋常藥材」。三只竹盤已擺上書案，但若無切面與葉脈插圖對照，貿然分揀極易看走眼。</p>
          <p class="hint-muted">請先回<strong>一樓正廳書架</strong>取走蘇家的<strong>《百草藥經》</strong>再來驗貨。</p>
          <button class="btn-primary" id="pzBack">先回正廳取《百草藥經》</button>
        </div>
      `, 'shell-narrow');
      shell.querySelector('#pzClose').onclick = () => this.close();
      shell.querySelector('#pzBack').onclick = () => this.close();
      return;
    }

    let phase = 'prep';
    let remain = 60;
    const deck = shuffle(HERB_CODEX_ENTRIES);
    const placements = {};
    const practiceHerb = HERB_CODEX_ENTRIES[0];

    const shell = this.openModal(`
      <div class="puzzle-header">
        <div>
          <span class="puzzle-badge">第三關｜限時 60 秒・九味全對調出第十七號原帳</span>
          <h2>帳房驗貨：根莖・枝葉・果籽三竹盤</h2>
        </div>
        <div class="timer-pill" id="s4Timer">1:00</div>
        <button class="btn-icon" id="pzClose">✕</button>
      </div>
      <div class="puzzle-body" id="s4Body"></div>
    `);
    const timerEl = shell.querySelector('#s4Timer');
    const bodyEl = shell.querySelector('#s4Body');

    shell.querySelector('#pzClose').onclick = () => {
      if (phase === 'running') {
        if (!confirm('正式驗貨倒數中，現在離開將視同本次驗貨失敗。確定離開嗎？')) return;
        this.clearTimer();
        this.app.completeStage4(false);
      }
      this.close();
    };

    const renderPrep = () => {
      bodyEl.innerHTML = `
        <p class="puzzle-instruction">
          阿啞將三只竹編料盤（<strong>根莖／枝葉／果籽</strong>）與交接單擺上案頭。計時開始前，你可以先翻閱《百草藥經》，並<strong>試分一份樣品（不消耗正式次數）</strong>。
        </p>
        <div class="practice-card">
          <div class="herb-svg-box">${practiceHerb.svg}</div>
          <div class="practice-info">
            <div class="practice-tag">計時前試分練習（1 份）</div>
            <strong>樣品：${practiceHerb.name}</strong>
            <p class="hint-muted">細看切面纖維與芽眼，試著放入對應竹盤：</p>
            <div class="btn-row">
              <button class="btn-secondary prac-btn" data-cat="root">根莖盤</button>
              <button class="btn-secondary prac-btn" data-cat="leaf">枝葉盤</button>
              <button class="btn-secondary prac-btn" data-cat="seed">果籽盤</button>
            </div>
            <div id="pracResult" class="prac-result"></div>
          </div>
        </div>
        <div class="puzzle-footer">
          <button class="btn-secondary" id="s4OpenCodex">${iconSvg('book', 'ico-sm')} 翻閱《百草藥經》</button>
          <button class="btn-primary" id="s4Begin">開始正式驗貨（60 秒・九份藥材）</button>
        </div>
      `;

      bodyEl.querySelectorAll('.prac-btn').forEach((btn) => {
        btn.onclick = () => {
          const resEl = bodyEl.querySelector('#pracResult');
          if (btn.dataset.cat === practiceHerb.category) {
            SoundEngine.clue();
            resEl.innerHTML = `<span class="text-ok">正確。「${practiceHerb.name}」切面見同心環與芽眼，確屬【${practiceHerb.categoryName}】。</span>`;
          } else {
            SoundEngine.error();
            resEl.innerHTML = `<span class="text-danger">不對，請翻閱《百草藥經》核對切面與芽眼圖樣。</span>`;
          }
        };
      });
      bodyEl.querySelector('#s4OpenCodex').onclick = () => this.app.openCodexModal();
      bodyEl.querySelector('#s4Begin').onclick = () => {
        phase = 'running';
        SoundEngine.paper();
        renderRunning();
        this.activeTimer = setInterval(() => {
          remain -= 1;
          timerEl.textContent = formatTimer(remain);
          if (remain <= 12) { timerEl.classList.add('timer-urgent'); SoundEngine.tick(); }
          if (remain <= 0) {
            this.clearTimer();
            SoundEngine.error();
            this.app.completeStage4(false);
            this.openStage4();
          }
        }, 1000);
      };
    };

    const renderRunning = () => {
      const assignedCount = Object.keys(placements).length;
      const inTray = (cat) => deck.filter((h) => placements[h.id] === cat);

      bodyEl.innerHTML = `
        <div class="bamboo-trays">
          ${[
            { key: 'root', label: '根莖竹盤' },
            { key: 'leaf', label: '枝葉竹盤' },
            { key: 'seed', label: '果籽竹盤' },
          ].map((t) => {
            const list = inTray(t.key);
            return `
              <div class="bamboo-tray">
                <div class="bamboo-head"><strong>${t.label}</strong><span>${list.length} 份</span></div>
                <div class="bamboo-chips">${list.length ? list.map((h) => `<span>${h.name}</span>`).join('') : '<small>待放入</small>'}</div>
              </div>
            `;
          }).join('')}
        </div>
        <div class="s4-toolbar">
          <span>點選下方各味藥材歸入對應竹盤（送出前可隨時調整）：已分 <strong>${assignedCount} / 9</strong></span>
          <button class="btn-secondary btn-sm" id="s4CodexLive">${iconSvg('book', 'ico-sm')} 查《百草藥經》</button>
        </div>
        <div class="herb-sort-grid">
          ${deck.map((h) => {
            const cur = placements[h.id] || '';
            return `
              <div class="herb-sort-card ${cur ? 'sorted' : ''}">
                <div class="herb-svg-mini">${h.svg}</div>
                <div class="herb-sort-name">${h.name}</div>
                <div class="tray-btn-group">
                  <button type="button" class="tray-btn ${cur === 'root' ? 'picked' : ''}" data-herb="${h.id}" data-cat="root">根莖</button>
                  <button type="button" class="tray-btn ${cur === 'leaf' ? 'picked' : ''}" data-herb="${h.id}" data-cat="leaf">枝葉</button>
                  <button type="button" class="tray-btn ${cur === 'seed' ? 'picked' : ''}" data-herb="${h.id}" data-cat="seed">果籽</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <div class="puzzle-footer">
          <div class="status-pill">九份全對即可依交接單索引取出三張底單，定位第十七號原帳。</div>
          <button class="btn-primary" id="s4Submit" ${assignedCount < 9 ? 'disabled' : ''}>送出驗貨結果</button>
        </div>
      `;

      bodyEl.querySelector('#s4CodexLive').onclick = () => this.app.openCodexModal();
      bodyEl.querySelectorAll('.tray-btn').forEach((btn) => {
        btn.onclick = () => {
          placements[btn.dataset.herb] = btn.dataset.cat;
          SoundEngine.click();
          renderRunning();
        };
      });
      bodyEl.querySelector('#s4Submit').onclick = () => {
        this.clearTimer();
        const allCorrect = deck.every((h) => placements[h.id] === h.category);
        if (allCorrect) {
          SoundEngine.chime();
          this.app.completeStage4(true);
          this.close();
        } else {
          SoundEngine.error();
          this.app.completeStage4(false);
          this.openStage4();
        }
      };
    };

    renderPrep();
  }

  // ==========================================================
  // 第四關可選加試｜25 秒辨識特殊藥材（霜紋參、枯節根、石紋果）
  // ==========================================================
  openStage4Bonus() {
    const st = this.app.state.stages.s4Bonus;
    if (st === 'passed') {
      this.app.showToast('你已通過特殊藥材加試並取得「霜紋參」，可回東廊藥房與封籤拓印比對。');
      return;
    }
    if (st === 'failed') {
      this.renderFailedGate(
        's4Bonus',
        '特殊藥材加試（25 秒）',
        '未能全部指認成功，少了「霜紋參」與晚秋的一頁額外批註。既有的第十七號原帳與交接單完全不受影響。',
        () => this.openStage4Bonus(),
      );
      return;
    }

    let remain = 25;
    let started = false;
    const items = shuffle(SPECIAL_HERB_ENTRIES);
    const choices = {};

    const shell = this.openModal(`
      <div class="puzzle-header">
        <div>
          <span class="puzzle-badge">支線加試｜限時 25 秒・不影響既有原帳</span>
          <h2>特殊藥材加試：指認三味珍稀藥材</h2>
        </div>
        <div class="timer-pill" id="s4bTimer">0:25</div>
        <button class="btn-icon" id="pzClose">✕</button>
      </div>
      <div class="puzzle-body" id="s4bBody"></div>
    `);
    const timerEl = shell.querySelector('#s4bTimer');
    const bodyEl = shell.querySelector('#s4bBody');

    shell.querySelector('#pzClose').onclick = () => {
      if (started) { this.clearTimer(); this.app.completeStage4Bonus(false); }
      this.close();
    };

    const render = () => {
      if (!started) {
        bodyEl.innerHTML = `
          <div class="center-box">
            <p class="story-quote">帳房暗格還藏著三味罕見藥材樣本：<strong>霜紋參、枯節根、石紋果</strong>。25 秒內全數指認正確，即可帶走「霜紋參」回藥房解鎖晚秋的隱藏批註。</p>
            <div class="btn-row">
              <button class="btn-secondary" id="s4bCodex">${iconSvg('book', 'ico-sm')} 先看《百草藥經》特品篇</button>
              <button class="btn-primary" id="s4bStart">開始 25 秒加試</button>
            </div>
          </div>
        `;
        bodyEl.querySelector('#s4bCodex').onclick = () => this.app.openCodexModal('special');
        bodyEl.querySelector('#s4bStart').onclick = () => {
          started = true;
          SoundEngine.paper();
          render();
          this.activeTimer = setInterval(() => {
            remain -= 1;
            timerEl.textContent = formatTimer(remain);
            if (remain <= 8) { timerEl.classList.add('timer-urgent'); SoundEngine.tick(); }
            if (remain <= 0) {
              this.clearTimer();
              SoundEngine.error();
              this.app.completeStage4Bonus(false);
              this.openStage4Bonus();
            }
          }, 1000);
        };
        return;
      }

      const names = ['霜紋參', '枯節根', '石紋果'];
      const ready = Object.keys(choices).length === 3;
      bodyEl.innerHTML = `
        <div class="s4-toolbar">
          <span>依形態特徵為三味珍稀樣本點選正確品名：</span>
          <button class="btn-secondary btn-sm" id="s4bCodexLive">${iconSvg('book', 'ico-sm')} 特品篇</button>
        </div>
        <div class="special-grid">
          ${items.map((sp, idx) => `
            <div class="herb-sort-card">
              <div class="herb-svg-box">${sp.svg}</div>
              <div class="herb-sort-name">樣本 ${['壹', '貳', '參'][idx]}</div>
              <div class="tray-btn-group">
                ${names.map((nm) => `
                  <button type="button" class="tray-btn ${choices[sp.id] === nm ? 'picked' : ''}" data-id="${sp.id}" data-name="${nm}">${nm}</button>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
        <div class="puzzle-footer">
          <div></div>
          <button class="btn-primary" id="s4bSubmit" ${ready ? '' : 'disabled'}>送出指認</button>
        </div>
      `;
      bodyEl.querySelector('#s4bCodexLive').onclick = () => this.app.openCodexModal('special');
      bodyEl.querySelectorAll('.tray-btn').forEach((btn) => {
        btn.onclick = () => { choices[btn.dataset.id] = btn.dataset.name; SoundEngine.click(); render(); };
      });
      bodyEl.querySelector('#s4bSubmit').onclick = () => {
        this.clearTimer();
        const ok = items.every((sp) => choices[sp.id] === sp.name);
        if (ok) { SoundEngine.chime(); this.app.completeStage4Bonus(true); this.close(); }
        else { SoundEngine.error(); this.app.completeStage4Bonus(false); this.openStage4Bonus(); }
      };
    };

    render();
  }

  // ==========================================================
  // 第五關｜地下花廳開棺（直接點油畫三處勘查 → 45 秒雕花轉盤開棺）
  // ==========================================================
  openStage5() {
    const st = this.app.state.stages.s5;
    if (st === 'passed') {
      this.app.showToast('你已推開冰棺，從缺角玉扣認出棺中人正是沈慕白。');
      return;
    }
    if (st === 'failed') {
      this.renderFailedGate(
        's5',
        '第四關｜地下花廳開棺',
        '棺座卡榫未能對齊，玻璃棺蓋依舊只掀開半寸。你只留下「棺內見紅喜服」的觀察，沒能驗明棺中人身分，也拿不到晚秋的夜記與慕白藏頁。',
        () => this.openStage5(),
      );
      return;
    }

    let phase = 'inspect';
    let remain = 45;
    const dialIdx = [0, 0, 0];
    const foundClues = this.app.state.cellarClues;

    const shell = this.openModal(`
      <div class="puzzle-header">
        <div>
          <span class="puzzle-badge">第四關｜油畫實景勘查（不限時）・開棺轉盤（45 秒）</span>
          <h2>地下花廳：冰棺三枚花紋卡榫</h2>
        </div>
        <div class="timer-pill" id="s5Timer">0:45</div>
        <button class="btn-icon" id="pzClose">✕</button>
      </div>
      <div class="puzzle-body" id="s5Body"></div>
    `);
    const timerEl = shell.querySelector('#s5Timer');
    const bodyEl = shell.querySelector('#s5Body');

    shell.querySelector('#pzClose').onclick = () => {
      if (phase === 'dial') {
        if (!confirm('開棺倒數已經開始，現在離開將視同本次開棺失敗。確定離開嗎？')) return;
        this.clearTimer();
        this.app.completeStage5(false);
      }
      this.close();
    };

    const renderClueCards = () => `
      <div class="clue-memo-grid">
        ${STAGE5_CLUES.map((c) => {
          const unlocked = foundClues.has(c.id);
          return `
            <div class="clue-memo-card ${unlocked ? 'found' : ''}">
              <div class="clue-memo-head">
                <strong>${c.spot}</strong>
                ${unlocked ? `<span class="motif-badge">${c.motif}</span>` : '<span class="hint-muted">尚未勘查</span>'}
              </div>
              <p>${unlocked ? c.desc : '點擊上方油畫中對應發光點位以勘查花紋。'}</p>
            </div>
          `;
        }).join('')}
      </div>
    `;

    const render = () => {
      if (phase === 'inspect') {
        bodyEl.innerHTML = `
          <p class="puzzle-instruction">
            玻璃棺蓋抬起半寸即卡死。請直接點選下方<strong>地下花廳油畫中的三處發光點位</strong>（不限時）查明花紋，再按<strong>「開始開棺」</strong>進入 45 秒轉盤解鎖。
          </p>
          <div class="cellar-inspect-stage">
            <img src="assets/scenes/bg_cellar.jpg" alt="地下花廳冰棺" draggable="false" />
            ${STAGE5_CLUES.map((c) => {
              const done = foundClues.has(c.id);
              return `
                <button type="button" class="scene-pin inspect-btn ${done ? 'pin-done' : ''}" data-id="${c.id}" style="left:${c.xPct}%;top:${c.yPct}%;">
                  <span class="pin-dot"></span>
                  <span class="pin-label">${done ? `${c.spot}（${c.motif}）` : c.spot}</span>
                </button>
              `;
            }).join('')}
          </div>
          ${renderClueCards()}
          <div class="puzzle-footer">
            <div class="status-pill">已勘查花紋：<strong>${foundClues.size} / 3</strong></div>
            <button class="btn-primary" id="s5Start">${iconSvg('coffin', 'ico-sm')} 開始開棺（45 秒）</button>
          </div>
        `;
        bodyEl.querySelectorAll('.inspect-btn').forEach((btn) => {
          btn.onclick = () => {
            foundClues.add(btn.dataset.id);
            SoundEngine.clue();
            render();
          };
        });
        bodyEl.querySelector('#s5Start').onclick = () => {
          phase = 'dial';
          SoundEngine.creak();
          render();
          this.activeTimer = setInterval(() => {
            remain -= 1;
            timerEl.textContent = formatTimer(remain);
            if (remain <= 10) { timerEl.classList.add('timer-urgent'); SoundEngine.tick(); }
            if (remain <= 0) {
              this.clearTimer();
              SoundEngine.error();
              this.app.completeStage5(false);
              this.openStage5();
            }
          }, 1000);
        };
        return;
      }

      const labels = ['棺頭卡榫', '正中卡榫', '棺尾卡榫'];
      bodyEl.innerHTML = `
        <div class="dial-stage">
          ${labels.map((lb, idx) => `
            <div class="dial-box carved-wheel">
              <div class="dial-title">${lb}</div>
              <button type="button" class="dial-arrow" data-idx="${idx}" data-dir="-1">▲</button>
              <div class="dial-face">${STAGE5_MOTIFS[dialIdx[idx]]}</div>
              <button type="button" class="dial-arrow" data-idx="${idx}" data-dir="1">▼</button>
            </div>
          `).join('')}
        </div>
        <details class="clue-drawer" open>
          <summary>展開已記下的花廳勘查手札（${foundClues.size}/3）</summary>
          ${renderClueCards()}
        </details>
        <div class="puzzle-footer">
          <div class="status-pill">目前刻紋：<strong>${dialIdx.map((i) => STAGE5_MOTIFS[i]).join(' ・ ')}</strong></div>
          <button class="btn-danger" id="s5Push">推開棺蓋</button>
        </div>
      `;

      bodyEl.querySelectorAll('.dial-arrow').forEach((btn) => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.idx);
          const dir = Number(btn.dataset.dir);
          dialIdx[idx] = (dialIdx[idx] + dir + STAGE5_MOTIFS.length) % STAGE5_MOTIFS.length;
          SoundEngine.dial();
          render();
        };
      });

      bodyEl.querySelector('#s5Push').onclick = () => {
        this.clearTimer();
        const picked = dialIdx.map((i) => STAGE5_MOTIFS[i]);
        const ok = STAGE5_SOLUTION.every((m, idx) => picked[idx] === m);
        if (ok) {
          SoundEngine.creak();
          setTimeout(() => SoundEngine.revealChord(), 350);
          this.app.completeStage5(true);
          this.close();
        } else {
          SoundEngine.error();
          this.app.completeStage5(false);
          this.openStage5();
        }
      };
    };

    render();
  }

  // ==========================================================
  // 第六關｜迷霧散開（紅線卷宗板・共用 120 秒・無即時對錯・一次總判定）
  // ==========================================================
  openStage6() {
    let phase = 'brief';
    let remain = 120;
    let activeBoardIdx = 0;
    const placed = { board_soup: [], board_night: [], board_who: [] };

    const EXCLUDE_TAGS = new Set(['鑰匙', '圖鑑工具', '探索道具', '加試獎勵']);
    const ownedEvidence = Array.from(this.app.state.evidence)
      .map((id) => EVIDENCE_CATALOG[id])
      .filter((e) => e && !EXCLUDE_TAGS.has(e.tag));
    const ownedCoreCount = ownedEvidence.filter((e) => e.core).length;

    const shell = this.openModal(`
      <div class="puzzle-header">
        <div>
          <span class="puzzle-badge badge-crimson">第五關・喜堂對質｜三幅卷宗共用 120 秒・送出前無對錯提示</span>
          <h2>迷霧散開：當眾舉證</h2>
        </div>
        <div class="timer-pill" id="s6Timer">2:00</div>
        <button class="btn-icon" id="pzClose">✕</button>
      </div>
      <div class="puzzle-body" id="s6Body"></div>
    `, 'shell-board');
    const timerEl = shell.querySelector('#s6Timer');
    const bodyEl = shell.querySelector('#s6Body');

    shell.querySelector('#pzClose').onclick = () => {
      if (phase === 'trial') {
        if (!confirm('對質已開始！此時退席將由沈老爺與柳清菊反咬一口並觸發壞結局。確定離開嗎？')) return;
        this.clearTimer();
        this.close();
        this.app.triggerEnding(false, '你中途退縮，沈老爺與柳清菊立刻抓住破綻發難。');
        return;
      }
      this.close();
    };

    const renderBrief = () => {
      const incompleteBoards = STAGE6_BOARDS
        .filter((b) => !b.required.every((reqId) => this.app.state.evidence.has(reqId)))
        .map((b) => b.title);

      const warnMissing = incompleteBoards.length > 0
        ? `<div class="warn-box">目前尚有以下段落的關鍵證物未齊，無法完整舉證：<strong>${incompleteBoards.join('、')}</strong>（核心證物目前收錄 ${ownedCoreCount} / 12 件）。正式開始後<strong>不會自動補齊遺漏的證物</strong>；你現在可先退出補查洋樓，或補考先前失敗的關卡。</div>`
        : `<div class="ok-box">三段案情所需之 <strong>12 件核心證物</strong> 皆已齊備（共持 ${ownedEvidence.length} 件案件證物），可從容上堂對質。</div>`;

      bodyEl.innerHTML = `
        <div class="confront-cast">
          <div class="cast-mini"><img src="assets/portraits/char_father.jpg" onerror="this.src='assets/portraits/char_father.svg'" alt="沈老爺" class="mini-portrait" /><span>沈老爺</span></div>
          <div class="cast-mini"><img src="assets/portraits/char_qingju.jpg" alt="柳清菊" class="mini-portrait" /><span>柳清菊</span></div>
          <div class="cast-mini"><img src="assets/portraits/char_jingcheng.jpg" alt="沈景澄" class="mini-portrait" /><span>沈景澄</span></div>
        </div>
        <p class="story-quote">
          天光微露，沈老爺、柳清菊與沈景澄已在正廳喜堂落座，父親（舅舅）也親臨作證。<br>
          按下「開始對質」後，你須在 <strong>120 秒內</strong> 為三幅卷宗各接起 <strong>4 件證物</strong>，最後蓋下<strong>「當眾舉證」</strong>一次總判定。
        </p>
        ${warnMissing}
        <div class="s6-preview-list">
          ${STAGE6_BOARDS.map((b) => `<div class="s6-preview-item"><strong>${b.title}</strong>：${b.question}</div>`).join('')}
        </div>
        <div class="puzzle-footer">
          <div class="btn-row">
            <button class="btn-secondary" id="s6Bag">${iconSvg('bag', 'ico-sm')} 檢閱證物卷宗</button>
            <button class="btn-secondary" id="s6Back">暫退繼續搜查</button>
          </div>
          <button class="btn-danger" id="s6Start">${iconSvg('seal', 'ico-sm')} 開始對質（120 秒）</button>
        </div>
      `;

      bodyEl.querySelector('#s6Bag').onclick = () => this.app.openEvidenceModal();
      bodyEl.querySelector('#s6Back').onclick = () => this.close();
      bodyEl.querySelector('#s6Start').onclick = () => {
        phase = 'trial';
        SoundEngine.startAmbient('climax');
        SoundEngine.revealChord();
        renderTrial();
        this.activeTimer = setInterval(() => {
          remain -= 1;
          timerEl.textContent = formatTimer(remain);
          if (remain <= 20) { timerEl.classList.add('timer-urgent'); SoundEngine.tick(); }
          if (remain <= 0) {
            this.clearTimer();
            SoundEngine.error();
            this.close();
            this.app.triggerEnding(false, '對質倒數耗盡，沈老爺與柳清菊見你遲疑未決，立刻拍案翻臉。');
          }
        }, 1000);
      };
    };

    const renderTrial = () => {
      const board = STAGE6_BOARDS[activeBoardIdx];
      const curList = placed[board.id];
      const usedElsewhere = new Set();
      STAGE6_BOARDS.forEach((b) => {
        if (b.id !== board.id) placed[b.id].forEach((id) => usedElsewhere.add(id));
      });
      const totalPlaced = Object.values(placed).reduce((a, arr) => a + arr.length, 0);

      bodyEl.innerHTML = `
        <div class="s6-tabs">
          ${STAGE6_BOARDS.map((b, idx) => `
            <button type="button" class="s6-tab ${idx === activeBoardIdx ? 'active' : ''}" data-idx="${idx}">
              ${b.title} <span class="slot-badge">${placed[b.id].length}/4</span>
            </button>
          `).join('')}
        </div>

        <div class="s6-question-box red-thread-board">
          <div class="s6-q-title">${board.title}</div>
          <p>${board.question}</p>
          <div class="s6-slots">
            ${[0, 1, 2, 3].map((slotIdx) => {
              const evId = curList[slotIdx];
              const ev = evId ? EVIDENCE_CATALOG[evId] : null;
              return ev
                ? `<button type="button" class="s6-slot filled" data-remove="${evId}" title="點擊移出此格">
                    <span>${iconSvg(ev.icon, 'ico-sm')} ${ev.name}</span><small>點擊移出</small>
                  </button>`
                : `<div class="s6-slot empty">卷宗空位・${['壹', '貳', '參', '肆'][slotIdx]}</div>`;
            }).join('')}
          </div>
        </div>

        <div class="s6-tray-head">
          <span>現有案件證物（點選放入本幅卷宗；送出前不提示對錯，可隨時切換三幅調整）：</span>
        </div>
        <div class="s6-evidence-tray">
          ${ownedEvidence.length === 0 ? '<p class="hint-muted">目前未收集到任何案件證物。</p>' : ownedEvidence.map((ev) => {
            const inThis = curList.includes(ev.id);
            const inOther = usedElsewhere.has(ev.id);
            return `
              <button type="button" class="s6-ev-chip ${inThis ? 'in-this' : ''} ${inOther ? 'in-other' : ''}" data-ev="${ev.id}">
                <div class="s6-ev-top"><strong>${iconSvg(ev.icon, 'ico-sm')} ${ev.name}</strong>${inOther ? '<span class="used-tag">已放於他幅</span>' : ''}</div>
                <div class="s6-ev-sum">${ev.summary}</div>
              </button>
            `;
          }).join('')}
        </div>

        <div class="puzzle-footer">
          <div class="status-pill">三幅合計已接起：<strong>${totalPlaced} / 12</strong></div>
          <button class="btn-danger wax-seal-btn" id="s6Submit">${iconSvg('seal', 'ico-sm')} 當眾舉證</button>
        </div>
      `;

      bodyEl.querySelectorAll('.s6-tab').forEach((btn) => {
        btn.onclick = () => { activeBoardIdx = Number(btn.dataset.idx); SoundEngine.click(); renderTrial(); };
      });
      bodyEl.querySelectorAll('[data-remove]').forEach((btn) => {
        btn.onclick = () => {
          placed[board.id] = placed[board.id].filter((x) => x !== btn.dataset.remove);
          SoundEngine.click();
          renderTrial();
        };
      });
      bodyEl.querySelectorAll('[data-ev]').forEach((btn) => {
        btn.onclick = () => {
          const id = btn.dataset.ev;
          if (curList.includes(id)) {
            placed[board.id] = curList.filter((x) => x !== id);
            SoundEngine.click();
            renderTrial();
            return;
          }
          STAGE6_BOARDS.forEach((b) => { placed[b.id] = placed[b.id].filter((x) => x !== id); });
          if (placed[board.id].length >= 4) {
            this.app.showToast('這幅卷宗已放滿 4 件，請先點擊上方格子移出一件再放。');
            return;
          }
          placed[board.id].push(id);
          SoundEngine.clue();
          renderTrial();
        };
      });

      bodyEl.querySelector('#s6Submit').onclick = () => {
        this.clearTimer();
        const allOk = STAGE6_BOARDS.every((b) => {
          const arr = placed[b.id];
          if (arr.length !== 4) return false;
          const set = new Set(arr);
          return b.required.every((reqId) => set.has(reqId));
        });
        this.close();
        if (allOk) this.app.triggerEnding(true);
        else this.app.triggerEnding(false, '你的舉證有缺漏或張冠李戴之處，沈老爺與柳清菊一眼抓住破綻。');
      };
    };

    renderBrief();
  }
}
