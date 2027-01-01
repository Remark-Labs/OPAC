// Isometric census, drawn back to front. Each column sits on the same lattice.
export function illustration() {
  let svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 208" fill="none" stroke-linejoin="round"><style>@media(prefers-color-scheme:dark){svg{--top:#202d46;--left:#182239;--right:#101a30;--edge:#4f78bd;--grid:#364970}}</style>';
  const point = (i, j) => [221 + (i - j) * 17, 36 + (i + j) * 8.5];
  for (let i = -6; i < 17; i++)
    for (let j = -6; j < 17; j++) {
      const [x, y] = point(i, j);
      const d = Math.hypot((x - 220) / 210, (y - 108) / 94);
      if (d > 1) continue;
      svg += `<g transform="translate(${x} ${y})" opacity="${(1 - d ** 2).toFixed(2)}"><path d="M-17 8.5 0 0l17 8.5" stroke="var(--grid,#ccddff)"/><circle r="1.5" fill="#245cdb"/></g>`;
    }
  const columns = [
    [1, 4, 2],
    [2, 3, 1],
    [2, 5, 1],
    [0, 7, 1],
    [1, 8, 1],
    [3, 6, 2],
    [4, 5, 2],
    [5, 4, 3],
    [5, 3, 1],
    [6, 3, 2],
    [6, 5, 4],
    [6, 6, 2],
    [6, 7, 1],
    [7, 6, 2],
    [7, 5, 1],
    [7, 4, 2],
    [8, 3, 1],
    [8, 1, 2],
    [9, 2, 1],
    [8, 6, 1],
    [9, 4, 1],
    [4, 8, 1],
    [5, 9, 2],
    [10, 6, 1],
    [3, 10, 1],
    [9, 8, 1],
    [11, 2, 1],
    [3, 2, 2],
    [5, 0, 1],
  ];
  for (const [i, j, h] of columns.sort(([a, b], [c, d]) => a + b - c - d)) {
    const [x, y] = point(i, j);
    for (let n = 0; n < h; n++) {
      const solid =
        n === h - 1 &&
        ["1,4", "5,4", "6,5", "8,1", "5,9", "9,4", "8,6"].includes(i + "," + j);
      const [top, left, right, line] = solid
        ? ["#6396ff", "#3773f0", "#245cdb", "#245cdb"]
        : [
            "var(--top,#fff)",
            "var(--left,#eff5ff)",
            "var(--right,#dbe8ff)",
            "var(--edge,#729ef7)",
          ];
      svg += `<g stroke="${line}" stroke-width="1" transform="translate(${x} ${y - 17 * (n + 1)})"><path fill="${top}" d="M0-8.5 17 0 0 8.5 -17 0Z"/><path fill="${left}" d="M-17 0 0 8.5V25.5L-17 17Z"/><path fill="${right}" d="M17 0 0 8.5V25.5L17 17Z"/></g>`;
    }
  }
  return svg + "</svg>";
}

// A family of flowing blue paths frames the search without animation.
export function searchArt() {
  const paths = [];
  for (let i = 0; i < 54; i++) {
    const t = i / 53;
    const d = `M-30 ${Math.round(39 + t * 288)} C250 ${Math.round(39 + t * 108)} 340 ${Math.round(360 - t * 180)} 680 ${Math.round(332 - t * 62)} S1110 ${Math.round(40 + t * 385)} 1470 ${Math.round(94 + t * 135)}`;
    paths.push(
      `<path d="${d}" opacity="${(0.1 + 0.32 * Math.sin(t * Math.PI) ** 2).toFixed(2)}"/>`,
    );
  }
  for (let i = 0; i < 28; i++) {
    const t = i / 27;
    const d = `M-30 ${Math.round(240 - t * 112)} C370 ${Math.round(420 - t * 270)} 500 ${Math.round(185 + t * 168)} 875 ${Math.round(248 + t * 78)} S1270 ${Math.round(22 + t * 160)} 1470 ${Math.round(25 + t * 290)}`;
    paths.push(`<path d="${d}" stroke-dasharray="2 5" opacity=".32"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 400" preserveAspectRatio="none" fill="none" stroke="#447cf0" stroke-width="1">${paths.join("")}</svg>`;
}
