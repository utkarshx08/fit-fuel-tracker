import { describe, it, expect, beforeEach } from 'vitest';
import {
  searchLocalFoods,
  searchFoodDatabase,
} from '../src/services/nutritionApi';
import {
  calculateServingNutrition,
  calculateDiaryTotals,
  calculateRemainingCalories,
} from '../src/utils/nutritionCalculations';
import * as fitnessService from '../src/services/fitnessService';
import { CURATED_FOOD_DATABASE } from '../src/data/curatedFoods';

describe('FitFuel 2.0 Acceptance Criteria Suite', () => {
  const testUserId = '11111111-1111-4111-a111-111111111111';

  beforeEach(() => {
    fitnessService.clearAllLocalData();
  });

  // Criterion 1: Searching for a common food returns static results even if APIs are unavailable
  it('Criterion 1: Searching for a common food returns static results even if APIs are unavailable', () => {
    const results = searchLocalFoods('roti');
    expect(results.length).toBeGreaterThan(0);
    const roti = results.find((r) => r.name.toLowerCase().includes('roti'));
    expect(roti).toBeDefined();
    expect(roti.is_verified).toBe(true);
    expect(roti.calories).toBeGreaterThan(0);
  });

  // Criterion 2: Curated Indian and international dataset integrity
  it('Criterion 2: Curated dataset contains essential Indian and international staples with micronutrients', () => {
    expect(CURATED_FOOD_DATABASE.length).toBeGreaterThanOrEqual(20);

    const chicken = CURATED_FOOD_DATABASE.find((f) => f.id.includes('chicken-breast'));
    expect(chicken).toBeDefined();
    expect(chicken.protein).toBe(31.0);
    expect(chicken.iron).toBeGreaterThan(0);

    const paneer = CURATED_FOOD_DATABASE.find((f) => f.id.includes('paneer-raw'));
    expect(paneer).toBeDefined();
    expect(paneer.calcium).toBeGreaterThan(300); // Paneer is calcium rich
  });

  // Criterion 3: Selecting a food and changing the serving updates every available nutrient correctly
  it('Criterion 3: Selecting a food and changing serving updates every available nutrient correctly', () => {
    const egg = CURATED_FOOD_DATABASE.find((f) => f.id.includes('whole-egg'));
    expect(egg).toBeDefined();

    // 1 egg base: 72 kcal, 6.3g P, 0.4g C, 4.8g F
    const oneEgg = calculateServingNutrition(egg, 1, 'egg');
    expect(oneEgg.calories).toBe(72);
    expect(oneEgg.protein).toBe(6.3);

    // 3 eggs
    const threeEggs = calculateServingNutrition(egg, 3, 'egg');
    expect(threeEggs.calories).toBe(216);
    expect(threeEggs.protein).toBe(18.9);
    expect(threeEggs.fats).toBe(14.4);
    expect(threeEggs.micronutrients.calcium).toBe(84); // 28 * 3
  });

  // Criterion 4: Adding a food updates the correct meal and daily totals
  it('Criterion 4: Adding a food updates the correct meal and daily totals', async () => {
    const entry = await fitnessService.addFoodDiaryEntry(testUserId, {
      name: 'Paneer (Raw)',
      meal: 'Lunch',
      serving_size: 100,
      serving_unit: 'g',
      calories: 265,
      protein: 18.3,
      carbs: 3.4,
      fats: 20.8,
      entry_date: '2026-10-18',
    });

    expect(entry.id).toBeDefined();
    expect(entry.meal).toBe('Lunch');

    const diary = await fitnessService.getFoodDiary(testUserId, '2026-10-18');
    expect(diary.length).toBe(1);

    const totals = calculateDiaryTotals(diary);
    expect(totals.calories).toBe(265);
    expect(totals.protein).toBe(18);
    expect(totals.byMeal.Lunch.calories).toBe(265);
    expect(totals.byMeal.Breakfast.calories).toBe(0);
  });

  // Criterion 5: Editing or deleting a food updates the totals correctly
  it('Criterion 5: Editing and deleting a food updates the totals correctly', async () => {
    const entry = await fitnessService.addFoodDiaryEntry(testUserId, {
      name: 'Oats with milk',
      meal: 'Breakfast',
      serving_size: 1,
      serving_unit: 'bowl',
      calories: 300,
      protein: 15,
      carbs: 45,
      fats: 6,
      entry_date: '2026-10-18',
    });

    // Update serving
    const updated = await fitnessService.updateFoodDiaryEntry(testUserId, entry.id, {
      calories: 450,
      protein: 22.5,
    });
    expect(updated.calories).toBe(450);

    let diary = await fitnessService.getFoodDiary(testUserId, '2026-10-18');
    let totals = calculateDiaryTotals(diary);
    expect(totals.calories).toBe(450);

    // Delete
    await fitnessService.deleteFoodDiaryEntry(testUserId, entry.id);
    diary = await fitnessService.getFoodDiary(testUserId, '2026-10-18');
    expect(diary.length).toBe(0);
    totals = calculateDiaryTotals(diary);
    expect(totals.calories).toBe(0);
  });

  // Criterion 6: Duplicating food entries works without accidental collision
  it('Criterion 6: Duplicating food entries creates distinct records', async () => {
    const original = await fitnessService.addFoodDiaryEntry(testUserId, {
      name: 'Whole Large Egg',
      meal: 'Breakfast',
      serving_size: 2,
      serving_unit: 'eggs',
      calories: 144,
      protein: 12.6,
      carbs: 0.8,
      fats: 9.6,
      entry_date: '2026-10-18',
    });

    const duplicated = await fitnessService.duplicateFoodDiaryEntry(
      testUserId,
      original.id,
      'Snacks'
    );

    expect(duplicated.id).not.toBe(original.id);
    expect(duplicated.meal).toBe('Snacks');
    expect(duplicated.calories).toBe(144);

    const diary = await fitnessService.getFoodDiary(testUserId, '2026-10-18');
    expect(diary.length).toBe(2);
    expect(diary.some((f) => f.meal === 'Breakfast')).toBe(true);
    expect(diary.some((f) => f.meal === 'Snacks')).toBe(true);
  });

  // Criterion 7: Previous and future dates show their corresponding entries
  it('Criterion 7: Date partitioning isolates diary entries per date', async () => {
    await fitnessService.addFoodDiaryEntry(testUserId, {
      name: 'Yesterday Meal',
      meal: 'Dinner',
      calories: 600,
      protein: 40,
      carbs: 50,
      fats: 15,
      entry_date: '2026-10-17',
    });

    await fitnessService.addFoodDiaryEntry(testUserId, {
      name: 'Today Meal',
      meal: 'Lunch',
      calories: 400,
      protein: 30,
      carbs: 35,
      fats: 10,
      entry_date: '2026-10-18',
    });

    const yesterdayDiary = await fitnessService.getFoodDiary(testUserId, '2026-10-17');
    const todayDiary = await fitnessService.getFoodDiary(testUserId, '2026-10-18');

    expect(yesterdayDiary.length).toBe(1);
    expect(yesterdayDiary[0].name).toBe('Yesterday Meal');

    expect(todayDiary.length).toBe(1);
    expect(todayDiary[0].name).toBe('Today Meal');
  });

  // Criterion 8: Micronutrients aggregate without treating missing values as zero
  it('Criterion 8: Micronutrients distinguish missing from zero', () => {
    const entries = [
      {
        name: 'Food A',
        calories: 100,
        protein: 10,
        carbs: 10,
        fats: 2,
        calcium: 150,
        vitamin_c: null, // missing
      },
      {
        name: 'Food B',
        calories: 100,
        protein: 10,
        carbs: 10,
        fats: 2,
        calcium: null, // missing
        vitamin_c: 30,
      },
    ];

    const totals = calculateDiaryTotals(entries);
    expect(totals.micronutrients.calcium).toBe(150);
    expect(totals.micronutrients.vitamin_c).toBe(30);
    expect(totals.micronutrients.iron).toBeNull(); // Never reported -> null, not 0!
  });

  // Criterion 9: Users cannot access another user's private diary or custom foods
  it('Criterion 9: User storage isolation keeps separate stores per user', async () => {
    const userA = '22222222-2222-4222-a222-222222222222';
    const userB = '33333333-3333-4333-a333-333333333333';

    await fitnessService.addFoodDiaryEntry(userA, {
      name: 'Secret User A Food',
      meal: 'Breakfast',
      calories: 500,
      protein: 35,
      carbs: 40,
      fats: 10,
      entry_date: '2026-10-18',
    });

    const userADiary = await fitnessService.getFoodDiary(userA, '2026-10-18');
    const userBDiary = await fitnessService.getFoodDiary(userB, '2026-10-18');

    expect(userADiary.length).toBe(1);
    expect(userBDiary.length).toBe(0); // User B has no access to User A's data
  });

  // Criterion 10: Negative calories remaining when goal is exceeded
  it('Criterion 10: Allows negative remaining calories when goal is exceeded', () => {
    const goal = 2000;
    const consumed = 2350;
    const remaining = calculateRemainingCalories(goal, consumed, 0);
    expect(remaining).toBe(-350);
    expect(remaining < 0).toBe(true);
  });
});
