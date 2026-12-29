'use strict';
const clinicLinks = (() => {
  function address(value) {
    const raw = value.trim();
    if (!/^https?:\/\/[^\s]+$/i.test(raw)) return '';
    try {
      const url = new URL(raw);
      if (url.username || url.password) return '';
      return url.href.replace(/\(/g,'%28').replace(/\)/g,'%29');
    } catch { return ''; }
  }
  function appendPhoneText(target, text) {
    const phone = /(^|[^0-9])((?:(?:[（(]02[）)]|02)[ \t　-]*)?2686[ \t　-]*3898)(?!\d)/g;
    let start = 0;
    for (const match of text.matchAll(phone)) {
      const link = document.createElement('a');
      link.href = 'tel:0226863898';
      link.textContent = match[2];
      link.style.cssText = 'color:#12695f;text-decoration:underline;text-underline-offset:3px;white-space:nowrap';
      target.append(text.slice(start, match.index) + match[1], link);
      start = match.index + match[0].length;
    }
    target.append(text.slice(start));
  }
  function appendLocationText(target, text) {
    const addressPattern = /(?:新北市[ \t　]*)?樹林區[ \t　]*中山路[ \t　]*一段[ \t　]*118[ \t　]*號/g;
    let start = 0;
    for (const match of text.matchAll(addressPattern)) {
      appendPhoneText(target, text.slice(start, match.index));
      const link = document.createElement('a');
      link.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('新北市樹林區中山路一段118號');
      link.textContent = match[0];
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.style.cssText = 'color:#12695f;text-decoration:underline;text-underline-offset:3px';
      target.append(link);
      start = match.index + match[0].length;
    }
    appendPhoneText(target, text.slice(start));
  }
  function render(target, text) {
    text = text.replace(/^([ \t]*🌟[ \t]*)線上掛號[：:][ \t]*https:\/\/09081\.vision\.com\.tw\/register(?=[ \t]*$)/gm,
      '$1[立即線上掛號](https://09081.vision.com.tw/register)');
    target.replaceChildren();
    let start = 0;
    for (const match of text.matchAll(/\[([^\]\r\n]+)\]\((https?:\/\/[^\s()]+)\)/gi)) {
      const href = address(match[2]);
      if (!href) continue;
      const link = document.createElement('a');
      link.href = href;
      link.textContent = match[1];
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.style.cssText = 'color:#12695f;text-decoration:underline;text-underline-offset:3px;overflow-wrap:anywhere';
      appendLocationText(target, text.slice(start, match.index));
      target.append(link);
      start = match.index + match[0].length;
    }
    appendLocationText(target, text.slice(start));
  }
  const footer = [
    '🌟 [立即線上掛號](https://09081.vision.com.tw/register)',
    '💟 立康診所｜全人、全家、全方位照護',
    '💪 台大・長庚醫師團隊，用心守護全家人的健康',
    '📍 新北市樹林區中山路一段118號',
    '☎️ 諮詢專線：(02) 2686-3898'
  ].join('\n');
  function articleBody(value) {
    const lines = String(value || '').trimEnd().split(/\r?\n/);
    const legacy = /^(?:(?:🌟|📌)\s*(?:立即線上掛號|線上掛號[：:]\s*https:\/\/09081\.vision\.com\.tw\/register)|(?:🌺|💟|💚)\s*立康診所(?:給您|｜)全人、全家、全方位照護(?:\s*🌺)?|💪\s*(?:我們致力於守護全家人的健康|用心守護您與家人的健康|台大・長庚醫師團隊，用心守護全家人的健康)[！✨ ]*|✨ 立康診所 ✨|🏥 立康診所|📍\s*(?:地址：)?(?:新北市)?樹林區中山路一段\s*118\s*號|(?:☎️?|📞)\s*(?:諮詢專線|電話|諮詢電話)：\s*(?:\(02\)\s*|02-)?2686-3898)$/u;
    const trailing = [];
    while (lines.length && /^(?:#|※|$)/.test(lines.at(-1).trim())) trailing.unshift(lines.pop());
    while (lines.length) {
      const label = lines.at(-1).trim().replace(/\[([^\]]+)\]\(https?:\/\/[^\s()]+\)/g,'$1');
      if (label && !legacy.test(label)) break;
      lines.pop();
    }
    return [lines.join('\n').trimEnd(),footer,trailing.join('\n').trim()].filter(Boolean).join('\n\n');
  }
  return {address, render, articleBody};
})();
