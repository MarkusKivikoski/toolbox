// Generates the Toolbox app icon: a 16-bit (SNES-style) isometric pixel-art
// metal toolbox. The sprite is painted on a 32×32 grid and upscaled with
// nearest-neighbour so every exported size stays crisp.
//
//   node scripts/generate-app-icon.mjs
//
// Outputs: app/favicon.ico, app/apple-icon.png, public/icons/*.png

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// ─── Sprite geometry ────────────────────────────────────────────────────────
const SPRITE_SIZE = 32;
// Box size in isometric units (1 unit = 2 columns × 1 row on screen) and px.
const BOX_LENGTH = 10;
const BOX_DEPTH = 4;
const BOX_HEIGHT = 11;
const LID_HEIGHT = 4; // rows 0–3 of each side are the lid, row 4 is the seam
// Screen position of the lid's left corner.
const ORIGIN_COLUMN = 1;
const ORIGIN_ROW = 7;
// Carry handle: runs along the long axis, centred across the depth.
// Set slightly forward of centre so the raised bar clears the lid's back edge.
const HANDLE_Y = 1.5;
const HANDLE_START_X = 3.5;
const HANDLE_END_X = 7.5;
const HANDLE_RISE = 3;
const HANDLE_GRIP_INSET = 2; // steel columns at each end before the grip
// Latches on the long front face, as [startX, endX) in iso units.
const LATCH_SPANS = [
  [1.5, 3],
  [7, 8.5],
];
const LATCH_TOP_Z = 2;
const LATCH_BOTTOM_Z = 7;
const SHADOW_OFFSET = { columns: 2, rows: 1 };
const SHADOW_ALPHA = 0.32;

// ─── Palette (15-bit-friendly, SNES-ish) ────────────────────────────────────
const PALETTE = {
  outline: "#2a0e12",
  redSpecular: "#ffa48c",
  redTopLight: "#ff8a70",
  redTop: "#ec5444",
  redTopShade: "#c43a2e",
  redFront: "#c42e24",
  redFrontLight: "#e0483a",
  redFrontShade: "#8e1e18",
  redSide: "#821a16",
  redSideLight: "#a0261e",
  redSideShade: "#5a1010",
  seam: "#3e1014",
  steelLight: "#f4f8f8",
  steel: "#b4c0c8",
  steelDark: "#6c7884",
  steelDeep: "#3c4450",
  rust: "#8c5a2c",
  gripLight: "#9494a8",
  grip: "#5a5a6c",
  gripDark: "#34343f",
};

const BACKDROP_BANDS = [
  "#3a58d0",
  "#3450c2",
  "#2e48b2",
  "#2840a2",
  "#223892",
  "#1c3082",
  "#182872",
  "#142062",
];

const hexToRgba = (hex, alpha = 1) => [
  Number.parseInt(hex.slice(1, 3), 16),
  Number.parseInt(hex.slice(3, 5), 16),
  Number.parseInt(hex.slice(5, 7), 16),
  Math.round(alpha * 255),
];

// ─── Pixel canvas ───────────────────────────────────────────────────────────
const createCanvas = (width, height) => ({
  width,
  height,
  pixels: new Uint8ClampedArray(width * height * 4),
});

const isInside = (canvas, column, row) =>
  column >= 0 && row >= 0 && column < canvas.width && row < canvas.height;

const getAlpha = (canvas, column, row) =>
  isInside(canvas, column, row)
    ? canvas.pixels[(row * canvas.width + column) * 4 + 3]
    : 0;

const setPixel = (canvas, column, row, hex, alpha = 1) => {
  if (!isInside(canvas, column, row)) return;
  canvas.pixels.set(hexToRgba(hex, alpha), (row * canvas.width + column) * 4);
};

// ─── Isometric face classification ──────────────────────────────────────────
// Each screen pixel centre is mapped back to the box face it lies on, plus its
// local coordinates on that face (x along length, y along depth, z downwards).
const classifyPixel = (column, row) => {
  const centerColumn = column - ORIGIN_COLUMN + 0.5;
  const centerRow = row - ORIGIN_ROW + 0.5;

  const topX = (centerColumn / 2 + centerRow) / 2;
  const topY = (centerColumn / 2 - centerRow) / 2;
  if (topX >= 0 && topX < BOX_LENGTH && topY >= 0 && topY < BOX_DEPTH) {
    return { face: "top", x: topX, y: topY };
  }

  const frontX = centerColumn / 2;
  const frontZ = centerRow - frontX;
  if (frontX >= 0 && frontX < BOX_LENGTH && frontZ >= 0 && frontZ < BOX_HEIGHT) {
    return { face: "front", x: frontX, z: frontZ };
  }

  const sideY = (centerColumn - 2 * BOX_LENGTH) / 2;
  const sideZ = centerRow - BOX_LENGTH + sideY;
  if (sideY >= 0 && sideY < BOX_DEPTH && sideZ >= 0 && sideZ < BOX_HEIGHT) {
    return { face: "side", y: sideY, z: sideZ };
  }

  return null;
};

const shadeTop = ({ x, y }) => {
  const isFrontEdge = y < 0.5 || x >= BOX_LENGTH - 0.5;
  if (isFrontEdge) return PALETTE.redTopLight;
  const isBackEdge = x < 0.5 || y >= BOX_DEPTH - 0.5;
  if (isBackEdge) return PALETTE.redTopShade;
  return PALETTE.redTop;
};

// Shared vertical banding for both sides: lid with a lit lip, the seam, the
// shadow the lip casts on the body, then the body fading darker to the base.
const shadeSideBands = (z, tones) => {
  const band = Math.floor(z);
  if (band === LID_HEIGHT - 1) return tones.light;
  if (band === LID_HEIGHT) return PALETTE.seam;
  if (band === LID_HEIGHT + 1) return tones.shade;
  if (band >= BOX_HEIGHT - 2) return tones.shade;
  return tones.base;
};

const FRONT_TONES = {
  light: PALETTE.redFrontLight,
  base: PALETTE.redFront,
  shade: PALETTE.redFrontShade,
};
const SIDE_TONES = {
  light: PALETTE.redSideLight,
  base: PALETTE.redSide,
  shade: PALETTE.redSideShade,
};

const shadeFront = ({ x, z }) => {
  // The vertical corner nearest the viewer catches the light.
  if (x >= BOX_LENGTH - 0.5 && Math.floor(z) !== LID_HEIGHT) {
    return PALETTE.redSpecular;
  }
  return shadeSideBands(z, FRONT_TONES);
};

const shadeSide = ({ z }) => shadeSideBands(z, SIDE_TONES);

const FACE_SHADERS = { top: shadeTop, front: shadeFront, side: shadeSide };

// ─── Painting passes ────────────────────────────────────────────────────────
const paintBox = (canvas) => {
  for (let row = 0; row < canvas.height; row += 1) {
    for (let column = 0; column < canvas.width; column += 1) {
      const surface = classifyPixel(column, row);
      if (!surface) continue;
      setPixel(canvas, column, row, FACE_SHADERS[surface.face](surface));
    }
  }
};

const paintLatches = (canvas) => {
  for (let row = 0; row < canvas.height; row += 1) {
    for (let column = 0; column < canvas.width; column += 1) {
      const surface = classifyPixel(column, row);
      if (surface?.face !== "front") continue;
      const band = Math.floor(surface.z);
      if (band < LATCH_TOP_Z || band >= LATCH_BOTTOM_Z) continue;

      for (const [startX, endX] of LATCH_SPANS) {
        const columnInLatch = Math.floor((surface.x - startX) * 2);
        const latchWidth = (endX - startX) * 2;
        if (columnInLatch === latchWidth) {
          // Drop shadow cast to the right of the latch.
          setPixel(canvas, column, row, PALETTE.redFrontShade);
          continue;
        }
        if (columnInLatch < 0 || columnInLatch >= latchWidth) continue;

        let tone = PALETTE.steel;
        if (columnInLatch === 0) tone = PALETTE.steelLight;
        if (columnInLatch === latchWidth - 1) tone = PALETTE.steelDark;
        if (band === LATCH_TOP_Z) tone = PALETTE.steelLight;
        if (band === LATCH_BOTTOM_Z - 1) tone = PALETTE.steelDeep;
        if (band === LID_HEIGHT && columnInLatch === 1) tone = PALETTE.steelDeep;
        setPixel(canvas, column, row, tone);
      }
    }
  }
};

const isoToScreen = (x, y) => ({
  column: ORIGIN_COLUMN + 2 * x + 2 * y,
  row: ORIGIN_ROW + x - y,
});

const paintHandle = (canvas) => {
  const start = isoToScreen(HANDLE_START_X, HANDLE_Y);
  const end = isoToScreen(HANDLE_END_X, HANDLE_Y);
  const startColumn = Math.floor(start.column);
  const endColumn = Math.floor(end.column) + 1;
  const baseRowAt = (column) =>
    Math.floor(start.row) + Math.floor((column - startColumn) / 2);

  // Shadow the handle throws onto the lid.
  for (let column = startColumn + 1; column <= endColumn + 1; column += 1) {
    setPixel(canvas, column, baseRowAt(column), PALETTE.redTopShade);
  }

  const handleLayer = createCanvas(canvas.width, canvas.height);
  for (const column of [startColumn, endColumn]) {
    for (let row = baseRowAt(column) - HANDLE_RISE + 1; row <= baseRowAt(column); row += 1) {
      setPixel(handleLayer, column, row, PALETTE.steelDark);
    }
  }
  for (let column = startColumn; column <= endColumn; column += 1) {
    const barTop = baseRowAt(column) - HANDLE_RISE - 1;
    const isGrip =
      column >= startColumn + HANDLE_GRIP_INSET && column <= endColumn - HANDLE_GRIP_INSET;
    const isGlint = column === startColumn + HANDLE_GRIP_INSET + 1;
    if (isGrip) {
      setPixel(handleLayer, column, barTop, isGlint ? PALETTE.gripLight : PALETTE.grip);
      setPixel(handleLayer, column, barTop + 1, PALETTE.gripDark);
    } else {
      setPixel(handleLayer, column, barTop, PALETTE.steelLight);
      setPixel(handleLayer, column, barTop + 1, PALETTE.steelDark);
    }
  }
  setPixel(handleLayer, startColumn, baseRowAt(startColumn) - HANDLE_RISE - 1, PALETTE.steelLight);

  // Outline the handle where it sits over the lid, then lay it on top.
  outlineLayer(handleLayer, canvas);
  compositeLayer(handleLayer, canvas);
};

const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const outlineLayer = (layer, target) => {
  for (let row = 0; row < layer.height; row += 1) {
    for (let column = 0; column < layer.width; column += 1) {
      if (getAlpha(layer, column, row) > 0) continue;
      const touchesLayer = NEIGHBOURS.some(
        ([columnStep, rowStep]) => getAlpha(layer, column + columnStep, row + rowStep) > 0,
      );
      if (touchesLayer) setPixel(target, column, row, PALETTE.outline);
    }
  }
};

const compositeLayer = (layer, target) => {
  for (let index = 0; index < layer.pixels.length; index += 4) {
    if (layer.pixels[index + 3] === 0) continue;
    target.pixels.set(layer.pixels.subarray(index, index + 4), index);
  }
};

// Worn paint: chips of bare metal on the lid rim and rust freckles low down.
// Positions are face-local: `step` = half-unit column along the face, `band` = z.
const WEAR_MARKS = [
  { face: "front", step: 2, band: 9, hex: PALETTE.rust },
  { face: "front", step: 13, band: 8, hex: PALETTE.redFrontShade },
  { face: "side", step: 5, band: 8, hex: PALETTE.rust },
];

const paintWear = (canvas) => {
  for (let row = 0; row < canvas.height; row += 1) {
    for (let column = 0; column < canvas.width; column += 1) {
      const surface = classifyPixel(column, row);
      if (!surface || surface.face === "top") continue;
      const step = Math.floor((surface.face === "front" ? surface.x : surface.y) * 2);
      const band = Math.floor(surface.z);
      const mark = WEAR_MARKS.find(
        (wear) => wear.face === surface.face && wear.step === step && wear.band === band,
      );
      if (mark) setPixel(canvas, column, row, mark.hex);
    }
  }
};

const paintOutline = (canvas) => {
  const snapshot = createCanvas(canvas.width, canvas.height);
  snapshot.pixels.set(canvas.pixels);
  outlineLayer(snapshot, canvas);
};

const paintGroundShadow = (canvas) => {
  for (let row = 0; row < canvas.height; row += 1) {
    for (let column = 0; column < canvas.width; column += 1) {
      if (getAlpha(canvas, column, row) > 0) continue;
      const footprint = classifyPixel(
        column - SHADOW_OFFSET.columns,
        row - SHADOW_OFFSET.rows - BOX_HEIGHT,
      );
      if (footprint?.face === "top") {
        setPixel(canvas, column, row, "#000000", SHADOW_ALPHA);
      }
    }
  }
};

// The ground shadow only reads well on the opaque backdrop variants; on a
// transparent icon it shows up as a grey smear against light launchers.
const paintSprite = ({ hasGroundShadow }) => {
  const canvas = createCanvas(SPRITE_SIZE, SPRITE_SIZE);
  paintBox(canvas);
  paintLatches(canvas);
  paintWear(canvas);
  paintHandle(canvas);
  paintOutline(canvas);
  if (hasGroundShadow) paintGroundShadow(canvas);
  return canvas;
};

// ─── Composition helpers ────────────────────────────────────────────────────
const blendOver = (target, targetIndex, source, sourceIndex) => {
  const sourceAlpha = source[sourceIndex + 3] / 255;
  if (sourceAlpha === 0) return;
  const targetAlpha = target[targetIndex + 3] / 255;
  const outAlpha = sourceAlpha + targetAlpha * (1 - sourceAlpha);
  for (let channel = 0; channel < 3; channel += 1) {
    target[targetIndex + channel] =
      (source[sourceIndex + channel] * sourceAlpha +
        target[targetIndex + channel] * targetAlpha * (1 - sourceAlpha)) /
      outAlpha;
  }
  target[targetIndex + 3] = outAlpha * 255;
};

const paintBackdrop = (canvas) => {
  // SNES menu-window style: a banded blue gradient.
  for (let row = 0; row < canvas.height; row += 1) {
    const band = Math.floor((row / canvas.height) * BACKDROP_BANDS.length);
    for (let column = 0; column < canvas.width; column += 1) {
      setPixel(canvas, column, row, BACKDROP_BANDS[band]);
    }
  }
};

const renderIcon = (sprite, { size, scale, hasBackdrop }) => {
  const canvas = createCanvas(size, size);
  if (hasBackdrop) paintBackdrop(canvas);
  const offset = Math.floor((size - sprite.width * scale) / 2);
  for (let row = 0; row < sprite.height * scale; row += 1) {
    for (let column = 0; column < sprite.width * scale; column += 1) {
      const sourceIndex =
        (Math.floor(row / scale) * sprite.width + Math.floor(column / scale)) * 4;
      const targetIndex = ((row + offset) * size + column + offset) * 4;
      blendOver(canvas.pixels, targetIndex, sprite.pixels, sourceIndex);
    }
  }
  return canvas;
};

// Box-filter downscale (premultiplied) for the tiny 16px favicon.
const downscaleByHalf = (canvas) => {
  const result = createCanvas(canvas.width / 2, canvas.height / 2);
  for (let row = 0; row < result.height; row += 1) {
    for (let column = 0; column < result.width; column += 1) {
      const sums = [0, 0, 0, 0];
      for (const [columnStep, rowStep] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const index = ((row * 2 + rowStep) * canvas.width + column * 2 + columnStep) * 4;
        const alpha = canvas.pixels[index + 3];
        for (let channel = 0; channel < 3; channel += 1) {
          sums[channel] += canvas.pixels[index + channel] * alpha;
        }
        sums[3] += alpha;
      }
      const targetIndex = (row * result.width + column) * 4;
      if (sums[3] === 0) continue;
      for (let channel = 0; channel < 3; channel += 1) {
        result.pixels[targetIndex + channel] = sums[channel] / sums[3];
      }
      result.pixels[targetIndex + 3] = sums[3] / 4;
    }
  }
  return result;
};

// ─── PNG / ICO encoding ─────────────────────────────────────────────────────
const CRC_TABLE = Array.from({ length: 256 }, (_, byte) => {
  let crc = byte;
  for (let bit = 0; bit < 8; bit += 1) {
    crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  return crc >>> 0;
});

const crc32 = (buffer) => {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

const pngChunk = (type, data) => {
  const typeAndData = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, checksum]);
};

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PNG_COLOR_TYPE_RGBA = 6;

const encodePng = (canvas) => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(canvas.width, 0);
  header.writeUInt32BE(canvas.height, 4);
  header[8] = 8; // bit depth
  header[9] = PNG_COLOR_TYPE_RGBA;
  const stride = canvas.width * 4;
  const raw = Buffer.alloc((stride + 1) * canvas.height);
  for (let row = 0; row < canvas.height; row += 1) {
    raw[row * (stride + 1)] = 0; // filter: none
    Buffer.from(canvas.pixels.buffer, row * stride, stride).copy(raw, row * (stride + 1) + 1);
  }
  return Buffer.concat([
    PNG_SIGNATURE,
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
};

const encodeIco = (canvases) => {
  const images = canvases.map(encodePng);
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let dataOffset = header.length + images.length * 16;
  const entries = canvases.map((canvas, index) => {
    const entry = Buffer.alloc(16);
    entry[0] = canvas.width;
    entry[1] = canvas.height;
    entry.writeUInt16LE(1, 4); // colour planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(images[index].length, 8);
    entry.writeUInt32LE(dataOffset, 12);
    dataOffset += images[index].length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images]);
};

// ─── Output ─────────────────────────────────────────────────────────────────
const writeOutput = (relativePath, buffer) => {
  const absolutePath = join(REPO_ROOT, relativePath);
  mkdirSync(dirname(absolutePath), { recursive: true });
  writeFileSync(absolutePath, buffer);
  console.log(`wrote ${relativePath} (${buffer.length} bytes)`);
};

const plainSprite = paintSprite({ hasGroundShadow: false });
const shadowedSprite = paintSprite({ hasGroundShadow: true });

const PNG_OUTPUTS = [
  { path: "public/icons/icon-192.png", size: 192, scale: 5, hasBackdrop: false },
  { path: "public/icons/icon-512.png", size: 512, scale: 15, hasBackdrop: false },
  // Maskable: sprite stays inside the 80% safe-zone circle.
  { path: "public/icons/icon-maskable-192.png", size: 192, scale: 4, hasBackdrop: true },
  { path: "public/icons/icon-maskable-512.png", size: 512, scale: 12, hasBackdrop: true },
  { path: "app/apple-icon.png", size: 180, scale: 4, hasBackdrop: true },
];

for (const output of PNG_OUTPUTS) {
  const sprite = output.hasBackdrop ? shadowedSprite : plainSprite;
  writeOutput(output.path, encodePng(renderIcon(sprite, output)));
}

writeOutput("app/favicon.ico", encodeIco([downscaleByHalf(plainSprite), plainSprite]));
