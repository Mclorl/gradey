import React, { useMemo, useState } from 'react';
import {
  SettingsButton,
  SettingsCheckbox,
  SettingsRow,
  SettingsSection,
  SettingsSelect,
} from './SettingsControls';

const PRIORITY_OPTIONS = [
  { value: 'lowest-grade', label: 'Lowest-grade subjects' },
  { value: 'upcoming-deadlines', label: 'Upcoming deadlines' },
  { value: 'random', label: 'Random subjects' },
];

const DAILY_XP_CAP = 5;

export default function DailyQuestsXpTab({
  settings,
  onSettingsChange,
  subjects,
  onNotify,
  onUiClick,
}) {
  const dq = settings.game.dailyQuests;
  const [randomSeed, setRandomSeed] = useState(1);
  const [previewCompletedTasks, setPreviewCompletedTasks] = useState(4);

  function updateDailyQuests(patch) {
    onSettingsChange((prev) => ({
      ...prev,
      game: {
        ...prev.game,
        dailyQuests: {
          ...prev.game.dailyQuests,
          ...patch,
        },
      },
    }));
  }

  // Generate 3 daily suggested quests based on selected Quest Subject Priority
  const suggestedQuests = useMemo(() => {
    const list = (subjects || []).map((s, idx) => ({
      ...s,
      daysUntilDue: [2, 1, 4, 3, 5][idx % 5],
      questAction: [
        'Complete a 25m focus session',
        'Review quiz flashcards',
        'Finish practice problem set',
        'Summarize lecture notes',
        'Prep upcoming lab review',
      ][idx % 5],
    }));

    let ordered = [...list];
    if (dq.questSubjectPriority === 'lowest-grade') {
      ordered.sort((a, b) => Number(a.currentGrade) - Number(b.currentGrade));
    } else if (dq.questSubjectPriority === 'upcoming-deadlines') {
      ordered.sort((a, b) => a.daysUntilDue - b.daysUntilDue);
    } else {
      ordered.sort((a, b) => {
        const hashA = (a.name.length * 17 + randomSeed * 31) % 19;
        const hashB = (b.name.length * 17 + randomSeed * 31) % 19;
        return hashA - hashB;
      });
    }

    return ordered.slice(0, 3);
  }, [subjects, dq.questSubjectPriority, randomSeed]);

  const remainingXpTasks = Math.max(0, DAILY_XP_CAP - previewCompletedTasks);

  return (
    <div>
      {/* Page Title matching Figma */}
      <div className="border-b border-[#CCBA9D] pb-2.5">
        <h1 className="pl-2.5 text-[25px] font-bold leading-[33px] tracking-[-0.0226em] text-[#2C293E]">
          Daily Quests &amp; EXP
        </h1>
      </div>

      {/* Section: Daily Quests & XP Rules */}
      <SettingsSection title="Daily Quests & XP Rules" first>
        {/* Quest Subject Priority Dropdown */}
        <SettingsRow
          title="Quest Subject Priority"
          description="Choose how Gradey selects your 3 daily suggested study quests"
          control={
            <SettingsSelect
              id="game-quest-priority"
              ariaLabel="Quest Subject Priority"
              value={dq.questSubjectPriority}
              onChange={(v) => updateDailyQuests({ questSubjectPriority: v })}
              options={PRIORITY_OPTIONS}
              className="w-full sm:w-[247px]"
              onUiClick={onUiClick}
            />
          }
        />

        {/* Daily XP Cap Counter Checkbox */}
        <SettingsRow
          title="Daily XP Cap Counter"
          description="Show remaining XP-eligible tasks for the day (e.g., 4/5 tasks completed) so you see why extra tasks give 0 XP"
          control={
            <SettingsCheckbox
              id="game-xp-cap-counter"
              checked={dq.showDailyXpCapCounter}
              onChange={(v) => updateDailyQuests({ showDailyXpCapCounter: v })}
              onUiClick={onUiClick}
            />
          }
        />

        {/* Live Daily Quest & XP Cap Preview */}
        <div className="rounded-[14px] border border-[#CCBA9D] bg-[#FFF4DC]/75 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-semibold text-[#2C293E]">
                Live Preview: Today&apos;s 3 Suggested Quests
              </h3>
              <p className="text-[12.5px] text-[#9C855F]">
                Ordered by{' '}
                <strong className="text-[#544F72]">
                  {PRIORITY_OPTIONS.find((o) => o.value === dq.questSubjectPriority)?.label}
                </strong>
                {settings.academic.smartSuggestions.dailyQuestPairing
                  ? ' • Paired with Pomodoro sessions'
                  : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {dq.questSubjectPriority === 'random' && (
                <SettingsButton
                  variant="secondary"
                  onUiClick={onUiClick}
                  onClick={() => setRandomSeed((s) => s + 1)}
                  className="text-[12.5px] px-3 py-1"
                >
                  Shuffle Preview
                </SettingsButton>
              )}

              {dq.showDailyXpCapCounter && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px] font-semibold ${
                    remainingXpTasks > 0
                      ? 'border-[#D49A42] bg-[#FFE9C0] text-[#544F72]'
                      : 'border-[#CCBA9D] bg-[#F3EAD7] text-[#756046]'
                  }`}
                >
                  {previewCompletedTasks}/{DAILY_XP_CAP} XP tasks completed
                  {remainingXpTasks === 0 ? ' (0 XP for extra tasks)' : ''}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            {suggestedQuests.map((q, index) => (
              <div
                key={q.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#DFCDAE] bg-[#FFFDF8] px-4 py-3"
              >
                <div>
                  <div className="text-[14px] font-semibold text-[#2C293E]">
                    Quest {index + 1}: {q.questAction} — {q.name}
                  </div>
                  <div className="text-[12px] text-[#9C855F]">
                    Current grade: {Number(q.currentGrade).toFixed(1)}% • Next: {q.nextMilestone} (
                    {q.daysUntilDue}d)
                  </div>
                </div>
                <span className="rounded-full bg-[#FFE9C0] px-2.5 py-0.5 text-[12px] font-bold text-[#544F72]">
                  {remainingXpTasks > 0 ? '+50 XP' : '0 XP (Cap)'}
                </span>
              </div>
            ))}
          </div>

          {/* Interactive simulator for Daily XP Cap Counter */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5D3B3] pt-3">
            <span className="text-[13px] text-[#756046]">
              Simulate completing a task today to test the Daily XP Cap Counter:
            </span>
            <div className="flex items-center gap-2">
              <SettingsButton
                variant="secondary"
                onUiClick={onUiClick}
                onClick={() => {
                  const next = previewCompletedTasks + 1;
                  setPreviewCompletedTasks(next);
                  if (next <= DAILY_XP_CAP) {
                    onNotify(`Task ${next}/${DAILY_XP_CAP} completed — +50 XP earned!`, 'success');
                  } else {
                    onNotify(
                      `Daily XP cap (${DAILY_XP_CAP}/${DAILY_XP_CAP}) reached — extra tasks still count for progress but award 0 XP until midnight (${settings.general.timeZone}).`,
                      'info'
                    );
                  }
                }}
                className="text-[12.5px] px-3 py-1"
              >
                + Complete Preview Task
              </SettingsButton>
              <SettingsButton
                variant="secondary"
                onUiClick={onUiClick}
                onClick={() => setPreviewCompletedTasks(0)}
                className="text-[12.5px] px-3 py-1"
              >
                Reset Counter
              </SettingsButton>
            </div>
          </div>
        </div>
      </SettingsSection>
    </div>
  );
}
