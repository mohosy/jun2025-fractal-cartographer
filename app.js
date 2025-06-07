const canvas = document.getElementById("fractal");
const ctx = canvas.getContext("2d", { alpha: false });
const iterInput = document.getElementById("iter");
const paletteSelect = document.getElementById("palette");
const resetBtn = document.getElementById("reset");
const hud = document.getElementById("hud");

let centerX = -0.6;
let centerY = 0;
let zoom = 320;
let maxIter = Number(iterInput.value);
let renderToken = 0;

const palettes = {
  aurora: [
    [8, 5, 24],
    [20, 45, 115],
    [52, 133, 219],
    [94, 221, 215],
    [228, 249, 255],
  ],
  ember: [
    [8, 6, 12],
    [55, 9, 36],
    [146, 36, 48],
    [241, 112, 49],
    [255, 224, 155],
  ],
  ice: [
    [2, 9, 20],
    [17, 49, 84],
    [56, 120, 161],
    [149, 215, 233],
    [232, 250, 255],
  ],
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function colorFromPalette(t, name) {
  const stops = palettes[name];
  const scaled = t * (stops.length - 1);
  const i = Math.floor(scaled);
  const frac = scaled - i;
  const a = stops[i];
  const b = stops[Math.min(stops.length - 1, i + 1)];
  return [
    Math.round(lerp(a[0], b[0], frac)),
    Math.round(lerp(a[1], b[1], frac)),
    Math.round(lerp(a[2], b[2], frac)),
  ];
}

function draw(progressiveToken) {
  const image = ctx.createImageData(canvas.width, canvas.height);
  const data = image.data;

  let y = 0;
  function renderChunk() {
    if (progressiveToken !== renderToken) return;

    const limit = Math.min(y + 16, canvas.height);
    for (; y < limit; y += 1) {
      for (let x = 0; x < canvas.width; x += 1) {
        const cx = centerX + (x - canvas.width / 2) / zoom;
        const cy = centerY + (y - canvas.height / 2) / zoom;

        let zx = 0;
        let zy = 0;
        let i = 0;

        while (zx * zx + zy * zy <= 4 && i < maxIter) {
          const temp = zx * zx - zy * zy + cx;
          zy = 2 * zx * zy + cy;
          zx = temp;
          i += 1;
        }

        const idx = (y * canvas.width + x) * 4;
        if (i === maxIter) {
          data[idx] = 0;
          data[idx + 1] = 0;
          data[idx + 2] = 0;
        } else {
          const smooth = i + 1 - Math.log2(Math.log2(zx * zx + zy * zy));
          const t = Math.max(0, Math.min(1, smooth / maxIter));
          const [r, g, b] = colorFromPalette(t, paletteSelect.value);
          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
        }
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(image, 0, 0);
    hud.textContent = `Center: (${centerX.toFixed(6)}, ${centerY.toFixed(6)}) | Zoom: ${zoom.toFixed(1)}x`;

    if (y < canvas.height) {
      requestAnimationFrame(renderChunk);
    }
  }

  renderChunk();
}

function redraw() {
  renderToken += 1;
  draw(renderToken);
}

function pointerToComplex(evt) {
  const rect = canvas.getBoundingClientRect();
  const x = ((evt.clientX - rect.left) / rect.width) * canvas.width;
  const y = ((evt.clientY - rect.top) / rect.height) * canvas.height;
  return {
    cx: centerX + (x - canvas.width / 2) / zoom,
    cy: centerY + (y - canvas.height / 2) / zoom,
    px: x,
    py: y,
  };
}

canvas.addEventListener(
  "wheel",
  (evt) => {
    evt.preventDefault();
    const { cx, cy } = pointerToComplex(evt);
    const factor = evt.deltaY < 0 ? 1.16 : 1 / 1.16;
    zoom *= factor;
    centerX = cx - (evt.offsetX - canvas.clientWidth / 2) / (canvas.clientWidth / canvas.width) / zoom;
    centerY = cy - (evt.offsetY - canvas.clientHeight / 2) / (canvas.clientHeight / canvas.height) / zoom;
    redraw();
  },
  { passive: false }
);

let dragging = false;
let prev = null;
canvas.addEventListener("mousedown", (evt) => {
  dragging = true;
  prev = { x: evt.clientX, y: evt.clientY };
});
window.addEventListener("mouseup", () => {
  dragging = false;
});
window.addEventListener("mousemove", (evt) => {
  if (!dragging) return;
  const dx = evt.clientX - prev.x;
  const dy = evt.clientY - prev.y;
  prev = { x: evt.clientX, y: evt.clientY };
  centerX -= dx / zoom;
  centerY -= dy / zoom;
  redraw();
});

iterInput.addEventListener("input", () => {
  maxIter = Number(iterInput.value);
  redraw();
});

paletteSelect.addEventListener("change", redraw);
resetBtn.addEventListener("click", () => {
  centerX = -0.6;
  centerY = 0;
  zoom = 320;
  maxIter = 220;
  iterInput.value = String(maxIter);
  paletteSelect.value = "aurora";
  redraw();
});

redraw();
