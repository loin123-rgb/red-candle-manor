// 《紅燭白燈洋房》回憶室候選模組 — 解鎖判定、防劇透保護與播放器邏輯引擎（RC-DEV99）
// 純邏輯模組：不依賴 DOM，可在瀏覽器與 Node.js 直接載入與測試。
// 絕不存取正式遊戲真實存檔鍵（red_candle_manor_case1_v2 / v1）。

import {
  CLUE_CATALOG,
  CHAPTERS,
  MEMORIES,
  ENDING_ENTRIES,
  SIM_PRESETS,
  REAL_GAME_SAVE_KEYS,
  SIM_STORAGE_KEY,
  MEMORY_PROGRESS_KEY,
} from './memory_data.js';

export function createSimState(presetId = 'opening') {
  const preset = SIM_PRESETS[presetId] || SIM_PRESETS.opening;
  return {
    presetId: preset.id,
    clues: new Set(preset.clues || []),
    coffinOpened: Boolean(preset.coffinOpened),
    endingsUnlocked: {
      bad: Boolean(preset.endingsUnlocked?.bad),
      good: Boolean(preset.endingsUnlocked?.good),
    },
    watchedMemoryIds: new Set(),
  };
}

/**
 * 將正式遊戲的 state 物件轉換為回憶室查詢狀態（僅讀取，不修改原 state）
 * 正式接入時可直接呼叫此轉接函式。
 */
export function adaptMainGameState(mainState, crossRunProgress = null) {
  const clues = new Set();
  const s = mainState || {};

  if (s.visitedRooms?.has?.('courtyard') || Array.isArray(s.visitedRooms) && s.visitedRooms.includes('courtyard')) {
    clues.add('entered_courtyard');
    clues.add('prologue_uncle_done');
  }
  const addAll = (collection) => {
    if (!collection) return;
    for (const id of collection) {
      if (CLUE_CATALOG[id]) clues.add(id);
    }
  };
  addAll(s.evidence);
  addAll(s.items);
  addAll(s.observations);
  addAll(s.flags);
  addAll(s.cellarClues);
  addAll(s.letters);
  addAll(crossRunProgress?.unlockedClues);

  const coffinOpened = Boolean(
    s.stages?.s5 === 'passed' ||
    clues.has('ev_jade_clasp') ||
    crossRunProgress?.coffinOpened
  );
  const bad = Boolean(s.endingReached === 'bad' || crossRunProgress?.endingsUnlocked?.bad);
  const good = Boolean(s.endingReached === 'good' || crossRunProgress?.endingsUnlocked?.good);

  return {
    presetId: 'live_game',
    clues,
    coffinOpened,
    endingsUnlocked: { bad, good },
    watchedMemoryIds: new Set(crossRunProgress?.watchedMemoryIds || []),
  };
}

export function serializeSimState(simState) {
  return JSON.stringify({
    presetId: simState.presetId || 'custom',
    clues: [...simState.clues],
    coffinOpened: Boolean(simState.coffinOpened),
    endingsUnlocked: {
      bad: Boolean(simState.endingsUnlocked?.bad),
      good: Boolean(simState.endingsUnlocked?.good),
    },
    watchedMemoryIds: [...(simState.watchedMemoryIds || [])],
  });
}

export function deserializeSimState(raw) {
  if (!raw || typeof raw !== 'string') return createSimState('opening');
  try {
    const parsed = JSON.parse(raw);
    return {
      presetId: parsed.presetId || 'custom',
      clues: new Set((parsed.clues || []).filter((id) => Boolean(CLUE_CATALOG[id]))),
      coffinOpened: Boolean(parsed.coffinOpened),
      endingsUnlocked: {
        bad: Boolean(parsed.endingsUnlocked?.bad),
        good: Boolean(parsed.endingsUnlocked?.good),
      },
      watchedMemoryIds: new Set(parsed.watchedMemoryIds || []),
    };
  } catch {
    return createSimState('opening');
  }
}

export function saveSimStateToStorage(simState, storage) {
  if (!storage || typeof storage.setItem !== 'function') return false;
  if (REAL_GAME_SAVE_KEYS.includes(SIM_STORAGE_KEY)) {
    throw new Error('Safety violation: simulator key collides with real game save key.');
  }
  storage.setItem(SIM_STORAGE_KEY, serializeSimState(simState));
  return true;
}

export function loadSimStateFromStorage(storage) {
  if (!storage || typeof storage.getItem !== 'function') return createSimState('opening');
  const raw = storage.getItem(SIM_STORAGE_KEY);
  return raw ? deserializeSimState(raw) : createSimState('opening');
}

export function createEmptyMemoryProgress() {
  return {
    unlockedClues: [],
    coffinOpened: false,
    endingsUnlocked: { bad: false, good: false },
    watchedMemoryIds: [],
  };
}

export function loadMemoryProgress(storage) {
  if (!storage || typeof storage.getItem !== 'function') return createEmptyMemoryProgress();
  try {
    const raw = storage.getItem(MEMORY_PROGRESS_KEY);
    if (!raw) return createEmptyMemoryProgress();
    const parsed = JSON.parse(raw);
    return {
      unlockedClues: Array.isArray(parsed.unlockedClues)
        ? parsed.unlockedClues.filter((id) => Boolean(CLUE_CATALOG[id]))
        : [],
      coffinOpened: Boolean(parsed.coffinOpened),
      endingsUnlocked: {
        bad: Boolean(parsed.endingsUnlocked?.bad),
        good: Boolean(parsed.endingsUnlocked?.good),
      },
      watchedMemoryIds: Array.isArray(parsed.watchedMemoryIds)
        ? parsed.watchedMemoryIds.filter((id) => typeof id === 'string')
        : [],
    };
  } catch {
    return createEmptyMemoryProgress();
  }
}

export function saveMemoryProgress(progress, storage) {
  if (!storage || typeof storage.setItem !== 'function') return false;
  if (REAL_GAME_SAVE_KEYS.includes(MEMORY_PROGRESS_KEY)) {
    throw new Error('Safety violation: memory progress key collides with real game save key.');
  }
  storage.setItem(MEMORY_PROGRESS_KEY, JSON.stringify({
    unlockedClues: [...new Set(progress?.unlockedClues || [])],
    coffinOpened: Boolean(progress?.coffinOpened),
    endingsUnlocked: {
      bad: Boolean(progress?.endingsUnlocked?.bad),
      good: Boolean(progress?.endingsUnlocked?.good),
    },
    watchedMemoryIds: [...new Set(progress?.watchedMemoryIds || [])],
  }));
  return true;
}

export function mergeMemoryProgress(existingProgress, mainState) {
  const base = existingProgress || createEmptyMemoryProgress();
  const adapted = adaptMainGameState(mainState, base);
  return {
    unlockedClues: [...adapted.clues],
    coffinOpened: adapted.coffinOpened,
    endingsUnlocked: {
      bad: adapted.endingsUnlocked.bad,
      good: adapted.endingsUnlocked.good,
    },
    watchedMemoryIds: [...adapted.watchedMemoryIds],
  };
}

export function hasClue(simState, clueId) {
  return Boolean(simState?.clues?.has?.(clueId));
}

export function isGoodEndingUnlocked(simState) {
  return Boolean(simState?.endingsUnlocked?.good);
}

export function isBadEndingUnlocked(simState) {
  return Boolean(simState?.endingsUnlocked?.bad);
}

/**
 * 判斷單段回憶是否已解鎖
 */
export function evaluateMemoryUnlock(memory, simState) {
  if (!memory) return { unlocked: false, missingRequirements: [] };
  const missingRequirements = [];

  if (memory.requiresGoodEnding && !isGoodEndingUnlocked(simState)) {
    missingRequirements.push('好結局〈燈下無人〉通關');
  }

  for (const clueId of memory.requiredClues || []) {
    if (!hasClue(simState, clueId)) {
      const info = CLUE_CATALOG[clueId];
      // 防劇透：未解鎖時僅提示線索名稱或章節方向，絕不外洩劇情內容
      missingRequirements.push(info ? info.label : clueId);
    }
  }

  return {
    unlocked: missingRequirements.length === 0,
    missingRequirements,
  };
}

/**
 * 依防劇透規則解析單一鏡頭（含 08 鏡 3 末句門檻、15 鏡 3 雙版本切換）
 */
export function resolveShotForState(shot, simState) {
  const goodDone = isGoodEndingUnlocked(simState);

  if (shot.spoilerCondition === 'goodEndingOnlyLine') {
    return {
      shotNo: shot.shotNo,
      durationMs: shot.durationMs,
      assetStatus: shot.assetStatus,
      image: shot.image,
      approvedKey: shot.approvedKey || null,
      archiveRef: shot.archiveRef || null,
      visualFx: shot.visualFx || null,
      kenBurns: shot.kenBurns || 'zoom-in',
      visualNote: shot.visualNote,
      speaker: goodDone ? shot.speakerAfterGood : shot.speakerBeforeGood,
      textStyle: goodDone ? shot.textStyleAfterGood : shot.textStyleBeforeGood,
      subtitle: goodDone ? shot.subtitleAfterGood : shot.subtitleBeforeGood,
      audioNote: goodDone ? shot.audioNoteAfterGood : shot.audioNoteBeforeGood,
      spoilerVariant: goodDone ? 'good_ending_revealed' : 'spoiler_protected_silent',
    };
  }

  if (shot.spoilerCondition === 'goodEndingSwapShot') {
    return {
      shotNo: shot.shotNo,
      durationMs: shot.durationMs,
      assetStatus: shot.assetStatus,
      image: shot.image,
      approvedKey: shot.approvedKey || null,
      archiveRef: shot.archiveRef || null,
      visualFx: shot.visualFx || null,
      kenBurns: shot.kenBurns || 'zoom-in',
      visualNote: goodDone ? shot.visualNoteAfterGood : shot.visualNoteBeforeGood,
      speaker: goodDone ? shot.speakerAfterGood : shot.speakerBeforeGood,
      textStyle: goodDone ? shot.textStyleAfterGood : shot.textStyleBeforeGood,
      subtitle: goodDone ? shot.subtitleAfterGood : shot.subtitleBeforeGood,
      audioNote: goodDone ? shot.audioNoteAfterGood : shot.audioNoteBeforeGood,
      spoilerVariant: goodDone ? 'good_ending_original' : 'pre_ending_safe_variant',
    };
  }

  return {
    shotNo: shot.shotNo,
    durationMs: shot.durationMs,
    assetStatus: shot.assetStatus,
    approvedKey: shot.approvedKey || null,
    continuationOf: shot.continuationOf || null,
    overlayText: shot.overlayText || null,
    subtitleLines: shot.subtitleLines || null,
    image: shot.image,
    archiveRef: shot.archiveRef || null,
    visualFx: shot.visualFx || null,
    kenBurns: shot.kenBurns || 'zoom-in',
    visualNote: shot.visualNote,
    speaker: shot.speaker,
    textStyle: shot.textStyle || 'normal',
    subtitle: shot.subtitle,
    audioNote: shot.audioNote || '',
    revealsWanqiuFace: Boolean(shot.revealsWanqiuFace),
    spoilerVariant: 'standard',
  };
}

/**
 * 取得單段回憶的安全檢視模型：
 * 若未解鎖，嚴格屏蔽 shots、台詞、畫面與視角，絕不洩漏劇情！
 */
export function getMemoryView(memoryId, simState) {
  const memory = MEMORIES.find((m) => m.id === memoryId);
  if (!memory) return null;

  const { unlocked, missingRequirements } = evaluateMemoryUnlock(memory, simState);
  const chapter = CHAPTERS.find((c) => c.id === memory.chapterId);

  if (!unlocked) {
    return {
      id: memory.id,
      number: memory.number,
      chapterId: memory.chapterId,
      chapterNumeral: chapter?.numeral || '',
      chapterTitle: chapter?.title || '',
      title: memory.title,
      unlocked: false,
      watched: false,
      isTutorialMemory: Boolean(memory.isTutorialMemory),
      requiresGoodEnding: Boolean(memory.requiresGoodEnding),
      missingRequirements,
      // 嚴格防劇透：未解鎖狀態下不回傳任何分鏡、台詞、圖片與視角劇透
      durationSec: null,
      perspective: null,
      bgmHint: null,
      coverImage: null,
      coverAssetStatus: 'locked',
      shots: null,
    };
  }

  const resolvedShots = memory.shots.map((shot) => resolveShotForState(shot, simState));
  const firstPlayableImg = resolvedShots.find((s) => Boolean(s.image));

  return {
    id: memory.id,
    number: memory.number,
    chapterId: memory.chapterId,
    chapterNumeral: chapter?.numeral || '',
    chapterTitle: chapter?.title || '',
    title: memory.title,
    unlocked: true,
    watched: Boolean(simState?.watchedMemoryIds?.has?.(memory.id)),
    isTutorialMemory: Boolean(memory.isTutorialMemory),
    requiresGoodEnding: Boolean(memory.requiresGoodEnding),
    missingRequirements: [],
    durationSec: memory.durationSec,
    perspective: memory.perspective,
    bgmHint: memory.bgmHint,
    coverImage: firstPlayableImg ? firstPlayableImg.image : null,
    coverAssetStatus: firstPlayableImg ? firstPlayableImg.assetStatus : resolvedShots[0]?.assetStatus || 'pending',
    shots: resolvedShots,
  };
}

export function getAllMemoryViews(simState) {
  return MEMORIES.map((m) => getMemoryView(m.id, simState));
}

export function getEndingViews(simState) {
  return ENDING_ENTRIES.map((entry) => {
    const unlocked = entry.requiredEnding === 'good'
      ? isGoodEndingUnlocked(simState)
      : isBadEndingUnlocked(simState);

    if (!unlocked) {
      return {
        id: entry.id,
        endingType: entry.endingType,
        code: entry.code,
        title: entry.title,
        unlocked: false,
        subtitle: null,
        coverImage: null,
        shots: null,
        requirementText: entry.requiredEnding === 'good'
          ? '達成好結局〈燈下無人〉後解鎖'
          : '達成壞結局〈紅燭不滅〉後解鎖',
      };
    }

    return {
      id: entry.id,
      endingType: entry.endingType,
      code: entry.code,
      title: entry.title,
      unlocked: true,
      subtitle: entry.subtitle,
      coverImage: entry.shots.find((s) => s.image)?.image || null,
      shots: entry.shots.map((s) => ({ ...s })),
      requirementText: '已解鎖',
    };
  });
}

export function getMemoirSummary(simState) {
  const views = getAllMemoryViews(simState);
  const unlockedCount = views.filter((v) => v.unlocked).length;
  const totalCount = views.length;
  const allUnlocked = unlockedCount === totalCount;
  const endingViews = getEndingViews(simState);
  const endingsCount = endingViews.filter((e) => e.unlocked).length;

  return {
    unlockedCount,
    totalCount,
    allUnlocked,
    canPlayCompleteMemoir: allUnlocked,
    endingsUnlockedCount: endingsCount,
    endingsTotalCount: endingViews.length,
    goodEndingUnlocked: isGoodEndingUnlocked(simState),
    badEndingUnlocked: isBadEndingUnlocked(simState),
  };
}

/**
 * 建立播放清單：
 * - 單段回憶模式：僅該回憶已解鎖時回傳鏡頭列；未解鎖回傳 null
 * - 結局回顧模式：僅該結局已解鎖時回傳鏡頭列；未解鎖回傳 null
 * - 完整回憶錄模式：僅 20/20 全解鎖時依時間順序串起 01–20 全部鏡頭＋片尾主題曲卡
 */
export function buildPlaybackQueue(mode, targetId, simState) {
  if (mode === 'memory') {
    const view = getMemoryView(targetId, simState);
    if (!view || !view.unlocked) return null;
    return {
      mode: 'memory',
      title: `${view.number}〈${view.title}〉`,
      chapterLabel: `${view.chapterNumeral}・${view.chapterTitle}`,
      perspective: view.perspective,
      bgmHint: view.bgmHint,
      memoryIds: [view.id],
      items: view.shots.map((shot, idx) => ({
        ...shot,
        memoryId: view.id,
        memoryNumber: view.number,
        memoryTitle: view.title,
        chapterLabel: `${view.chapterNumeral}・${view.chapterTitle}`,
        shotIndexInMemory: idx + 1,
        shotTotalInMemory: view.shots.length,
      })),
    };
  }

  if (mode === 'ending') {
    const ending = getEndingViews(simState).find((e) => e.id === targetId);
    if (!ending || !ending.unlocked) return null;
    return {
      mode: 'ending',
      title: `結局・〈${ending.title}〉`,
      chapterLabel: ending.code,
      perspective: '結局回顧',
      bgmHint: ending.endingType === 'good' ? '好結局〈燈下無人〉配樂' : '壞結局〈紅燭不滅〉配樂',
      memoryIds: [],
      items: ending.shots.map((shot, idx) => ({
        ...shot,
        memoryId: ending.id,
        memoryNumber: ending.endingType === 'good' ? '好結局' : '壞結局',
        memoryTitle: ending.title,
        chapterLabel: ending.code,
        shotIndexInMemory: idx + 1,
        shotTotalInMemory: ending.shots.length,
      })),
    };
  }

  if (mode === 'complete_memoir') {
    const summary = getMemoirSummary(simState);
    if (!summary.canPlayCompleteMemoir) return null;
    const views = getAllMemoryViews(simState);
    const items = [];
    for (const view of views) {
      view.shots.forEach((shot, idx) => {
        items.push({
          ...shot,
          memoryId: view.id,
          memoryNumber: view.number,
          memoryTitle: view.title,
          chapterLabel: `${view.chapterNumeral}・${view.chapterTitle}`,
          shotIndexInMemory: idx + 1,
          shotTotalInMemory: view.shots.length,
        });
      });
    }
    items.push({
      shotNo: items.length + 1,
      durationMs: 9000,
      assetStatus: 'epilogue_card',
      image: null,
      kenBurns: 'none',
      visualNote: '燭焰漸收，完整回憶錄終章落幕，接續主題曲〈誰能陪我坐一晚〉。',
      speaker: '完整回憶錄・終',
      textStyle: 'poetic',
      subtitle: '兩個人都想救對方，也都瞞著對方。最後活下來的那個，每晚點一對紅燭，陪死去的那個坐一晚。—— 主題曲〈誰能陪我坐一晚〉',
      audioNote: '片尾接主題曲〈誰能陪我坐一晚〉',
      memoryId: 'complete_memoir_end',
      memoryNumber: '終',
      memoryTitle: '誰能陪我坐一晚',
      chapterLabel: '完整回憶錄',
      shotIndexInMemory: 1,
      shotTotalInMemory: 1,
    });

    return {
      mode: 'complete_memoir',
      title: '完整回憶錄（01–20 依時序連播）',
      chapterLabel: '壹・海棠院 至 陸・之後',
      perspective: '全篇時序',
      bgmHint: '八音盒回憶主旋律 → 主題曲〈誰能陪我坐一晚〉',
      memoryIds: views.map((v) => v.id),
      items,
    };
  }

  return null;
}

/**
 * 逐鏡播放器狀態機（純邏輯，與 UI 解耦，便於自動化測試）
 */
export class MemoryPlayerController {
  constructor() {
    this.queue = null;
    this.index = 0;
    this.isOpen = false;
    this.isPlaying = false;
    this.isFinished = false;
  }

  open(queue) {
    if (!queue || !Array.isArray(queue.items) || queue.items.length === 0) {
      return false;
    }
    this.queue = queue;
    this.index = 0;
    this.isOpen = true;
    this.isPlaying = true;
    this.isFinished = false;
    return true;
  }

  getCurrentItem() {
    if (!this.isOpen || !this.queue) return null;
    return this.queue.items[this.index] || null;
  }

  getProgress() {
    if (!this.isOpen || !this.queue) {
      return { current: 0, total: 0, pct: 0 };
    }
    const total = this.queue.items.length;
    const current = this.index + 1;
    return {
      current,
      total,
      pct: Math.round((current / total) * 100),
    };
  }

  togglePlay() {
    if (!this.isOpen) return false;
    if (this.isFinished) {
      this.index = 0;
      this.isFinished = false;
      this.isPlaying = true;
      return this.isPlaying;
    }
    this.isPlaying = !this.isPlaying;
    return this.isPlaying;
  }

  pause() {
    if (!this.isOpen) return;
    this.isPlaying = false;
  }

  play() {
    if (!this.isOpen) return;
    if (this.isFinished) {
      this.index = 0;
      this.isFinished = false;
    }
    this.isPlaying = true;
  }

  next() {
    if (!this.isOpen || !this.queue) return { moved: false, finished: false };
    if (this.index < this.queue.items.length - 1) {
      this.index += 1;
      this.isFinished = false;
      return { moved: true, finished: false };
    }
    this.isPlaying = false;
    this.isFinished = true;
    return { moved: false, finished: true };
  }

  prev() {
    if (!this.isOpen || !this.queue) return { moved: false };
    if (this.index > 0) {
      this.index -= 1;
      this.isFinished = false;
      return { moved: true };
    }
    return { moved: false };
  }

  jumpTo(targetIndex) {
    if (!this.isOpen || !this.queue) return false;
    if (targetIndex < 0 || targetIndex >= this.queue.items.length) return false;
    this.index = targetIndex;
    this.isFinished = false;
    return true;
  }

  close() {
    this.queue = null;
    this.index = 0;
    this.isOpen = false;
    this.isPlaying = false;
    this.isFinished = false;
  }
}
