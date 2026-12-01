const fontFamily = '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif';

export function createTrainingImage({ date, exercises, covered, muscleNames, views }) {
  const image = document.createElement('canvas');
  const ctx = image.getContext('2d');
  const width = 800;
  const margin = 44;
  const contentWidth = width - margin * 2;
  const grouped = new Map();
  for (const exercise of exercises) {
    const entry = grouped.get(exercise.id) ?? { exercise, count: 0 };
    entry.count++;
    grouped.set(exercise.id, entry);
  }

  function linesFor(text, size, maxWidth, weight = 400) {
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    const lines = [''];
    for (const char of text) {
      const index = lines.length - 1;
      const line = lines[index] + char;
      if (lines[index] && ctx.measureText(line).width > maxWidth) lines.push(char);
      else lines[index] = line;
    }
    return lines;
  }

  const regionLines = linesFor(muscleNames([...covered]), 25, contentWidth);
  const rows = [...grouped.values()].map(({ exercise, count }) => {
    const title = count > 1 ? `${exercise.name}  × ${count}` : exercise.name;
    return {
      title: linesFor(title, 28, contentWidth - 24, 700),
      detail: linesFor(muscleNames(exercise.primary), 22, contentWidth - 24),
    };
  });
  const stageTop = 222;
  const stageHeight = 422;
  const regionTop = stageTop + (views.length ? stageHeight + 28 : 0);
  const rowsTop = regionTop + 104 + regionLines.length * 36;
  const totalRowsHeight = rows.reduce((height, row) => height + 36 * row.title.length + 30 * row.detail.length + 22, 0);
  const footerTop = rowsTop + totalRowsHeight + 20;
  image.width = width;
  image.height = footerTop + (views.length ? 88 : 56);

  function text(value, x, y, size, color, weight = 400) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    ctx.fillText(value, x, y);
  }

  const white = '#f5f1f3';
  const muted = '#b9b9c6';
  const accent = '#ff6c64';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#17181e';
  ctx.fillRect(0, 0, width, image.height);
  ctx.fillStyle = accent;
  ctx.fillRect(margin, 44, 7, 25);
  text('今日练哪里', margin + 18, 43, 24, white, 700);
  const [year, month, day] = date.split('-');
  ctx.textAlign = 'right';
  text(`${year}年${Number(month)}月${Number(day)}日`, width - margin, 45, 23, muted);
  ctx.textAlign = 'left';
  text('训练记录', margin, 91, 62, white, 750);
  text(`${exercises.length} 条动作记录   ·   ${covered.size} 个肌群`, margin, 173, 26, accent, 700);

  if (views.length) {
    const gradient = ctx.createLinearGradient(0, stageTop, 0, stageTop + stageHeight);
    gradient.addColorStop(0, '#515462');
    gradient.addColorStop(1, '#30313b');
    ctx.fillStyle = gradient;
    ctx.fillRect(margin, stageTop, contentWidth, stageHeight);
    ctx.fillStyle = '#ffffff26';
    ctx.fillRect(width / 2, stageTop + 24, 1, stageHeight - 48);
    ctx.textAlign = 'center';
    views.forEach((view, i) => {
      const center = margin + contentWidth * (i * .5 + .25);
      ctx.drawImage(view, center - 169, stageTop + 10, 338, 366);
      text(i === 0 ? '正面' : '背面', center, stageTop + 382, 22, white);
    });
    ctx.textAlign = 'left';
  }

  text('练到的肌群', margin, regionTop, 30, white, 700);
  regionLines.forEach((line, i) => text(line, margin, regionTop + 45 + i * 36, 25, accent));
  text('训练动作', margin, rowsTop - 45, 30, white, 700);
  let y = rowsTop;
  for (const row of rows) {
    ctx.fillStyle = '#363741';
    ctx.fillRect(margin, y, contentWidth, 1);
    ctx.fillStyle = accent;
    ctx.fillRect(margin, y + 22, 7, 7);
    y += 10;
    for (const line of row.title) {
      text(line, margin + 24, y, 28, white, 700);
      y += 36;
    }
    for (const line of row.detail) {
      text(line, margin + 24, y, 22, muted);
      y += 30;
    }
    y += 12;
  }
  text('ershiyuanjiang-sys.github.io/jinri-lian-nali', margin, footerTop, 19, muted);
  if (views.length) text('模型 Écorché · CC BY-SA 4.0 · github.com/Charleeh/ecorche', margin, footerTop + 31, 18, muted);
  return new Promise(resolve => image.toBlob(resolve, 'image/png'));
}
