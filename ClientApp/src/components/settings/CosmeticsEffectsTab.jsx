import React from 'react';
import { playAchievementFanfare, playUiClick } from '../../utils/soundEffects';
import {
  SettingsButton,
  SettingsCheckbox,
  SettingsRow,
  SettingsSection,
} from './SettingsControls';

export default function CosmeticsEffectsTab({
  settings,
  onSettingsChange,
  profile,
  characterClass,
  onTriggerAchievementPreview,
  onNotify,
  onUiClick,
}) {
  const cosmetics = settings.game.cosmetics;
  const privacy = settings.game.friendVisibility;

  function updateCosmetics(patch) {
    onSettingsChange((prev) => ({
      ...prev,
      game: {
        ...prev.game,
        cosmetics: {
          ...prev.game.cosmetics,
          ...patch,
        },
      },
    }));
  }

  function updatePrivacy(patch) {
    onSettingsChange((prev) => ({
      ...prev,
      game: {
        ...prev.game,
        friendVisibility: {
          ...prev.game.friendVisibility,
          ...patch,
        },
      },
    }));
  }

  function handlePreviewAchievement() {
    if (!cosmetics.achievementPopups) {
      onNotify('Enable "Achievement pop-ups" first to preview celebration banners.', 'info');
      return;
    }
    if (cosmetics.uiSoundEffects) {
      playAchievementFanfare();
    }
    onTriggerAchievementPreview({
      title: 'Consistent Scholar',
      subtitle: 'Completed 7 straight days of focused study sessions (+100 XP)',
    });
  }

  return (
    <div>
      {/* Page Title matching Figma */}
      <div className="border-b border-[#CCBA9D] pb-2.5">
        <h1 className="pl-2.5 text-[25px] font-bold leading-[33px] tracking-[-0.0226em] text-[#2C293E]">
          Cosmetic &amp; Visual Effects
        </h1>
      </div>

      {/* Section 1: Visual & Sound Effects */}
      <SettingsSection title="Visual & Sound Effects" first>
        <SettingsRow
          title="Character & tool particle animations"
          description="Enable sparkle, aura, and tool particle animations on your character avatar"
          control={
            <SettingsCheckbox
              id="cosmetic-particles"
              checked={cosmetics.particleAnimations}
              onChange={(v) => updateCosmetics({ particleAnimations: v })}
              onUiClick={onUiClick}
            />
          }
        />

        <SettingsRow
          title="Achievement pop-ups"
          description="Show animated celebration pop-ups whenever you unlock a new badge or milestone"
          control={
            <div className="flex items-center gap-3">
              <SettingsButton
                variant="secondary"
                onUiClick={onUiClick}
                onClick={handlePreviewAchievement}
                className="text-[12.5px] px-3 py-1"
              >
                Preview Pop-up
              </SettingsButton>
              <SettingsCheckbox
                id="cosmetic-achievement-popups"
                checked={cosmetics.achievementPopups}
                onChange={(v) => updateCosmetics({ achievementPopups: v })}
                onUiClick={onUiClick}
              />
            </div>
          }
        />

        <SettingsRow
          title="UI sound effects"
          description="Play tactile click and chime feedback when interacting with buttons, quests, and controls"
          control={
            <div className="flex items-center gap-3">
              <SettingsButton
                variant="secondary"
                onClick={() => {
                  playUiClick();
                  onNotify(
                    cosmetics.uiSoundEffects
                      ? 'UI sound effects are active across Settings.'
                      : 'Played test click (enable checkbox to keep UI sounds on).',
                    'info'
                  );
                }}
                className="text-[12.5px] px-3 py-1"
              >
                Test Sound
              </SettingsButton>
              <SettingsCheckbox
                id="cosmetic-ui-sounds"
                checked={cosmetics.uiSoundEffects}
                onChange={(v) => {
                  updateCosmetics({ uiSoundEffects: v });
                  if (v) playUiClick();
                }}
              />
            </div>
          }
        />
      </SettingsSection>

      {/* Section 2: Friend Visibility */}
      <SettingsSection title="Friend Visibility">
        <SettingsRow
          title="Character outfit"
          description="Allow friends to view your RPG character class, gear, and equipped outfit"
          control={
            <SettingsCheckbox
              id="privacy-character-outfit"
              checked={privacy.characterOutfit}
              onChange={(v) => updatePrivacy({ characterOutfit: v })}
              onUiClick={onUiClick}
            />
          }
        />

        <SettingsRow
          title="Achievements"
          description="Allow friends to view your unlocked achievements and milestone badges"
          control={
            <SettingsCheckbox
              id="privacy-achievements"
              checked={privacy.achievements}
              onChange={(v) => updatePrivacy({ achievements: v })}
              onUiClick={onUiClick}
            />
          }
        />

        <SettingsRow
          title="Level & Streak"
          description="Allow friends to view your current Level, XP rank, and active study streak"
          control={
            <SettingsCheckbox
              id="privacy-level-streak"
              checked={privacy.levelAndStreak}
              onChange={(v) => updatePrivacy({ levelAndStreak: v })}
              onUiClick={onUiClick}
            />
          }
        />

        {/* Numeric Grades Private-by-Default Guarantee + Live Friend Card Preview */}
        <div className="rounded-[14px] border border-[#CCBA9D] bg-[#FFF4DC]/75 p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#2B293E] ring-2 ring-[#FEB345]/60">
                {privacy.characterOutfit && characterClass?.iconPath ? (
                  <img
                    src={characterClass.iconPath}
                    alt={characterClass.name}
                    className="pixelated h-10 w-10 object-contain"
                  />
                ) : (
                  <span className="text-[18px] font-bold text-[#FFE9C0]">
                    {(profile.displayName || 'A').slice(0, 1).toUpperCase()}
                  </span>
                )}
                {privacy.characterOutfit && cosmetics.particleAnimations && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-[#F77D31] animate-ping opacity-80"
                  />
                )}
              </div>

              <div>
                <div className="text-[12px] font-semibold uppercase tracking-wider text-[#9C855F]">
                  What Friends See
                </div>
                <div className="text-[16px] font-bold text-[#2C293E]">
                  {profile.displayName}{' '}
                  <span className="text-[13px] font-normal text-[#756046]">
                    @{profile.usernameHandle}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <span className="rounded-full border border-[#CCBA9D] bg-[#FFF9ED] px-2.5 py-0.5 text-[12px] text-[#544F72]">
                    {privacy.characterOutfit
                      ? `Outfit: ${characterClass?.name || 'Fighter'}`
                      : 'Outfit: Hidden'}
                  </span>
                  <span className="rounded-full border border-[#CCBA9D] bg-[#FFF9ED] px-2.5 py-0.5 text-[12px] text-[#544F72]">
                    {privacy.levelAndStreak
                      ? `Lv. ${profile.level} • ${profile.streakDays || 7}-day streak`
                      : 'Level & Streak: Hidden'}
                  </span>
                  <span className="rounded-full border border-[#CCBA9D] bg-[#FFF9ED] px-2.5 py-0.5 text-[12px] text-[#544F72]">
                    {privacy.achievements ? 'Achievements: Visible' : 'Achievements: Hidden'}
                  </span>
                </div>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-[10px] border border-[#CCBA9D] bg-[#FFFDF8] px-3.5 py-2 text-[12.5px] font-semibold text-[#544F72] shrink-0">
              <svg viewBox="0 0 20 20" className="h-4 w-4 text-[#756046]" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="4" y="9" width="12" height="8" rx="2" />
                <path d="M7 9V6a3 3 0 016 0v3" strokeLinecap="round" />
              </svg>
              Numeric Grades: Private
            </div>
          </div>
        </div>
      </SettingsSection>
    </div>
  );
}
