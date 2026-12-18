import { useEffect, useRef, useState } from "react";
import { ClassIcon } from "../components/ClassArt";
import PixelLandscape, { HOME_LANDSCAPE } from "../components/PixelLandscape";
import { Check, DesignCanvas, FitBox } from "../components/ui";
import { CharacterSprite } from "../components/Character";
import { grantExp, log, useUser } from "../lib/AppContext";
import { today, uid } from "../lib/db";
import { toFileMetas } from "../lib/files";
import {
  className,
  dailyQuests,
  formatDate,
  generateTrack,
  DEFAULT_LEVELS,
  sortTodos,
  stats,
  streak,
  subjectGrade,
  subjectLabel,
  suggestions,
  type Quest,
  type Suggestion,
} from "../lib/game";
import type { Page } from "../lib/types";
import SuggestionsModal from "../modals/SuggestionsModal";
import TimerModal from "../modals/TimerModal";
import { AddTaskModal, FilterModal, HistoryModal } from "../modals/TodoModals";

const panel =
  "rounded-[12px] border-3 border-[#9c742e] bg-[#fff9e8] shadow-[4px_4px_0px_2px_#00000033]";
const heading =
  "font-inter-bold text-[27.767px] leading-[35.829px] tracking-[-0.627px] text-[#2c293e]";

function StreakPill({ days }: { days: number }) {
  return (
    <div className="absolute left-[28px] top-[203px] h-[24px] w-[122px] rounded-[14px] bg-[#ff683a59]">
      <img
        alt=""
        className="absolute left-[16px] top-[4px] h-[15px] w-[13px]"
        src="/assets/f758d2d3b5077dc8.svg"
      />
      <img
        alt=""
        className="absolute left-[20.3px] top-[12.6px] h-[4.3px] w-[5.4px]"
        src="/assets/47f47ebbb8982d50.svg"
      />
      <p className="font-inter-semibold absolute left-[38px] top-[4px] whitespace-nowrap text-[10.938px] leading-[16.406px] text-[#f9921c]">
        {days}-Day Streak
      </p>
    </div>
  );
}

/** "Journey progress" card (494×242). */
function JourneyCard() {
  const { data, account } = useUser();
  const s = stats(data.exp);
  return (
    <div className="relative h-[242px] w-[494px] overflow-clip rounded-[20px] bg-[#2c293e]">
      <div className="absolute left-[12px] top-[44px]">
        <ClassIcon id={data.profile.classId} size={80} on />
      </div>
      <p className="font-inter-bold absolute left-[106.39px] top-[56.56px] w-[230px] truncate text-[24px] leading-[32.4px] text-[#fff3d1]">
        {data.profile.displayName}
      </p>
      <p className="font-inter-regular absolute left-[108.1px] top-[83.85px] w-[228.541px] truncate text-[14px] leading-[32.4px] text-[#fff3d1]">
        @{account.username}
      </p>
      <div className="absolute left-[324.22px] top-[-2.79px] h-[154px] w-[112px]">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <CharacterSprite
            avatar={data.profile.avatar}
            pose="jump"
            className="absolute left-[13.16%] top-[-3.83%] size-full"
          />
        </div>
      </div>
      <p className="font-inter-semibold absolute left-[28px] top-[149px] w-[250px] text-[15px] leading-[22.5px] text-white">
        Level {s.level} {className(data.profile.classId)}
      </p>
      <p className="font-inter-medium absolute left-[270px] top-[152px] w-[158px] text-right text-[12px] leading-[18px] text-[#e5dac0]">
        {s.into} / {s.need} XP
      </p>
      <div className="absolute left-[28px] top-[187px] h-[8px] w-[400px] overflow-clip rounded-[4px] bg-[#534a5c]">
        <div
          className="absolute left-0 top-0 h-[8px] rounded-[4px] bg-[#ffb545] transition-[width] duration-700"
          style={{ width: `${(s.into / s.need) * 100}%` }}
        />
      </div>
      <StreakPill days={streak(data.heatmap)} />
    </div>
  );
}

/** "Pixel road to the next level" (662×136). */
function LevelRoad() {
  const { data } = useUser();
  const s = stats(data.exp);
  const p = s.into / s.need;
  return (
    <div className="relative h-[136px] w-[662px] overflow-clip">
      <p className="font-inter-semibold absolute left-0 top-0 text-[17px] leading-[25.5px] text-[#2c293e]">
        Your Gradey Journey!
      </p>
      <p className="font-inter-medium absolute right-0 top-[4px] text-right text-[12px] leading-[18px] text-[#8b6532]">
        {s.need - s.into} XP to go
      </p>
      <div className="absolute left-0 top-[28px] h-[102px] w-[662px] overflow-clip">
        <div className="absolute inset-[74.51%_2.42%_7.84%_2.42%]">
          <img
            alt=""
            className="absolute inset-0 block size-full max-w-none"
            src="/assets/44072bc4a69240de.svg"
          />
        </div>
        <div className="absolute inset-[19.61%_2.72%_25.49%_92.45%]">
          <img
            alt=""
            className="absolute inset-0 block size-full max-w-none"
            src="/assets/b980b191a92e5b9b.svg"
          />
        </div>
        <div className="absolute inset-[54.9%_16.01%_25.49%_8.46%]">
          <img
            alt=""
            className="absolute inset-0 block size-full max-w-none"
            src="/assets/2e745aa9bd4ac191.svg"
          />
        </div>
        <div className="anim-coin-bob absolute inset-[47.06%_73.41%_37.25%_24.17%]">
          <img
            alt=""
            className="absolute inset-0 block size-full max-w-none"
            src="/assets/97b7ea95649b91f3.svg"
          />
        </div>
        <div
          className="anim-coin-bob absolute inset-[47.06%_45.62%_37.25%_51.96%]"
          style={{ animationDelay: "-3s" }}
        >
          <img
            alt=""
            className="absolute inset-0 block size-full max-w-none"
            src="/assets/97b7ea95649b91f3.svg"
          />
        </div>
      </div>
      <div
        className="absolute top-[3px] h-[110px] w-[80px] transition-[left] duration-1000 ease-out"
        style={{ left: 16 + p * 553 }}
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <CharacterSprite
            avatar={data.profile.avatar}
            pose="run"
            className="absolute left-[13.16%] top-[-3.83%] size-full"
          />
        </div>
      </div>
      <p className="font-inter-semibold absolute left-[16px] top-[123.08px] text-[9px] leading-[13.5px] tracking-[1px] text-[#8b775a]">
        LEVEL {s.level}
      </p>
      <p className="font-inter-semibold absolute right-[16.37px] top-[123.83px] text-right text-[9px] leading-[13.5px] tracking-[1px] text-[#8b775a]">
        LEVEL {s.level + 1}
      </p>
    </div>
  );
}

/** "AI study companion" banner (932×241). */
function Companion({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const { data, update, toast } = useUser();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [done, setDone] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const steps = [text.trim().length > 0, files.length > 0, done];

  const create = async () => {
    const raw = text.trim();
    if (!raw) return toast("Type a subject or topic first");
    const [subjPart, ...rest] = raw.split(/\s+[—–-]\s+/);
    const topic = rest.join(" — ").trim() || subjPart;
    const metas = await toFileMetas(files);
    const key = subjPart.trim().toLowerCase();
    let missingSubject = false;
    update((d) => {
      const s = d.subjects.find((x) => x.name.toLowerCase() === key || x.code.toLowerCase() === key);
      if (!s) {
        missingSubject = true;
        return;
      }
      const track = generateTrack(s, topic, files, DEFAULT_LEVELS, d.tracks.map((t) => t.mapIndex));
      track.materials = metas;
      d.tracks.push(track);
      d.activeTrackId = track.id;
      log(d, `Created a Gradey Journey for ${s.name}: ${track.topic}`, "journey");
      if (d.tracks.length === 1) grantExp(d, 1, "First journey created");
    });
    if (missingSubject) {
      toast("Add a subject first before creating a journey.");
      sessionStorage.setItem("gradey:open-add-subject", "1");
      onNavigate("manage");
      return;
    }
    setDone(true);
    toast("Your new Gradey Journey is ready!");
    // Ask the Journey tab to open its Study files panel so the new uploads are visible.
    if (metas.length) sessionStorage.setItem("gradey:show-materials", "1");
    setTimeout(() => onNavigate("journey"), 650);
  };

  const step = (on: boolean, left: number, w: number, label: string) => (
    <div
      className={`absolute top-[12px] h-[20px] overflow-clip rounded-[3px] border transition-colors duration-300 ${on ? "border-[#b58b45] bg-[#ffda84]" : "border-[#d9c7a3] bg-[#f7e8c7]"}`}
      style={{ left, width: w }}
    >
      <p
        className={`font-inter-semibold whitespace-pre text-center text-[9px] leading-[16px] ${on ? "text-[#654117]" : "text-[#7a6a50]"}`}
      >
        {label}
      </p>
    </div>
  );

  return (
    <div className="relative h-[241px] w-[932px] overflow-clip rounded-[6px] border-2 border-[#9c742e] bg-[#fff3d1] shadow-[5px_5px_0px_0px_#2c293e33]">
      <div className="absolute left-[-2px] top-[-2px] h-[240px] w-[932px]">
        <PixelLandscape a={HOME_LANDSCAPE} coinBox={{ w: 268, h: 46.64576721191406 }} />
      </div>
      <div className="absolute left-[22px] top-[12px] h-[20px] w-[378px] rounded-[3px] bg-[#2c293e]" />
      <p className="font-inter-semibold absolute left-[34px] top-[16px] h-[12px] whitespace-pre text-[9px] leading-[16px] tracking-[1px] text-[#ffe4a0]">
        {"GRADEY AI  ·  YOUR STUDY COMPANION"}
      </p>
      {step(steps[0], 438, 149, "01  SUBJECT")}
      {step(steps[1], 595, 150, "02  MATERIALS")}
      {step(steps[2], 753, 149, "03  YOUR TRACK")}
      <p className="font-inter-bold absolute left-[26px] top-[44px] text-[27.767px] leading-[35.829px] tracking-[-0.627px] text-[#2c293e]">
        What subject will you learn?
      </p>
      <p className="font-inter-regular absolute left-[26px] top-[79px] w-[770px] text-[13.84px] leading-[20.76px] text-[#756046]">
        Tell me what you’re studying and add your notes. I’ll turn them into a step-by-step learning
        track, just for you.
      </p>
      <div className="absolute left-[22px] top-[114px] h-[60px] w-[876px] overflow-clip rounded-[4px] border-2 border-[#9c855f] bg-[#fffdfa] shadow-[3px_3px_0px_0px_#2c293e1f]">
        <button
          type="button"
          aria-label="Add study files"
          onClick={() => input.current?.click()}
          className="font-inter-regular absolute left-[12px] top-[4px] size-[48px] cursor-pointer overflow-clip rounded-[3px] border-2 border-[#5d4b6a] bg-[#2c293e] text-center text-[29px] leading-[43.5px] text-[#ffe4a0] shadow-[2px_2px_0px_0px_#2c293e2e] transition-transform active:scale-90"
        >
          +
        </button>
        <input
          ref={input}
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.ppt,.pptx,image/*,.txt"
          className="hidden"
          onChange={(e) => {
            // Copy before resetting: the live FileList empties when the input value is cleared.
            const picked = Array.from(e.target.files ?? []);
            if (picked.length) setFiles((p) => [...p, ...picked]);
            e.target.value = "";
          }}
        />
        <input
          aria-label="Subject or topic"
          value={text}
          onChange={(e) => (setText(e.target.value), setDone(false))}
          onKeyDown={(e) => e.key === "Enter" && create()}
          placeholder="e.g. Computer Programming  — C# Fundamentals"
          className="font-inter-regular absolute left-[78px] top-[6px] w-[540px] bg-transparent text-[15px] leading-[22.5px] text-[#2c293e] outline-none placeholder:text-[#796e61]"
        />
        <p className="font-inter-regular pointer-events-none absolute left-[78px] top-[31px] w-[540px] truncate text-[11px] leading-[16.5px] text-[#796e61]">
          {files.length
            ? `${files.length} file${files.length > 1 ? "s" : ""} added · ${files.map((f) => f.name).join(", ")}`
            : "Add a subject or topic to get started"}
        </p>
        <button
          type="button"
          onClick={create}
          className="font-inter-bold absolute left-[653px] top-[4px] h-[48px] w-[212px] cursor-pointer overflow-clip whitespace-pre rounded-[3px] border-2 border-[#825110] bg-[#ffb545] text-center text-[14px] leading-[21px] text-[#4d3317] shadow-[3px_3px_0px_0px_#2c293e40] transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
        >
          {"Create my track  →"}
        </button>
      </div>
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="font-inter-medium absolute left-[26px] top-[186px] cursor-pointer text-left text-[12px] leading-[18px] text-[#756046] hover:underline"
      >
        ＋ Add files: PDF, DOCX, PPTX, or images
      </button>
      <p className="font-inter-regular absolute left-[26px] top-[202px] text-[11px] leading-[16.5px] text-[#756046]">
        Class notes, slides, or a syllabus—all welcome.
      </p>
      <div className="anim-hex-float absolute left-[820px] top-[39px] size-[76px] overflow-clip">
        <div className="absolute inset-[40%_10%_10%_10%]">
          <img
            alt=""
            className="absolute inset-0 block size-full max-w-none"
            src="/assets/8f61e3797d2b8531.svg"
          />
        </div>
        <div className="absolute inset-[5%_35%_65%_35%]">
          <img
            alt=""
            className="absolute inset-0 block size-full max-w-none"
            src="/assets/567940366d0a3d97.svg"
          />
        </div>
      </div>
    </div>
  );
}

const TONES = [
  { accent: "#f77d31", to: "#ffd099" },
  { accent: "#f9ae24", to: "#ffe7b4" },
  { accent: "#286947", to: "#aadf9d" },
];

export default function Home({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const { data, update, toast } = useUser();
  const st = data.settings;
  const [modal, setModal] = useState<null | "add" | "filter" | "history" | "suggest">(() =>
    sessionStorage.getItem("gradey:openAddTask") ? "add" : null,
  );
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState<"due" | "intensity">("due");
  const [timer, setTimer] = useState<Quest | null>(null);
  const [spin, setSpin] = useState(0);
  const quests = dailyQuests(data);
  const doneToday = data.questsDone.date === today() ? data.questsDone.ids : [];
  const sugg = suggestions(data);
  const shown: Suggestion[] = sugg.length
    ? [...sugg.slice(spin % sugg.length), ...sugg.slice(0, spin % sugg.length)].slice(0, 2)
    : [];
  const matches = (subjectId: string | null) =>
    filter === "all" ? true : filter === "personal" ? !subjectId : subjectId === filter;
  const openTasks = data.todos.filter((t) => !t.done && matches(t.subjectId));
  const intensityRank = { heavy: 3, medium: 2, light: 1 } as const;
  const open =
    sort === "intensity"
      ? [...openTasks].sort(
          (a, b) => intensityRank[b.intensity] - intensityRank[a.intensity] || a.deadline.localeCompare(b.deadline),
        )
      : sortTodos(openTasks);
  const crossed =
    st.completedDisplay === "strike"
      ? data.todos.filter((t) => t.done && matches(t.subjectId))
      : [];
  const filterLabel =
    filter === "all"
      ? "ALL"
      : filter === "personal"
        ? "Personal"
        : subjectLabel(data.subjects, filter);

  useEffect(() => {
    sessionStorage.removeItem("gradey:openAddTask");
    const on = () => setModal("add");
    window.addEventListener("gradey:add-task", on);
    return () => window.removeEventListener("gradey:add-task", on);
  }, []);

  const completeQuest = (q: Quest) => {
    update((d) => {
      if (d.questsDone.date !== today()) d.questsDone = { date: today(), ids: [] };
      if (!d.questsDone.ids.includes(q.id)) d.questsDone.ids.push(q.id);
      grantExp(d, d.settings.questExp, `Daily Quest: ${q.title}`);
      log(
        d,
        `Finished Daily Quest “${q.title}” (${q.minutes} min, +${d.settings.questExp} EXP)`,
        "quest",
      );
    });
    if (
      st.desktopNotifications &&
      st.notifyQuests &&
      "Notification" in window &&
      Notification.permission === "granted"
    )
      new Notification("Daily Quest complete", { body: `${q.title} · +${st.questExp} EXP` });
  };

  const toggleTodo = (id: string, done: boolean) =>
    update((d) => {
      const t = d.todos.find((x) => x.id === id);
      if (!t) return;
      t.done = done;
      t.completedAt = done ? new Date().toISOString() : undefined;
      if (done) log(d, `Crossed off “${t.title}”`, "todo");
    });

  return (
    <>
      <DesignCanvas>
        <div className="anim-page-in mx-auto flex w-full max-w-[1440px] flex-col px-4 pb-10 pt-[27px] lg:px-[59px]">
          {/* Profile card + level road */}
          {/* Fixed design row (page x 59–1381): card at (59,123), road at (596,149) · 662×136. */}
          <FitBox w={1322} h={242}>
            <div className="absolute left-0 top-0">
              <JourneyCard />
            </div>
            <div className="absolute left-[537px] top-[26px] h-[136px] w-[662px]">
              <LevelRoad />
            </div>
          </FitBox>

          {/* AI study companion */}
          <FitBox w={932} h={241} className="mx-auto mt-[53px]">
            <Companion onNavigate={onNavigate} />
          </FitBox>

          <div className="mt-[73px] grid items-start gap-[26px] lg:grid-cols-[minmax(0,829fr)_minmax(0,436fr)] lg:gap-x-[32px] lg:px-[4px]">
            <div className="flex min-w-0 flex-col gap-[26px]">
              {/* Daily Quests */}
              <section className={`${panel} px-[20px] pb-[26px] pt-[21px] sm:px-[33px]`}>
                <h2 className={`${heading} whitespace-pre`}>{"Daily  Quests"}</h2>
                <p className="font-inter-semibold text-[14px] leading-[20px] text-[#454545]">
                  Complete tasks to gain XP - (+{st.questExp}XP each)
                </p>
                <div className="mt-[13px] flex flex-col gap-[17px]">
                  {quests.map((q) => {
                    const done = doneToday.includes(q.id);
                    return (
                      <div
                        key={q.id}
                        className="flex min-h-[58px] items-center gap-3 rounded-[10px] border-2 border-[#756046] bg-[#f6edda] py-2 pl-[18px] pr-[27px]"
                      >
                        <p
                          className={`font-inter-bold min-w-0 flex-1 text-[13.979px] leading-[17px] text-[#454545] ${done ? "line-through opacity-60" : ""}`}
                        >
                          {q.title}
                        </p>
                        <img
                          alt=""
                          className="h-[24px] w-[29.651px] shrink-0"
                          src="/assets/64ed36d9f5d6730b.svg"
                        />
                        <p className="font-inter-medium w-[45px] shrink-0 text-center text-[14px] text-[#69563e]">
                          {q.minutes}m
                        </p>
                        <button
                          type="button"
                          disabled={done}
                          onClick={() => setTimer(q)}
                          className="font-inter-bold flex h-[24px] w-[107.486px] shrink-0 items-center justify-center overflow-clip rounded-[6px] border border-[#825110] bg-[#ffb545] text-[14px] text-[#4d3317] transition-[transform,filter] enabled:cursor-pointer enabled:hover:-translate-y-0.5 enabled:hover:brightness-105 disabled:opacity-60"
                        >
                          {done ? "Done" : "Start"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Smart Suggestions */}
              <section className={`${panel} relative px-[20px] pb-[22px] pt-[25px] sm:px-[31px]`}>
                <h2 className={heading}>Smart Suggestions</h2>
                <button
                  type="button"
                  aria-label="Refresh suggestions"
                  onClick={() => setSpin((n) => n + 1)}
                  className="absolute right-[34px] top-[18px] size-[24px] cursor-pointer transition-transform duration-500"
                  style={{ transform: `rotate(${spin * 360}deg)` }}
                >
                  <img
                    alt=""
                    className="absolute inset-0 block size-full max-w-none"
                    src="/assets/bf4aa6a2997f3c2d.svg"
                  />
                </button>
                <div className="mt-[4px] flex flex-col gap-[6px]">
                  {!st.smartSuggestions ? (
                    <div className="flex min-h-[56px] items-center rounded-[10px] border-2 border-[#756046] bg-[#f6edda] px-[15px]">
                      <p className="font-inter-regular text-[14.143px] text-[#9c855f]">
                        Study Suggestions are off.{" "}
                        <button
                          type="button"
                          onClick={() => onNavigate("settings")}
                          className="font-inter-bold cursor-pointer text-[#454545] underline"
                        >
                          Turn them on in Academic Preferences
                        </button>
                      </p>
                    </div>
                  ) : shown.length === 0 ? (
                    <div className="flex min-h-[56px] items-center rounded-[10px] border-2 border-[#756046] bg-[#f6edda] px-[15px]">
                      <p className="font-inter-regular text-[14.143px] text-[#9c855f]">
                        You're on track! Log grades or add upcoming tasks to get suggestions.
                      </p>
                    </div>
                  ) : (
                    shown.map((x) => (
                      <div
                        key={x.id}
                        className="anim-card-pop flex min-h-[56px] items-center gap-[13px] rounded-[10px] border-2 border-[#756046] bg-[#f6edda] px-[15px] py-[6px]"
                      >
                        {x.cue === "TARGET SCORE" ? (
                          <img
                            alt=""
                            className="size-[30px] shrink-0"
                            src="/assets/193ec1a351800536.svg"
                          />
                        ) : (
                          <span className="relative size-[30px] shrink-0 overflow-clip">
                            <span className="absolute inset-[5.1%_2.74%_13.44%_2.74%]">
                              <img
                                alt=""
                                className="absolute inset-0 block size-full max-w-none"
                                src="/assets/2d93dfff9d7d548e.svg"
                              />
                            </span>
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="font-inter-bold truncate text-[13.979px] leading-[13.979px] text-[#454545]">
                            {x.subject}
                          </p>
                          <p className="font-inter-regular truncate text-[14.143px] leading-[21.214px] text-[#9c855f]">
                            {x.headline}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setModal("suggest")}
                  className="font-inter-bold mt-[13px] h-[31px] w-full cursor-pointer rounded-[6px] border border-[#825110] bg-[#ffb545] text-[14px] leading-[21px] text-[#4d3317] transition-[filter] hover:brightness-105"
                >
                  View Detailed Recommendations
                </button>
              </section>
            </div>

            {/* My TO-DO List */}
            <section
              className={`${panel} flex min-h-[607px] flex-col px-[20px] pb-[22px] pt-[19px] sm:px-[29px]`}
            >
              <h2 className={heading}>My TO-DO List</h2>
              <div className="mt-[21px] flex flex-wrap items-center gap-[9px]">
                <button
                  type="button"
                  onClick={() => setModal("filter")}
                  className="font-inter-medium relative h-[33px] w-[169px] cursor-pointer rounded-[16.5px] border-2 border-[#2c293e] pr-[20px] text-center text-[15px] leading-[22.5px] text-[#2c293e] transition-colors hover:bg-[#2c293e]/5"
                >
                  <span className="block truncate px-3">{filterLabel}</span>
                  <img
                    alt=""
                    className="absolute right-[12px] top-[11px] h-[9px] w-[10.717px]"
                    src="/assets/096de325c0263238.svg"
                  />
                </button>
                <button
                  type="button"
                  aria-label="Completion history"
                  onClick={() => setModal("history")}
                  className="relative h-[33px] w-[34px] cursor-pointer rounded-[16.5px] border-2 border-[#2c293e] bg-[#2c293e] transition-transform active:scale-90"
                >
                  <img
                    alt=""
                    className="absolute left-[7px] top-[6.5px] h-[16px] w-[17px]"
                    src="/assets/d654dce767fb6026.svg"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setModal("add")}
                  className="font-inter-medium flex h-[33px] w-[149.6px] cursor-pointer items-center rounded-[16.5px] border-2 border-[#2c293e] bg-[#ffb545] text-[15px] leading-[22.5px] text-[#2c293e] transition-transform hover:-translate-y-0.5 active:scale-95"
                >
                  <span className="w-[44px] text-center">+</span>Add to lists
                </button>
              </div>
              <div className="mt-[13px] h-px w-full bg-[#9c855f]" />
              <div className="font-inter-bold mt-[14px] flex items-center gap-[8px]">
                <p className="flex-1 text-[12px] leading-[17px] text-[#84561b]">OPEN TASKS</p>
                <div className="flex items-center gap-[7px]">
                  <button type="button" onClick={() => setSort("due")} className={`cursor-pointer whitespace-nowrap text-[11px] leading-[15px] ${sort === "due" ? "text-[#2c293e] underline" : "text-[#66563c]"}`}>DUE DATE</button>
                  <button type="button" onClick={() => setSort("intensity")} className={`cursor-pointer whitespace-nowrap text-[11px] leading-[15px] ${sort === "intensity" ? "text-[#2c293e] underline" : "text-[#66563c]"}`}>INTENSITY</button>
                </div>
              </div>
              <div className="mt-[5px] flex max-h-[430px] flex-col gap-[5px] overflow-auto pr-0.5">
                {open.length === 0 && crossed.length === 0 && (
                  <p className="font-inter-medium py-3 text-[13px] text-[#66563c]">
                    No open tasks. Tap “Add to lists” to plan your next one.
                  </p>
                )}
                {[...open, ...crossed].map((t) => (
                  <div
                    key={t.id}
                    className={`anim-card-pop flex items-center gap-[10px] rounded-[8px] border border-[#dcc69d] bg-[#fffcf5] px-[9px] py-[7px] ${t.done ? "opacity-60" : ""}`}
                  >
                    <Check
                      on={t.done}
                      label={`${t.done ? "Reopen" : "Complete"} ${t.title}`}
                      onChange={(v) => (
                        toggleTodo(t.id, v),
                        v &&
                          st.completedDisplay === "history" &&
                          toast("Task completed — see it in history")
                      )}
                    />
                    <div className="flex min-w-0 flex-1 flex-col gap-px">
                      <p
                        className={`font-inter-medium text-[13px] leading-[18px] text-[#2c293e] ${t.done ? "line-through" : ""}`}
                      >
                        {t.title}
                      </p>
                      <p className="font-inter-bold whitespace-nowrap text-[10px] leading-[14px] text-[#84561b]">
                        {subjectLabel(data.subjects, t.subjectId)}{" "}
                        <span className="font-inter-medium capitalize text-[#9c855f]">· {t.intensity}</span>
                      </p>
                    </div>
                    <p
                      className={`font-inter-medium whitespace-nowrap text-[11px] leading-[15px] ${!t.done && t.deadline < today() ? "text-[#a8452f]" : "text-[#66563c]"}`}
                    >
                      {formatDate(t.deadline)}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Your subjects */}
          <section className="mt-[38px] lg:px-[4px]">
            <div className="flex items-end justify-between gap-3">
              <h2 className="font-inter-semibold text-[23px] leading-[34.5px] text-[#2c293e]">
                Your subjects
              </h2>
              <button
                type="button"
                onClick={() => onNavigate("manage")}
                className="font-inter-semibold cursor-pointer whitespace-pre text-[13px] leading-[19.5px] text-[#77664f] hover:text-[#2c293e]"
              >
                <span className="underline">Manage subjects</span>
                {"  →"}
              </button>
            </div>
            <div className="mt-[17px] grid gap-[24px] sm:grid-cols-2 lg:grid-cols-3">
              {data.subjects.length === 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate("manage")}
                  className="flex h-[150px] cursor-pointer flex-col justify-center rounded-[16px] border border-dashed border-[#ebddc3] bg-gradient-to-b from-white to-[#ffe7b4] px-[23px] text-left"
                >
                  <p className="font-inter-semibold text-[17px] text-[#2c293e]">No subjects yet</p>
                  <p className="font-inter-regular text-[12px] text-[#77664f]">
                    Add your courses in Manage subjects
                  </p>
                </button>
              )}
              {data.subjects.map((s, i) => {
                const tone = TONES[i % TONES.length];
                const g = subjectGrade(s);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onNavigate("grades")}
                    className="relative h-[150px] cursor-pointer overflow-clip rounded-[16px] border border-[#ebddc3] text-left transition-transform hover:-translate-y-1"
                    style={{ backgroundImage: `linear-gradient(to bottom, #ffffff, ${tone.to})` }}
                  >
                    <span
                      className="absolute left-[23px] top-[24px] h-[4px] w-[24px] rounded-[2px]"
                      style={{ background: tone.accent }}
                    />
                    <span className="font-inter-semibold absolute left-[23px] right-[110px] top-[41px] truncate text-[17px] leading-[25.5px] text-[#2c293e]">
                      {s.name}
                    </span>
                    <span className="font-inter-bold absolute right-[24px] top-[37px] text-right text-[25px] leading-[37.5px] text-[#2c293e]">
                      {g == null ? "—" : g.toFixed(1)}
                    </span>
                    <span className="font-inter-regular absolute left-[23px] top-[77px] text-[12px] leading-[18px] text-[#77664f]">
                      {s.code || "No course code"}
                    </span>
                    <span className="absolute left-[23px] right-[24px] top-[115px] h-[5px] overflow-clip rounded-[3px] bg-[#f4e9d3]">
                      <span
                        className="absolute left-0 top-0 h-[5px] rounded-[3px] transition-[width] duration-700"
                        style={{ width: `${Math.min(100, g ?? 0)}%`, background: tone.accent }}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <p className="font-inter-medium mt-[140px] text-center text-[11px] leading-[16.5px] text-[#8b775a]">
            Gradey® 2026
          </p>
        </div>
      </DesignCanvas>

      {modal === "add" && (
        <AddTaskModal
          subjects={data.subjects}
          onClose={() => setModal(null)}
          onSave={(t) =>
            update(
              (d) => (
                d.todos.push({ ...t, id: uid(), done: false }),
                log(d, `Added task “${t.title}”`, "todo")
              ),
            )
          }
        />
      )}
      {modal === "filter" && (
        <FilterModal subjects={data.subjects} onPick={setFilter} onClose={() => setModal(null)} />
      )}
      {modal === "history" && (
        <HistoryModal
          todos={data.todos}
          subjects={data.subjects}
          onClose={() => setModal(null)}
          onUndo={(id) => toggleTodo(id, false)}
        />
      )}
      {modal === "suggest" && (
        <SuggestionsModal
          items={sugg}
          onClose={() => setModal(null)}
          onStart={(x) => {
            setModal(null);
            setTimer({
              id: x.id,
              title:
                x.cue === "UPCOMING" || x.cue === "DUE TODAY"
                  ? x.headline
                  : `${x.subject} - ${x.focus} Review`,
              subject: x.subject,
              minutes: x.minutes,
            });
          }}
        />
      )}
      {timer && (
        <TimerModal
          title={timer.title}
          subject={timer.subject}
          minutes={timer.minutes}
          sound={st.timerSound}
          exp={st.questExp}
          autoComplete={st.autoCheckQuests}
          onComplete={() => completeQuest(timer)}
          onClose={() => setTimer(null)}
        />
      )}
    </>
  );
}
