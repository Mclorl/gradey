import React, { useMemo } from 'react';
import {
  SettingsButton,
  SettingsCheckbox,
  SettingsRow,
  SettingsSection,
  SettingsSelect,
  SettingsToggle,
} from './SettingsControls';

const REMINDER_LEAD_OPTIONS = [
  { value: 'due-date', label: 'On due date' },
  { value: '1-day', label: '1 day before' },
  { value: '2-days', label: '2 days before' },
  { value: '3-days', label: '3 days before' },
  { value: '1-week', label: '1 week before' },
];

const LANGUAGE_OPTIONS = [
  { value: 'en-US', label: 'English (US)' },
  { value: 'en-GB', label: 'English (UK)' },
  { value: 'fil-PH', label: 'Filipino (Tagalog)' },
  { value: 'es-ES', label: 'Español' },
  { value: 'ja-JP', label: '日本語 (Japanese)' },
  { value: 'ko-KR', label: '한국어 (Korean)' },
];

const TIME_FORMAT_OPTIONS = [
  { value: '12h', label: '12-hour' },
  { value: '24h', label: '24-hour' },
];

const DATE_FORMAT_OPTIONS = [
  { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
  { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' },
];

const TIMEZONE_OPTIONS = [
  { value: 'Asia/Manila', label: 'Asia/Manila (UTC+8)' },
  { value: 'UTC', label: 'UTC (UTC+0)' },
  { value: 'America/New_York', label: 'New York (UTC-5)' },
  { value: 'America/Los_Angeles', label: 'Los Angeles (UTC-8)' },
  { value: 'Europe/London', label: 'London (UTC+0)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (UTC+9)' },
  { value: 'Australia/Sydney', label: 'Sydney (UTC+10)' },
];

const STARTUP_PAGE_OPTIONS = [
  { value: 'home', label: 'Home' },
  { value: 'gradey-journey', label: 'Gradey Journey' },
  { value: 'grades', label: 'Grades' },
];

const COMPLETED_TASKS_OPTIONS = [
  { value: 'move-bottom', label: 'Move to bottom of list' },
  { value: 'hide-24h', label: 'Hide after 24 hours' },
  { value: 'keep-in-place', label: 'Keep in place' },
];

export default function GeneralTab({
  settings,
  onSettingsChange,
  email,
  onNotify,
  onUiClick,
}) {
  const general = settings.general;
  const notif = general.notifications;

  function updateGeneral(patch) {
    onSettingsChange((prev) => ({
      ...prev,
      general: {
        ...prev.general,
        ...patch,
      },
    }));
  }

  function updateNotif(key, value) {
    onSettingsChange((prev) => ({
      ...prev,
      general: {
        ...prev.general,
        notifications: {
          ...prev.general.notifications,
          [key]: value,
        },
      },
    }));
  }

  async function handleDesktopToggle(nextValue) {
    if (!nextValue) {
      updateGeneral({ desktopNotification: false });
      return;
    }

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        try {
          const perm = await Notification.requestPermission();
          if (perm === 'denied') {
            onNotify(
              'Browser blocked desktop notifications. Preference enabled in Gradey — allow notifications in browser site settings to receive OS alerts.',
              'info'
            );
          } else if (perm === 'granted') {
            new Notification('Gradey Desktop Alerts Enabled', {
              body: 'You will now be notified whenever your grades or deadlines need attention.',
            });
          }
        } catch {
          // Ignore permission prompt errors
        }
      } else if (Notification.permission === 'denied') {
        onNotify(
          'Browser desktop notifications are currently blocked. Enable them in your browser site permissions.',
          'info'
        );
      }
    }

    updateGeneral({ desktopNotification: true });
  }

  function sendTestDesktopNotification() {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('Gradey Reminder Preview', {
        body: 'Discrete Mathematics quiz is coming up — stay on target!',
      });
      onNotify('Sent test desktop notification!', 'success');
    } else {
      onNotify('Preview alert: "Discrete Mathematics quiz is coming up — stay on target!"', 'info');
    }
  }

  const formattedNowPreview = useMemo(() => {
    try {
      const now = new Date();
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: general.timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: general.timeFormat === '12h',
      }).formatToParts(now);

      const get = (type) => parts.find((p) => p.type === type)?.value || '';
      const year = get('year');
      const month = get('month');
      const day = get('day');
      const hour = get('hour');
      const minute = get('minute');
      const dayPeriod = get('dayPeriod');

      const dateStr =
        general.dateFormat === 'DD/MM/YYYY'
          ? `${day}/${month}/${year}`
          : general.dateFormat === 'YYYY-MM-DD'
            ? `${year}-${month}-${day}`
            : `${month}/${day}/${year}`;

      const timeStr = general.timeFormat === '12h' ? `${hour}:${minute} ${dayPeriod}` : `${hour}:${minute}`;
      return `${dateStr} • ${timeStr}`;
    } catch {
      return 'Preview unavailable';
    }
  }, [general.dateFormat, general.timeFormat, general.timeZone]);

  return (
    <div>
      {/* Page Title matching Figma "General" */}
      <div className="border-b border-[#CCBA9D] pb-2.5">
        <h1 className="pl-2.5 text-[25px] font-bold leading-[33px] tracking-[-0.0226em] text-[#2C293E]">
          General
        </h1>
      </div>

      {/* Section 1: Notifications & Reminders */}
      <SettingsSection title="Notifications & Reminders" first>
        {/* Notify me about... (2-column 3x2 checkboxes matching Figma) */}
        <div>
          <div className="text-[16px] font-medium leading-[24px] text-[#2C293E]">
            Notify me about...
          </div>
          <div className="mt-3.5 pl-2 sm:pl-4 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-3 max-w-[600px]">
            <SettingsCheckbox
              id="notif-task-deadline"
              checked={notif.taskDeadline}
              onChange={(v) => updateNotif('taskDeadline', v)}
              label="Task deadline"
              onUiClick={onUiClick}
            />
            <SettingsCheckbox
              id="notif-achievements"
              checked={notif.achievements}
              onChange={(v) => updateNotif('achievements', v)}
              label="Achievements"
              onUiClick={onUiClick}
            />
            <SettingsCheckbox
              id="notif-upcoming-exam"
              checked={notif.upcomingExamination}
              onChange={(v) => updateNotif('upcomingExamination', v)}
              label="Upcoming examination"
              onUiClick={onUiClick}
            />
            <SettingsCheckbox
              id="notif-low-grade"
              checked={notif.lowGradeAlerts}
              onChange={(v) => updateNotif('lowGradeAlerts', v)}
              label="Low-grade alerts"
              onUiClick={onUiClick}
            />
            <SettingsCheckbox
              id="notif-daily-quests"
              checked={notif.dailyQuests}
              onChange={(v) => updateNotif('dailyQuests', v)}
              label="Daily quests"
              onUiClick={onUiClick}
            />
            <SettingsCheckbox
              id="notif-study-timer"
              checked={notif.studyTimerAlerts}
              onChange={(v) => updateNotif('studyTimerAlerts', v)}
              label="Study timer / break alerts"
              onUiClick={onUiClick}
            />
          </div>
        </div>

        {/* Reminder Lead-Time */}
        <SettingsRow
          title="Reminder Lead-Time"
          description="Choose when deadline and exam alerts trigger before the due date"
          control={
            <SettingsSelect
              id="general-reminder-lead"
              ariaLabel="Reminder Lead-Time"
              value={general.reminderLeadTime}
              onChange={(v) => updateGeneral({ reminderLeadTime: v })}
              options={REMINDER_LEAD_OPTIONS}
              className="w-full sm:w-[247px]"
              onUiClick={onUiClick}
            />
          }
        />

        {/* Desktop Notification Toggle */}
        <SettingsRow
          title="Desktop Notification"
          description="Receive Desktop notifications whenever your grades require your attention"
          control={
            <div className="flex items-center gap-3">
              {general.desktopNotification && (
                <SettingsButton
                  variant="secondary"
                  onUiClick={onUiClick}
                  onClick={sendTestDesktopNotification}
                  className="text-[12.5px] px-3 py-1"
                >
                  Test Alert
                </SettingsButton>
              )}
              <SettingsToggle
                id="general-desktop-notif"
                ariaLabel="Desktop Notification"
                checked={general.desktopNotification}
                onChange={handleDesktopToggle}
                onUiClick={onUiClick}
              />
            </div>
          }
        />

        {/* Email Notification Toggle */}
        <SettingsRow
          title="Email Notification"
          description={`Receive Email notifications whenever your grades require your attention${
            email ? ` (${email})` : ''
          }`}
          control={
            <SettingsToggle
              id="general-email-notif"
              ariaLabel="Email Notification"
              checked={general.emailNotification}
              onChange={(v) => updateGeneral({ emailNotification: v })}
              onUiClick={onUiClick}
            />
          }
        />
      </SettingsSection>

      {/* Section 2: Language & Region */}
      <SettingsSection title="Language & Region">
        {/* Language */}
        <SettingsRow
          title="Language"
          description="Choose your preferred interface language"
          control={
            <SettingsSelect
              id="general-language"
              ariaLabel="Language"
              value={general.language}
              onChange={(v) => updateGeneral({ language: v })}
              options={LANGUAGE_OPTIONS}
              className="w-full sm:w-[247px]"
              onUiClick={onUiClick}
            />
          }
        />

        {/* Time & Date (Time format, Date format, Time Zone) */}
        <SettingsRow
          title="Time & Date"
          description="Choose your preferred Time & Date format and Time Zone (Daily Quests and XP caps reset accurately at midnight)"
          align="start"
          control={
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label
                  htmlFor="general-time-format"
                  className="block mb-1 text-[14px] font-medium text-[#2C293E]"
                >
                  Time format
                </label>
                <SettingsSelect
                  id="general-time-format"
                  value={general.timeFormat}
                  onChange={(v) => updateGeneral({ timeFormat: v })}
                  options={TIME_FORMAT_OPTIONS}
                  className="w-[116px]"
                  onUiClick={onUiClick}
                />
              </div>
              <div>
                <label
                  htmlFor="general-date-format"
                  className="block mb-1 text-[14px] font-medium text-[#2C293E]"
                >
                  Date
                </label>
                <SettingsSelect
                  id="general-date-format"
                  value={general.dateFormat}
                  onChange={(v) => updateGeneral({ dateFormat: v })}
                  options={DATE_FORMAT_OPTIONS}
                  className="w-[134px]"
                  onUiClick={onUiClick}
                />
              </div>
              <div>
                <label
                  htmlFor="general-timezone"
                  className="block mb-1 text-[14px] font-medium text-[#2C293E]"
                >
                  Time zone
                </label>
                <SettingsSelect
                  id="general-timezone"
                  value={general.timeZone}
                  onChange={(v) => updateGeneral({ timeZone: v })}
                  options={TIMEZONE_OPTIONS}
                  className="w-[188px]"
                  onUiClick={onUiClick}
                />
              </div>
            </div>
          }
        >
          <div className="inline-flex items-center gap-2 rounded-[8px] border border-[#E5D3B3] bg-[#FFF4DC]/80 px-3 py-1.5 text-[12.5px] text-[#756046]">
            <span className="font-semibold text-[#2C293E]">Preview:</span>
            <span>{formattedNowPreview}</span>
            <span className="text-[#CCBA9D]">|</span>
            <span>Daily XP resets at 00:00 ({general.timeZone})</span>
          </div>
        </SettingsRow>
      </SettingsSection>

      {/* Section 3: Application Behavior */}
      <SettingsSection title="Application Behavior">
        {/* Default Startup Page */}
        <SettingsRow
          title="Default Startup Page"
          description="Choose which screen opens when you log in to Gradey"
          control={
            <SettingsSelect
              id="general-startup-page"
              ariaLabel="Default Startup Page"
              value={general.defaultStartupPage}
              onChange={(v) => updateGeneral({ defaultStartupPage: v })}
              options={STARTUP_PAGE_OPTIONS}
              className="w-full sm:w-[247px]"
              onUiClick={onUiClick}
            />
          }
        />

        {/* Completed Tasks Display */}
        <SettingsRow
          title="Completed Tasks Display"
          description="Choose how finished tasks behave in your planner"
          control={
            <SettingsSelect
              id="general-completed-tasks"
              ariaLabel="Completed Tasks Display"
              value={general.completedTasksDisplay}
              onChange={(v) => updateGeneral({ completedTasksDisplay: v })}
              options={COMPLETED_TASKS_OPTIONS}
              className="w-full sm:w-[247px]"
              onUiClick={onUiClick}
            />
          }
        />

        {/* Auto-calculate subject averages */}
        <SettingsRow
          title="Auto-calculate subject averages"
          description="Update grade averages instantly as soon as scores are inputted"
          control={
            <SettingsCheckbox
              id="general-auto-calc"
              checked={general.autoCalculateAverages}
              onChange={(v) => updateGeneral({ autoCalculateAverages: v })}
              onUiClick={onUiClick}
            />
          }
        />

        {/* Check off Daily Quests automatically */}
        <SettingsRow
          title="Check off Daily Quests automatically"
          description="Mark Daily quests as done immediately upon completing a study timer session"
          control={
            <SettingsCheckbox
              id="general-auto-quests"
              checked={general.autoCheckDailyQuests}
              onChange={(v) => updateGeneral({ autoCheckDailyQuests: v })}
              onUiClick={onUiClick}
            />
          }
        />

        {/* Persistent study timer */}
        <SettingsRow
          title="Persistent study timer"
          description="Keep the Pomodoro timer running continuously when switching tabs or pages"
          control={
            <SettingsCheckbox
              id="general-persistent-timer"
              checked={general.persistentStudyTimer}
              onChange={(v) => updateGeneral({ persistentStudyTimer: v })}
              onUiClick={onUiClick}
            />
          }
        />

        {/* Enable keyboard shortcuts */}
        <SettingsRow
          title="Enable keyboard shortcuts"
          description="Use hotkeys like 'N' for a new task and 'G' to record a grade"
          control={
            <SettingsCheckbox
              id="general-keyboard-shortcuts"
              checked={general.enableKeyboardShortcuts}
              onChange={(v) => updateGeneral({ enableKeyboardShortcuts: v })}
              onUiClick={onUiClick}
            />
          }
        />

        {/* Confirmation Prompts */}
        <SettingsRow
          title="Confirmation Prompts"
          description="Show confirmation pop-ups when deleting a recorded grade or activity"
          control={
            <SettingsCheckbox
              id="general-confirm-prompts"
              checked={general.confirmationPrompts}
              onChange={(v) => updateGeneral({ confirmationPrompts: v })}
              onUiClick={onUiClick}
            />
          }
        />
      </SettingsSection>
    </div>
  );
}
