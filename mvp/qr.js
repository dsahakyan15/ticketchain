// Демонстрационная QR-матрица: настоящие поисковые узоры и тайминг, данные — детерминированный хэш
// (билет + номер 15-секундного окна). Сканер в симуляции сверяет payload, а не пиксели.
(() => {
  const SIZE = 29;
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
  }
  function matrix(payload) {
    const m = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
    const finder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
        const rr = r0 + r, cc = c0 + c;
        if (rr < 0 || cc < 0 || rr >= SIZE || cc >= SIZE) continue;
        const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
        m[rr][cc] = r >= 0 && r <= 6 && c >= 0 && c <= 6 && ring !== 2;
      }
    };
    finder(0, 0); finder(0, SIZE - 7); finder(SIZE - 7, 0);
    for (let i = 8; i < SIZE - 8; i++) { m[6][i] = i % 2 === 0; m[i][6] = i % 2 === 0; }
    // alignment pattern
    for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) m[SIZE - 9 + r][SIZE - 9 + c] = Math.max(Math.abs(r), Math.abs(c)) !== 1;
    const rnd = hash(payload);
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (m[r][c] === null) m[r][c] = rnd() < 0.5;
    return m;
  }
  function svg(payload, { fg = '#000', bg = '#fff', quiet = 3 } = {}) {
    const m = matrix(payload), n = SIZE + quiet * 2;
    let d = '';
    m.forEach((row, r) => row.forEach((on, c) => { if (on) d += `M${c + quiet} ${r + quiet}h1v1h-1z`; }));
    return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="QR կոդ"><rect width="${n}" height="${n}" fill="${bg}"/><path d="${d}" fill="${fg}"/></svg>`;
  }
  window.QR = { svg, SIZE };
})();
