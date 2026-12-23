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
  function render(target, text) {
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
      target.append(text.slice(start, match.index), link);
      start = match.index + match[0].length;
    }
    target.append(text.slice(start));
  }
  return {address, render};
})();
