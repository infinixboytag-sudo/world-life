export default function CityIllustration({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 700 600" role="img" aria-label="Illustration de la ville de Douala">
      <defs>
        <linearGradient id="city-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#18263b" stopOpacity="0" />
          <stop offset="1" stopColor="#2a9d8f" stopOpacity=".16" />
        </linearGradient>
        <linearGradient id="city-water" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a9d8f" /><stop offset="1" stopColor="#1d6f78" />
        </linearGradient>
      </defs>
      <rect x="20" y="20" width="660" height="560" rx="44" fill="url(#city-sky)" />
      <circle cx="548" cy="102" r="54" fill="#f4d35e" opacity=".95" />
      <circle cx="548" cy="102" r="72" fill="none" stroke="#f4d35e" strokeOpacity=".18" strokeWidth="2" />
      <g fill="#f4f1e8" opacity=".18">
        <ellipse cx="160" cy="100" rx="64" ry="18" /><ellipse cx="202" cy="88" rx="48" ry="22" />
        <ellipse cx="420" cy="154" rx="52" ry="14" />
      </g>
      <path d="M60 420 L370 268 L650 402 L340 566Z" fill="#b8d8b0" />
      <path d="M60 420 L340 566 L340 590 L60 444Z" fill="#789c78" />
      <path d="M340 566 L650 402 L650 426 L340 590Z" fill="#5f846a" />
      <path d="M60 420 L370 268 L650 402 L340 566Z" fill="#d8e6cf" opacity=".35" />
      <path d="M170 350 L430 220 L520 266 L260 400Z" fill="#59636e" />
      <path d="M260 400 L520 266 L520 286 L260 420Z" fill="#3d4854" />
      <path d="M260 400 L520 266" stroke="#f4d35e" strokeWidth="4" strokeDasharray="18 16" />
      <path d="M420 280 L520 220 L650 282 L550 344Z" fill="#59636e" />
      <path d="M550 344 L650 282 L650 302 L550 364Z" fill="#3d4854" />
      <path d="M550 344 L650 282" stroke="#f4d35e" strokeWidth="4" strokeDasharray="18 16" />

      {/* Studio Nomad */}
      <g>
        <path d="M118 264 L236 204 L318 246 L200 308Z" fill="#f4d35e" />
        <path d="M118 264 L200 308 L200 402 L118 356Z" fill="#d99a2b" />
        <path d="M200 308 L318 246 L318 338 L200 402Z" fill="#f2c14e" />
        <path d="M200 308 L318 246 L334 254 L216 316Z" fill="#ffe28a" />
        <path d="M224 326 L270 302 L270 356 L224 380Z" fill="#18263b" />
        <path d="M137 292 L184 268 L184 302 L137 326Z" fill="#a5d8ff" />
        <text x="246" y="292" fill="#0b1220" fontSize="14" fontWeight="800" transform="rotate(-25 246 292)">STUDIO NOMAD</text>
      </g>

      {/* Maison & Mode */}
      <g>
        <path d="M424 246 L530 192 L604 230 L498 286Z" fill="#e76f51" />
        <path d="M424 246 L498 286 L498 366 L424 324Z" fill="#c85338" />
        <path d="M498 286 L604 230 L604 310 L498 366Z" fill="#e76f51" />
        <path d="M498 286 L604 230 L618 238 L512 294Z" fill="#ff9b7d" />
        <path d="M520 302 L562 278 L562 326 L520 350Z" fill="#18263b" />
        <path d="M440 270 L480 248 L480 278 L440 300Z" fill="#a5d8ff" />
        <text x="534" y="270" fill="#fff" fontSize="13" fontWeight="800" transform="rotate(-25 534 270)">MAISON & MODE</text>
      </g>

      {/* Market */}
      <g>
        <path d="M368 400 L474 346 L544 382 L438 438Z" fill="#80ed99" />
        <path d="M368 400 L438 438 L438 500 L368 460Z" fill="#3a9b68" />
        <path d="M438 438 L544 382 L544 444 L438 500Z" fill="#2a9d8f" />
        <path d="M456 452 L500 428 L500 472 L456 496Z" fill="#18263b" />
        <text x="466" y="414" fill="#0b1220" fontSize="13" fontWeight="800" transform="rotate(-25 466 414)">MARCHÉ</text>
      </g>

      {/* Palms */}
      <g stroke="#6b4f2a" strokeWidth="9" strokeLinecap="round">
        <path d="M102 386 L92 302" /><path d="M602 390 L614 306" /><path d="M334 456 L328 396" />
      </g>
      <g fill="#2a9d8f">
        <path d="M92 302 Q54 274 40 300 Q70 292 92 302Z" /><path d="M92 302 Q106 254 138 268 Q114 282 92 302Z" />
        <path d="M92 302 Q58 314 54 340 Q76 320 92 302Z" /><path d="M92 302 Q126 316 136 342 Q110 324 92 302Z" />
        <path d="M614 306 Q578 278 564 304 Q594 296 614 306Z" /><path d="M614 306 Q628 258 660 272 Q636 286 614 306Z" />
        <path d="M614 306 Q580 318 576 344 Q598 324 614 306Z" /><path d="M614 306 Q648 320 658 346 Q632 328 614 306Z" />
      </g>

      {/* Water and boat */}
      <path d="M60 474 Q220 430 360 486 T650 446 L650 530 Q480 574 340 590 L60 444Z" fill="url(#city-water)" opacity=".9" />
      <g fill="none" stroke="#a5d8ff" strokeWidth="3" opacity=".55">
        <path d="M108 492 Q160 476 212 490" /><path d="M410 526 Q462 510 514 524" /><path d="M510 466 Q552 454 594 466" />
      </g>
      <g transform="translate(410 468) rotate(-8)">
        <path d="M0 24 L88 0 L70 34 L18 48Z" fill="#f4f1e8" />
        <path d="M28 18 L42 -22 L62 10Z" fill="#f4d35e" />
        <path d="M42 -22 L42 16" stroke="#0b1220" strokeWidth="3" />
      </g>

      {/* Tiny player */}
      <g transform="translate(286 386)">
        <ellipse cx="0" cy="44" rx="24" ry="8" fill="#0b1220" opacity=".25" />
        <path d="M-10 16 L-14 44 M10 16 L14 44" stroke="#172554" strokeWidth="9" strokeLinecap="round" />
        <rect x="-18" y="-12" width="36" height="38" rx="12" fill="#6c63ff" />
        <circle cx="0" cy="-26" r="17" fill="#8c5a3c" />
        <path d="M-17 -30 Q-14 -48 2 -46 Q20 -44 17 -26 Q4 -36 -17 -30Z" fill="#202020" />
      </g>
      <g fill="#f4d35e">
        <path d="M580 174 l5 13 13 5-13 5-5 13-5-13-13-5 13-5Z" />
        <path d="M76 196 l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" />
      </g>
    </svg>
  );
}
