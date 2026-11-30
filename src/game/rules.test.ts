import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AREA_CYCLE_TARGET_XP,
  AUTO_NEURO_SEQUENCE,
  CYCLE_HAND_SIZE,
  CYCLE_REWARD_BONUS_XP,
  CYCLE_REWARD_CARD_ID,
  applyNeuroComboXp,
  applyQuestEdit,
  applyXpDelta,
  calculateLevel,
  calculateNeuroRank,
  computeDailyContractStatus,
  computeDeckStats,
  computeUpdatedStreak,
  createCycleRewardQuest,
  createEmptyAreaCycleXp,
  createEmptyCycleHand,
  createQuestFromBlueprint,
  filterAndSortQuests,
  findMissingStarterQuests,
  generateBreachPuzzle,
  generateNBackSession,
  generateNeuroExercise,
  getCycleHandQuests,
  getCycleProgress,
  getCycleQuests,
  getCyberwareLoadout,
  getVisibleDeckQuests,
  isNBackMatch,
  pickNextAutoNeuroMode,
  reconcileCycleHand,
  redrawCycleHand,
  resetExpiredDailyQuests,
  restartCycleQuests,
  slotQuestIntoCycleHand,
  toggleQuestStep,
  toggleWholeQuest,
  validateQuestInput,
  validateSystemInput,
} from './rules';
import { createStarterQuests } from './seedData';
import type { DailyLog, RecoveryQuest, SystemBlueprint, UserProfile } from '../types/recovery';

const baseProfile: UserProfile = {
  uid: 'guest-user',
  displayName: 'Operator',
  capacityMode: 'heavy_fog',
  xp: 0,
  recoveryXp: 0,
  organizeXp: 0,
  cleanXp: 0,
  systemsXp: 0,
  neuroXp: 0,
  streakDays: 0,
  lastActiveDate: '',
  soundEnabled: true,
};

const sampleQuests: RecoveryQuest[] = [
  {
    id: 'q1',
    ownerId: 'guest-user',
    title: 'Clear 2-foot desk zone',
    sector: 'clean',
    energyCost: 'low',
    xpReward: 25,
    estimatedMinutes: 2,
    steps: ['Move mugs to sink', 'Wipe keyboard area'],
    completedStepIndices: [],
    completed: false,
    isDaily: true,
    lastCompletedDate: '',
    notes: '',
  },
  {
    id: 'q2',
    ownerId: 'guest-user',
    title: 'Deep systems audit',
    sector: 'systems',
    energyCost: 'high',
    xpReward: 70,
    estimatedMinutes: 25,
    steps: ['Map routines', 'Update cues', 'Archive old notes'],
    completedStepIndices: [],
    completed: false,
    isDaily: false,
    lastCompletedDate: '',
    notes: '',
  },
];

test('calculateLevel advances smoothly along quadratic XP curve', () => {
  assert.equal(calculateLevel(0).level, 1);
  assert.equal(calculateLevel(99).level, 1);
  assert.equal(calculateLevel(100).level, 2);
  assert.equal(calculateLevel(250).level, 3);
  assert.equal(calculateLevel(150).progressPercent, 33);
});

test('computeUpdatedStreak handles same day, consecutive day, and gentle gap reset', () => {
  assert.equal(computeUpdatedStreak('', 0, '2026-11-26'), 1);
  assert.equal(computeUpdatedStreak('2026-11-26', 3, '2026-11-26'), 3);
  assert.equal(computeUpdatedStreak('2026-11-25', 3, '2026-11-26'), 4);
  assert.equal(computeUpdatedStreak('2026-11-20', 5, '2026-11-26'), 1);
});

test('filterAndSortQuests respects heavy_fog capacity filter and sorting', () => {
  const recommendedOnly = filterAndSortQuests(sampleQuests, 'all', 'heavy_fog', true);
  assert.equal(recommendedOnly.length, 1);
  assert.equal(recommendedOnly[0].id, 'q1');

  const allShown = filterAndSortQuests(sampleQuests, 'all', 'heavy_fog', false);
  assert.equal(allShown.length, 2);
  assert.equal(allShown[0].id, 'q1');
});

test('toggleQuestStep toggles checklist steps without auto-completing quest or awarding XP', () => {
  const r1 = toggleQuestStep(sampleQuests[0], 0, '2026-11-26');
  assert.equal(r1.updatedQuest.completed, false);
  assert.deepEqual(r1.updatedQuest.completedStepIndices, [0]);
  assert.equal(r1.xpDelta, 0);
  assert.equal(r1.justCompleted, false);

  const r2 = toggleQuestStep(r1.updatedQuest, 1, '2026-11-26');
  assert.equal(r2.updatedQuest.completed, false);
  assert.deepEqual(r2.updatedQuest.completedStepIndices, [0, 1]);
  assert.equal(r2.xpDelta, 0);
  assert.equal(r2.justCompleted, false);

  const r3 = toggleQuestStep(r2.updatedQuest, 1, '2026-11-26');
  assert.equal(r3.updatedQuest.completed, false);
  assert.deepEqual(r3.updatedQuest.completedStepIndices, [0]);
  assert.equal(r3.xpDelta, 0);
  assert.equal(r3.justCompleted, false);
});

test('toggleWholeQuest completes and uncompletes quest and applyXpDelta updates sector XP', () => {
  const completed = toggleWholeQuest(sampleQuests[0], '2026-11-26');
  assert.equal(completed.updatedQuest.completed, true);
  assert.deepEqual(completed.updatedQuest.completedStepIndices, [0, 1]);
  assert.equal(completed.xpDelta, 25);

  const updatedProfile = applyXpDelta(baseProfile, 'clean', 25, '2026-11-26');
  assert.equal(updatedProfile.xp, 25);
  assert.equal(updatedProfile.cleanXp, 25);
  assert.equal(updatedProfile.streakDays, 1);
});

test('resetExpiredDailyQuests clears yesterday daily quests but keeps today completed', () => {
  const quests: RecoveryQuest[] = [
    { ...sampleQuests[0], completed: true, completedStepIndices: [0, 1], lastCompletedDate: '2026-11-25' },
    { ...sampleQuests[1], isDaily: true, completed: true, completedStepIndices: [0, 1, 2], lastCompletedDate: '2026-11-26' },
  ];
  const reset = resetExpiredDailyQuests(quests, '2026-11-26');
  assert.equal(reset[0].completed, false);
  assert.deepEqual(reset[0].completedStepIndices, []);
  assert.equal(reset[1].completed, true);
});

test('validateQuestInput and validateSystemInput enforce blueprint constraints', () => {
  assert.equal(validateQuestInput({
    title: '   ',
    sector: 'recovery',
    energyCost: 'low',
    estimatedMinutes: 5,
    steps: [],
    isDaily: false,
    notes: '',
  }).valid, false);

  const ok = validateQuestInput({
    title: '  Hydrate and step outside  ',
    sector: 'recovery',
    energyCost: 'low',
    estimatedMinutes: 5,
    steps: ['Fill glass', 'Step onto porch'],
    isDaily: true,
    notes: 'Gentle start',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.sanitized?.xpReward, 40);

  assert.equal(validateSystemInput({
    title: 'Morning Anchor',
    sector: 'systems',
    triggerCue: 'After alarm',
    checklist: [],
  }).valid, false);
});

test('createQuestFromBlueprint instantiates valid quest', () => {
  const bp: SystemBlueprint = {
    id: 'sys-1',
    ownerId: 'u1',
    title: 'Desk Reset',
    sector: 'clean',
    triggerCue: 'End of afternoon',
    checklist: ['Trash out', 'Wipe surface'],
    timesUsed: 2,
  };
  const q = createQuestFromBlueprint(bp, 'u1', 'q-new');
  assert.equal(q.sector, 'clean');
  assert.equal(q.energyCost, 'low');
  assert.equal(q.steps.length, 2);
});

test('generateNeuroExercise produces valid options and correctIndex across kinds', () => {
  const arith = generateNeuroExercise('arithmetic', 'gentle', 7);
  assert.equal(arith.options.length, 3);
  assert.ok(arith.correctIndex >= 0 && arith.correctIndex < 3);

  const pat = generateNeuroExercise('pattern', 'steady', 11);
  assert.equal(pat.options.length, 3);
  assert.ok(pat.prompt.includes('?'));

  const arg = generateNeuroExercise('argument', 'deep', 3);
  assert.ok(arg.contextPassage && arg.contextPassage.length > 20);
});

test('getCyberwareLoadout computes tier upgrades from sector XP', () => {
  const upgraded: UserProfile = {
    ...baseProfile,
    recoveryXp: 35,
    cleanXp: 120,
    systemsXp: 240,
  };
  const loadout = getCyberwareLoadout(upgraded);
  assert.equal(loadout.length, 5);
  assert.equal(loadout.find((c) => c.sector === 'recovery')?.tier, 1);
  assert.equal(loadout.find((c) => c.sector === 'clean')?.tier, 2);
  assert.equal(loadout.find((c) => c.sector === 'systems')?.tier, 3);
  assert.equal(loadout.find((c) => c.sector === 'organize')?.tier, 0);
});

test('computeDailyContractStatus adapts target to heavy_fog and tracks progress', () => {
  const log: DailyLog = {
    id: '2026-11-27',
    ownerId: 'guest-user',
    date: '2026-11-27',
    clarityRating: 3,
    fogLevel: 'heavy_fog',
    foundations: ['sleep_anchor'],
    reflection: '',
    neuroSprintsCompleted: 0,
  };
  const quests: RecoveryQuest[] = [
    { ...sampleQuests[0], completed: true, lastCompletedDate: '2026-11-27' },
  ];
  const status = computeDailyContractStatus(quests, log, '2026-11-27', 'heavy_fog');
  assert.equal(status.targetActions, 2);
  assert.equal(status.actionsDone, 2);
  assert.equal(status.completed, true);
});

test('generateBreachPuzzle generates solvable alternating row/col solution path', () => {
  const puzzle = generateBreachPuzzle('steady', 42);
  assert.equal(puzzle.size, 4);
  assert.equal(puzzle.targetSequence.length, 3);
  assert.equal(puzzle.solutionPath.length, 3);
  assert.equal(puzzle.solutionPath[0].row, 0);
  // Step 1 must share column with step 0; step 2 must share row with step 1
  assert.equal(puzzle.solutionPath[1].col, puzzle.solutionPath[0].col);
  assert.equal(puzzle.solutionPath[2].row, puzzle.solutionPath[1].row);
  assert.equal(
    puzzle.grid[puzzle.solutionPath[0].row][puzzle.solutionPath[0].col],
    puzzle.targetSequence[0]
  );
});

test('getCycleProgress tracks active sector XP targets and restartCycleQuests resets cycle tasks', () => {
  const cycleQuests = getCycleQuests(sampleQuests, 'heavy_fog');
  assert.equal(cycleQuests.length, 1);
  assert.equal(cycleQuests[0].id, 'q1');

  const areaXp = {
    ...createEmptyAreaCycleXp(),
    clean: AREA_CYCLE_TARGET_XP,
    systems: 0,
  };
  const partial = getCycleProgress(sampleQuests, 'heavy_fog', [], areaXp);
  assert.equal(partial.total, 2);
  assert.equal(partial.completed, 1);
  assert.equal(partial.remaining, 1);
  assert.equal(partial.percent, 50);
  assert.equal(partial.isComplete, false);

  const doneAreaXp = {
    ...createEmptyAreaCycleXp(),
    clean: AREA_CYCLE_TARGET_XP,
    systems: AREA_CYCLE_TARGET_XP,
  };
  const doneProgress = getCycleProgress(sampleQuests, 'heavy_fog', [], doneAreaXp);
  assert.equal(doneProgress.completed, 2);
  assert.equal(doneProgress.remaining, 0);
  assert.equal(doneProgress.isComplete, true);

  const doneQuests: RecoveryQuest[] = [
    { ...sampleQuests[0], completed: true, completedStepIndices: [0, 1], lastCompletedDate: '2026-11-27' },
    sampleQuests[1],
  ];
  const restarted = restartCycleQuests(doneQuests, doneProgress.cycleQuestIds);
  assert.equal(restarted[0].completed, false);
  assert.deepEqual(restarted[0].completedStepIndices, []);
  assert.equal(restarted[0].lastCompletedDate, '2026-11-27');

  const emptyLog: DailyLog = {
    id: '2026-11-27',
    ownerId: 'guest-user',
    date: '2026-11-27',
    clarityRating: 3,
    fogLevel: 'heavy_fog',
    foundations: [],
    reflection: '',
    neuroSprintsCompleted: 0,
  };
  const contractAfterCycle = computeDailyContractStatus(restarted, emptyLog, '2026-11-27', 'heavy_fog', 1);
  assert.equal(contractAfterCycle.completed, true);
  assert.equal(contractAfterCycle.actionsDone, 2);
});

test('hidden quests are excluded from visible deck, cycles, and stats while missing starter cards are detected', () => {
  const visible = getVisibleDeckQuests(sampleQuests, ['q1']);
  assert.equal(visible.length, 1);
  assert.equal(visible[0].id, 'q2');

  const cycleAfterHide = getCycleProgress(sampleQuests, 'clear', ['q1']);
  assert.equal(cycleAfterHide.total, 1);
  assert.deepEqual(cycleAfterHide.cycleQuestIds, ['q2']);

  const missing = findMissingStarterQuests([sampleQuests[0]], sampleQuests);
  assert.equal(missing.length, 1);
  assert.equal(missing[0].id, 'q2');

  const stats = computeDeckStats(
    [{ ...sampleQuests[0], completed: true }, sampleQuests[1]],
    [
      {
        id: '2026-11-27',
        ownerId: 'guest-user',
        date: '2026-11-27',
        clarityRating: 4,
        fogLevel: 'steady',
        foundations: [],
        reflection: '',
        neuroSprintsCompleted: 2,
      },
    ],
    ['q2']
  );
  assert.equal(stats.totalLibraryCards, 2);
  assert.equal(stats.activeDeckCards, 1);
  assert.equal(stats.hiddenDeckCards, 1);
  assert.equal(stats.completedCards, 1);
  assert.equal(stats.totalNeuroWarmups, 2);
  assert.equal(stats.averageClarity, 4);
});

test('validateQuestInput allows optional empty checklist and applyQuestEdit clamps step indices', () => {
  const noSteps = validateQuestInput({
    title: 'Replace kitchen bulb',
    sector: 'systems',
    energyCost: 'low',
    estimatedMinutes: 4,
    steps: [],
    isDaily: false,
    notes: 'Grab spare LED from drawer',
  });
  assert.equal(noSteps.valid, true);
  assert.deepEqual(noSteps.sanitized?.steps, []);
  assert.equal(noSteps.sanitized?.xpReward, 30);

  const edited = applyQuestEdit(
    { ...sampleQuests[0], completedStepIndices: [0, 1] },
    {
      title: 'Quick Desk Reset',
      sector: 'clean',
      energyCost: 'low',
      estimatedMinutes: 3,
      steps: ['Wipe keyboard'],
      isDaily: false,
      notes: '',
      xpReward: 30,
    }
  );
  assert.equal(edited.title, 'Quick Desk Reset');
  assert.deepEqual(edited.completedStepIndices, [0]);
});

test('Stroop, Task Switch, N-Back drills and Neuro combo/rank math produce valid outputs', () => {
  const stroop = generateNeuroExercise('stroop', 'steady', 19);
  assert.equal(stroop.options.length, 3);
  assert.equal(stroop.visualCue?.kind, 'stroop');
  assert.ok(stroop.correctIndex >= 0 && stroop.correctIndex < 3);

  const sw = generateNeuroExercise('switch', 'deep', 23);
  assert.equal(sw.options.length, 2);
  assert.equal(sw.visualCue?.kind, 'switch');

  const nback = generateNBackSession('steady', 31);
  assert.equal(nback.n, 2);
  assert.equal(nback.sequence.length, 7);
  const matchCount = nback.sequence.filter((_, i) => isNBackMatch(nback.sequence, i, nback.n)).length;
  assert.ok(matchCount >= 2);

  assert.equal(calculateNeuroRank(0).tier, 1);
  assert.equal(calculateNeuroRank(130).tier, 3);
  assert.equal(applyNeuroComboXp(40, 1), 40);
  assert.equal(applyNeuroComboXp(40, 2), 50);
  assert.equal(applyNeuroComboXp(40, 4), 60);
});

test('reconcileCycleHand draws 3 cards per sector, respects pinned cards, guarantees low-energy option, and redraw rotates choices', () => {
  const starters = createStarterQuests('guest-user');
  assert.equal(starters.length, 29);
  assert.equal(new Set(starters.map((q) => q.id)).size, 29);
  for (const q of starters) {
    assert.ok(q.title.length >= 1 && q.title.length <= 120, `Invalid title length: ${q.id}`);
    assert.ok(q.steps.length <= 8, `Too many steps: ${q.id}`);
    for (const s of q.steps) {
      assert.ok(s.length <= 160, `Step too long in ${q.id}`);
    }
    assert.ok(q.notes.length <= 400, `Notes too long in ${q.id}`);
    assert.ok(q.xpReward >= 5 && q.xpReward <= 200, `Invalid XP in ${q.id}`);
    assert.ok(q.estimatedMinutes >= 1 && q.estimatedMinutes <= 120, `Invalid minutes in ${q.id}`);
    assert.ok(!/psychiatrist|neurologist/i.test(`${q.title} ${q.notes} ${q.steps.join(' ')}`), `Unexpected clinician text in ${q.id}`);
  }
  const chickenCard = starters.find((q) => q.id === 'quest-rec-chicken');
  assert.ok(chickenCard);
  assert.equal(chickenCard.sector, 'recovery');
  assert.equal(chickenCard.energyCost, 'low');
  assert.equal(chickenCard.xpReward, 40);
  assert.equal(chickenCard.steps.length, 3);
  const primeCard = starters.find((q) => q.id === 'quest-org-prime');
  assert.ok(primeCard);
  assert.equal(primeCard.sector, 'organize');
  assert.equal(primeCard.steps.length, 5);
  assert.equal(primeCard.estimatedMinutes, 35);

  const pinnedId = 'quest-rec-reading';
  const hand = reconcileCycleHand(
    starters,
    'steady',
    [],
    [pinnedId],
    createEmptyCycleHand(),
    101
  );

  assert.equal(hand.recovery.length, CYCLE_HAND_SIZE);
  assert.equal(hand.organize.length, CYCLE_HAND_SIZE);
  assert.equal(hand.clean.length, CYCLE_HAND_SIZE);
  assert.equal(hand.systems.length, CYCLE_HAND_SIZE);
  assert.ok(hand.recovery.includes(pinnedId));

  // Every sector hand must include at least one low-energy option
  const handQuests = getCycleHandQuests(starters, hand);
  assert.equal(handQuests.length, 12);
  for (const sector of ['recovery', 'organize', 'clean', 'systems'] as const) {
    assert.ok(
      handQuests.some((q) => q.sector === sector && q.energyCost === 'low'),
      `Sector ${sector} must include at least one low-energy option`
    );
  }

  // Redraw keeps pinned card and swaps at least one unpinned card in each sector when 4+ exist
  const redrawn = redrawCycleHand(starters, 'steady', [], [pinnedId], hand, {
    preserveCompleted: true,
    seed: 999,
  });
  assert.ok(redrawn.recovery.includes(pinnedId));
  assert.equal(redrawn.recovery.length, CYCLE_HAND_SIZE);

  // Slotting a newly created card adds it to the sector hand
  const custom: RecoveryQuest = {
    ...starters[0],
    id: 'quest-custom-new',
    sector: 'clean',
    title: 'Custom Fix',
  };
  const slotted = slotQuestIntoCycleHand(hand, custom, [pinnedId]);
  assert.ok(slotted.clean.includes('quest-custom-new'));
  assert.equal(slotted.clean.length, CYCLE_HAND_SIZE);
});

test('createCycleRewardQuest creates gated reward card and pickNextAutoNeuroMode rotates drills', () => {
  const rewardCard = createCycleRewardQuest('guest-user', 'Eat a piece of chocolate', 1, [0]);
  assert.equal(rewardCard.id, CYCLE_REWARD_CARD_ID);
  assert.equal(rewardCard.title, 'Eat a piece of chocolate');
  assert.equal(rewardCard.xpReward, CYCLE_REWARD_BONUS_XP);
  assert.deepEqual(rewardCard.completedStepIndices, [0]);
  assert.equal(rewardCard.steps.length, 3);

  for (const mode of AUTO_NEURO_SEQUENCE) {
    const next = pickNextAutoNeuroMode(mode, 7);
    assert.notEqual(next, mode);
    assert.ok(AUTO_NEURO_SEQUENCE.includes(next));
  }
});




