export type Stage = 'forest' | 'ocean' | 'desert' | 'castle'
export type LevelStatus = 'completed' | 'available' | 'locked'

export interface Level {
  id: number
  stage: Stage
  /** World coordinates (1440 × 5760 design space) */
  x: number
  y: number
  size: number
  grayIcon: string
  colorIcon: string
  heading: string
  topic: string
  task: string
  exp: number
  kind: 'upload' | 'assessment'
}

export const WORLD_W = 1440
export const WORLD_H = 5760

const a = (file: string) => `/assets/${file}`

const ICONS = {
  brain: { gray: a('f872b.png'), color: a('948ac.png') },
  gradcap: { gray: a('6d5e5.png'), color: a('5dbd2.png') },
  notebook: { gray: a('86665.png'), color: a('notebook-c.png') },
  star: { gray: a('c615a.png'), color: a('star-c.png') },
  trophy: { gray: a('94949.png'), color: a('trophy-c.png') },
  pencil: { gray: a('6b9b4.png'), color: a('c9275.png') },
  check: { gray: a('check-g.png'), color: a('703a9.png') },
  gold: { gray: a('bb604.png'), color: a('bb604.png') },
}

function lvl(
  id: number,
  stage: Stage,
  x: number,
  y: number,
  size: number,
  icon: keyof typeof ICONS,
  topic: string,
  task: string,
  exp: number,
  kind: Level['kind'] = 'upload',
): Level {
  return {
    id,
    stage,
    x,
    y,
    size,
    grayIcon: ICONS[icon].gray,
    colorIcon: ICONS[icon].color,
    heading: kind === 'assessment' ? 'FINAL ASSESSMENT:' : `ASSIGNMENT ${id}:`,
    topic,
    task,
    exp,
    kind,
  }
}

/** Ordered from the forest (start) up to the castle (finish), following the selected pathway. */
export const LEVELS: Level[] = [
  lvl(1, 'forest', 980.2, 5212.28, 202.77, 'brain', 'C# Fundamentals:', 'Write your first C# Program using Console.WriteLine', 4),
  lvl(2, 'forest', 342.52, 4905.92, 202.77, 'gradcap', 'Variables & Data Types:', "Store a student's name, age and GPA, then print them", 4),
  lvl(3, 'forest', 415.97, 4442.76, 202.77, 'notebook', 'Decision Making:', 'Build a grade calculator using if / else and switch', 5),
  lvl(4, 'ocean', 681.1, 3786.65, 202.77, 'star', 'Loops:', 'Print a multiplication table with for and while loops', 5),
  lvl(5, 'ocean', 1084.07, 3430.68, 224, 'trophy', 'Arrays & Lists:', 'Find the highest and average score in a List<int>', 6),
  lvl(6, 'ocean', 284.26, 3244.77, 202.77, 'pencil', 'Methods:', 'Refactor a calculator into reusable methods', 6),
  lvl(7, 'desert', 586.85, 2810.77, 202.77, 'pencil', 'Classes & Objects:', 'Model a Student class with properties and a constructor', 7),
  lvl(8, 'desert', 997.21, 2791.62, 224, 'gradcap', 'Inheritance:', 'Extend a Person base class into Student and Teacher', 7),
  lvl(9, 'desert', 566.17, 2111.12, 224, 'brain', 'Exception Handling:', 'Guard user input with try / catch / finally', 8),
  lvl(10, 'castle', 617.22, 1444.78, 224, 'check', 'Windows Forms:', 'Build a GUI login form with button click events', 10),
  lvl(11, 'castle', 620, 247.93, 224, 'gold', 'COMP 024 Assessment Test:', 'Pass the final test to conquer the castle', 20, 'assessment'),
]

export interface StageLabel {
  stage: Stage
  text: string
  x: number
  y: number
  w: number
  textLeft: number
}

export const STAGE_LABELS: StageLabel[] = [
  { stage: 'castle', text: ' CASTLE', x: 438, y: 1159.93, w: 182, textLeft: 33.72 },
  { stage: 'desert', text: 'DESERT', x: 70, y: 2369.93, w: 143, textLeft: 19 },
  { stage: 'ocean', text: ' OCEAN', x: 975, y: 3739.93, w: 127, textLeft: 19 },
  { stage: 'forest', text: 'FOREST', x: 70, y: 5109.93, w: 148, textLeft: 19 },
]

export const STAGE_NAMES: Record<Stage, string> = {
  forest: 'Forest',
  ocean: 'Ocean',
  desert: 'Desert',
  castle: 'Castle',
}
