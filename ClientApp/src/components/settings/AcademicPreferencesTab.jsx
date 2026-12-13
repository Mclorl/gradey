import React, { useState } from 'react';
import { DEFAULT_SUBJECT_WEIGHTS } from '../../utils/settingsDefaults';
import {
  SettingsButton,
  SettingsCheckbox,
  SettingsInput,
  SettingsModal,
  SettingsRadio,
  SettingsRow,
  SettingsSection,
  SettingsSelect,
} from './SettingsControls';

const SEMESTER_OPTIONS = ['1st Semester', '2nd Semester', 'Summer Term'];

const GRADE_POINT_FORMAT_OPTIONS = [
  { value: 'ph-1-5', label: '1.00 – 5.00 (PH Scale)' },
  { value: 'us-4-0', label: '4.00 GPA Scale' },
];

export default function AcademicPreferencesTab({
  settings,
  onSettingsChange,
  subjects,
  confirmationPrompts,
  onNotify,
  onUiClick,
}) {
  const academic = settings.academic;
  const selectedWeightSubject = academic.selectedWeightSubject || 'default';
  const currentWeights =
    academic.weightsBySubject?.[selectedWeightSubject] ||
    academic.weightsBySubject?.default ||
    DEFAULT_SUBJECT_WEIGHTS;

  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryWeight, setNewCategoryWeight] = useState('10');
  const [pendingDeleteCat, setPendingDeleteCat] = useState(null);

  const totalWeight = currentWeights.reduce(
    (sum, item) => sum + (Number.isFinite(Number(item.weight)) ? Number(item.weight) : 0),
    0
  );
  const roundedTotal = Math.round(totalWeight * 100) / 100;
  const isTotalValid = roundedTotal === 100;

  const subjectWeightOptions = [
    { value: 'default', label: 'Default (All Subjects)' },
    ...(subjects || []).map((s) => ({ value: s.id, label: s.name })),
  ];

  const subjectGoalOptions = [
    { value: 'overall', label: 'Overall Semester' },
    ...(subjects || []).map((s) => ({ value: s.id, label: s.name })),
  ];

  const selectedGoalSubject = academic.selectedGoalSubject || 'overall';
  const currentGoalEntry = academic.goalsBySubject?.[selectedGoalSubject] || {
    goal: academic.gradingScale === 'grade-point' ? (academic.gradePointFormat === 'us-4-0' ? 3.5 : 1.75) : 90,
    finalGrade: academic.gradingScale === 'grade-point' ? (academic.gradePointFormat === 'us-4-0' ? 3.4 : 1.85) : 89.2,
  };

  function updateAcademic(patch) {
    onSettingsChange((prev) => ({
      ...prev,
      academic: {
        ...prev.academic,
        ...patch,
      },
    }));
  }

  function handleScaleChange(nextScale) {
    if (nextScale === academic.gradingScale) return;

    const nextThreshold =
      nextScale === 'grade-point'
        ? academic.gradePointFormat === 'us-4-0'
          ? 2.0
          : 3.0
        : 75;

    updateAcademic({
      gradingScale: nextScale,
      passingThreshold: nextThreshold,
    });
  }

  function handleGradePointFormatChange(nextFormat) {
    const nextThreshold = nextFormat === 'us-4-0' ? 2.0 : 3.0;
    updateAcademic({
      gradePointFormat: nextFormat,
      passingThreshold: nextThreshold,
    });
  }

  function ensureWeightsForSubject(prevAcademic, subjectKey) {
    if (prevAcademic.weightsBySubject?.[subjectKey]) {
      return prevAcademic.weightsBySubject[subjectKey];
    }
    const base = prevAcademic.weightsBySubject?.default || DEFAULT_SUBJECT_WEIGHTS;
    return base.map((item) => ({ ...item }));
  }

  function handleSelectWeightSubject(nextSubjectKey) {
    onSettingsChange((prev) => {
      const existing = prev.academic.weightsBySubject?.[nextSubjectKey];
      return {
        ...prev,
        academic: {
          ...prev.academic,
          selectedWeightSubject: nextSubjectKey,
          weightsBySubject: existing
            ? prev.academic.weightsBySubject
            : {
                ...prev.academic.weightsBySubject,
                [nextSubjectKey]: ensureWeightsForSubject(prev.academic, nextSubjectKey),
              },
        },
      };
    });
  }

  function handleWeightChange(categoryId, rawValue) {
    const numeric = rawValue === '' ? 0 : Math.max(0, Math.min(100, Number(rawValue)));
    onSettingsChange((prev) => {
      const list = ensureWeightsForSubject(prev.academic, selectedWeightSubject).map((cat) =>
        cat.id === categoryId ? { ...cat, weight: Number.isNaN(numeric) ? 0 : numeric } : cat
      );
      return {
        ...prev,
        academic: {
          ...prev.academic,
          weightsBySubject: {
            ...prev.academic.weightsBySubject,
            [selectedWeightSubject]: list,
          },
        },
      };
    });
  }

  function handleAddCategorySubmit(e) {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      onNotify('Enter a category name first.', 'error');
      return;
    }

    const exists = currentWeights.some((c) => c.name.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      onNotify(`Category "${trimmed}" already exists for this subject.`, 'error');
      return;
    }

    const weightNum = Math.max(0, Math.min(100, Number(newCategoryWeight) || 0));
    const slug = `custom-${trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;

    onSettingsChange((prev) => {
      const list = [
        ...ensureWeightsForSubject(prev.academic, selectedWeightSubject),
        { id: slug, name: trimmed, weight: weightNum, custom: true },
      ];
      return {
        ...prev,
        academic: {
          ...prev.academic,
          weightsBySubject: {
            ...prev.academic.weightsBySubject,
            [selectedWeightSubject]: list,
          },
        },
      };
    });

    setNewCategoryName('');
    setNewCategoryWeight('10');
    setAddingCategory(false);
    onNotify(`Added "${trimmed}" category. Make sure weights total 100%.`, 'info');
  }

  function requestDeleteCategory(category) {
    if (confirmationPrompts) {
      setPendingDeleteCat(category);
    } else {
      performDeleteCategory(category.id);
    }
  }

  function performDeleteCategory(categoryId) {
    onSettingsChange((prev) => {
      const list = ensureWeightsForSubject(prev.academic, selectedWeightSubject).filter(
        (cat) => cat.id !== categoryId
      );
      return {
        ...prev,
        academic: {
          ...prev.academic,
          weightsBySubject: {
            ...prev.academic.weightsBySubject,
            [selectedWeightSubject]: list,
          },
        },
      };
    });
    setPendingDeleteCat(null);
    onNotify('Removed custom weight category.', 'info');
  }

  function handleAutoBalanceWeights() {
    if (currentWeights.length === 0) return;

    onSettingsChange((prev) => {
      const list = ensureWeightsForSubject(prev.academic, selectedWeightSubject);
      const sum = list.reduce((acc, c) => acc + Number(c.weight || 0), 0);

      let balanced;
      if (sum <= 0) {
        const even = Math.floor(100 / list.length);
        const remainder = 100 - even * list.length;
        balanced = list.map((c, idx) => ({
          ...c,
          weight: idx === 0 ? even + remainder : even,
        }));
      } else {
        const scaled = list.map((c) => Math.round((Number(c.weight || 0) / sum) * 100));
        const diff = 100 - scaled.reduce((a, b) => a + b, 0);
        if (scaled.length > 0) scaled[0] = Math.max(0, scaled[0] + diff);
        balanced = list.map((c, idx) => ({ ...c, weight: scaled[idx] }));
      }

      return {
        ...prev,
        academic: {
          ...prev.academic,
          weightsBySubject: {
            ...prev.academic.weightsBySubject,
            [selectedWeightSubject]: balanced,
          },
        },
      };
    });
    onNotify('Computation weights balanced to 100%.', 'success');
  }

  function updateGoalEntry(field, rawValue) {
    const val = rawValue === '' ? '' : Number(rawValue);
    onSettingsChange((prev) => ({
      ...prev,
      academic: {
        ...prev.academic,
        goalsBySubject: {
          ...prev.academic.goalsBySubject,
          [selectedGoalSubject]: {
            ...(prev.academic.goalsBySubject?.[selectedGoalSubject] || currentGoalEntry),
            [field]: Number.isNaN(val) ? 0 : val,
          },
        },
      },
    }));
  }

  function updateSmartSuggestion(key, value) {
    onSettingsChange((prev) => ({
      ...prev,
      academic: {
        ...prev.academic,
        smartSuggestions: {
          ...prev.academic.smartSuggestions,
          [key]: value,
        },
      },
    }));
  }

  // Evaluate goal vs current final grade respecting the active grading scale
  const goalStatus = (() => {
    const goal = Number(currentGoalEntry.goal);
    const finalGrade = Number(currentGoalEntry.finalGrade);
    const threshold = Number(academic.passingThreshold);
    if (!Number.isFinite(goal) || !Number.isFinite(finalGrade) || finalGrade === 0) {
      return { label: 'New Term — Ready to Track', tone: 'neutral' };
    }
    if (academic.gradingScale === 'grade-point' && academic.gradePointFormat === 'ph-1-5') {
      // Lower is better on 1.00 - 5.00 scale
      if (finalGrade <= goal) return { label: 'On Target', tone: 'good' };
      if (finalGrade <= threshold) return { label: 'Passing · Below Target', tone: 'warn' };
      return { label: 'Below Passing Threshold', tone: 'alert' };
    }
    if (finalGrade >= goal) return { label: 'On Target', tone: 'good' };
    if (finalGrade >= threshold) return { label: 'Passing · Below Target', tone: 'warn' };
    return { label: 'Below Passing Threshold', tone: 'alert' };
  })();

  const isPercentage = academic.gradingScale === 'percentage';

  return (
    <div>
      {/* Page Title matching Figma "Academic Preferences" */}
      <div className="border-b border-[#CCBA9D] pb-2.5">
        <h1 className="pl-2.5 text-[25px] font-bold leading-[33px] tracking-[-0.0226em] text-[#2C293E]">
          Academic Preferences
        </h1>
      </div>

      {/* Section 1: Grade System */}
      <SettingsSection title="Grade System" first>
        {/* Grading Scale — Circular Radio Buttons (only one scale active) */}
        <SettingsRow
          title="Grading Scale"
          description="Choose your preferred Grading Scale format"
          control={
            <div className="flex flex-wrap items-center gap-6">
              <SettingsRadio
                id="scale-grade-point"
                name="grading-scale"
                checked={academic.gradingScale === 'grade-point'}
                onChange={() => handleScaleChange('grade-point')}
                label="Grade Point System"
                onUiClick={onUiClick}
              />
              <SettingsRadio
                id="scale-percentage"
                name="grading-scale"
                checked={academic.gradingScale === 'percentage'}
                onChange={() => handleScaleChange('percentage')}
                label="Percentage System"
                onUiClick={onUiClick}
              />
            </div>
          }
        />

        {/* Passing Grade Threshold + optional Grade Point format selector */}
        <div className="pl-2 sm:pl-4 flex flex-wrap items-end gap-6 rounded-[12px] border border-[#E5D3B3] bg-[#FFF4DC]/65 px-4 py-3.5">
          {!isPercentage && (
            <div>
              <label
                htmlFor="academic-gpa-format"
                className="block mb-1 text-[13.5px] font-medium text-[#2C293E]"
              >
                Grade Point Range
              </label>
              <SettingsSelect
                id="academic-gpa-format"
                value={academic.gradePointFormat}
                onChange={handleGradePointFormatChange}
                options={GRADE_POINT_FORMAT_OPTIONS}
                className="w-[215px]"
                onUiClick={onUiClick}
              />
            </div>
          )}

          <div>
            <label
              htmlFor="academic-passing-threshold"
              className="block mb-1 text-[13.5px] font-medium text-[#2C293E]"
            >
              Passing Grade Threshold
            </label>
            <div className="flex items-center gap-2">
              <SettingsInput
                id="academic-passing-threshold"
                type="number"
                step={isPercentage ? '1' : '0.05'}
                min={isPercentage ? 0 : 1}
                max={isPercentage ? 100 : academic.gradePointFormat === 'us-4-0' ? 4 : 5}
                value={academic.passingThreshold}
                onChange={(e) =>
                  updateAcademic({
                    passingThreshold: e.target.value === '' ? '' : Number(e.target.value),
                  })
                }
                className="w-[92px] text-center"
              />
              <span className="text-[14px] text-[#9C855F]">
                {isPercentage
                  ? '% (0–100%)'
                  : academic.gradePointFormat === 'us-4-0'
                    ? 'GPA (min to pass)'
                    : '(1.00 highest – 5.00 fail)'}
              </span>
            </div>
          </div>
        </div>

        {/* Computation Weight */}
        <div className="pt-1">
          <div className="text-[16px] font-medium leading-[24px] text-[#2C293E]">
            Computation Weight
          </div>
          <p className="mt-0.5 text-[14px] leading-[21px] text-[#9C855F]">
            Customize your Grading Computation Weight per category
          </p>

          {/* Subject selector matching Figma */}
          <div className="mt-4 pl-2 sm:pl-6 flex flex-wrap items-center gap-4">
            <label
              htmlFor="academic-weight-subject"
              className="w-[92px] text-[15px] font-semibold text-[#2C293E]"
            >
              Subject
            </label>
            <SettingsSelect
              id="academic-weight-subject"
              value={selectedWeightSubject}
              onChange={handleSelectWeightSubject}
              options={subjectWeightOptions}
              className="w-full sm:w-[260px]"
              onUiClick={onUiClick}
            />
          </div>

          {/* 2-Column Category Percentages + Add Category button matching Figma */}
          <div className="mt-5 pl-2 sm:pl-6 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-3.5 max-w-[600px]">
            {currentWeights.map((cat) => (
              <div key={cat.id} className="flex items-center gap-2.5">
                <label
                  htmlFor={`weight-${cat.id}`}
                  className="w-[106px] text-[14px] text-[#2C293E] truncate"
                  title={cat.name}
                >
                  {cat.name}
                </label>
                <SettingsInput
                  id={`weight-${cat.id}`}
                  type="number"
                  min={0}
                  max={100}
                  step="1"
                  value={cat.weight}
                  onChange={(e) => handleWeightChange(cat.id, e.target.value)}
                  className="w-[74px] text-center"
                />
                <span className="text-[14px] text-[#9C855F]">%</span>
                {cat.custom && (
                  <button
                    type="button"
                    onClick={() => {
                      onUiClick?.();
                      requestDeleteCategory(cat);
                    }}
                    title={`Remove ${cat.name}`}
                    className="ml-1 rounded-md px-1.5 py-0.5 text-[12px] font-bold text-[#9C855F] hover:bg-[#FEECEB] hover:text-[#B42318] cursor-pointer transition-colors"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}

            {/* Figma "Add Category +" Button */}
            {!addingCategory && (
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => {
                    onUiClick?.();
                    setAddingCategory(true);
                  }}
                  className="inline-flex h-[36px] min-w-[176px] items-center justify-between gap-4 rounded-[10px] border border-[#756046] bg-[#F6EDDA] px-4 text-[14px] font-medium text-[#756046] hover:bg-[#EFE0C2] hover:text-[#2C293E] transition-colors cursor-pointer"
                >
                  <span>Add Category</span>
                  <span className="text-[17px] leading-none">+</span>
                </button>
              </div>
            )}
          </div>

          {/* Inline Add Category Form */}
          {addingCategory && (
            <form
              onSubmit={handleAddCategorySubmit}
              className="mt-4 ml-2 sm:ml-6 flex flex-wrap items-center gap-2.5 rounded-[12px] border border-[#CCBA9D] bg-[#FFF4DC]/80 p-3 max-w-[560px]"
            >
              <SettingsInput
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="e.g., Lab Project"
                maxLength={32}
                className="flex-1 min-w-[160px]"
                autoFocus
              />
              <div className="flex items-center gap-1.5">
                <SettingsInput
                  type="number"
                  min={0}
                  max={100}
                  value={newCategoryWeight}
                  onChange={(e) => setNewCategoryWeight(e.target.value)}
                  className="w-[70px] text-center"
                />
                <span className="text-[14px] text-[#9C855F]">%</span>
              </div>
              <SettingsButton type="submit" variant="primary" className="h-[36px] px-3.5 text-[13px]">
                Add
              </SettingsButton>
              <SettingsButton
                variant="secondary"
                onClick={() => {
                  setAddingCategory(false);
                  setNewCategoryName('');
                }}
                className="h-[36px] px-3 text-[13px]"
              >
                Cancel
              </SettingsButton>
            </form>
          )}

          {/* Total validation row & Figma italic note */}
          <div className="mt-4 pl-2 sm:pl-6 flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-semibold border ${
                isTotalValid
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-[#DC8A83] bg-[#FFF1F0] text-[#B42318]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${isTotalValid ? 'bg-emerald-500' : 'bg-[#B42318]'}`}
              />
              Total: {roundedTotal}%{isTotalValid ? ' (Valid)' : ' — Must equal 100%'}
            </span>
            {!isTotalValid && (
              <SettingsButton
                variant="secondary"
                onUiClick={onUiClick}
                onClick={handleAutoBalanceWeights}
                className="text-[12.5px] py-1 px-3"
              >
                Auto-balance to 100%
              </SettingsButton>
            )}
          </div>

          <p className="mt-2.5 pl-2 sm:pl-6 text-[14px] italic text-[#9C855F]">
            NOTE: Total Percentage must be exactly 100%
          </p>
        </div>
      </SettingsSection>

      {/* Section 2: Semester & Goal */}
      <SettingsSection title="Semester & Goal">
        {/* Semester & School year matching Figma */}
        <div>
          <div className="text-[16px] font-medium leading-[24px] text-[#2C293E]">
            Semester &amp; School year
          </div>
          <p className="mt-0.5 text-[14px] leading-[21px] text-[#9C855F]">
            Set your current Semester &amp; School year
          </p>

          <div className="mt-4 flex flex-wrap items-end gap-6">
            <div>
              <label
                htmlFor="academic-semester"
                className="block mb-1.5 text-[15px] font-medium text-[#2C293E]"
              >
                Semester
              </label>
              <SettingsSelect
                id="academic-semester"
                value={academic.semester}
                onChange={(v) => updateAcademic({ semester: v })}
                options={SEMESTER_OPTIONS}
                className="w-[155px]"
                onUiClick={onUiClick}
              />
            </div>

            <div>
              <span className="block mb-1.5 text-[15px] font-medium text-[#2C293E]">
                School year
              </span>
              <div className="flex items-center gap-2">
                <SettingsInput
                  aria-label="School year start"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={academic.schoolYearStart}
                  onChange={(e) =>
                    updateAcademic({ schoolYearStart: e.target.value.replace(/\D/g, '') })
                  }
                  className="w-[74px] text-center"
                />
                <span className="text-[15px] font-medium text-[#9C855F]">-</span>
                <SettingsInput
                  aria-label="School year end"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={academic.schoolYearEnd}
                  onChange={(e) =>
                    updateAcademic({ schoolYearEnd: e.target.value.replace(/\D/g, '') })
                  }
                  className="w-[74px] text-center"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Grade Target Goal matching Figma */}
        <div className="pt-2">
          <div className="text-[16px] font-medium leading-[24px] text-[#2C293E]">
            Grade Target Goal
          </div>
          <p className="mt-0.5 text-[14px] leading-[21px] text-[#9C855F]">
            Customize your Grade Target Goal per subject or for the semester
          </p>

          <div className="mt-4 space-y-3.5 max-w-[460px]">
            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor="academic-goal-subject"
                className="w-[100px] text-[15px] font-semibold text-[#2C293E]"
              >
                Subject
              </label>
              <SettingsSelect
                id="academic-goal-subject"
                value={selectedGoalSubject}
                onChange={(v) => updateAcademic({ selectedGoalSubject: v })}
                options={subjectGoalOptions}
                className="w-full sm:w-[255px]"
                onUiClick={onUiClick}
              />
            </div>

            <div className="flex items-center gap-3">
              <label
                htmlFor="academic-goal-value"
                className="w-[100px] text-[14px] text-[#2C293E]"
              >
                Goal
              </label>
              <SettingsInput
                id="academic-goal-value"
                type="number"
                step={isPercentage ? '0.5' : '0.05'}
                value={currentGoalEntry.goal}
                onChange={(e) => updateGoalEntry('goal', e.target.value)}
                className="w-[82px] text-center"
              />
              {isPercentage && <span className="text-[14px] text-[#9C855F]">%</span>}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor="academic-final-grade"
                className="w-[100px] text-[14px] text-[#2C293E]"
              >
                Final Grade
              </label>
              <SettingsInput
                id="academic-final-grade"
                type="number"
                step={isPercentage ? '0.5' : '0.05'}
                value={currentGoalEntry.finalGrade}
                onChange={(e) => updateGoalEntry('finalGrade', e.target.value)}
                className="w-[82px] text-center"
              />
              {isPercentage && <span className="text-[14px] text-[#9C855F]">%</span>}
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-semibold border ${
                  goalStatus.tone === 'good'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : goalStatus.tone === 'warn'
                      ? 'border-amber-200 bg-amber-50 text-amber-800'
                      : goalStatus.tone === 'alert'
                        ? 'border-[#DC8A83] bg-[#FFF1F0] text-[#B42318]'
                        : 'border-[#CCBA9D] bg-[#FFF4DC] text-[#756046]'
                }`}
              >
                {goalStatus.label}
              </span>
            </div>
          </div>
        </div>
      </SettingsSection>

      {/* Section 3: Smart Suggestion (4 checkboxes at bottom matching Figma) */}
      <SettingsSection title="Smart Suggestion">
        <SettingsRow
          title="Score Suggestions"
          description="Show the minimum score needed on the next quiz/activity/exam/homework to hit your goal"
          control={
            <SettingsCheckbox
              id="smart-score-suggestions"
              checked={academic.smartSuggestions.scoreSuggestions}
              onChange={(v) => updateSmartSuggestion('scoreSuggestions', v)}
              onUiClick={onUiClick}
            />
          }
        />

        <SettingsRow
          title="Study Suggestions"
          description="Show study recommendations on your dashboard"
          control={
            <SettingsCheckbox
              id="smart-study-suggestions"
              checked={academic.smartSuggestions.studySuggestions}
              onChange={(v) => updateSmartSuggestion('studySuggestions', v)}
              onUiClick={onUiClick}
            />
          }
        />

        <SettingsRow
          title="Priority Subject Alerts"
          description="Highlight subjects falling behind your target grade or passing threshold"
          control={
            <SettingsCheckbox
              id="smart-priority-alerts"
              checked={academic.smartSuggestions.prioritySubjectAlerts}
              onChange={(v) => updateSmartSuggestion('prioritySubjectAlerts', v)}
              onUiClick={onUiClick}
            />
          }
        />

        <SettingsRow
          title="Daily Quest Pairing"
          description="Automatically suggest Pomodoro study sessions for your lowest-performing subjects"
          control={
            <SettingsCheckbox
              id="smart-daily-quest-pairing"
              checked={academic.smartSuggestions.dailyQuestPairing}
              onChange={(v) => updateSmartSuggestion('dailyQuestPairing', v)}
              onUiClick={onUiClick}
            />
          }
        />
      </SettingsSection>

      {/* Confirmation Prompt Modal for deleting a custom weight category */}
      <SettingsModal
        open={Boolean(pendingDeleteCat)}
        title="Remove Weight Category?"
        onClose={() => setPendingDeleteCat(null)}
      >
        <p className="text-[14px] text-[#756046]">
          Are you sure you want to remove{' '}
          <strong className="text-[#2C293E]">{pendingDeleteCat?.name}</strong> from your computation
          weights? You can re-balance the remaining categories to 100% afterwards.
        </p>
        <div className="mt-5 flex justify-end gap-2.5">
          <SettingsButton variant="secondary" onClick={() => setPendingDeleteCat(null)}>
            Cancel
          </SettingsButton>
          <SettingsButton
            variant="dangerSolid"
            onClick={() => performDeleteCategory(pendingDeleteCat.id)}
          >
            Remove Category
          </SettingsButton>
        </div>
      </SettingsModal>
    </div>
  );
}
