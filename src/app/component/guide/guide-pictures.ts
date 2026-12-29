/** A drawing of one screen, on a canvas of 120 by 88: each part is an SVG path of its own style. */
export interface PictureFrame {
  /** Lines of text, thick and faint. */
  readonly text?: string;
  /** The lines that matter in this step, in the accent colour. */
  readonly mark?: string;
  /** Outlines, in the ink colour. */
  readonly line?: string;
  /** Soft filled shapes. */
  readonly soft?: string;
  /** Filled shapes in the accent colour. */
  readonly solid?: string;
  /** Where the finger presses. */
  readonly press?: readonly [x: number, y: number];
}

/** Two screens of a section: what is pressed, then what appears. */
export type GuidePicture = readonly [before: PictureFrame, after: PictureFrame];

/**
 * A closed circle as a path.
 *
 * @param x its centre
 * @param y its centre
 * @param r its radius
 * @returns the path
 */
const circle = (x: number, y: number, r: number): string => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

/**
 * A box as a path.
 *
 * @param x its near corner
 * @param y its near corner
 * @param w its width
 * @param h its height
 * @returns the path
 */
const box = (x: number, y: number, w: number, h: number): string => `M${x} ${y}h${w}v${h}h${-w}z`;

/** A page of five lines without its third one, which is drawn in the accent colour. */
const PAGE_AROUND = 'M16 18H104M16 31H104M16 57H104M16 70H78';

/** An ayah pressed on a page. */
const AYAH: PictureFrame = { text: PAGE_AROUND, mark: 'M16 44H104', press: [60, 44] };

/** A place on the map, pressed. */
const PLACE: PictureFrame = { line: `M60 66C46 48 42 42 42 34a18 18 0 0 1 36 0C78 42 74 48 60 66Z`, solid: circle(60, 34, 6), press: [60, 34] };

/** A search box with a word in it. */
const SEARCH: PictureFrame = { line: `M22 32H98a12 12 0 0 1 0 24H22a12 12 0 0 1 0 -24Z ${circle(26, 43, 5)}M30 47L34 51`, mark: 'M46 44H78' };

/** The counting ring. */
const RING: PictureFrame = { line: circle(60, 44, 28), press: [60, 44] };

/** Two rows of five days. */
const DAYS = [0, 1].flatMap((row) => [0, 1, 2, 3, 4].map((day) => [16 + day * 19, 24 + row * 22] as const));

/**
 * The pictures of the user guide (F53), by the section's id: the sections where something is pressed on one screen and
 * the answer comes on another. They hold no word, so one drawing serves the 22 languages; they are mirrored in a
 * right-to-left page. The steps beside them say the same in words.
 */
export const GUIDE_PICTURES: Readonly<Record<string, GuidePicture>> = {
  f2: [
    { text: 'M16 20H104M16 52H104M16 68H104', mark: 'M16 36H104', press: [60, 36] },
    { line: 'M60 16C48 10 30 10 16 14V72C30 68 48 68 60 74C72 68 90 68 104 72V14C90 10 72 10 60 16Z M60 16V74', text: 'M25 28H50M25 40H50M25 52H50M70 28H95M70 40H95M70 52H95' },
  ],
  f16: [SEARCH, { text: 'M16 22H104M16 44H40M84 44H104M16 66H104', mark: 'M50 44H74' }],
  f5: [AYAH, { line: 'M28 12H92V76H28Z M38 12V76', mark: 'M48 26H82', text: 'M48 40H82M48 52H82M48 64H70' }],
  f25: [
    { solid: circle(32, 44, 9), soft: circle(60, 44, 9) + circle(88, 44, 9), line: circle(60, 44, 9) + circle(88, 44, 9), press: [32, 44] },
    { text: PAGE_AROUND, mark: 'M16 44H104' },
  ],
  f26: [AYAH, { text: 'M16 14H104M16 26H104M34 48H96M34 60H96M34 72H80', line: 'M8 38H112', solid: circle(20, 48, 4) + circle(20, 60, 4) + circle(20, 72, 4) }],
  f34: [
    { text: 'M16 24H104M16 44H38M82 44H104M16 64H104', mark: 'M48 44H72', press: [60, 44] },
    { mark: 'M16 22H42M16 44H42M16 66H42', text: 'M52 22H104M52 44H104M52 66H92' },
  ],
  f3: [
    { text: 'M16 20H104M16 52H104M16 68H104', mark: 'M16 36H104', press: [60, 36] },
    {
      line: 'M56 22V34M64 22V34',
      mark: 'M16 58V66M24 52V72M32 56V68M40 48V76M48 54V70',
      text: 'M56 50V74M64 56V68M72 52V72M80 58V66M88 50V74M96 55V69M104 58V66',
    },
  ],
  f8: [PLACE, { line: circle(60, 24, 14) + 'M60 15V24H68', text: 'M22 52H60M22 63H60M22 74H60', mark: 'M82 52H98M82 63H98M82 74H98' }],
  f10: [PLACE, { line: circle(60, 48, 28), solid: circle(60, 20, 3.5) + box(89, 12, 15, 15), mark: 'M60 48L77 33' }],
  f12: [RING, { line: circle(60, 44, 28), mark: 'M60 16A28 28 0 1 1 36 58' }],
  f23: [{ line: box(16, 34, 40, 20) + box(64, 34, 40, 20), text: 'M72 44H96', mark: 'M24 44H48', press: [36, 44] }, { line: box(16, 12, 88, 64), text: 'M28 28H92M28 40H92M28 52H70', solid: circle(34, 66, 5), mark: 'M48 66H76' }],
  f38: [{ text: 'M16 18H104M16 34H104M16 70H104', mark: 'M16 52H104', press: [60, 52] }, { line: box(16, 12, 88, 64), text: 'M28 28H92M28 40H92M28 52H70', solid: circle(34, 66, 5), mark: 'M48 66H76' }],
  f39: [{ line: box(16, 12, 26, 28) + box(47, 12, 26, 28) + box(78, 12, 26, 28) + box(16, 46, 26, 28) + box(78, 46, 26, 28), soft: box(47, 46, 26, 28), mark: 'M53 60H67', press: [60, 60] }, { line: box(16, 12, 88, 64), mark: 'M40 24H80', text: 'M28 38H92M28 50H92M28 62H70' }],
  f24: [RING, { line: circle(60, 44, 28), mark: 'M60 16A28 28 0 0 1 84 58' }],
  f30: [
    { text: 'M16 30H36M46 30H70M80 30H104M16 58H44M54 58H74M84 58H104' },
    { text: 'M16 30H36M80 30H104M54 58H74', soft: box(44, 24, 28, 12) + box(14, 52, 32, 12) + box(82, 52, 24, 12), press: [58, 30] },
  ],
  f31: [
    { line: 'M60 20C48 14 32 14 20 18V70C32 66 48 66 60 72C72 66 88 66 100 70V18C88 14 72 14 60 20Z M60 20V72' },
    { soft: DAYS.slice(3).map(([x, y]) => box(x, y, 13, 15)).join(''), solid: DAYS.slice(0, 3).map(([x, y]) => box(x, y, 13, 15)).join('') },
  ],
  f37: [
    { soft: DAYS.map(([x, y]) => box(x, y, 13, 15)).join(''), press: [60, 31] },
    { soft: DAYS.filter((_, i) => i !== 2).map(([x, y]) => box(x, y, 13, 15)).join(''), solid: box(54, 24, 13, 15) },
  ],
  f54: [
    { line: 'M24 16V72' + circle(24, 44, 6) + circle(24, 72, 6), solid: circle(24, 16, 6), text: 'M42 16H100M42 72H88', mark: 'M42 44H96', press: [70, 44] },
    { line: 'M22 12V38', text: 'M32 16H100M32 26H100M32 36H78M16 58H104M16 68H104M16 78H70', mark: 'M16 48H50' },
  ],
  f52: [SEARCH, { soft: box(38, 10, 44, 16), mark: 'M50 18H70', line: 'M60 26V36M36 44V36H84V44', text: 'M22 54H50M22 64H50M22 74H42M70 54H98M70 64H98M70 74H90' }],
  f47: [
    { line: 'M24 14H96V62H24Z M44 74H76M60 62V74', solid: box(50, 28, 20, 22), press: [60, 39] },
    { line: 'M42 8H78V80H42Z M56 72H64', solid: box(50, 28, 20, 22) },
  ],
};
