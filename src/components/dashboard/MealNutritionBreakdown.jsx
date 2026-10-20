import React from 'react';
import { formatNumber } from '../../utils/formatters';

export default function MealNutritionBreakdown({ totals }) {
  const byMeal = totals?.byMeal || {
    Breakfast: { calories: 0, protein: 0, carbs: 0, fats: 0, count: 0 },
    Lunch: { calories: 0, protein: 0, carbs: 0, fats: 0, count: 0 },
    Dinner: { calories: 0, protein: 0, carbs: 0, fats: 0, count: 0 },
    Snacks: { calories: 0, protein: 0, carbs: 0, fats: 0, count: 0 },
  };

  const totalCalories = totals?.calories || 0;

  const meals = [
    { name: 'Breakfast', color: '#ffb86c', data: byMeal.Breakfast },
    { name: 'Lunch', color: 'var(--lime)', data: byMeal.Lunch },
    { name: 'Dinner', color: '#6cb9ff', data: byMeal.Dinner },
    { name: 'Snacks', color: '#a99bff', data: byMeal.Snacks },
  ];

  return (
    <article className="panel flex flex-col justify-between">
      <div className="flex items-start justify-between mb-4">
        <div>
          <small className="eyebrow block">MEAL COMPARISON</small>
          <h3 className="font-display font-bold text-base text-white m-0 mt-1">
            Nutrition by meal
          </h3>
        </div>
        <span className="tag">Distribution</span>
      </div>

      {/* Visual Multi-Segment Distribution Bar */}
      <div className="space-y-2 mb-4">
        <div className="h-3 rounded-full bg-[#1c2230] overflow-hidden flex">
          {meals.map((m) => {
            const pct = totalCalories > 0 ? (m.data.calories / totalCalories) * 100 : 0;
            if (pct <= 0) return null;
            return (
              <div
                key={m.name}
                style={{ width: `${pct}%`, backgroundColor: m.color }}
                className="h-full transition-all duration-300"
                title={`${m.name}: ${Math.round(pct)}% (${m.data.calories} kcal)`}
              />
            );
          })}
        </div>

        {totalCalories <= 0 && (
          <p className="text-[11px] text-[#717a8c] italic text-center m-0">
            Log foods in your diary to see meal energy distribution
          </p>
        )}
      </div>

      {/* Meal Breakdown Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {meals.map((m) => {
          const pct = totalCalories > 0 ? Math.round((m.data.calories / totalCalories) * 100) : 0;
          return (
            <div
              key={m.name}
              className="p-3 rounded-xl bg-[#121620] border border-[#212635] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-1.5 mb-1">
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: m.color }}
                  />
                  <b className="text-xs text-white truncate">{m.name}</b>
                </div>

                <strong className="block font-display font-bold text-sm text-white my-1">
                  {formatNumber(m.data.calories)}{' '}
                  <small className="text-[10px] text-[#858d9d] font-normal">kcal</small>
                </strong>
                <span className="text-[10px] text-[#737c8e] block">
                  {pct}% of daily total
                </span>
              </div>

              <div className="pt-2 mt-2 border-t border-[#1c212e] text-[10px] text-[#8a92a3] flex items-center justify-between">
                <span className="text-purpleAccent">{Math.round(m.data.protein)}g P</span>
                <span className="text-orangeAccent">{Math.round(m.data.carbs)}g C</span>
                <span className="text-blueAccent">{Math.round(m.data.fats)}g F</span>
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}
