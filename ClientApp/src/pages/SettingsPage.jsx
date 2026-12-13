import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AcademicPreferencesTab from '../components/settings/AcademicPreferencesTab';
import CosmeticsEffectsTab from '../components/settings/CosmeticsEffectsTab';
import DailyQuestsXpTab from '../components/settings/DailyQuestsXpTab';
import GeneralTab from '../components/settings/GeneralTab';
import MyAccountTab from '../components/settings/MyAccountTab';
import PomodoroTimerTab from '../components/settings/PomodoroTimerTab';
import { SettingsButton } from '../components/settings/SettingsControls';
import SettingsNavbar from '../components/settings/SettingsNavbar';
import { cloneDefaults, mergeWithDefaults } from '../utils/settingsDefaults';
import {
  playAchievementFanfare,
  playCompletionChime,
  playUiClick,
  startAmbientFocusAudio,
  stopAmbientFocusAudio,
} from '../utils/soundEffects';

const STORAGE_KEY = 'gradey_settings_v1';

const SIDEBAR_GROUPS = [
  {
    label: 'Customize',
    items: [
      { id: 'my-account', label: 'My account' },
      { id: 'general', label: 'General' },
      { id: 'academic-preferences', label: 'Academic Preferences' },
    ],
  },
  {
    label: 'Game Settings',
    items: [
      { id: 'pomodoro-timer', label: 'Pomodoro Timer' },
      { id: 'daily-quests-xp', label: 'Daily Quests & EXP' },
      { id: 'cosmetics-effects', label: 'Cosmetic & Visual Effects' },
    ],
  },
];

export default function SettingsPage({
  dbConnected = false,
  isAuthenticated = false,
  initialTab = 'general',
  profile: initialProfile = {},
  characterClass = null,
  savedSettings = null,
  activeSessions: initialSessions = [],
  subjects: initialSubjects = [],
  activityLogs: initialActivityLogs = [],
  urls = {},
}) {
  // Hydrate settings: server-saved > localStorage backup > defaults
  const initialMergedSettings = useMemo(() => {
    if (savedSettings) {
      return mergeWithDefaults(savedSettings);
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return mergeWithDefaults(JSON.parse(raw));
      }
    } catch {
      // Ignore storage errors
    }
    return cloneDefaults();
  }, [savedSettings]);

  const initialCleanProfile = useMemo(
    () => ({
      displayName: initialProfile.displayName || 'Adventurer',
      usernameHandle: initialProfile.usernameHandle || 'adventurer_07',
      email: initialProfile.email || 'student@gradey.edu',
      xp: initialProfile.xp ?? 720,
      level: initialProfile.level ?? 7,
      overallGrade: initialProfile.overallGrade ?? 89.2,
      streakDays: initialProfile.streakDays ?? 7,
    }),
    [initialProfile]
  );

  const [activeTab, setActiveTab] = useState(initialTab || 'general');
  const [settings, setSettings] = useState(initialMergedSettings);
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify({ settings: initialMergedSettings, profile: initialCleanProfile })
  );
  const [profile, setProfile] = useState(initialCleanProfile);
  const [activeSessions, setActiveSessions] = useState(initialSessions);
  const [subjects, setSubjects] = useState(initialSubjects);
  const [activityLogs, setActivityLogs] = useState(initialActivityLogs);

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [achievementToast, setAchievementToast] = useState(null);
  const [ambientPlaying, setAmbientPlaying] = useState(false);

  // Live Pomodoro timer state (persists across tabs when general.persistentStudyTimer is enabled!)
  const [timerState, setTimerState] = useState(() => ({
    mode: 'focus',
    running: false,
    secondsLeft: (initialMergedSettings.game.pomodoro.focusMinutes || 25) * 60,
  }));

  const toastTimerRef = useRef(null);
  const achievementTimerRef = useRef(null);

  const showToast = useCallback((message, tone = 'info') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, tone, id: Date.now() });
    toastTimerRef.current = setTimeout(() => setToast(null), 4200);
  }, []);

  const triggerAchievementPopup = useCallback((payload) => {
    if (achievementTimerRef.current) clearTimeout(achievementTimerRef.current);
    setAchievementToast({ ...payload, id: Date.now() });
    achievementTimerRef.current = setTimeout(() => setAchievementToast(null), 4800);
  }, []);

  const handleUiClick = useCallback(() => {
    if (settings.game.cosmetics.uiSoundEffects) {
      playUiClick();
    }
  }, [settings.game.cosmetics.uiSoundEffects]);

  // Clean up timers & ambient audio on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (achievementTimerRef.current) clearTimeout(achievementTimerRef.current);
      stopAmbientFocusAudio();
    };
  }, []);

  // Restart ambient audio smoothly if preset changes while playing
  useEffect(() => {
    if (ambientPlaying) {
      startAmbientFocusAudio(settings.game.pomodoro.backgroundAudioPreset || 'warm-study');
    }
  }, [ambientPlaying, settings.game.pomodoro.backgroundAudioPreset]);

  // Pause timer when navigating off Pomodoro tab if "Persistent study timer" is disabled
  function handleSwitchTab(nextTab) {
    handleUiClick();
    if (
      activeTab === 'pomodoro-timer' &&
      nextTab !== 'pomodoro-timer' &&
      timerState.running &&
      !settings.general.persistentStudyTimer
    ) {
      setTimerState((prev) => ({ ...prev, running: false }));
      showToast('Study timer paused because "Persistent study timer" is turned off.', 'info');
    }
    setActiveTab(nextTab);
    try {
      const nextUrl = new URL(window.location.href);
      nextUrl.pathname = '/Settings';
      nextUrl.searchParams.set('tab', nextTab);
      window.history.replaceState({}, '', nextUrl.toString());
    } catch {
      // Ignore history API issues
    }
  }

  // Pomodoro tick & completion handling
  const handleTimerComplete = useCallback(
    (completedMode) => {
      const pomo = settings.game.pomodoro;
      if (pomo.playCompletionChime) {
        playCompletionChime();
      }

      if (completedMode === 'focus') {
        if (settings.general.autoCheckDailyQuests) {
          showToast('Focus session complete! Matching Daily Quest checked off automatically (+50 XP).', 'success');
        } else {
          showToast('Focus session complete! Time for a short break.', 'success');
        }
        if (settings.game.cosmetics.achievementPopups) {
          if (settings.game.cosmetics.uiSoundEffects) playAchievementFanfare();
          triggerAchievementPopup({
            title: 'Focus Streak Complete',
            subtitle: `Finished a ${pomo.focusMinutes}-minute Pomodoro study session`,
          });
        }
      } else {
        showToast('Break finished! Ready for your next focus session.', 'info');
      }

      const nextMode = completedMode === 'focus' ? 'short-break' : 'focus';
      const nextMinutes =
        nextMode === 'focus'
          ? pomo.focusMinutes
          : nextMode === 'short-break'
            ? pomo.shortBreakMinutes
            : pomo.longBreakMinutes;

      setTimerState({
        mode: nextMode,
        running: Boolean(pomo.autoStartBreaksAndSessions),
        secondsLeft: nextMinutes * 60,
      });
    },
    [
      settings.game.pomodoro,
      settings.general.autoCheckDailyQuests,
      settings.game.cosmetics.achievementPopups,
      settings.game.cosmetics.uiSoundEffects,
      showToast,
      triggerAchievementPopup,
    ]
  );

  useEffect(() => {
    if (!timerState.running) return undefined;

    const interval = setInterval(() => {
      setTimerState((prev) => {
        if (!prev.running) return prev;
        if (prev.secondsLeft <= 1) {
          setTimeout(() => handleTimerComplete(prev.mode), 0);
          return { ...prev, running: false, secondsLeft: 0 };
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timerState.running, handleTimerComplete]);

  function handleTimerAction(action, payload) {
    const pomo = settings.game.pomodoro;
    const durationFor = (mode) =>
      mode === 'focus'
        ? pomo.focusMinutes
        : mode === 'short-break'
          ? pomo.shortBreakMinutes
          : pomo.longBreakMinutes;

    if (action === 'start') {
      setTimerState((prev) => ({ ...prev, running: true }));
      if (pomo.backgroundFocusAudio && !ambientPlaying) {
        startAmbientFocusAudio(pomo.backgroundAudioPreset || 'warm-study');
        setAmbientPlaying(true);
      }
    } else if (action === 'pause') {
      setTimerState((prev) => ({ ...prev, running: false }));
    } else if (action === 'reset') {
      setTimerState((prev) => ({
        ...prev,
        running: false,
        secondsLeft: durationFor(prev.mode) * 60,
      }));
    } else if (action === 'mode') {
      setTimerState({
        mode: payload,
        running: false,
        secondsLeft: durationFor(payload) * 60,
      });
    } else if (action === 'sync-duration') {
      const { field, mins } = payload;
      setTimerState((prev) => {
        if (prev.running) return prev;
        const matches =
          (field === 'focusMinutes' && prev.mode === 'focus') ||
          (field === 'shortBreakMinutes' && prev.mode === 'short-break') ||
          (field === 'longBreakMinutes' && prev.mode === 'long-break');
        return matches ? { ...prev, secondsLeft: mins * 60 } : prev;
      });
    } else if (action === 'complete-now') {
      handleTimerComplete(timerState.mode);
    }
  }

  function handleToggleAmbientPreview(nextPlaying) {
    if (nextPlaying) {
      startAmbientFocusAudio(settings.game.pomodoro.backgroundAudioPreset || 'warm-study');
      setAmbientPlaying(true);
      showToast('Playing background focus audio preview.', 'info');
    } else {
      stopAmbientFocusAudio();
      setAmbientPlaying(false);
    }
  }

  // Live Keyboard Shortcuts ('N' = New Task, 'G' = Record Grade) when enabled in General
  useEffect(() => {
    if (!settings.general.enableKeyboardShortcuts) return undefined;

    function onKeyDown(e) {
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        handleUiClick();
        showToast('Hotkey [N]: Quick New Task shortcut is active!', 'info');
      } else if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        handleUiClick();
        showToast('Hotkey [G]: Quick Record Grade shortcut is active!', 'info');
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settings.general.enableKeyboardShortcuts, handleUiClick, showToast]);

  // Check Computation Weights validation across all customized subjects
  const weightValidationError = useMemo(() => {
    const map = settings.academic.weightsBySubject || {};
    for (const [subjectKey, list] of Object.entries(map)) {
      if (!Array.isArray(list)) continue;
      const sum = Math.round(
        list.reduce((acc, item) => acc + (Number(item.weight) || 0), 0) * 100
      ) / 100;
      if (sum !== 100) {
        const subjectLabel =
          subjectKey === 'default'
            ? 'Default (All Subjects)'
            : subjects.find((s) => s.id === subjectKey)?.name || subjectKey;
        return `Computation Weight for "${subjectLabel}" totals ${sum}% (must be 100%).`;
      }
    }
    return null;
  }, [settings.academic.weightsBySubject, subjects]);

  const currentSnapshot = useMemo(
    () => JSON.stringify({ settings, profile }),
    [settings, profile]
  );
  const hasUnsavedChanges = currentSnapshot !== savedSnapshot;

  async function handleSaveAll() {
    if (weightValidationError) {
      showToast(weightValidationError, 'error');
      setActiveTab('academic-preferences');
      return;
    }

    setSaving(true);
    try {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      } catch {
        // Ignore storage errors
      }

      const res = await fetch(urls.saveSettingsApi || '/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: profile.displayName,
          usernameHandle: profile.usernameHandle,
          email: profile.email,
          settings,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        showToast(data.message || 'Could not save settings.', 'error');
        return;
      }

      setSavedSnapshot(JSON.stringify({ settings, profile }));
      showToast(data.message || 'Settings saved!', 'success');
    } catch {
      showToast('Could not connect to server — changes saved locally in this browser.', 'info');
      setSavedSnapshot(JSON.stringify({ settings, profile }));
    } finally {
      setSaving(false);
    }
  }

  function handleDiscardChanges() {
    try {
      const parsed = JSON.parse(savedSnapshot);
      setSettings(parsed.settings);
      setProfile(parsed.profile);
      showToast('Discarded unsaved changes.', 'info');
    } catch {
      // Ignore parse issues
    }
  }

  function handleResetTabDefaults() {
    const defaults = cloneDefaults();
    setSettings((prev) => {
      if (activeTab === 'general') {
        return { ...prev, general: defaults.general };
      }
      if (activeTab === 'academic-preferences') {
        return { ...prev, academic: defaults.academic };
      }
      if (activeTab === 'pomodoro-timer') {
        return { ...prev, game: { ...prev.game, pomodoro: defaults.game.pomodoro } };
      }
      if (activeTab === 'daily-quests-xp') {
        return { ...prev, game: { ...prev.game, dailyQuests: defaults.game.dailyQuests } };
      }
      if (activeTab === 'cosmetics-effects') {
        return {
          ...prev,
          game: {
            ...prev.game,
            cosmetics: defaults.game.cosmetics,
            friendVisibility: defaults.game.friendVisibility,
          },
        };
      }
      if (activeTab === 'my-account') {
        return { ...prev, account: defaults.account };
      }
      return prev;
    });
    showToast('Restored default values for this tab. Click Save Changes to persist.', 'info');
  }

  function handleSemesterResetComplete({ semester, schoolYearStart, schoolYearEnd }) {
    setProfile((prev) => ({ ...prev, overallGrade: 0 }));
    setSubjects((prev) =>
      prev.map((s) => ({ ...s, currentGrade: 0, status: 'New Term' }))
    );
    setActivityLogs([]);
    setSettings((prev) => ({
      ...prev,
      academic: {
        ...prev.academic,
        semester: semester || prev.academic.semester,
        schoolYearStart: schoolYearStart || prev.academic.schoolYearStart,
        schoolYearEnd: schoolYearEnd || prev.academic.schoolYearEnd,
      },
    }));
  }

  const timerClockLabel = `${String(Math.floor(timerState.secondsLeft / 60)).padStart(2, '0')}:${String(
    timerState.secondsLeft % 60
  ).padStart(2, '0')}`;

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#FFF9ED] text-[#2C293E]">
      {/* Top Navbar matching Figma #374:476 */}
      <SettingsNavbar
        profile={profile}
        characterClass={characterClass}
        isAuthenticated={isAuthenticated}
        urls={urls}
        onSelectAccountTab={() => handleSwitchTab('my-account')}
        onNotify={showToast}
        onUiClick={handleUiClick}
      />

      {/* Settings Sub-Header Strip matching Figma #374:1074 & #374:1033 */}
      <div className="w-full bg-[#FFE9C0] border-b border-[#756046] px-6 sm:px-10 lg:px-11 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-[28px] sm:text-[31px] font-bold leading-[38px] tracking-[-0.0226em] text-[#2C293E]">
            Settings
          </h1>
          <span
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold border ${
              dbConnected
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-[#FFF9ED] text-[#756046] border-[#CCBA9D]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                dbConnected ? 'bg-emerald-500' : 'bg-[#F77D31]'
              }`}
            />
            {dbConnected ? 'MySQL Synced' : 'Preview Mode'}
          </span>
        </div>

        {/* Live persistent timer pill when running on another tab */}
        {timerState.running && activeTab !== 'pomodoro-timer' && (
          <button
            type="button"
            onClick={() => handleSwitchTab('pomodoro-timer')}
            className="inline-flex items-center gap-2 rounded-full border border-[#544F72] bg-[#2C293E] px-3.5 py-1 text-[13px] font-semibold text-[#FFE9C0] shadow-xs hover:bg-[#3E3A57] cursor-pointer transition-colors"
          >
            <span className="h-2 w-2 rounded-full bg-[#F77D31] animate-pulse" />
            <span>
              {timerState.mode === 'focus' ? 'Focus' : 'Break'}: {timerClockLabel}
            </span>
          </button>
        )}
      </div>

      {/* Main Two-Column Settings Layout (Sand Sidebar Left + Divided Cream Content Right) */}
      <div className="flex-1 flex flex-col lg:flex-row w-full">
        {/* Left Sand Sidebar matching Figma #374:1018 */}
        <aside
          aria-label="Settings sections"
          className="w-full lg:w-[320px] xl:w-[360px] shrink-0 bg-[#FFE9C0] border-b lg:border-b-0 lg:border-r border-[#2C293E]/85 px-5 py-7"
        >
          <div className="space-y-7">
            {SIDEBAR_GROUPS.map((group) => (
              <div key={group.label}>
                <div className="px-1 text-[11px] font-normal leading-[16.5px] text-[#756046]">
                  {group.label}
                </div>
                <div className="mt-1.5 mb-2 border-t border-[#9C855F]" />
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => handleSwitchTab(item.id)}
                        className={`flex w-full items-center justify-between h-[44px] rounded-[10px] px-5 text-left text-[19px] sm:text-[20px] font-medium leading-[26px] tracking-[-0.0226em] transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#AF9B77] text-[#1F1C2E] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
                            : 'bg-transparent text-[#544F72] hover:bg-[#F3D8A8]/80 hover:text-[#2C293E]'
                        }`}
                      >
                        <span className="truncate">{item.label}</span>
                        {item.id === 'academic-preferences' && weightValidationError && (
                          <span
                            title="Computation weights must total 100%"
                            className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#B42318]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Right Content Column + Bottom Sand Footer Bar */}
        <div className="flex-1 min-w-0 flex flex-col bg-[#FFF9ED]">
          <main className="flex-1 w-full max-w-[1040px] px-5 sm:px-9 lg:px-10 pt-6 pb-12">
            {activeTab === 'my-account' && (
              <MyAccountTab
                profile={profile}
                onProfileChange={(patch) => setProfile((prev) => ({ ...prev, ...patch }))}
                characterClass={characterClass}
                settings={settings}
                onSettingsChange={setSettings}
                activeSessions={activeSessions}
                onSessionsChange={setActiveSessions}
                subjects={subjects}
                activityLogs={activityLogs}
                isAuthenticated={isAuthenticated}
                dbConnected={dbConnected}
                urls={urls}
                onNotify={showToast}
                onSemesterResetComplete={handleSemesterResetComplete}
                onUiClick={handleUiClick}
              />
            )}

            {activeTab === 'general' && (
              <GeneralTab
                settings={settings}
                onSettingsChange={setSettings}
                email={profile.email}
                onNotify={showToast}
                onUiClick={handleUiClick}
              />
            )}

            {activeTab === 'academic-preferences' && (
              <AcademicPreferencesTab
                settings={settings}
                onSettingsChange={setSettings}
                subjects={subjects}
                confirmationPrompts={settings.general.confirmationPrompts}
                onNotify={showToast}
                onUiClick={handleUiClick}
              />
            )}

            {activeTab === 'pomodoro-timer' && (
              <PomodoroTimerTab
                settings={settings}
                onSettingsChange={setSettings}
                timerState={timerState}
                onTimerAction={handleTimerAction}
                ambientPlaying={ambientPlaying}
                onToggleAmbientPreview={handleToggleAmbientPreview}
                onNotify={showToast}
                onUiClick={handleUiClick}
              />
            )}

            {activeTab === 'daily-quests-xp' && (
              <DailyQuestsXpTab
                settings={settings}
                onSettingsChange={setSettings}
                subjects={subjects}
                onNotify={showToast}
                onUiClick={handleUiClick}
              />
            )}

            {activeTab === 'cosmetics-effects' && (
              <CosmeticsEffectsTab
                settings={settings}
                onSettingsChange={setSettings}
                profile={profile}
                characterClass={characterClass}
                onTriggerAchievementPreview={triggerAchievementPopup}
                onNotify={showToast}
                onUiClick={handleUiClick}
              />
            )}
          </main>

          {/* Bottom Bar matching Figma #374:1027 (#FFE9C0, 84px, #9C855F top border) */}
          <footer className="sticky bottom-0 z-30 min-h-[76px] w-full bg-[#FFE9C0]/95 backdrop-blur-xs border-t border-[#9C855F] px-5 sm:px-9 lg:px-10 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 text-[13.5px]">
              {weightValidationError ? (
                <span className="font-semibold text-[#B42318]">{weightValidationError}</span>
              ) : hasUnsavedChanges ? (
                <span className="font-medium text-[#756046]">
                  You have unsaved changes in Settings.
                </span>
              ) : (
                <span className="text-[#756046]">All changes saved.</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <SettingsButton
                variant="secondary"
                onUiClick={handleUiClick}
                onClick={handleResetTabDefaults}
              >
                Reset Tab Defaults
              </SettingsButton>

              {hasUnsavedChanges && (
                <SettingsButton
                  variant="secondary"
                  onUiClick={handleUiClick}
                  onClick={handleDiscardChanges}
                >
                  Discard
                </SettingsButton>
              )}

              <SettingsButton
                variant="primary"
                disabled={saving || Boolean(weightValidationError)}
                onUiClick={handleUiClick}
                onClick={handleSaveAll}
                className="px-5"
              >
                {saving ? 'Saving…' : 'Save Changes'}
              </SettingsButton>
            </div>
          </footer>
        </div>
      </div>

      {/* Feedback Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-24 right-5 z-50 max-w-[400px] rounded-[12px] border px-4 py-3 text-[13.5px] font-medium shadow-[0_14px_32px_rgba(44,41,62,0.22)] animate-enter ${
            toast.tone === 'success'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : toast.tone === 'error'
                ? 'border-[#DC8A83] bg-[#FFF1F0] text-[#912018]'
                : 'border-[#756046] bg-[#FFF9ED] text-[#2C293E]'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss message"
              className="text-current/60 hover:text-current font-bold cursor-pointer"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Achievement Celebration Pop-up */}
      {achievementToast && (
        <div
          role="status"
          className="fixed top-24 right-5 z-50 w-[340px] rounded-[14px] border-2 border-[#FEB345] bg-[#2C293E] p-4 text-white shadow-[0_18px_40px_rgba(44,41,62,0.35)] animate-enter"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FEB345] text-[#2C293E] font-black text-lg shadow-sm">
              ★
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#FEB345]">
                Achievement Unlocked
              </div>
              <div className="text-[15px] font-bold truncate">{achievementToast.title}</div>
              <div className="text-[12.5px] text-[#FFE9C0]/85">{achievementToast.subtitle}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
