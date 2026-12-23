// Client-side export helpers: generate a shareable Family Alert PNG card
// and a safe CSV export of local check history.

function wrapLines(ctx, text, maxWidth, maxLines) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) {
    let last = current;
    if (words.join(' ').length > lines.join(' ').length + current.length && !last.endsWith('…')) {
      last = last.replace(/[.,;:\s]+$/, '') + '…';
    }
    while (ctx.measureText(last).width > maxWidth && last.length > 4) {
      last = last.slice(0, -2) + '…';
    }
    lines.push(last);
  }
  return lines;
}

export function downloadWarningCard(result) {
  const width = 1200;
  const height = 675;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isScam = result.verdict === 'scam';
  const isSuspicious = result.verdict === 'suspicious';
  const accent = isScam ? '#c81e1e' : isSuspicious ? '#b45309' : '#15803d';
  const accentSoft = isScam ? '#fef2f2' : isSuspicious ? '#fffbeb' : '#f0fdf4';
  const label = isScam ? 'SCAM DETECTED' : isSuspicious ? 'SUSPICIOUS MESSAGE' : 'LOOKS SAFE';

  // Background
  ctx.fillStyle = '#f6f2fb';
  ctx.fillRect(0, 0, width, height);

  // Outer card frame
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ddd4ea';
  ctx.lineWidth = 2;
  ctx.fillRect(40, 40, width - 80, height - 80);
  ctx.strokeRect(40, 40, width - 80, height - 80);

  // Top semantic stripe
  ctx.fillStyle = accent;
  ctx.fillRect(40, 40, width - 80, 12);

  // Brand line
  ctx.fillStyle = '#5e3fb2';
  ctx.font = '700 26px Georgia, serif';
  ctx.fillText('Scam Shield', 88, 108);

  ctx.fillStyle = '#6f638d';
  ctx.font = '500 20px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Family Safety Warning Card', width - 88, 108);
  ctx.textAlign = 'left';

  // Divider
  ctx.strokeStyle = '#e7dff2';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(88, 134);
  ctx.lineTo(width - 88, 134);
  ctx.stroke();

  // Verdict block
  ctx.fillStyle = accentSoft;
  ctx.fillRect(88, 162, width - 176, 124);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(88, 162, width - 176, 124);

  ctx.fillStyle = accent;
  ctx.font = '700 44px Georgia, serif';
  ctx.fillText(label, 120, 222);

  ctx.fillStyle = '#334155';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  const subType = result.scam_type && result.scam_type !== 'None' && result.verdict !== 'likely_safe'
    ? result.scam_type
    : 'Automated message and link inspection';
  ctx.fillText(subType, 120, 260);

  // Risk score on the right
  ctx.textAlign = 'right';
  ctx.fillStyle = accent;
  ctx.font = '700 50px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`${result.risk_score}/100`, width - 120, 228);
  ctx.fillStyle = '#64748b';
  ctx.font = '500 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('Risk score', width - 120, 258);
  ctx.textAlign = 'left';

  // Summary
  ctx.fillStyle = '#0f172a';
  ctx.font = '500 24px system-ui, -apple-system, sans-serif';
  const summaryLines = wrapLines(ctx, result.summary, width - 176, 2);
  summaryLines.forEach((line, idx) => {
    ctx.fillText(line, 88, 336 + idx * 34);
  });

  // Top red flags
  const flags = (result.red_flags || []).slice(0, 3);
  ctx.fillStyle = '#475569';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(flags.length ? 'Key Warning Signs' : 'Safety Reminder', 88, 434);

  ctx.font = '400 21px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#1e293b';
  if (flags.length) {
    flags.forEach((f, idx) => {
      const lineText = `•  ${f.flag}${f.quote ? ` (“${String(f.quote).slice(0, 42)}”)` : ''}`;
      const [clipped] = wrapLines(ctx, lineText, width - 176, 1);
      ctx.fillText(clipped, 88, 472 + idx * 34);
    });
  } else {
    ctx.fillText('•  No common scam signs were found in this check.', 88, 472);
    ctx.fillText('•  Still avoid clicking unexpected links or sending money to strangers.', 88, 506);
  }

  // Footer reminder
  ctx.strokeStyle = '#e6ecec';
  ctx.beginPath();
  ctx.moveTo(88, 578);
  ctx.lineTo(width - 88, 578);
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '600 19px system-ui, -apple-system, sans-serif';
  ctx.fillText('Never share OTPs, PINs, or passwords with anyone.', 88, 610);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748b';
  ctx.font = '400 17px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Checked on ${new Date().toLocaleDateString()}`, width - 88, 610);

  const link = document.createElement('a');
  link.download = `scam-shield-${result.verdict}-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function csvSafe(value) {
  let s = String(value ?? '').replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function exportHistoryCsv(items) {
  const header = ['Timestamp', 'Verdict', 'Risk Score', 'Category', 'Message Excerpt'];
  const rows = items.map((h) => [
    csvSafe(new Date(h.at).toISOString()),
    csvSafe(h.verdict),
    csvSafe(h.score),
    csvSafe(h.type || ''),
    csvSafe(h.text || ''),
  ].join(','));
  const csv = [header.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `scam-shield-history-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
