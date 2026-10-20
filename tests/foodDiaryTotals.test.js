import { describe, it, expect } from 'vitest';
import { calculateDiaryTotals } from '../src/utils/nutritionCalculations';

describe('Food Diary Totals Aggregation', () => {
  it('correctly sums calories, protein, carbs and fats for multiple items', () => {
    const entries = [
      { id: 1, name: 'Oats with milk', meal: 'Breakfast', calories: 350, protein: 15, carbs: 50, fats: 10 },
      { id: 2, name: 'Eggs & toast', meal: 'Breakfast', calories: 250, protein: 20, carbs: 20, fats: 10 },
      { id: 3, name: 'Chicken, rice & veg', meal: 'Lunch', calories: 450, protein: 38, carbs: 45, fats: 9 },
    ];

    const totals = calculateDiaryTotals(entries);
    expect(totals.calories).toBe(1050);
    expect(totals.protein).toBe(73);
    expect(totals.carbs).toBe(115);
    expect(totals.fats).toBe(29);

    // Verify per-meal breakdown
    expect(totals.byMeal.Breakfast.calories).toBe(600);
    expect(totals.byMeal.Breakfast.protein).toBe(35);
    expect(totals.byMeal.Lunch.calories).toBe(450);
    expect(totals.byMeal.Lunch.protein).toBe(38);
    expect(totals.byMeal.Dinner.calories).toBe(0);
  });

  it('handles empty entries array returning zeros and empty structures', () => {
    const totals = calculateDiaryTotals([]);
    expect(totals).toMatchObject({
      calories: 0,
      protein: 0,
      carbs: 0,
      fats: 0,
      fiber: 0,
      entryCount: 0,
    });
    expect(totals.byMeal.Breakfast.calories).toBe(0);
  });

  it('tolerates non-numeric or string values safely', () => {
    const entries = [
      { calories: '300', protein: '20.5', carbs: null, fats: undefined },
    ];
    const totals = calculateDiaryTotals(entries);
    expect(totals.calories).toBe(300);
    expect(totals.protein).toBe(21);
    expect(totals.carbs).toBe(0);
    expect(totals.fats).toBe(0);
  });

  it('aggregates micronutrients correctly without treating missing values as zero', () => {
    const entries = [
      {
        name: 'Curd',
        calories: 100,
        protein: 8,
        carbs: 10,
        fats: 3,
        calcium: 290,
        iron: null, // Unknown/unreported
      },
      {
        name: 'Spinach',
        calories: 30,
        protein: 3,
        carbs: 4,
        fats: 0,
        calcium: 99,
        iron: 2.7,
      },
      {
        name: 'White Rice',
        calories: 200,
        protein: 4,
        carbs: 44,
        fats: 0,
        // neither calcium nor iron explicitly recorded
      },
    ];

    const totals = calculateDiaryTotals(entries);

    // Calcium was reported in 2 items (290 + 99 = 389)
    expect(totals.micronutrients.calcium).toBe(389);
    expect(totals.coverage.calcium.reportedCount).toBe(2);

    // Iron was reported in 1 item (2.7)
    expect(totals.micronutrients.iron).toBe(2.7);
    expect(totals.coverage.iron.reportedCount).toBe(1);

    // Vitamin D was reported in 0 items -> must remain null, NOT 0!
    expect(totals.micronutrients.vitamin_d).toBeNull();
    expect(totals.coverage.vitamin_d.reportedCount).toBe(0);
  });
});
