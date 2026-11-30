import { getFrame } from './story.mjs';

export const width = 720;
export const height = 1280;
export const fps = 24;
const ink = '#191637';
const pale = '#f5f1e8';
const blue = '#292365';
const lilac = '#dcd7ff';
const yellow = '#ffc973';
const font = '"Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif';

function fillBox(ctx, x, y, w, h, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

function text(ctx, value, x, y, size, color, weight = 500) {
  ctx.font = weight + ' ' + size + 'px ' + font;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function wrap(ctx, value, maxWidth) {
  const lines = [];
  let line = '';
  for (const char of value.replace(/\s+/gu, ' ').trim()) {
    if (line && ctx.measureText(line + char).width > maxWidth) {
      lines.push(line.trim());
      line = '';
    }
    line += char;
  }
  lines.push(line.trim());
  return lines;
}

function wrappedText(ctx, value, x, y, maxWidth, size, lineHeight, color, weight, maxLines = 4) {
  const ratio = lineHeight / size;
  let lines;
  do {
    ctx.font = weight + ' ' + size + 'px ' + font;
    lines = wrap(ctx, value, maxWidth);
    if (lines.length <= maxLines) break;
    size -= 1;
  } while (size >= 12);
  ctx.fillStyle = color;
  lines.forEach((line, index) => ctx.fillText(line, x, y + index * size * ratio));
}

function polygon(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fill();
}

function disc(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function face(ctx, x, y, scale, animal, color, eye) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (animal === 'cat') {
    polygon(ctx, [[-74, -4], [-66, -96], [-14, -49], [17, -49], [65, -96], [77, -3]], color);
  } else {
    fillBox(ctx, -83, -61, 38, 93, 19, color);
    fillBox(ctx, 45, -61, 38, 93, 19, color);
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 3, 75, 58, 0, 0, Math.PI * 2);
  ctx.fill();
  disc(ctx, -25, -2, 5, eye);
  disc(ctx, 25, -2, 5, eye);
  polygon(ctx, [[-7, 15], [7, 15], [0, 23]], eye);
  ctx.restore();
}

function ticket(ctx, x, y, animal, light, label) {
  fillBox(ctx, x, y, 240, 280, 30, light ? '#f7f1e2' : '#454078');
  face(ctx, x + 120, y + 124, 1, animal, light ? '#ffffff' : '#221e4d', light ? '#28234d' : yellow);
  text(ctx, label, x + 28, y + 235, 29, light ? ink : '#ffffff', 700);
}

function drawVisual(ctx, clip, shown, motion, elapsed) {
  ctx.save();
  ctx.translate(0, 15 * (1 - motion));
  if (clip.visual === 'question') {
    for (let radius = 210; radius >= 114; radius -= 32) {
      ctx.strokeStyle = '#746ba7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(360, 655, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    disc(ctx, 360, 655, 130, lilac);
    face(ctx, 360, 662, 1.25, 'cat', ink, yellow);
    if (shown) {
      disc(ctx, 525, 492, 52, yellow);
      text(ctx, '?', 509, 511, 54, ink, 800);
    }
  } else if (clip.visual === 'cards') {
    ticket(ctx, 69, 485, 'cat', true, '白猫');
    ticket(ctx, 411, 485, 'dog', false, '深色狗');
    if (shown) {
      fillBox(ctx, 216, 793, 288, 60, 30, yellow);
      text(ctx, '观察线索  /  毛色', 253, 832, 26, ink, 700);
    }
  } else if (clip.visual === 'reveal') {
    fillBox(ctx, 132, 462, 456, 335, 32, shown ? yellow : lilac);
    face(ctx, 360, 600, 1.42, 'cat', blue, pale);
    text(ctx, shown ? '只看毛色，猜错了' : '黑猫该放哪边？', 188, 738, 37, ink, 750);
  } else if (clip.visual === 'takeaway') {
    const rows = [['01', '多见不同例子'], ['02', '拿新照片测试']];
    rows.forEach(([number, label], index) => {
      const y = 504 + index * 153;
      fillBox(ctx, 73, y, 574, 126, 25, index ? lilac : yellow);
      text(ctx, number, 108, y + 79, 40, blue, 750);
      text(ctx, label, 216, y + 79, 41, ink, 750);
    });
  } else if (clip.visual === 'frames') {
    const active = Math.floor(elapsed * 6) % 8;
    fillBox(ctx, 56, 470, 608, 330, 32, '#1e1a42');
    for (let index = 0; index < 8; index++) {
      const x = 76 + (index % 4) * 146;
      const y = 493 + Math.floor(index / 4) * 147;
      fillBox(ctx, x, y, 129, 125, 17, index === active ? yellow : '#4d4776');
      const offset = Math.sin(index / 7 * Math.PI) * 38;
      disc(ctx, x + 20 + 13 * index, y + 80 - offset, 10, index === active ? ink : lilac);
      text(ctx, String(index + 1).padStart(2, '0'), x + 13, y + 23, 16, index === active ? ink : pale, 700);
    }
  } else if (clip.visual === 'compare') {
    fillBox(ctx, 56, 510, 280, 245, 28, lilac);
    text(ctx, '01', 84, 571, 29, blue, 800);
    wrappedText(ctx, clip.cardA || '第一张卡', 84, 637, 224, 31, 43, ink, 750, 3);
    fillBox(ctx, 384, 510, 280, 245, 28, shown ? yellow : '#4d4776');
    text(ctx, '02', 412, 571, 29, shown ? blue : pale, 800);
    wrappedText(ctx, shown ? clip.cardB || '第二张卡' : '？', 412, 637, 224, 31, 43, shown ? ink : pale, 750, 3);
    if (shown) {
      disc(ctx, 360, 633, 24, blue);
      text(ctx, '→', 346, 644, 28, pale, 750);
    }
  } else {
    fillBox(ctx, 81, 492, 558, 300, 31, lilac);
    text(ctx, '画面', 130, 580, 36, blue, 700);
    wrappedText(ctx, clip.title, 130, 659, 452, 41, 55, ink, 750);
  }
  ctx.restore();
}

export function drawFrame(ctx, project, seconds) {
  const { clip, elapsed, shown, total } = getFrame(project, seconds);
  const light = clip.index % 2 === 1;
  const foreground = light ? ink : pale;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = light ? pale : blue;
  ctx.fillRect(0, 0, width, height);

  ctx.globalAlpha = light ? 0.15 : 0.22;
  for (let x = 72; x < width; x += 36) {
    for (let y = 420; y < 903; y += 36) disc(ctx, x, y, 1.8, light ? blue : lilac);
  }
  ctx.globalAlpha = 1;
  fillBox(ctx, 57, 68, 124, 48, 24, light ? lilac : yellow);
  text(ctx, 'VIBE', 88, 101, 25, ink, 750);
  const count = String(project.scenes.length).padStart(2, '0');
  text(ctx, String(clip.index + 1).padStart(2, '0') + ' / ' + count, 551, 101, 23, foreground, 700);
  wrappedText(ctx, clip.title, 56, 208, 610, 60, 67, foreground, 750);

  const enter = Math.min(elapsed / 0.4, 1);
  drawVisual(ctx, clip, shown, 1 - (1 - enter) ** 3, elapsed);

  if (shown && clip.caption) {
    fillBox(ctx, 56, 919, 608, 214, 26, light ? '#ffffff' : '#3d3678');
    wrappedText(ctx, clip.caption, 89, 978, 542, 31, 42, foreground, 600);
  } else if (!shown && clip.caption) {
    text(ctx, '· · ·', 58, 963, 28, foreground, 600);
  }
  ctx.globalAlpha = 0.75;
  ctx.font = '650 22px ' + font;
  ctx.fillStyle = foreground;
  ctx.fillText(project.title, 58, 1200, 604);
  ctx.globalAlpha = 1;
  fillBox(ctx, 58, 1232, 604, 6, 3, light ? '#dfd6cb' : '#5e5692');
  fillBox(ctx, 58, 1232, 604 * (clip.start + elapsed) / total, 6, 3, light ? blue : yellow);
}
