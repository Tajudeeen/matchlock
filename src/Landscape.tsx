// Layered, scalable landscape. Fixed seeds keep the same treeline on every screen.
export function Landscape() {
  let n = 172;
  const rand = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const fir = (x: number, y: number, h: number, c: string, key: number) => {
    let d = "M0 -100";
    for (let side of [1, -1]) {
      d += " M0 -100";
      for (let j = 1; j <= 9; j++) {
        const w = side * (j * 1.8 + rand() * 3);
        d += " L" + w + " " + (-94 + 9 * j) + " l" + -w * 0.49 + " -3";
      }
      d += " L0 -9Z";
    }
    return (
      <g
        key={key}
        transform={"translate(" + x + " " + y + ") scale(" + h / 100 + ")"}
        fill={c}
      >
        <path d="M-1.7 1L0 -100L1.7 1Z" />
        <path d={d} />
      </g>
    );
  };
  return (
    <svg
      className="land"
      viewBox="0 0 800 500"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#bce1d6" />
          <stop offset=".62" stopColor="#fff1c8" />
        </linearGradient>
        <linearGradient id="fade">
          <stop stopColor="#f4f6e8" />
          <stop offset="1" stopColor="#f4f6e8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="water" x2="0" y2="1">
          <stop stopColor="#fff4b8" />
          <stop offset=".5" stopColor="#b4dfc5" />
          <stop offset="1" stopColor="#5eaf9e" />
        </linearGradient>
        <filter id="grain">
          <feTurbulence
            baseFrequency=".48"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <path fill="url(#sky)" d="M0 0H800V500H0Z" />
      <circle cx="493" cy="170" r="105" fill="#ffdb79" />
      <g fill="#fffbe2" opacity=".83">
        <path d="M117 138h297c-34-9-48-4-62-14s-30-12-49-9c-11-27-71-32-90 2-39-6-59 2-96 21M586 97h257q-18-21-74-18q-37-53-88-2q-37-5-95 20M380 174h149q-28-7-57-6q-35-15-92 6" />
      </g>
      <g stroke="#0e4c41" strokeWidth="2.3" fill="none" strokeLinecap="round">
        {[
          [390, 70, 1],
          [423, 91, 0.6],
          [350, 87, 0.64],
          [601, 138, 0.78],
          [626, 124, 0.54],
        ].map(([x, y, z]) => (
          <path
            key={x}
            transform={
              "translate(" + x + " " + y + ") scale(" + z + ") rotate(-12)"
            }
            d="M-10 -4Q-4 -4 0 2Q3 -4 10 -4"
          />
        ))}
      </g>
      <path
        fill="#aac6a3"
        d="M0 216L175 154L252 188L285 179L366 211L458 186L478 195L516 184L580 212L720 173L800 212V500H0"
      />
      <path
        fill="#7eaa8d"
        d="M222 272L368 234L439 230L578 190L613 190L683 150L716 163L800 125V500H0"
      />
      <path
        fill="#589887"
        d="M0 230Q169 148 324 220L471 279H0M452 262Q650 225 800 158V500H0Z"
      />
      <path fill="#b3cd80" d="M0 210Q117 183 300 252L496 271L800 235V500H0Z" />
      <path fill="#388470" d="M485 275C572 253 640 257 800 191V500H480Z" />
      {Array.from({ length: 110 }, (_, i) => {
        const x = 525 + rand() * 290;
        return fir(x, 282 - (x - 525) * 0.29, 10 + rand() * 37, "#388470", i);
      })}
      <path fill="#78ad6f" d="M0 299C307 242 473 314 800 224V500H0Z" />
      <path
        fill="url(#water)"
        d="M377 262C510 256 615 278 448 295C203 319 772 316 510 396Q401 429 645 500H183C200 407 664 363 423 342C209 323 340 295 441 288Q615 274 377 262Z"
      />
      <g stroke="#ffefb2" opacity=".85">
        {Array.from({ length: 20 }, (_, i) => (
          <path
            key={i}
            d={
              "M" +
              (423 + rand() * 73) +
              " " +
              (345 + rand() * 18) +
              "h" +
              rand() * 30
            }
          />
        ))}
      </g>
      <path fill="#488b54" d="M0 228Q274 233 352 360L0 450Z" />
      {Array.from({ length: 65 }, (_, i) => {
        const x = rand() * 340;
        return fir(x, 245 + x * 0.34, 15 + rand() * 75, "#488b54", i);
      })}
      <path
        fill="#286c51"
        d="M0 307Q352 313 396 389L246 500H0ZM509 402Q629 316 800 299V500Z"
      />
      {Array.from({ length: 84 }, (_, i) => {
        const x = 590 + rand() * 230;
        return fir(x, 378 - (x - 590) * 0.35, 37 + rand() * 113, "#286c51", i);
      })}
      <path
        fill="#154e40"
        d="M0 379Q257 338 347 500H0ZM436 500Q652 347 800 345V500Z"
      />
      {[
        [715, 438, 246],
        [662, 416, 146],
        [785, 408, 290],
        [626, 401, 105],
        [551, 448, 84],
        [244, 435, 123],
        [291, 460, 106],
        [198, 438, 170],
      ].map(([x, y, h], i) => fir(x, y, h, "#154e40", i))}
      <path fill="#073d35" d="M438 500Q683 383 800 410V500Z" />
      {[
        [760, 475, 254],
        [685, 478, 170],
        [592, 491, 126],
        [651, 470, 106],
        [518, 509, 82],
      ].map(([x, y, h], i) => fir(x, y, h, "#073d35", i))}
      <path fill="url(#fade)" d="M0 0H312V500H0Z" />
      <rect
        width="800"
        height="500"
        filter="url(#grain)"
        opacity=".19"
        style={{ mixBlendMode: "multiply" }}
      />
    </svg>
  );
}
