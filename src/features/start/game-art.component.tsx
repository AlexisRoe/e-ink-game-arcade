import type { ReactNode } from "react";
import type { GameId } from "@/arcade/catalog.constants";
import { INK, PAPER } from "@/styles/theme.constants";

/** Small picture per game, 200 × 100. */
const ART: Readonly<Record<GameId, ReactNode>> = {
  beamline: (
    <>
      <circle cx="24" cy="72" r="14" fill={INK} />
      <path d="M38,69H96M38,75H96" />
      <path d="M100,50L122,88H78z" fill={PAPER} strokeWidth="4" />
      <path d="M116,72H158V34" />
      <path d="M146,84L170,60" strokeWidth="7" />
      <path d="M100,50V8" strokeDasharray="8 6" />
      <circle cx="158" cy="20" r="14" fill={PAPER} />
      <path d="M150,20h16" />
    </>
  ),
  tangram: (
    <>
      <path d="M60,92V52H100zM100,52V92H60z" fill={PAPER} />
      <path d="M100,64L128,92H100z" fill={INK} />
      <path d="M80,52L66,38L80,24L94,38z" fill={INK} />
      <path d="M66,38V10L80,24zM94,38V10L80,24z" fill={PAPER} />
      <path d="M128,92V64L142,50V78z" fill={PAPER} />
    </>
  ),
  tally: (
    <>
      <path d="M72,28h84v63h-84zM72,49h84M72,70h84M93,28v63M114,28v63M135,28v63" />
      <circle cx="82.5" cy="38.5" r="6" fill={INK} />
      <circle cx="124.5" cy="38.5" r="6" fill={INK} />
      <circle cx="103.5" cy="59.5" r="6" fill={INK} />
      <circle cx="145.5" cy="80.5" r="6" fill={INK} />
      <path d="M99,34l9,9m0,-9l-9,9M78,55l9,9m0,-9l-9,9M120,76l9,9m0,-9l-9,9" />
      <path
        d="M52,33v11M58,33v11M55,54v11M55,75v11M82,10v11M103,10v11M124,10v11M145,10v11"
        strokeWidth="4"
      />
    </>
  ),
  "dungeon-master": (
    <>
      <path
        d="M78,34C58,34 46,24 48,4C54,16 66,20 84,18Q100,10 116,18C134,20 146,16 152,4C154,24 142,34 122,34L126,54L116,74L100,94L84,74L74,54Z"
        fill={INK}
      />
      <path
        d="M80,40L96,50Q84,56 80,40ZM120,40L104,50Q116,56 120,40ZM82,62Q100,70 118,62Q113,80 100,80Q87,80 82,62Z"
        fill={PAPER}
        stroke="none"
      />
      <path d="M87,62l5,12l5,-10zM113,62l-5,12l-5,-10z" fill={INK} stroke="none" />
      <path d="M14,50h24l-6,12h-12zM162,50h24l-6,12h-12z" fill={INK} />
      <path d="M26,62v30M174,62v30" strokeWidth="6" />
      <path d="M26,10c2,10 12,14 12,24a12,10 0 0 1 -24,0c0,-6 4,-8 5,-13c3,2 4,4 5,6c3,-5 3,-11 2,-17zM174,10c2,10 12,14 12,24a12,10 0 0 1 -24,0c0,-6 4,-8 5,-13c3,2 4,4 5,6c3,-5 3,-11 2,-17z" />
    </>
  ),
  watershed: (
    <>
      <path d="M4,92L52,26L86,62L122,34L196,92Z" />
      <path d="M52,26C62,48 48,58 68,72S110,74 126,92" strokeWidth="9" />
      <path d="M152,60v-16l14,-12l14,12v16z" fill={PAPER} />
      <path d="M100,4c8,11 11,15 11,20a11,11 0 0 1 -22,0c0,-5 3,-9 11,-20z" fill={INK} />
    </>
  ),
  "secret-word": (
    <>
      <path d="M8,32h34v36h-34zM158,32h34v36h-34z" fill={INK} />
      <path d="M46,32h34v36h-34zM84,32h34v36h-34zM122,32h34v36h-34z" fill={PAPER} />
      <path d="M17,60V40h10a6,6 0 0 1 0,12h-10M168,40v20h14" stroke={PAPER} />
      <circle cx="63" cy="50" r="13" />
      <path d="M58,57V43l10,14V43M84,68L118,32M139,42v10M139,58v1" />
      <path d="M46,82h108M46,18h108" strokeDasharray="8 6" />
    </>
  ),
  lair: (
    <>
      <path
        d="M66,92c-14,-22 -8,-48 14,-56l-6,-16l18,10l14,-14l2,18c22,2 36,16 42,34l-30,4l22,10c-12,12 -30,8 -40,2c-4,-4 -10,-4 -12,2l6,6z"
        fill={INK}
      />
      <circle cx="116" cy="50" r="4" fill={PAPER} stroke="none" />
      <path d="M30,92V44M22,56h16M30,44l-5,-6l5,-26l5,26z" />
    </>
  ),
  "harvest-king": (
    <>
      <path d="M58,78V30l21,20l21,-34l21,34l21,-20v48z" fill={INK} />
      <path d="M58,88h84" strokeWidth="6" />
      <circle cx="100" cy="62" r="6" fill={PAPER} stroke="none" />
      <path d="M26,90V34M26,46c-10,-1 -12,-7 -12,-13c8,1 12,6 12,13c0,-7 4,-12 12,-13c0,6 -2,12 -12,13M26,66c-10,-1 -12,-7 -12,-13c8,1 12,6 12,13c0,-7 4,-12 12,-13c0,6 -2,12 -12,13" />
      <path d="M174,90V34M174,46c-10,-1 -12,-7 -12,-13c8,1 12,6 12,13c0,-7 4,-12 12,-13c0,6 -2,12 -12,13M174,66c-10,-1 -12,-7 -12,-13c8,1 12,6 12,13c0,-7 4,-12 12,-13c0,6 -2,12 -12,13" />
    </>
  ),
  whodunit: (
    <>
      <circle cx="88" cy="42" r="32" />
      <path d="M112,66L140,92" strokeWidth="9" />
      <path
        d="M88,20c-9,0 -14,8 -11,16c2,5 6,5 6,9h10c0,-4 4,-4 6,-9c3,-8 -2,-16 -11,-16zM80,50h16v6h-16z"
        fill={INK}
        stroke="none"
      />
      <circle cx="84" cy="33" r="3" fill={PAPER} stroke="none" />
      <circle cx="92" cy="33" r="3" fill={PAPER} stroke="none" />
    </>
  ),
  target: (
    <>
      <circle cx="146" cy="50" r="38" />
      <circle cx="146" cy="50" r="27" fill={INK} />
      <rect x="14" y="12" width="34" height="34" rx="5" />
      <rect x="58" y="54" width="34" height="34" rx="5" />
      <path d="M75,20v18M66,29h18M25,65l12,12m0,-12l-12,12" strokeWidth="4" />
      <g fill={INK} stroke="none" textAnchor="middle" fontSize="24" fontWeight="700">
        <text x="31" y="38">
          6
        </text>
        <text x="75" y="80">
          4
        </text>
        <text x="146" y="59" fill={PAPER} fontSize="26">
          24
        </text>
      </g>
    </>
  ),
  allotments: (
    <>
      <path d="M46,8h108v84h-108zM82,8v56M46,64h108M82,36h72" strokeWidth="4" />
      <g fill={INK} stroke="none" textAnchor="middle" fontSize="22" fontWeight="700">
        <text x="64" y="44">
          2
        </text>
        <text x="136" y="30">
          2
        </text>
        <text x="100" y="58">
          2
        </text>
        <text x="100" y="86">
          3
        </text>
      </g>
    </>
  ),
  turncoat: (
    <>
      <path d="M22,92h52M28,84h40l-6,-12h-28zM34,72l4,-32h20l4,32M32,40v-16h8v7h4v-7h8v7h4v-7h8v16z" />
      <path d="M88,52h24m-9,-9l9,9l-9,9" strokeWidth="6" />
      <path
        d="M126,92h52M132,84h40l-6,-12h-28zM140,72c-14,-20 0,-34 12,-46c12,12 26,26 12,46z"
        fill={INK}
      />
      <circle cx="152" cy="18" r="6" fill={INK} />
    </>
  ),
  sonar: (
    <>
      <path d="M56,6h88v88h-88zM71,21h58v58h-58zM86,36h28v28h-28z" />
      <path d="M4,50h30M166,50h30" strokeDasharray="6 6" />
      <circle cx="100" cy="50" r="6" fill={INK} />
    </>
  ),
  minesweeper: (
    <>
      <circle cx="100" cy="50" r="26" fill={INK} />
      <path d="M100,10v80M60,50h80M72,22l56,56M128,22l-56,56" strokeWidth="6" />
      <circle cx="91" cy="41" r="6" fill={PAPER} stroke="none" />
    </>
  ),
  reversi: (
    <>
      <path d="M40,20h120v60h-120zM80,20v60M120,20v60" />
      <circle cx="60" cy="50" r="15" fill={INK} />
      <circle cx="100" cy="50" r="15" />
      <circle cx="140" cy="50" r="15" fill={INK} />
    </>
  ),
  mill: (
    <>
      <path d="M58,8h84v84h-84zM78,28h44v44h-44zM100,8v20M100,72v20M58,50h20M122,50h20" />
      <circle cx="58" cy="8" r="7" fill={INK} />
      <circle cx="100" cy="8" r="7" fill={INK} />
      <circle cx="142" cy="8" r="7" fill={INK} />
      <circle cx="78" cy="72" r="7" fill={PAPER} />
      <circle cx="122" cy="50" r="7" fill={PAPER} />
    </>
  ),
  blackout: (
    <>
      <path d="M57,8h26v26h-26zM87,38h26v26h-26zM117,8h26v26h-26z" />
      <path
        d="M87,8h26v26h-26zM57,38h26v26h-26zM117,38h26v26h-26zM87,68h26v26h-26zM57,68h26v26h-26zM117,68h26v26h-26z"
        fill={INK}
      />
      {[
        [70, 21],
        [100, 51],
        [130, 21],
      ].map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r="6" />
      ))}
    </>
  ),
  bridges: (
    <>
      <path d="M50,24h100M50,32h100M46,28v46M154,28v46M46,76h108" />
      {[
        [46, 28, "3"],
        [154, 28, "3"],
        [46, 76, "2"],
        [154, 76, "2"],
      ].map(([x, y, need]) => (
        <g key={`${x},${y}`}>
          <circle cx={x} cy={y} r="17" fill={PAPER} />
          <text x={x} y={Number(y) + 8} textAnchor="middle" fontSize="22" fill={INK} stroke="none">
            {need}
          </text>
        </g>
      ))}
    </>
  ),
  memory: (
    <>
      <rect x="20" y="12" width="48" height="76" rx="6" />
      <rect x="76" y="12" width="48" height="76" rx="6" fill={INK} />
      <rect x="132" y="12" width="48" height="76" rx="6" />
      <path d="M44,34l5,11l12,1l-9,8l3,12l-11,-6l-11,6l3,-12l-9,-8l12,-1z" fill={INK} />
      <path d="M156,34l5,11l12,1l-9,8l3,12l-11,-6l-11,6l3,-12l-9,-8l12,-1z" fill={INK} />
    </>
  ),
  "tic-tac-toe": (
    <>
      <path d="M85,8v84M115,8v84M58,35h84M58,65h84" />
      <path d="M62,14l14,14m0,-14l-14,14M93,43l14,14m0,-14l-14,14" strokeWidth="6" />
      <circle cx="131" cy="21" r="8" strokeWidth="6" />
      <circle cx="69" cy="79" r="8" strokeWidth="6" />
    </>
  ),
};

/** Small picture of a game. */
export function GameArt({ id }: { id: GameId }) {
  return (
    <svg
      className="art"
      viewBox="0 0 200 100"
      aria-hidden="true"
      fill="none"
      stroke={INK}
      strokeWidth="3"
      strokeLinejoin="round"
    >
      {ART[id]}
    </svg>
  );
}
