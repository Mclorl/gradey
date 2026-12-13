// Default settings structure and deep-merge helper for Gradey Settings

export const DEFAULT_SUBJECT_WEIGHTS = [
  { id: 'examination', name: 'Examination', weight: 40, custom: false },
  { id: 'quiz', name: 'Quiz', weight: 20, custom: false },
  { id: 'activities', name: 'Activities', weight: 15, custom: false },
  { id: 'attendance', name: 'Attendance', weight: 10, custom: false },
  { id: 'homework', name: 'Homework', weight: 15, custom: false },
];

export const DEFAULT_SETTINGS = {
  account: {
    connectedProviders: {
      emailPassword: true,
    },
  },
  general: {
    notifications: {
      taskDeadline: true,
      upcomingExamination: true,
      dailyQuests: true,
      achievements: true,
      lowGradeAlerts: true,
      studyTimerAlerts: true,
    },
    reminderLeadTime: '1-day',
    desktopNotification: false,
    emailNotification: true,
    language: 'en-US',
    timeFormat: '12h',
    dateFormat: 'MM/DD/YYYY',
    timeZone: 'Asia/Manila',
    defaultStartupPage: 'home',
    completedTasksDisplay: 'move-bottom',
    autoCalculateAverages: true,
    autoCheckDailyQuests: true,
    persistentStudyTimer: true,
    enableKeyboardShortcuts: true,
    confirmationPrompts: true,
  },
  academic: {
    gradingScale: 'percentage', // 'grade-point' | 'percentage'
    gradePointFormat: 'ph-1-5', // 'ph-1-5' (1.00-5.00) | 'us-4-0' (4.0 GPA)
    passingThreshold: 75,
    selectedWeightSubject: 'default',
    weightsBySubject: {
      default: DEFAULT_SUBJECT_WEIGHTS.map((c) => ({ ...c })),
    },
    semester: '1st Semester',
    schoolYearStart: '2025',
    schoolYearEnd: '2026',
    selectedGoalSubject: 'overall',
    goalsBySubject: {
      overall: { goal: 90, finalGrade: 89.2 },
      'app-dev': { goal: 92, finalGrade: 91.5 },
      dsa: { goal: 88, finalGrade: 84.0 },
      dbms: { goal: 90, finalGrade: 90.2 },
      'discrete-math': { goal: 86, finalGrade: 81.4 },
      'cell-bio': { goal: 90, finalGrade: 89.2 },
    },
    smartSuggestions: {
      scoreSuggestions: true,
      studySuggestions: true,
      prioritySubjectAlerts: true,
      dailyQuestPairing: true,
    },
  },
  game: {
    pomodoro: {
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      playCompletionChime: true,
      backgroundFocusAudio: false,
      backgroundAudioPreset: 'warm-study',
      autoStartBreaksAndSessions: false,
    },
    dailyQuests: {
      questSubjectPriority: 'lowest-grade', // 'lowest-grade' | 'upcoming-deadlines' | 'random'
      showDailyXpCapCounter: true,
    },
    cosmetics: {
      particleAnimations: true,
      achievementPopups: true,
      uiSoundEffects: true,
    },
    friendVisibility: {
      characterOutfit: true,
      achievements: true,
      levelAndStreak: true,
    },
  },
};

export function cloneDefaults() {
  return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
}

export function mergeWithDefaults(saved) {
  const base = cloneDefaults();
  if (!saved || typeof saved !== 'object') return base;

  return {
    account: {
      connectedProviders: {
        ...base.account.connectedProviders,
        ...(saved.account?.connectedProviders || {}),
      },
    },
    general: {
      ...base.general,
      ...(saved.general || {}),
      notifications: {
        ...base.general.notifications,
        ...(saved.general?.notifications || {}),
      },
    },
    academic: {
      ...base.academic,
      ...(saved.academic || {}),
      weightsBySubject: {
        ...base.academic.weightsBySubject,
        ...(saved.academic?.weightsBySubject || {}),
      },
      goalsBySubject: {
        ...base.academic.goalsBySubject,
        ...(saved.academic?.goalsBySubject || {}),
      },
      smartSuggestions: {
        ...base.academic.smartSuggestions,
        ...(saved.academic?.smartSuggestions || {}),
      },
    },
    game: {
      pomodoro: {
        ...base.game.pomodoro,
        ...(saved.game?.pomodoro || {}),
      },
      dailyQuests: {
        ...base.game.dailyQuests,
        ...(saved.game?.dailyQuests || {}),
      },
      cosmetics: {
        ...base.game.cosmetics,
        ...(saved.game?.cosmetics || {}),
      },
      friendVisibility: {
        ...base.game.friendVisibility,
        ...(saved.game?.friendVisibility || {}),
      },
    },
  };
}
