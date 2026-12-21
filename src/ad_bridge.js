// CrazyGames SDK v3 safe integration + Local Rewarded Ad Simulator
// 100% Free-to-Play, ZERO pay-to-win / IAP.
// Supports GDD Section 5: 1 rewarded ad retry per failed challenge (retaining items & evidence).

export const AdBridge = (() => {
  let cgInited = false;
  let cgAvailable = false;
  let gameplayActive = false;

  async function init() {
    if (window.CrazyGames && window.CrazyGames.SDK && typeof window.CrazyGames.SDK.init === 'function') {
      try {
        await window.CrazyGames.SDK.init();
        cgInited = true;
        cgAvailable = true;
        if (gameplayActive) {
          try { window.CrazyGames.SDK.game.gameplayStart(); } catch {}
        }
      } catch {
        cgInited = false;
        cgAvailable = false;
      }
    }
  }

  function gameplayStart() {
    gameplayActive = true;
    if (!cgInited) return;
    try { window.CrazyGames.SDK.game.gameplayStart(); } catch {}
  }

  function gameplayStop() {
    gameplayActive = false;
    if (!cgInited) return;
    try { window.CrazyGames.SDK.game.gameplayStop(); } catch {}
  }

  function happytime() {
    if (!cgInited) return;
    try { window.CrazyGames.SDK.game.happytime(); } catch {}
  }

  function isOnCrazyGames() {
    try {
      return cgAvailable || /crazygames/i.test(window.location.hostname || '');
    } catch {
      return false;
    }
  }

  function isHostedOnCrazyGames() {
    try {
      const env = window.CrazyGames?.SDK?.environment;
      if (env === 'crazygames' || env === 'qa') return true;
      return /crazygames/i.test(window.location.hostname || '');
    } catch {
      return false;
    }
  }

  /**
   * Requests a voluntary rewarded ad for a single retry of a failed stage.
   * On CrazyGames (live/QA): invokes SDK.ad.requestAd('rewarded').
   * Locally / GitHub Pages: shows a clean 3-second Traditional Chinese simulated ad overlay.
   */
  function requestRewardedRetry({ stageTitle, onMute, onUnmute }) {
    return new Promise((resolve) => {
      if (cgInited && isHostedOnCrazyGames() && window.CrazyGames?.SDK?.ad?.requestAd) {
        try {
          window.CrazyGames.SDK.ad.requestAd('rewarded', {
            adStarted: () => { if (onMute) onMute(); },
            adFinished: () => {
              if (onUnmute) onUnmute();
              resolve({ granted: true, source: 'crazygames' });
            },
            adError: () => {
              if (onUnmute) onUnmute();
              resolve({ granted: false, source: 'crazygames-error' });
            },
          });
          return;
        } catch {
          // Fall through to local simulator
        }
      }

      // Local / standalone rewarded ad simulation modal
      if (onMute) onMute();
      const overlay = document.createElement('div');
      overlay.className = 'ad-sim-overlay';
      overlay.innerHTML = `
        <div class="ad-sim-card">
          <div class="ad-sim-badge">獎勵廣告預覽（本機測試模式）</div>
          <h3>正在申請「${stageTitle}」補考資格</h3>
          <p class="ad-sim-desc">
            正式版接上平台廣告後，完整觀看一支獎勵廣告即可重試本關。<br>
            <strong>保留你已取得的所有證物與道具</strong>，僅重置本關答題與計時。
          </p>
          <div class="ad-sim-progress-wrap">
            <div class="ad-sim-progress-bar" id="adSimBar"></div>
          </div>
          <div class="ad-sim-status" id="adSimStatus">獎勵倒數 3 秒…</div>
          <div class="ad-sim-actions">
            <button class="btn-secondary" id="adSimCancel">放棄觀看</button>
            <button class="btn-primary" id="adSimClaim" disabled>領取補考機會</button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);

      const bar = overlay.querySelector('#adSimBar');
      const status = overlay.querySelector('#adSimStatus');
      const claimBtn = overlay.querySelector('#adSimClaim');
      const cancelBtn = overlay.querySelector('#adSimCancel');

      let remain = 3;
      const tickMs = 100;
      let elapsed = 0;
      const total = 3000;

      const timer = setInterval(() => {
        elapsed += tickMs;
        const pct = Math.min(100, (elapsed / total) * 100);
        bar.style.width = `${pct}%`;
        const sec = Math.max(0, Math.ceil((total - elapsed) / 1000));
        if (sec !== remain) {
          remain = sec;
          status.textContent = remain > 0 ? `獎勵倒數 ${remain} 秒…` : '已獲得一次補考機會！';
        }
        if (elapsed >= total) {
          clearInterval(timer);
          status.textContent = '獎勵已完成！可領取本次補考資格。';
          claimBtn.disabled = false;
        }
      }, tickMs);

      function cleanup(granted) {
        clearInterval(timer);
        overlay.remove();
        if (onUnmute) onUnmute();
        resolve({ granted, source: 'local-sim' });
      }

      cancelBtn.addEventListener('click', () => cleanup(false));
      claimBtn.addEventListener('click', () => cleanup(true));
    });
  }

  return {
    init,
    gameplayStart,
    gameplayStop,
    happytime,
    isOnCrazyGames,
    requestRewardedRetry,
  };
})();
