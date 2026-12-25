// Pixel flowers, drawn the way crochet charts are: one letter is one stitch.
// P petal, D petal shade, C centre, L leaf, G stem, B background, . nothing.
const chart = (text) => text.trim().split('\n').map((row) => row.trim());

export const HEADS = {
  blossom: chart(`
    ..PP.PP..
    .PPPPPPP.
    PPPPPPPPP
    PPPCCCPPP
    .PPCCCPP.
    PPPCCCPPP
    PPPPPPPPP
    .DPPPPPD.
    ..DD.DD..`),
  daisy: chart(`
    ....PPP....
    .PP.PPP.PP.
    .PPPPPPPPP.
    ..PPCCCPP..
    PPPCCCCCPPP
    PPPCCCCCPPP
    PPPCCCCCPPP
    ..PPCCCPP..
    .DPPPPPPPD.
    .DD.PPP.DD.
    ....DDD....`),
  tulip: chart(`
    P...P...P
    PP.PPP.PP
    PPPPPPPPP
    PPPDPDPPP
    PPPDPDPPP
    DPPPPPPPD
    .DPPPPPD.
    ..DDDDD..`),
  bud: chart(`
    .P.P.
    PPPPP
    PPCPP
    .PPP.
    ..D..`),
};

// One square of the blanket: 15 by 15 stitches.
export const SQUARE = chart(`
  BBBBBBBBBBBBBBB
  BLLBBPPPPPBBLLB
  BLLLPPPPPPPLLLB
  BBLLPPPPPPPLLBB
  BBPPPPPDPPPPPBB
  BPPPPPPDPPPPPPB
  BPPPPPCCCPPPPPB
  BPPPDDCCCDDPPPB
  BPPPPPCCCPPPPPB
  BPPPPPPDPPPPPPB
  BBPPPPPDPPPPPBB
  BBLLPPPPPPPLLBB
  BLLLPPPPPPPLLLB
  BLLBBPPPPPBBLLB
  BBBBBBBBBBBBBBB`);

export const LEAF = '#58a673';
export const FLOWER_COLOURS = [
  { P: '#ff7fae', D: '#d94b85', C: '#ffe27a' },
  { P: '#ffffff', D: '#f2c4d8', C: '#ffc93c' },
  { P: '#c9a6f5', D: '#9a72d3', C: '#fff0a8' },
  { P: '#ffd35c', D: '#eda52b', C: '#e0653f' },
  { P: '#ff9e8a', D: '#e06a5c', C: '#fff0a8' },
];

// Turns a chart into one path per letter. Neighbouring stitches are merged
// into a single run, which keeps the drawing small.
export function toPaths(rows, x = 0, y = 0) {
  const paths = {};
  rows.forEach((row, r) => {
    for (const run of row.matchAll(/([A-Z])\1*/g)) {
      const width = run[0].length;
      paths[run[1]] = `${paths[run[1]] ?? ''}M${x + run.index} ${y + r}h${width}v1h-${width}z`;
    }
  });
  return paths;
}

const svgUrl = (width, height, body) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${body}</svg>`)}")`;

const drawn = (name, colours, x, y) =>
  Object.entries(toPaths(HEADS[name], x, y)).map(([letter, d]) => `<path fill="${colours[letter]}" d="${d}"/>`).join('');

// Chart paper: a line every four stitches, on a tile 96 stitches wide.
let grid = '';
for (let i = 0; i < 96; i += 4) grid += `M${i} 0v96M0 ${i}h96`;
const PAPER = `<path d="${grid}" stroke="#ff9dc0" stroke-opacity=".2" stroke-width=".2" shape-rendering="auto"/>`;

// The wallpaper: flowers scattered over chart paper. They sit behind text, so
// they stay very pale and far apart.
function wallpaper() {
  const pale = [
    { P: '#ffe3ed', D: '#ffd8e6', C: '#fff5d0' },
    { P: '#f3ebfd', D: '#ebe0fb', C: '#fff5d0' },
    { P: '#fff6d6', D: '#fff0c2', C: '#ffe8df' },
  ];
  const spots = [
    ['blossom', 0, 6, 6], ['tulip', 1, 52, 12], ['bud', 2, 80, 28], ['daisy', 2, 26, 36],
    ['bud', 0, 60, 46], ['blossom', 1, 80, 60], ['bud', 1, 8, 66], ['daisy', 0, 42, 70],
  ];
  return svgUrl(96, 96, PAPER + spots.map(([name, colour, x, y]) => drawn(name, pale[colour], x, y)).join(''));
}

const mask = (rows) => svgUrl(rows[0].length, rows.length, `<path d="${toPaths(rows).B}"/>`);

// Makes the drawings above available to the stylesheets.
export function setPixelStyles(root = document.documentElement) {
  root.style.setProperty('--wallpaper', wallpaper());
  root.style.setProperty('--chart-paper', svgUrl(96, 96, PAPER));
  // Edges, used as masks over a plain colour: a shell-stitch hem, and grass.
  root.style.setProperty('--hem', mask(chart(`
    ..BBBB..
    .BBBBBB.
    BBBBBBBB`)));
  root.style.setProperty('--grass', mask(chart(`
    ..B.......B.........
    ..B..B....B....B....
    .BB..B.B..BB...B..B.
    .BBB.BBB.BBB.B.BB.B.
    BBBBBBBBBBBBBBBBBBBB`)));
}
