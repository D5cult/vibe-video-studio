import { createExample, editScenes, feedback, getExportPlan, getFrame, makeSrt, maxScenes, readProject, timeline, visuals } from './story.mjs';
import { drawFrame, fps } from './canvas.mjs';
import { exportVideo, supportedFormats } from './export.mjs';

const $ = (id) => document.getElementById(id);
const storageKey = 'd5cult-vibe-video-studio-v1';
const ctx = $('film').getContext('2d', { alpha: false });
let project = createExample();
let checkpoint = null;
let selected = 0;
let playhead = 0;
let startedAt = null;
let frameRequest = null;
let showBefore = false;
let formats = [];
let exporting = false;

try {
  const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
  if (saved) {
    const savedProject = readProject(saved.project);
    const savedCheckpoint = saved.checkpoint ? readProject(saved.checkpoint) : null;
    project = savedProject;
    checkpoint = savedCheckpoint;
  }
} catch {
  $('status').textContent = '暂存读取失败，已打开默认示例。';
}

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ project, checkpoint }));
  } catch {
    $('status').textContent = '暂存不可用。请用「保存工程」下载自己的文件。';
  }
}

function timeLabel(seconds) {
  return [Math.floor(seconds / 60), Math.floor(seconds % 60)].map((value) => String(value).padStart(2, '0')).join(':');
}

function activeProject() {
  return showBefore && checkpoint ? checkpoint : project;
}

function refreshPreview() {
  const view = activeProject();
  const { total } = getFrame(view, playhead);
  playhead = Math.min(Math.max(0, playhead), total);
  drawFrame(ctx, view, playhead);
  $('scrubber').max = total * fps;
  $('scrubber').value = Math.round(playhead * fps);
  $('scrubber').setAttribute('aria-valuetext', timeLabel(playhead));
  $('clock').textContent = timeLabel(playhead) + ' / ' + timeLabel(total);
  $('play').textContent = startedAt === null ? '▶' : 'Ⅱ';
  $('play').setAttribute('aria-label', startedAt === null ? '播放' : '暂停');
  $('before').disabled = !checkpoint;
  $('before').setAttribute('aria-pressed', String(showBefore));
  $('current').setAttribute('aria-pressed', String(!showBefore));
}

function stop() {
  if (frameRequest !== null) cancelAnimationFrame(frameRequest);
  frameRequest = null;
  startedAt = null;
}

function tick(now) {
  if (startedAt === null) return;
  const { total } = getFrame(activeProject(), playhead);
  playhead = Math.min(total, (now - startedAt) / 1000);
  if (playhead >= total) stop();
  refreshPreview();
  if (startedAt !== null) frameRequest = requestAnimationFrame(tick);
}

const sceneButtons = [];
function createSceneButton(index) {
  const button = document.createElement('button');
  button.className = 'scene';
  button.type = 'button';
  const number = document.createElement('span');
  number.className = 'scene-index';
  number.textContent = String(index + 1).padStart(2, '0');
  const details = document.createElement('span');
  const meta = document.createElement('span');
  meta.className = 'scene-meta';
  const title = document.createElement('span');
  title.className = 'scene-title';
  details.append(meta, title);
  button.append(number, details);
  button.addEventListener('click', () => {
    selected = index;
    stop();
    playhead = timeline(activeProject())[selected].start;
    refreshEditor();
    refreshPreview();
  });
  $('scenes').append(button);
  return { button, meta, title };
}

for (const [value, label] of Object.entries(visuals)) $('visual').add(new Option(label, value));

function refreshStatus() {
  while (sceneButtons.length > project.scenes.length) sceneButtons.pop().button.remove();
  while (sceneButtons.length < project.scenes.length) sceneButtons.push(createSceneButton(sceneButtons.length));
  sceneButtons.forEach(({ button, meta, title }, index) => {
    const scene = project.scenes[index];
    button.setAttribute('aria-current', String(selected === index));
    meta.textContent = visuals[scene.visual] + ' · ' + scene.duration + ' 秒';
    title.textContent = scene.title.trim() || '未写标题';
  });
  $('total-time').textContent = timeline(project).at(-1).end + ' 秒';
  $('scene-count').textContent = project.scenes.length + ' 个镜头';
  $('add-scene').disabled = $('duplicate-scene').disabled = project.scenes.length >= maxScenes;
  $('remove-scene').disabled = project.scenes.length <= 1;
  $('move-earlier').disabled = selected === 0;
  $('move-later').disabled = selected === project.scenes.length - 1;
  const hints = feedback(project, selected);
  $('hints').textContent = hints.length ? hints.join(' ') : '可以预览这个镜头。';
  $('hints').classList.toggle('ready', !hints.length);
  $('checkpoint').textContent = checkpoint ? '更新对照版本' : '保存对照版本';
}

function refreshEditor() {
  const scene = project.scenes[selected];
  $('scene-heading').textContent = '镜头 ' + String(selected + 1).padStart(2, '0');
  $('project-title').value = project.title;
  $('scene-title').value = scene.title;
  $('caption').value = scene.caption;
  $('duration').value = scene.duration;
  $('cue').max = scene.duration - 0.5;
  $('cue').value = scene.cue;
  $('visual').value = scene.visual;
  $('card-labels').hidden = scene.visual !== 'compare';
  $('card-a').value = scene.cardA ?? '';
  $('card-b').value = scene.cardB ?? '';
  $('source').value = scene.source;
  $('source-link').hidden = !scene.source;
  $('source-link').href = scene.source || '#';
  $('note').value = project.note;
  refreshStatus();
}

function editScene(updates, showCue = false) {
  stop();
  showBefore = false;
  Object.assign(project.scenes[selected], updates);
  const clip = timeline(project)[selected];
  playhead = clip.start + (showCue ? clip.cue : Math.min(Math.max(clip.cue, playhead - clip.start), clip.duration - 1 / fps));
  persist();
  refreshStatus();
  refreshPreview();
}

for (const [id, key] of [['scene-title', 'title'], ['caption', 'caption'], ['card-a', 'cardA'], ['card-b', 'cardB']]) {
  $(id).addEventListener('input', () => editScene({ [key]: $(id).value }));
}
for (const [id, key] of [['project-title', 'title'], ['note', 'note']]) {
  $(id).addEventListener('input', () => {
    project[key] = $(id).value;
    persist();
  });
}
$('visual').addEventListener('change', () => {
  editScene({ visual: $('visual').value }, true);
  refreshEditor();
});
$('duration').addEventListener('change', () => {
  const duration = $('duration').valueAsNumber;
  if ($('duration').checkValidity() && Number.isFinite(duration)) {
    editScene({ duration, cue: Math.min(project.scenes[selected].cue, duration - 0.5) }, true);
  } else $('status').textContent = '本幕时长为 2 至 12 秒，可以每次加减半秒。';
  refreshEditor();
});
$('cue').addEventListener('change', () => {
  const cue = $('cue').valueAsNumber;
  if ($('cue').checkValidity() && Number.isFinite(cue)) editScene({ cue }, true);
  else $('status').textContent = '请在本幕结束前至少留半秒显示答案。';
  refreshEditor();
});
$('source').addEventListener('change', () => {
  try {
    const candidate = structuredClone(project);
    candidate.scenes[selected].source = $('source').value;
    editScene({ source: readProject(candidate).scenes[selected].source });
  } catch (error) {
    $('status').textContent = error.message;
  }
  refreshEditor();
});
$('scene-form').addEventListener('submit', (event) => event.preventDefault());
const structureButtons = {
  'add-scene': 'add',
  'duplicate-scene': 'duplicate',
  'remove-scene': 'remove',
  'move-earlier': 'earlier',
  'move-later': 'later',
};
for (const [id, action] of Object.entries(structureButtons)) {
  $(id).addEventListener('click', () => {
    const updated = editScenes(project.scenes, selected, action);
    if (updated.scenes === project.scenes) return;
    project.scenes = updated.scenes;
    selected = updated.selected;
    stop();
    showBefore = false;
    playhead = timeline(project)[selected].start;
    persist();
    refreshEditor();
    refreshPreview();
    if ($(id).disabled) sceneButtons[selected].button.focus();
  });
}
$('checkpoint').addEventListener('click', () => {
  checkpoint = readProject(project);
  persist();
  refreshStatus();
  refreshPreview();
  $('status').textContent = '已保存对照版本。现在可以改一处，再切换两版看区别。';
});
for (const [id, before] of [['before', true], ['current', false]]) {
  $(id).addEventListener('click', () => {
    stop();
    showBefore = before;
    refreshPreview();
  });
}
$('jump-cue').addEventListener('click', () => {
  stop();
  const clips = timeline(activeProject());
  const clip = clips[Math.min(selected, clips.length - 1)];
  playhead = clip.start + clip.cue;
  refreshPreview();
});
$('scrubber').addEventListener('input', () => {
  stop();
  playhead = $('scrubber').valueAsNumber / fps;
  refreshPreview();
});
$('play').addEventListener('click', () => {
  if (startedAt !== null) {
    stop();
    refreshPreview();
    return;
  }
  if (playhead >= getFrame(activeProject(), playhead).total) playhead = 0;
  startedAt = performance.now() - playhead * 1000;
  frameRequest = requestAnimationFrame(tick);
});

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

$('import').addEventListener('click', () => $('project-file').click());
$('project-file').addEventListener('change', async () => {
  const input = $('project-file');
  const file = input.files[0];
  if (!file) return;
  $('import').disabled = true;
  try {
    if (file.size > 64 * 1024) throw new Error('工程文件超过 64 KB。');
    const next = readProject(JSON.parse(await file.text()));
    project = next;
    checkpoint = null;
    selected = 0;
    playhead = 0;
    showBefore = false;
    stop();
    persist();
    refreshEditor();
    refreshPreview();
    $('status').textContent = '工程已打开。';
  } catch (error) {
    $('status').textContent = '打开失败。' + error.message;
  } finally {
    input.value = '';
    $('import').disabled = false;
  }
});
$('save').addEventListener('click', () => {
  download(new Blob([JSON.stringify(readProject(project), null, 2) + '\n'], { type: 'application/json' }), 'vibe-project.json');
  $('status').textContent = '工程已下载，可重新导入或在代码编辑器中修改。';
});
$('export-srt').addEventListener('click', () => {
  const subtitles = makeSrt(project);
  if (!subtitles) {
    $('status').textContent = '先给任意镜头写一句字幕。';
    return;
  }
  download(new Blob([subtitles], { type: 'application/x-subrip;charset=utf-8' }), 'vibe-subtitles.srt');
  $('status').textContent = 'SRT 字幕已下载。';
});
function setExportAvailability() {
  $('export').disabled = exporting || !formats.length;
  $('export-draft').disabled = exporting || !formats.length;
}

async function renderVideo(limit = Infinity) {
  if (exporting) return;
  const format = formats.find(({ extension }) => extension === $('format').value);
  if (!format) return;
  const snapshot = readProject(project);
  const { duration, incomplete } = getExportPlan(snapshot, limit);
  if (incomplete !== -1) {
    $('status').textContent = '请先补齐镜头 ' + (incomplete + 1) + ' 的文字。';
    return;
  }
  exporting = true;
  setExportAvailability();
  $('progress').value = 0;
  $('progress').hidden = false;
  $('status').textContent = '正在逐帧导出 ' + format.name + '…';
  try {
    const blob = await exportVideo(snapshot, format, duration, (progress) => {
      $('progress').value = Math.round(progress * 100);
    });
    const filename = Number.isFinite(limit) ? 'vibe-draft.' : 'vibe-video.';
    download(blob, filename + format.extension);
    $('status').textContent = '视频已下载，可以用本机播放器打开。';
  } catch (error) {
    $('status').textContent = '导出失败。可以试试另一种可用格式。';
    console.error(error);
  } finally {
    exporting = false;
    setExportAvailability();
    $('progress').hidden = true;
  }
}
$('export').addEventListener('click', () => renderVideo());
$('export-draft').addEventListener('click', () => renderVideo(10));

refreshEditor();
refreshPreview();
try {
  formats = await supportedFormats();
} catch {
  formats = [];
}
for (const format of formats) $('format').add(new Option(format.name, format.extension));
setExportAvailability();
if (!formats.length) {
  $('format').add(new Option('当前浏览器不可编码', ''));
  $('format').disabled = true;
  $('status').textContent = '当前浏览器没有视频编码支持。请用已启用 WebCodecs 的 Edge 或 Chrome。';
}
