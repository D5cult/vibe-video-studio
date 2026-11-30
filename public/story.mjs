export const maxScenes = 12;

export function createExample() {
  return {
    version: 1,
    title: '动画是怎么动起来的？',
    note: '',
    scenes: [
      { title: '画面是怎么动起来的？', caption: '一张张静止画面接着播放，我们就看到了动作。', duration: 5, cue: 0.5, visual: 'frames', source: '' },
      { title: '把一秒拆成 24 帧', caption: '24 fps 表示一秒有 24 帧。每一帧记录一个瞬间。', duration: 5, cue: 1.5, visual: 'frames', source: '' },
      { title: '如果一秒有 60 帧呢？', caption: '同样是一秒，60 fps 能记录更多瞬间。显示效果也和播放设备有关。', duration: 7, cue: 3, visual: 'compare', cardA: '24 fps · 24 帧', cardB: '60 fps · 60 帧', source: '' },
      { title: '代码能决定每一帧画什么', caption: '给定时间，算出图形的位置，再把画面按顺序编码成视频。', duration: 5, cue: 0.5, visual: 'plain', source: '' },
    ],
  };
}

export const visuals = {
  plain: '文字卡',
  compare: '双卡揭晓',
  frames: '逐帧连拍',
  question: '插画 · 猫',
  cards: '插画 · 双卡',
  reveal: '插画 · 翻牌',
  takeaway: '插画 · 要点',
};

function cleanText(value, max) {
  if (typeof value !== 'string' || value.length > max) throw new Error('文字超出工程允许的范围。');
  return value.trim();
}

function halfSeconds(value) {
  return Number.isFinite(value) && Number.isInteger(value * 2);
}

export function readProject(value) {
  if (value?.version !== 1 || !Array.isArray(value.scenes) || value.scenes.length < 1 || value.scenes.length > maxScenes) {
    throw new Error('请选择包含 1 至 12 个镜头的工程 JSON。');
  }
  const scenes = value.scenes.map((scene) => {
    if (!scene || !halfSeconds(scene.duration) || scene.duration < 2 || scene.duration > 12
      || !halfSeconds(scene.cue) || scene.cue < 0 || scene.cue > scene.duration - 0.5
      || !Object.hasOwn(visuals, scene.visual)) {
      throw new Error('镜头时长、揭晓时间或画面类型无效。');
    }
    const source = cleanText(scene.source ?? '', 500);
    if (source) {
      let url;
      try {
        url = new URL(source);
      } catch {
        throw new Error('请提供完整的 HTTPS 资料链接。');
      }
      if (url.protocol !== 'https:' || url.username || url.password) {
        throw new Error('请提供不含登录信息的 HTTPS 资料链接。');
      }
    }
    const result = {
      title: cleanText(scene.title, 36),
      caption: cleanText(scene.caption ?? '', 110),
      duration: scene.duration,
      cue: scene.cue,
      visual: scene.visual,
      source,
    };
    if (scene.visual === 'compare' || scene.cardA !== undefined || scene.cardB !== undefined) {
      result.cardA = cleanText(scene.cardA ?? '', 20);
      result.cardB = cleanText(scene.cardB ?? '', 20);
    }
    return result;
  });
  return { version: 1, title: cleanText(value.title, 52), note: cleanText(value.note ?? '', 350), scenes };
}

export function editScenes(scenes, selected, action) {
  const next = [...scenes];
  if (selected < 0 || selected >= scenes.length) return { scenes, selected };
  switch (action) {
    case 'add':
    case 'duplicate': {
      if (next.length >= maxScenes) return { scenes, selected };
      const scene = action === 'duplicate' ? { ...next[selected] } : {
        title: '新镜头', caption: '', duration: 5, cue: 0.5, visual: 'plain', source: '',
      };
      next.splice(selected + 1, 0, scene);
      return { scenes: next, selected: selected + 1 };
    }
    case 'remove':
      if (next.length === 1) return { scenes, selected };
      next.splice(selected, 1);
      return { scenes: next, selected: Math.min(selected, next.length - 1) };
    case 'earlier':
    case 'later': {
      const target = selected + (action === 'earlier' ? -1 : 1);
      if (target < 0 || target >= next.length) return { scenes, selected };
      [next[selected], next[target]] = [next[target], next[selected]];
      return { scenes: next, selected: target };
    }
    default: return { scenes, selected };
  }
}

export function timeline(project) {
  let start = 0;
  return project.scenes.map((scene, index) => {
    const clip = { ...scene, index, start, end: start + scene.duration };
    start = clip.end;
    return clip;
  });
}

export function getFrame(project, seconds) {
  const clips = timeline(project);
  const last = clips.at(-1);
  const time = Math.min(Math.max(0, Number.isFinite(seconds) ? seconds : 0), last.end);
  const clip = clips.find(({ end }) => time < end) ?? last;
  const elapsed = time - clip.start;
  return { clip, elapsed, shown: elapsed >= clip.cue, total: last.end };
}

export function feedback(project, index) {
  const { title, caption, duration, cue, visual, cardA, cardB } = project.scenes[index];
  const hints = [];
  if (!title.trim()) hints.push('补上画面标题。');
  if (visual === 'compare' && (!cardA?.trim() || !cardB?.trim())) hints.push('给两张卡片各写一句话。');
  if (caption.trim().length > (duration - cue) * 7) hints.push('试试缩短字幕，或多留一点阅读时间。');
  return hints;
}

export function getExportPlan(project, limit = Infinity) {
  const clips = timeline(project);
  const duration = Math.min(clips.at(-1).end, limit);
  const incomplete = clips.findIndex(({ start, title, visual, cardA, cardB }) => (
    start < duration && (!title.trim() || (visual === 'compare' && (!cardA?.trim() || !cardB?.trim())))
  ));
  return { duration, incomplete };
}

function srtTime(seconds) {
  const milliseconds = Math.round(seconds * 1000);
  const parts = [Math.floor(milliseconds / 3_600_000), Math.floor(milliseconds / 60_000) % 60,
    Math.floor(milliseconds / 1000) % 60];
  return parts.map((part) => String(part).padStart(2, '0')).join(':') + ',' + String(milliseconds % 1000).padStart(3, '0');
}

export function makeSrt(project) {
  const subtitles = timeline(project).filter(({ caption }) => caption.trim());
  return subtitles.map((clip, index) => [
    String(index + 1),
    srtTime(clip.start + clip.cue) + ' --> ' + srtTime(clip.end),
    clip.caption.replace(/\s+/gu, ' ').trim(),
  ].join('\r\n')).join('\r\n\r\n') + (subtitles.length ? '\r\n' : '');
}
