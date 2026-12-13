import React, { useState } from 'react';
import {
  SettingsButton,
  SettingsInput,
  SettingsModal,
  SettingsRow,
  SettingsSection,
  SettingsSelect,
} from './SettingsControls';

export default function MyAccountTab({
  profile,
  onProfileChange,
  characterClass,
  settings,
  onSettingsChange,
  activeSessions,
  onSessionsChange,
  subjects,
  activityLogs,
  isAuthenticated,
  dbConnected,
  urls,
  onNotify,
  onSemesterResetComplete,
  onUiClick,
}) {
  // Change Password modal state
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  // Customize Character modal (ignored tab notice)
  const [customizeModalOpen, setCustomizeModalOpen] = useState(false);

  // Session revocation state
  const [revokingId, setRevokingId] = useState(null);

  // Reset Semester modal state
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [resetSemesterValue, setResetSemesterValue] = useState(
    settings.academic.semester === '1st Semester' ? '2nd Semester' : '1st Semester'
  );
  const [resetYearStart, setResetYearStart] = useState(settings.academic.schoolYearStart || '2026');
  const [resetYearEnd, setResetYearEnd] = useState(settings.academic.schoolYearEnd || '2027');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState('');

  // Delete Account modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const particlesEnabled = settings.game.cosmetics.particleAnimations;

  async function handleChangePasswordSubmit(e) {
    e.preventDefault();
    setPasswordError('');

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setPasswordLoading(true);
    try {
      const res = await fetch(urls.changePasswordApi || '/api/settings/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setPasswordError(data.message || 'Could not change password.');
        return;
      }

      setPasswordModalOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onNotify(data.message || 'Password updated successfully.', 'success');
    } catch {
      setPasswordError('Network error while updating password.');
    } finally {
      setPasswordLoading(false);
    }
  }

  async function handleRevokeSession(sessionId) {
    setRevokingId(sessionId);
    try {
      const res = await fetch(urls.revokeSessionApi || '/api/settings/sessions/revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        onSessionsChange(data.sessions);
        onNotify(data.message || 'Session signed out.', 'success');
      } else {
        onNotify(data.message || 'Could not sign out session.', 'error');
      }
    } catch {
      onNotify('Could not reach server to revoke session.', 'error');
    } finally {
      setRevokingId(null);
    }
  }

  function handleExportCsv() {
    const csvUrl = urls.exportCsvApi || '/api/settings/export/csv';
    const link = document.createElement('a');
    link.href = csvUrl;
    link.download = `gradey-semester-export-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify('Downloading semester grades & activity logs (CSV)...', 'success');
  }

  function handleExportPdf() {
    const printWindow = window.open('', '_blank', 'width=900,height=720');
    if (!printWindow) {
      onNotify('Please allow pop-ups to export the printable PDF report.', 'error');
      return;
    }

    const scaleLabel =
      settings.academic.gradingScale === 'grade-point'
        ? settings.academic.gradePointFormat === 'us-4-0'
          ? '4.0 GPA Scale'
          : '1.00–5.00 Grade Point Scale'
        : 'Percentage Scale (0–100%)';

    const subjectRows = (subjects || [])
      .map(
        (s) => `
          <tr>
            <td>${escapeHtml(s.name)}</td>
            <td style="text-align:right;font-weight:600;">${Number(s.currentGrade).toFixed(1)}%</td>
            <td style="text-align:right;">${Number(s.targetGrade).toFixed(1)}%</td>
            <td>${escapeHtml(s.nextMilestone)}</td>
            <td>${escapeHtml(s.status)}</td>
          </tr>
        `
      )
      .join('');

    const logRows =
      (activityLogs || []).length > 0
        ? activityLogs
            .map(
              (log) => `
                <tr>
                  <td>${escapeHtml(log.date)}</td>
                  <td>${escapeHtml(log.activity)}</td>
                  <td>${escapeHtml(log.subject)}</td>
                  <td style="text-align:right;font-weight:600;color:#756046;">+${log.xpEarned} XP</td>
                </tr>
              `
            )
            .join('')
        : '<tr><td colspan="4" style="text-align:center;color:#9C855F;">No activity logs recorded for this term yet.</td></tr>';

    printWindow.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Gradey Semester Report — ${escapeHtml(profile.displayName)}</title>
  <style>
    body { font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif; color: #2C293E; background: #FFF9ED; margin: 0; padding: 32px; }
    .sheet { max-width: 820px; margin: 0 auto; background: #FFFFFF; border: 1px solid #CCBA9D; border-radius: 14px; padding: 32px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #FFE9C0; padding-bottom: 18px; margin-bottom: 24px; }
    h1 { margin: 0; font-size: 26px; color: #2C293E; }
    .meta { font-size: 13px; color: #756046; margin-top: 4px; }
    .pill { background: #FFE9C0; color: #2C293E; padding: 8px 14px; border-radius: 10px; font-weight: 700; font-size: 14px; }
    h2 { font-size: 17px; margin: 24px 0 10px; padding-bottom: 6px; border-bottom: 1px solid #CCBA9D; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { padding: 9px 10px; border-bottom: 1px solid #EFE4CE; text-align: left; }
    th { background: #FFF3D1; color: #544F72; font-weight: 600; }
    .footer { margin-top: 28px; font-size: 11px; color: #9C855F; text-align: center; }
    @media print { body { background: #FFFFFF; padding: 0; } .sheet { border: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <h1>Gradey Semester Report</h1>
        <div class="meta">${escapeHtml(profile.displayName)} (@${escapeHtml(profile.usernameHandle)}) • ${escapeHtml(profile.email)}</div>
        <div class="meta">${escapeHtml(settings.academic.semester)} • SY ${escapeHtml(settings.academic.schoolYearStart)}–${escapeHtml(settings.academic.schoolYearEnd)} • ${escapeHtml(scaleLabel)}</div>
      </div>
      <div class="pill">Lv. ${profile.level} • ${profile.xp} XP • Overall ${Number(profile.overallGrade).toFixed(1)}%</div>
    </div>

    <h2>Subject Grades & Targets</h2>
    <table>
      <thead>
        <tr>
          <th>Subject</th>
          <th style="text-align:right;">Current</th>
          <th style="text-align:right;">Target</th>
          <th>Next Milestone</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>${subjectRows}</tbody>
    </table>

    <h2>Activity & XP Log</h2>
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Activity</th>
          <th>Subject</th>
          <th style="text-align:right;">XP</th>
        </tr>
      </thead>
      <tbody>${logRows}</tbody>
    </table>

    <div class="footer">Generated by Gradey on ${new Date().toLocaleString()}</div>
  </div>
  <script>window.onload = function () { setTimeout(function () { window.print(); }, 250); };</script>
</body>
</html>`);
    printWindow.document.close();
    onNotify('Opened printable PDF report. Choose "Save as PDF" in the print dialog.', 'success');
  }

  async function handleResetSemester(e) {
    e.preventDefault();
    setResetError('');
    if (resetConfirmText.trim().toUpperCase() !== 'RESET') {
      setResetError('Please type RESET to confirm wiping semester academic progress.');
      return;
    }

    setResetLoading(true);
    try {
      const res = await fetch(urls.resetSemesterApi || '/api/settings/reset-semester', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          confirmationText: resetConfirmText.trim(),
          newSemester: resetSemesterValue,
          schoolYearStart: resetYearStart,
          schoolYearEnd: resetYearEnd,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setResetError(data.message || 'Could not reset semester.');
        return;
      }

      onSemesterResetComplete({
        semester: data.semester,
        schoolYearStart: data.schoolYearStart,
        schoolYearEnd: data.schoolYearEnd,
      });
      setResetModalOpen(false);
      setResetConfirmText('');
      onNotify(data.message || 'Semester progress reset for the new term.', 'success');
    } catch {
      setResetError('Network error while resetting semester.');
    } finally {
      setResetLoading(false);
    }
  }

  async function handleDeleteAccount(e) {
    e.preventDefault();
    setDeleteError('');
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      setDeleteError('Please type DELETE to confirm permanent account deletion.');
      return;
    }

    if (isAuthenticated && dbConnected && !deletePassword) {
      setDeleteError('Please enter your current password to verify account deletion.');
      return;
    }

    setDeleteLoading(true);
    try {
      const res = await fetch(urls.deleteAccountApi || '/api/settings/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          confirmationText: deleteConfirmText.trim(),
          password: deletePassword || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setDeleteError(data.message || 'Could not delete account.');
        return;
      }

      try {
        localStorage.removeItem('gradey_settings_v1');
      } catch {
        // Ignore storage errors
      }
      window.location.href = data.redirectUrl || '/';
    } catch {
      setDeleteError('Network error while deleting account.');
    } finally {
      setDeleteLoading(false);
    }
  }

  const otherSessionsCount = activeSessions.filter((s) => !s.isCurrent).length;

  return (
    <div>
      {/* Page Title */}
      <div className="border-b border-[#CCBA9D] pb-2.5">
        <h1 className="pl-2.5 text-[25px] font-bold leading-[33px] tracking-[-0.0226em] text-[#2C293E]">
          My Account
        </h1>
      </div>

      {/* Section 1: Profile & Avatar Preview */}
      <SettingsSection title="Profile & Avatar Preview" first>
        {/* Live Avatar Preview Card */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 rounded-[14px] border border-[#CCBA9D] bg-[#FFF4DC]/75 p-5">
          <div className="flex items-center gap-4">
            <div className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-full bg-[#2B293E] ring-4 ring-[#FEB345]/55 shadow-md">
              {characterClass?.iconPath && (
                <img
                  src={characterClass.iconPath}
                  alt={characterClass.name}
                  className="pixelated h-12 w-12 object-contain"
                />
              )}
              {particlesEnabled && (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-1 -right-1 h-3 w-3 rounded-full bg-[#F77D31] animate-ping opacity-75"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-0.5 -left-1 h-2.5 w-2.5 rounded-full bg-[#FEB345] animate-pulse"
                  />
                </>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[18px] font-bold text-[#2C293E] truncate">
                  {profile.displayName || 'Adventurer'}
                </span>
                <span className="rounded-full border border-[#CCBA9D] bg-[#FFF9ED] px-2.5 py-0.5 text-[12px] font-semibold text-[#544F72]">
                  {characterClass?.name || 'Fighter'} • Lv. {profile.level}
                </span>
              </div>
              <p className="mt-0.5 text-[14px] text-[#756046]">
                @{profile.usernameHandle || 'adventurer'} • {profile.xp} XP
              </p>
              <p className="mt-0.5 text-[13px] text-[#9C855F] truncate">
                {profile.email || 'Not signed in'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SettingsButton
              variant="secondary"
              onUiClick={onUiClick}
              onClick={() => setCustomizeModalOpen(true)}
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M12 3l5 5-9.5 9.5H2.5v-5L12 3z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Customize Character
            </SettingsButton>
          </div>
        </div>

        {/* Display Name */}
        <SettingsRow
          title="Display Name"
          description="The name shown on your dashboard, leaderboards, and Gradey Journey"
          control={
            <SettingsInput
              type="text"
              value={profile.displayName}
              maxLength={60}
              onChange={(e) => onProfileChange({ displayName: e.target.value })}
              placeholder="Enter display name"
              className="w-full sm:w-[270px]"
            />
          }
        />

        {/* Username / Handle */}
        <SettingsRow
          title="Username / Handle"
          description="Your unique @handle used by friends to find and add you"
          control={
            <div className="relative w-full sm:w-[270px]">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[14px] font-semibold text-[#9C855F]">
                @
              </span>
              <SettingsInput
                type="text"
                value={profile.usernameHandle}
                maxLength={30}
                onChange={(e) =>
                  onProfileChange({
                    usernameHandle: e.target.value.replace(/^@+/, '').replace(/\s+/g, ''),
                  })
                }
                placeholder="your_handle"
                className="w-full pl-7"
              />
            </div>
          }
        />

        {/* Email Address */}
        <SettingsRow
          title="Email Address"
          description="Used for login, password recovery, and grade alert emails"
          control={
            <SettingsInput
              type="email"
              value={profile.email}
              maxLength={180}
              onChange={(e) => onProfileChange({ email: e.target.value })}
              placeholder="student@gradey.edu"
              className="w-full sm:w-[270px]"
            />
          }
        />
      </SettingsSection>

      {/* Section 2: Security & Login */}
      <SettingsSection title="Security & Login">
        {/* Change Password */}
        <SettingsRow
          title="Password"
          description="Update your password regularly to keep your academic records protected"
          control={
            <SettingsButton
              variant="secondary"
              onUiClick={onUiClick}
              onClick={() => {
                setPasswordError('');
                setPasswordModalOpen(true);
              }}
            >
              Change Password
            </SettingsButton>
          }
        />

        {/* Login Method */}
        <SettingsRow
          title="Login Method"
          description="Your active sign-in credentials for Gradey"
          align="start"
        >
          <div className="space-y-2.5 max-w-[680px]">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#CCBA9D] bg-[#FDFDFD] px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFE9C0] text-[#2C293E] font-bold text-sm">
                  @
                </span>
                <div>
                  <div className="text-[14px] font-semibold text-[#2C293E]">Email &amp; Password</div>
                  <div className="text-[12px] text-[#9C855F]">{profile.email}</div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[12px] font-semibold text-emerald-800 border border-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Active
              </span>
            </div>
          </div>
        </SettingsRow>

        {/* Active Sessions */}
        <SettingsRow
          title="Active Sessions"
          description="Devices currently signed into your Gradey account"
          align="start"
          control={
            otherSessionsCount > 0 && (
              <SettingsButton
                variant="secondary"
                disabled={revokingId === 'all-others'}
                onUiClick={onUiClick}
                onClick={() => handleRevokeSession('all-others')}
              >
                {revokingId === 'all-others' ? 'Signing out…' : 'Sign out other sessions'}
              </SettingsButton>
            )
          }
        >
          <div className="space-y-2.5 max-w-[680px]">
            {activeSessions.map((session) => (
              <div
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#CCBA9D] bg-[#FDFDFD] px-4 py-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold text-[#2C293E]">{session.device}</span>
                    {session.isCurrent && (
                      <span className="rounded-full bg-[#FFE9C0] px-2.5 py-0.5 text-[11px] font-semibold text-[#544F72]">
                        This device
                      </span>
                    )}
                  </div>
                  <div className="text-[12px] text-[#9C855F]">
                    {session.location} • {session.lastActive}
                  </div>
                </div>
                {!session.isCurrent && (
                  <SettingsButton
                    variant="secondary"
                    disabled={revokingId === session.id}
                    onUiClick={onUiClick}
                    onClick={() => handleRevokeSession(session.id)}
                    className="text-[13px] px-3 py-1"
                  >
                    {revokingId === session.id ? 'Signing out…' : 'Sign out'}
                  </SettingsButton>
                )}
              </div>
            ))}
          </div>
        </SettingsRow>
      </SettingsSection>

      {/* Section 3: Data & Account Management */}
      <SettingsSection title="Data & Account Management">
        {/* Export Grades / Data */}
        <SettingsRow
          title="Export Grades / Data"
          description="Download your semester grades, target goals, and XP activity logs"
          control={
            <div className="flex flex-wrap items-center gap-2.5">
              <SettingsButton variant="secondary" onUiClick={onUiClick} onClick={handleExportCsv}>
                Download CSV
              </SettingsButton>
              <SettingsButton variant="secondary" onUiClick={onUiClick} onClick={handleExportPdf}>
                Export PDF
              </SettingsButton>
            </div>
          }
        />

        {/* Clear visual distinction: Reset Semester vs Delete Account */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
          {/* Reset Semester (Reversible / Term Rollover) */}
          <div className="flex flex-col justify-between rounded-[14px] border border-[#D49A42] bg-[#FFF4D8]/80 p-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 items-center rounded-full bg-[#FFE0A3] px-2.5 text-[11px] font-bold uppercase tracking-wider text-[#8B520E]">
                  Academic Term Rollover
                </span>
              </div>
              <h3 className="mt-2.5 text-[16px] font-semibold text-[#2C293E]">
                Reset Semester
              </h3>
              <p className="mt-1 text-[13.5px] leading-[20px] text-[#756046]">
                Clears your current semester&apos;s recorded grades and activity logs to start fresh
                for a new term. Your account, RPG character, XP, level, and achievements stay safe.
              </p>
            </div>
            <div className="mt-4">
              <SettingsButton
                variant="warning"
                onUiClick={onUiClick}
                onClick={() => {
                  setResetError('');
                  setResetConfirmText('');
                  setResetModalOpen(true);
                }}
              >
                Reset Semester Progress
              </SettingsButton>
            </div>
          </div>

          {/* Delete Account (Permanent Danger Zone) */}
          <div className="flex flex-col justify-between rounded-[14px] border border-[#DC8A83] bg-[#FFF1F0]/80 p-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 items-center rounded-full bg-[#FADBD8] px-2.5 text-[11px] font-bold uppercase tracking-wider text-[#912018]">
                  Permanent Action
                </span>
              </div>
              <h3 className="mt-2.5 text-[16px] font-semibold text-[#7A1C16]">
                Delete Account
              </h3>
              <p className="mt-1 text-[13.5px] leading-[20px] text-[#8F4A44]">
                Permanently deletes your Gradey account, login credentials, character class, XP,
                achievements, and all grade history. This action cannot be undone.
              </p>
            </div>
            <div className="mt-4">
              <SettingsButton
                variant="danger"
                onUiClick={onUiClick}
                onClick={() => {
                  setDeleteError('');
                  setDeleteConfirmText('');
                  setDeletePassword('');
                  setDeleteModalOpen(true);
                }}
              >
                Delete Account Permanently
              </SettingsButton>
            </div>
          </div>
        </div>
      </SettingsSection>

      {/* Change Password Modal */}
      <SettingsModal
        open={passwordModalOpen}
        title="Change Password"
        onClose={() => setPasswordModalOpen(false)}
      >
        <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
          {passwordError && (
            <div className="rounded-[10px] border border-[#DC8A83] bg-[#FFF1F0] px-3.5 py-2.5 text-[13px] font-medium text-[#912018]">
              {passwordError}
            </div>
          )}
          <div>
            <label className="block text-[13px] font-semibold text-[#2C293E] mb-1">
              Current Password
            </label>
            <SettingsInput
              type={showPasswords ? 'text' : 'password'}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-[13px] font-semibold text-[#2C293E] mb-1">
              New Password
            </label>
            <SettingsInput
              type={showPasswords ? 'text' : 'password'}
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-[13px] font-semibold text-[#2C293E] mb-1">
              Confirm New Password
            </label>
            <SettingsInput
              type={showPasswords ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-[13px] text-[#756046] cursor-pointer">
            <input
              type="checkbox"
              checked={showPasswords}
              onChange={(e) => setShowPasswords(e.target.checked)}
              className="accent-[#544F72]"
            />
            Show passwords
          </label>
          <div className="flex justify-end gap-2.5 pt-2">
            <SettingsButton variant="secondary" onClick={() => setPasswordModalOpen(false)}>
              Cancel
            </SettingsButton>
            <SettingsButton type="submit" variant="primary" disabled={passwordLoading}>
              {passwordLoading ? 'Updating…' : 'Update Password'}
            </SettingsButton>
          </div>
        </form>
      </SettingsModal>

      {/* Customize Character Info Modal */}
      <SettingsModal
        open={customizeModalOpen}
        title="Customize Character"
        onClose={() => setCustomizeModalOpen(false)}
      >
        <div className="space-y-4">
          <div className="flex items-center gap-4 rounded-[12px] border border-[#CCBA9D] bg-[#FFF4DC] p-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#2B293E] ring-2 ring-[#FEB345]">
              {characterClass?.iconPath && (
                <img
                  src={characterClass.iconPath}
                  alt={characterClass.name}
                  className="pixelated h-10 w-10 object-contain"
                />
              )}
            </div>
            <div>
              <div className="text-[15px] font-bold text-[#2C293E]">
                Current Class: {characterClass?.name || 'Fighter'}
              </div>
              <p className="text-[13px] text-[#756046]">
                Full hair, outfit, and body customization will live in the Customize Character tab
                under More Options. You can switch your RPG Class now from Class Selection.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2.5">
            <SettingsButton variant="secondary" onClick={() => setCustomizeModalOpen(false)}>
              Stay in Settings
            </SettingsButton>
            <a
              href={urls.classSelection || '/ClassSelection'}
              className="inline-flex items-center justify-center rounded-[10px] border border-[#2C293E] bg-[#2C293E] px-4 py-1.5 text-[14px] font-medium text-white hover:bg-[#3E3A57] transition-colors"
            >
              Change RPG Class →
            </a>
          </div>
        </div>
      </SettingsModal>

      {/* Reset Semester Modal */}
      <SettingsModal
        open={resetModalOpen}
        title="Reset Semester Progress"
        onClose={() => setResetModalOpen(false)}
      >
        <form onSubmit={handleResetSemester} className="space-y-4">
          <div className="rounded-[10px] border border-[#D49A42] bg-[#FFF4D8] p-3.5 text-[13.5px] text-[#756046]">
            This clears current semester grades and activity logs for a fresh term.{' '}
            <strong className="text-[#2C293E]">
              Your account, character class, level ({profile.level}), and XP ({profile.xp} XP) will
              be kept.
            </strong>
          </div>

          {resetError && (
            <div className="rounded-[10px] border border-[#DC8A83] bg-[#FFF1F0] px-3.5 py-2.5 text-[13px] font-medium text-[#912018]">
              {resetError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-[#2C293E] mb-1">
                New Semester
              </label>
              <SettingsSelect
                value={resetSemesterValue}
                onChange={setResetSemesterValue}
                options={['1st Semester', '2nd Semester', 'Summer Term']}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#2C293E] mb-1">
                SY Start
              </label>
              <SettingsInput
                value={resetYearStart}
                onChange={(e) => setResetYearStart(e.target.value)}
                maxLength={4}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#2C293E] mb-1">
                SY End
              </label>
              <SettingsInput
                value={resetYearEnd}
                onChange={(e) => setResetYearEnd(e.target.value)}
                maxLength={4}
                className="w-full"
              />
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-[#2C293E] mb-1">
              Type <span className="font-mono text-[#8B520E]">RESET</span> to confirm
            </label>
            <SettingsInput
              value={resetConfirmText}
              onChange={(e) => setResetConfirmText(e.target.value)}
              placeholder="RESET"
              className="w-full"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <SettingsButton variant="secondary" onClick={() => setResetModalOpen(false)}>
              Cancel
            </SettingsButton>
            <SettingsButton
              type="submit"
              variant="warning"
              disabled={resetLoading || resetConfirmText.trim().toUpperCase() !== 'RESET'}
            >
              {resetLoading ? 'Resetting…' : 'Confirm Semester Reset'}
            </SettingsButton>
          </div>
        </form>
      </SettingsModal>

      {/* Delete Account Modal */}
      <SettingsModal
        open={deleteModalOpen}
        title="Delete Gradey Account Permanently"
        onClose={() => setDeleteModalOpen(false)}
      >
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          <div className="rounded-[10px] border border-[#DC8A83] bg-[#FFF1F0] p-3.5 text-[13.5px] text-[#912018]">
            <strong>Warning:</strong> Deleting your account permanently erases your login, grades,
            XP, level, character progress, and settings. Unlike <em>Reset Semester</em>, this cannot
            be reversed.
          </div>

          {deleteError && (
            <div className="rounded-[10px] border border-[#DC8A83] bg-[#FFF1F0] px-3.5 py-2.5 text-[13px] font-medium text-[#912018]">
              {deleteError}
            </div>
          )}

          {isAuthenticated && dbConnected && (
            <div>
              <label className="block text-[13px] font-semibold text-[#2C293E] mb-1">
                Current Password
              </label>
              <SettingsInput
                type="password"
                required
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full"
              />
            </div>
          )}

          <div>
            <label className="block text-[13px] font-semibold text-[#2C293E] mb-1">
              Type <span className="font-mono text-[#B42318]">DELETE</span> to confirm
            </label>
            <SettingsInput
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE"
              className="w-full"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <SettingsButton variant="secondary" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </SettingsButton>
            <SettingsButton
              type="submit"
              variant="dangerSolid"
              disabled={deleteLoading || deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
            >
              {deleteLoading ? 'Deleting…' : 'Permanently Delete Account'}
            </SettingsButton>
          </div>
        </form>
      </SettingsModal>
    </div>
  );
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
