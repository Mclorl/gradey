import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import {
  STAGE_LABELS,
  WORLD_H,
  WORLD_W,
  type Level,
  type LevelStatus,
  type Stage,
} from "../data/levels";
import { AmbientOver, AmbientUnder, type AmbientTheme } from "./Ambient";
import TaskCard from "./TaskCard";

const MIN_SCALE = 0.62;

/**
 * Index 0 is the original "Gradey journey" map; 1–3 are the Figma map art (Map 1–3).
 * All share the same layout, so levels, labels and ambient motion line up on every map.
 * Maps use 2048×8192 Lanczos-upscaled, lightly sharpened WebPs of the 1024×4096 Figma originals
 * (the largest Figma holds), so they stay crisp on high-density screens and load ~5× lighter.
 */
export const MAP_VARIANTS: { name: string; src?: string; theme: AmbientTheme }[] = [
  { name: "Gradey Journey", theme: "meadow" },
  { name: "Map 1 · Frost Kingdom", src: "/assets/db12b0d9b87614b5-hq.webp", theme: "frost" },
  { name: "Map 2 · Ember Realm", src: "/assets/5931d065a30ed555-hq.webp", theme: "ember" },
  { name: "Map 3 · Starfall Isle", src: "/assets/a8f7c18170e2140b-hq.webp", theme: "cosmic" },
];
export const mapVariant = (i: number) =>
  MAP_VARIANTS[((i % MAP_VARIANTS.length) + MAP_VARIANTS.length) % MAP_VARIANTS.length];

export interface FocusRequest {
  id: number | null;
  key: number;
  smooth: boolean;
}

interface Props {
  levels: Level[];
  title: string;
  mapIndex: number;
  ambient: boolean;
  confetti?: boolean;
  statusOf: (id: number) => LevelStatus;
  selectedId: number | null;
  focus: FocusRequest;
  claimFx: { id: number; key: number } | null;
  onSelectLevel: (id: number) => void;
  onSelectStage: (stage: Stage) => void;
  onCloseCard: () => void;
  onStart: (id: number) => void;
  onOpenLeaderboard: () => void;
}

export default function JourneyMap(props: Props) {
  const {
    levels,
    title,
    mapIndex,
    ambient,
    confetti = true,
    statusOf,
    selectedId,
    focus,
    claimFx,
    onSelectLevel,
    onSelectStage,
    onCloseCard,
    onStart,
    onOpenLeaderboard,
  } = props;
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef({ down: false, x: 0, y: 0, sl: 0, st: 0, moved: false, pid: 0 });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScale(Math.max(el.clientWidth / WORLD_W, MIN_SCALE));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Center the requested level in the viewport.
  const ready = scale > 0;
  useEffect(() => {
    const el = ref.current;
    if (!el || !ready || focus.id == null) return;
    const l = levels.find((x) => x.id === focus.id);
    if (!l) return;
    el.scrollTo({
      top: (l.y + l.size / 2) * scale - el.clientHeight / 2,
      left: (l.x + l.size / 2) * scale - el.clientWidth / 2,
      behavior: focus.smooth ? "smooth" : "auto",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus.key, ready]);

  // Mouse drag-to-pan (touch uses native scrolling).
  const onPointerDown = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse" || e.button !== 0) return;
    drag.current = {
      down: true,
      x: e.clientX,
      y: e.clientY,
      sl: el.scrollLeft,
      st: el.scrollTop,
      moved: false,
      pid: e.pointerId,
    };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = ref.current;
    if (!d.down || !el) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) > 6) {
      d.moved = true;
      el.setPointerCapture(d.pid);
      setDragging(true);
    }
    if (d.moved) {
      el.scrollLeft = d.sl - dx;
      el.scrollTop = d.st - dy;
    }
  };
  const endDrag = () => {
    const d = drag.current;
    d.down = false;
    if (d.moved) {
      setDragging(false);
      setTimeout(() => (d.moved = false), 0);
    }
  };

  const selected = levels.find((l) => l.id === selectedId) ?? null;
  const variant = mapVariant(mapIndex);

  return (
    <div
      ref={ref}
      className={`map-scroller absolute inset-0 overflow-auto overscroll-contain select-none ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClickCapture={(e) => {
        if (drag.current.moved) {
          e.stopPropagation();
          e.preventDefault();
        }
      }}
    >
      {ready && (
        <div className="relative" style={{ width: WORLD_W * scale, height: WORLD_H * scale }}>
          <div
            className="absolute left-0 top-0 overflow-clip"
            style={{
              width: WORLD_W,
              height: WORLD_H,
              transform: `scale(${scale})`,
              transformOrigin: "0 0",
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) onCloseCard();
            }}
          >
            <div className="pointer-events-none absolute inset-0">
              {variant.src ? (
                <>
                  <img
                    alt=""
                    draggable={false}
                    decoding="async"
                    className="pointer-events-none absolute inset-0 size-full max-w-none object-cover"
                    src={variant.src}
                  />
                  {ambient && <AmbientUnder theme={variant.theme} />}
                </>
              ) : (
                <>
                  <img
                    alt=""
                    draggable={false}
                    className="pixelated pointer-events-none absolute left-[-0.01%] top-[-0.01%] size-full max-w-none"
                    src="/assets/84d8a.png"
                  />
                  {ambient && <AmbientUnder />}
                  <img
                    alt=""
                    draggable={false}
                    className="pixelated pointer-events-none absolute inset-0 size-full max-w-none object-cover"
                    src="/assets/2e93e.png"
                  />
                  <div className="pointer-events-none absolute left-[762.79px] top-[2912.74px] h-0 w-[271.856px]">
                    <div className="absolute inset-[-12px_-4.41%]">
                      <img alt="" className="block size-full max-w-none" src="/assets/66ec1.svg" />
                    </div>
                  </div>
                </>
              )}
              {ambient && <AmbientOver theme={variant.theme} />}
            </div>

            {/* Stage labels belong to the original map only; the Figma Map 1–3 art has no labels. */}
            {!variant.src &&
              STAGE_LABELS.map((s) => (
                <button
                  key={s.stage}
                  type="button"
                  onClick={() => onSelectStage(s.stage)}
                  className="absolute z-10 h-[70px] cursor-pointer overflow-clip rounded-[12px] border-3 border-solid border-[#5e422a] bg-[#fff3d1] shadow-[0_6px_0_#5e422a] transition-[transform,box-shadow,background-color] duration-150 hover:-translate-y-1 hover:bg-[#ffe9b2] hover:shadow-[0_10px_0_#5e422a] active:translate-y-1 active:shadow-[0_2px_0_#5e422a]"
                  style={{ left: s.x, top: s.y, width: s.w }}
                >
                  <span
                    className="font-zilla absolute top-[16px] whitespace-pre text-[23px] leading-[normal] text-[#454545]"
                    style={{ left: s.textLeft }}
                  >
                    {s.text}
                  </span>
                </button>
              ))}

            <div className="absolute left-[430px] top-[5628px] z-10 flex h-[70px] w-[650px] items-center justify-center overflow-clip rounded-[12px] border-3 border-solid border-[#5e422a] bg-[#fff3d1] px-[38px]">
              <p
                className="font-inter-bold w-full truncate text-center text-[18px] leading-[normal] text-[#454545]"
                title={title}
              >
                {title}
              </p>
            </div>

            {levels.map((l) => (
              <LevelButton
                key={l.id}
                level={l}
                status={statusOf(l.id)}
                selected={l.id === selectedId}
                onClick={() => onSelectLevel(l.id)}
              />
            ))}

            {/* Leaderboard / Arrow · open */}
            <div className="absolute left-[1390px] top-[2271.93px] z-10 h-[59.792px] w-[32.853px]">
              <div className="absolute left-0 top-0 flex h-[59.792px] w-[32.853px] items-center justify-center">
                <div className="flex-none -rotate-90">
                  <button
                    type="button"
                    aria-label="Toggle leaderboard"
                    onClick={onOpenLeaderboard}
                    className="relative block h-[32.853px] w-[59.792px] cursor-pointer transition-transform duration-150 hover:-translate-y-1 active:scale-90"
                  >
                    <img
                      alt=""
                      className="absolute inset-0 block size-full max-w-none"
                      src="/assets/ff32c.svg"
                    />
                  </button>
                </div>
              </div>
            </div>

            {selected && (
              <TaskCard
                key={selected.id}
                level={selected}
                status={statusOf(selected.id)}
                onStart={() => onStart(selected.id)}
                onClose={onCloseCard}
              />
            )}

            {claimFx && levels.some((l) => l.id === claimFx.id) && (
              <ExpBurst
                key={claimFx.key}
                confetti={confetti}
                level={levels.find((l) => l.id === claimFx.id)!}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function LevelButton({
  level,
  status,
  selected,
  onClick,
}: {
  level: Level;
  status: LevelStatus;
  selected: boolean;
  onClick: () => void;
}) {
  const [pop, setPop] = useState(0);
  const src = status === "available" ? level.colorIcon : level.grayIcon;
  const isGold = level.kind === "assessment";
  const filter =
    status === "locked"
      ? `brightness(0.82) saturate(0.7)${isGold ? " grayscale(1)" : ""}`
      : status === "completed" && isGold
        ? "grayscale(1)"
        : undefined;

  return (
    <button
      type="button"
      aria-label={`Level ${level.id}: ${level.topic} ${status}`}
      onClick={() => {
        setPop((p) => p + 1);
        onClick();
      }}
      className="group absolute z-20 cursor-pointer rounded-full outline-none focus-visible:ring-8 focus-visible:ring-[#ffcd52]"
      style={{ left: level.x, top: level.y, width: level.size, height: level.size }}
    >
      {status === "available" && (
        <span className="anim-ring pointer-events-none absolute bottom-[14%] left-1/2 block h-[34%] w-[78%] rounded-[50%] border-[6px] border-[#ffcd52]" />
      )}
      {selected && (
        <span className="pointer-events-none absolute bottom-[12%] left-1/2 block h-[30%] w-[74%] -translate-x-1/2 rounded-[50%] bg-[#fff3a8]/45 blur-[6px]" />
      )}
      <span key={pop} className={`block size-full ${pop ? "anim-level-pop" : ""}`}>
        <span
          className={`block size-full transition-transform duration-200 group-hover:-translate-y-2 group-active:scale-90 ${status === "available" ? "anim-level-bob" : ""}`}
        >
          <img
            alt=""
            draggable={false}
            className="pixelated pointer-events-none absolute inset-0 size-full max-w-none object-cover transition-[filter,opacity] duration-500"
            style={{ filter, opacity: status === "locked" ? 0.8 : 1 }}
            src={src}
          />
          {status === "completed" && (
            <span className="anim-level-pop pointer-events-none absolute left-[62%] top-[14%] block size-[30%]">
              <img alt="" className="pixelated size-full" src="/assets/2a7c5.png" />
            </span>
          )}
          {status === "locked" && <LockBadge />}
        </span>
      </span>
    </button>
  );
}

function LockBadge() {
  return (
    <svg
      viewBox="0 0 8 9"
      shapeRendering="crispEdges"
      className="pointer-events-none absolute left-[64%] top-[16%] block w-[20%]"
      aria-hidden
    >
      <rect x={2} y={0} width={4} height={1} fill="#2c293e" />
      <rect x={1} y={1} width={1} height={3} fill="#2c293e" />
      <rect x={6} y={1} width={1} height={3} fill="#2c293e" />
      <rect x={0} y={4} width={8} height={5} fill="#2c293e" />
      <rect x={1} y={5} width={6} height={3} fill="#ffcd52" />
      <rect x={3} y={6} width={2} height={1} fill="#2c293e" />
    </svg>
  );
}

function ExpBurst({ level, confetti }: { level: Level; confetti: boolean }) {
  const cx = level.x + level.size / 2;
  const cy = level.y + level.size / 2;
  const colors = ["#ffcd52", "#f67d28", "#286947", "#ffffff", "#5e422a"];
  return (
    <div className="pointer-events-none absolute z-40" style={{ left: cx, top: cy }}>
      {Array.from({ length: confetti ? 18 : 0 }, (_, i) => {
        const ang = (i / 18) * Math.PI * 2;
        const dist = 120 + (i % 3) * 50;
        return (
          <span
            key={i}
            className="anim-confetti absolute block size-[14px]"
            style={
              {
                background: colors[i % colors.length],
                "--tx": `${Math.cos(ang) * dist}px`,
                "--ty": `${Math.sin(ang) * dist - 40}px`,
                "--rot": `${(i % 2 ? 1 : -1) * 300}deg`,
              } as CSSProperties
            }
          />
        );
      })}
      <div className="anim-exp-rise absolute left-0 top-[-40px] flex items-center gap-2 whitespace-nowrap rounded-[12px] border-3 border-[#5e422a] bg-[#fff3d1] px-4 py-2 shadow-[0_8px_0_#5e422a]">
        <img alt="" src="/assets/d70eb.svg" className="h-[40px] w-[42px]" />
        <span className="font-inter-bold text-[30px] text-[#286947]">+{level.exp} EXP</span>
      </div>
    </div>
  );
}
