import React from 'react';
import { playCompletionChime } from '../../utils/soundEffects';
import {
  SettingsButton,
  SettingsCheckbox,
  SettingsRow,
  SettingsSection,
  SettingsSelect,
} from './SettingsControls';

const FOCUS_DURATION_OPTIONS = [
  { value: '15', label: '15 mins' },
  { value: '25', label: '25 mins' },
  { value: '45', label: '45 mins' },
  { value: '60', label: '60 mins' },
];

const SHORT_BREAK_OPTIONS = [
  { value: '5', label: '5 mins' },
  { value: '10', label: '10 mins' },
  { value: '15', label: '15 mins' },
];

const LONG_BREAK_OPTIONS = [
  { value: '15', label: '15 mins' },
  { value: '20', label: '20 mins' },
  { value: '30', label: '30 mins' },
];

const AMBIENT_PRESET_OPTIONS = [
  { value: 'warm-study', label: 'Warm Study Hum' },
  { value: 'soft-rain', label: 'Soft Rain' },
  { value: 'library', label: 'Quiet Library' },
];

export default function PomodoroTimerTab({
  settings,
  onSettingsChange,
  timerState,
  onTimerAction,
  ambientPlaying,
  onToggleAmbientPreview,
  onNotify,
  onUiClick,
}) {
  const pomo = settings.game.pomodoro;

  function updatePomodoro(patch) {
    onSettingsChange((prev) => ({
      ...prev,
      game: {
        ...prev.game,
        pomodoro: {
          ...prev.game.pomodoro,
          ...patch,
        },
      },
    }));
  }

  function handleDurationChange(field, value) {
    const mins = Number(value);
    updatePomodoro({ [field]: mins });
    onTimerAction('sync-duration', { field, mins });
  }

  function handleTestChime() {
    playCompletionChime();
    onNotify('Played Pomodoro completion chime.', 'info');
  }

  const mins = Math.floor(timerState.secondsLeft / 60);
  const secs = timerState.secondsLeft % 60;
  const formattedClock = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div>
      {/* Page Title matching Figma */}
      <div className="border-b border-[#CCBA9D] pb-2.5">
        <h1 className="pl-2.5 text-[25px] font-bold leading-[33px] tracking-[-0.0226em] text-[#2C293E]">
          Pomodoro Timer
        </h1>
      </div>

      {/* Section 1: Focus & Break Durations */}
      <SettingsSection title="Pomodoro / Study Timer" first>
        <SettingsRow
          title="Focus & Break Durations"
          description="Set default lengths for focus sessions, short breaks, and long breaks"
          align="start"
          control={
            <div className="flex flex-wrap items-end gap-3.5">
              <div>
                <label
                  htmlFor="pomo-focus-duration"
                  className="block mb-1 text-[14px] font-medium text-[#2C293E]"
                >
                  Focus session
                </label>
                <SettingsSelect
                  id="pomo-focus-duration"
                  value={String(pomo.focusMinutes)}
                  onChange={(v) => handleDurationChange('focusMinutes', v)}
                  options={FOCUS_DURATION_OPTIONS}
                  className="w-[126px]"
                  onUiClick={onUiClick}
                />
              </div>

              <div>
                <label
                  htmlFor="pomo-short-break"
                  className="block mb-1 text-[14px] font-medium text-[#2C293E]"
                >
                  Short break
                </label>
                <SettingsSelect
                  id="pomo-short-break"
                  value={String(pomo.shortBreakMinutes)}
                  onChange={(v) => handleDurationChange('shortBreakMinutes', v)}
                  options={SHORT_BREAK_OPTIONS}
                  className="w-[116px]"
                  onUiClick={onUiClick}
                />
              </div>

              <div>
                <label
                  htmlFor="pomo-long-break"
                  className="block mb-1 text-[14px] font-medium text-[#2C293E]"
                >
                  Long break
                </label>
                <SettingsSelect
                  id="pomo-long-break"
                  value={String(pomo.longBreakMinutes)}
                  onChange={(v) => handleDurationChange('longBreakMinutes', v)}
                  options={LONG_BREAK_OPTIONS}
                  className="w-[116px]"
                  onUiClick={onUiClick}
                />
              </div>
            </div>
          }
        />

        {/* Interactive Live Timer Preview Card */}
        <div className="rounded-[14px] border border-[#CCBA9D] bg-[#FFF4DC]/75 p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'focus', label: `Focus (${pomo.focusMinutes}m)` },
                  { id: 'short-break', label: `Short Break (${pomo.shortBreakMinutes}m)` },
                  { id: 'long-break', label: `Long Break (${pomo.longBreakMinutes}m)` },
                ].map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      onUiClick?.();
                      onTimerAction('mode', mode.id);
                    }}
                    className={`rounded-[8px] px-3 py-1 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                      timerState.mode === mode.id
                        ? 'bg-[#2C293E] text-white'
                        : 'bg-[#FFF9ED] border border-[#CCBA9D] text-[#756046] hover:bg-[#FFE9C0]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-baseline gap-3">
                <span className="font-mono text-[38px] font-bold tracking-tight text-[#2C293E]">
                  {formattedClock}
                </span>
                <span className="text-[13px] text-[#756046]">
                  {timerState.running
                    ? settings.general.persistentStudyTimer
                      ? 'Running (persists across tabs)'
                      : 'Running'
                    : 'Ready to test your timer'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SettingsButton
                variant="primary"
                onUiClick={onUiClick}
                onClick={() => onTimerAction(timerState.running ? 'pause' : 'start')}
              >
                {timerState.running ? 'Pause' : 'Start Timer'}
              </SettingsButton>
              <SettingsButton
                variant="secondary"
                onUiClick={onUiClick}
                onClick={() => onTimerAction('reset')}
              >
                Reset
              </SettingsButton>
              <SettingsButton
                variant="secondary"
                onUiClick={onUiClick}
                onClick={() => onTimerAction('complete-now')}
              >
                Simulate Finish
              </SettingsButton>
            </div>
          </div>
        </div>
      </SettingsSection>

      {/* Section 2: Timer Audio & Auto-Start */}
      <SettingsSection title="Timer Audio & Auto-Start">
        <SettingsRow
          title="Play completion chime"
          description="Play a gentle chime sound whenever a focus session or break finishes"
          control={
            <div className="flex items-center gap-3">
              <SettingsButton
                variant="secondary"
                onUiClick={onUiClick}
                onClick={handleTestChime}
                className="text-[12.5px] px-3 py-1"
              >
                Test Chime
              </SettingsButton>
              <SettingsCheckbox
                id="pomo-chime"
                checked={pomo.playCompletionChime}
                onChange={(v) => updatePomodoro({ playCompletionChime: v })}
                onUiClick={onUiClick}
              />
            </div>
          }
        />

        <SettingsRow
          title="Enable background focus audio"
          description="Play soothing ambient soundscapes automatically during active focus sessions"
          control={
            <SettingsCheckbox
              id="pomo-background-audio"
              checked={pomo.backgroundFocusAudio}
              onChange={(v) => {
                updatePomodoro({ backgroundFocusAudio: v });
                if (!v && ambientPlaying) {
                  onToggleAmbientPreview(false);
                }
              }}
              onUiClick={onUiClick}
            />
          }
        >
          {pomo.backgroundFocusAudio && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <SettingsSelect
                ariaLabel="Background focus audio preset"
                value={pomo.backgroundAudioPreset || 'warm-study'}
                onChange={(v) => updatePomodoro({ backgroundAudioPreset: v })}
                options={AMBIENT_PRESET_OPTIONS}
                className="w-[190px]"
                onUiClick={onUiClick}
              />
              <SettingsButton
                variant={ambientPlaying ? 'accent' : 'secondary'}
                onUiClick={onUiClick}
                onClick={() => onToggleAmbientPreview(!ambientPlaying)}
                className="text-[13px]"
              >
                {ambientPlaying ? 'Stop Audio Preview' : 'Preview Focus Audio'}
              </SettingsButton>
            </div>
          )}
        </SettingsRow>

        <SettingsRow
          title="Auto-start breaks & sessions"
          description="Automatically transition from focus sessions into breaks without manual confirmation"
          control={
            <SettingsCheckbox
              id="pomo-auto-start"
              checked={pomo.autoStartBreaksAndSessions}
              onChange={(v) => updatePomodoro({ autoStartBreaksAndSessions: v })}
              onUiClick={onUiClick}
            />
          }
        />
      </SettingsSection>
    </div>
  );
}
