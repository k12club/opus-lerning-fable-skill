// palm-ui-rubric mechanical measurement - run inside the page via browser_evaluate.
// Returns JSON with the six pre-registered rubric dimensions.
// Expects window.__EXPECTED_STRINGS to be set (array of data strings that must be visible).
() => {
  const THAI = /[฀-๿]/;
  const results = {
    viewport: { w: window.innerWidth, h: window.innerHeight },
    r1_scrollWidth: document.documentElement.scrollWidth,
    r2_missingOrHidden: [],
    r3_minThaiFontPx: null,
    r3_offenders: [],
    r4_contrastFailures: [],
    r5_hueFamilies: [],
    r6_overflowingThaiEls: [],
  };

  const isVisible = (el) => {
    if (!el) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
    const r = el.getClientRects();
    return r.length > 0 && (r[0].width > 0 || r[0].height > 0);
  };

  // R2: every expected data string present and visible
  const bodyText = (el) => (el.innerText || '').replace(/\s+/g, ' ');
  const all = Array.from(document.body.querySelectorAll('*'));
  const expected = window.__EXPECTED_STRINGS || [];
  for (const s of expected) {
    const holders = all.filter((el) => el.childElementCount === 0 && bodyText(el).includes(s));
    const anyVisible = holders.some(isVisible) ||
      (document.body.innerText.replace(/\s+/g, ' ').includes(s) &&
        all.filter((el) => bodyText(el).includes(s)).some(isVisible));
    if (!anyVisible) results.r2_missingOrHidden.push(s.slice(0, 40));
  }

  // helpers for color math
  const parse = (c) => {
    const m = c.match(/rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+))?\)/);
    if (!m) return null;
    return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const contrast = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const effBg = (el) => {
    let n = el;
    while (n && n !== document.documentElement) {
      const bg = parse(getComputedStyle(n).backgroundColor);
      if (bg && bg.a > 0.5) return bg;
      n = n.parentElement;
    }
    const rootBg = parse(getComputedStyle(document.body).backgroundColor);
    return rootBg && rootBg.a > 0.5 ? rootBg : { r: 255, g: 255, b: 255, a: 1 };
  };
  const rgbToHsl = ({ r, g, b }) => {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0; const l = (max + min) / 2;
    const d = max - min;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    if (d !== 0) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60; if (h < 0) h += 360;
    }
    return { h, s, l };
  };

  const textEls = all.filter((el) => {
    if (el.childElementCount > 0) return false;
    const t = (el.innerText || '').trim();
    return t.length > 0 && isVisible(el);
  });

  // R3: Thai font sizes
  let minThai = Infinity;
  for (const el of textEls) {
    const t = el.innerText;
    if (!THAI.test(t)) continue;
    const px = parseFloat(getComputedStyle(el).fontSize);
    if (px < minThai) minThai = px;
    if (px < 14) results.r3_offenders.push({ text: t.slice(0, 30), px });
  }
  results.r3_minThaiFontPx = minThai === Infinity ? null : minThai;

  // R4: contrast
  for (const el of textEls) {
    const cs = getComputedStyle(el);
    const fg = parse(cs.color);
    if (!fg) continue;
    const bg = effBg(el);
    const ratio = contrast(fg, bg);
    const px = parseFloat(cs.fontSize);
    const bold = parseInt(cs.fontWeight, 10) >= 700;
    const large = px >= 24 || (px >= 18.66 && bold);
    const min = large ? 3 : 4.5;
    if (ratio < min) {
      results.r4_contrastFailures.push({ text: (el.innerText || '').slice(0, 25), ratio: Math.round(ratio * 100) / 100, px });
    }
  }

  // R5: non-neutral hue families across text/bg/border colors
  const hueCounts = {};
  for (const el of all.filter(isVisible)) {
    const cs = getComputedStyle(el);
    for (const prop of ['color', 'backgroundColor', 'borderTopColor']) {
      const c = parse(cs[prop]);
      if (!c || c.a < 0.5) continue;
      const { h, s, l } = rgbToHsl(c);
      if (s < 0.15 || l < 0.08 || l > 0.97) continue; // neutral
      const bucket = Math.round(h / 30) * 30 % 360;
      hueCounts[bucket] = (hueCounts[bucket] || 0) + 1;
    }
  }
  results.r5_hueFamilies = Object.keys(hueCounts).map(Number).sort((a, b) => a - b);

  // R6: Thai-bearing elements overflowing their own box
  for (const el of textEls) {
    if (!THAI.test(el.innerText)) continue;
    if (el.scrollWidth > el.clientWidth + 2) {
      const cs = getComputedStyle(el);
      if (cs.overflowX === 'visible' && cs.textOverflow !== 'ellipsis') {
        results.r6_overflowingThaiEls.push((el.innerText || '').slice(0, 30));
      }
    }
  }

  return results;
}
