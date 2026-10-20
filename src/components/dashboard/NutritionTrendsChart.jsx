import React, { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  Legend,
  ReferenceLine,
} from 'recharts';
import { getWeekDays } from '../../utils/dateUtils';
import { useFitness } from '../../context/FitnessContext';
import { formatNumber } from '../../utils/formatters';

export default function NutritionTrendsChart() {
  const { foods, goals } = useFitness();
  const [viewMode, setViewMode] = useState('calories'); // 'calories' | 'macros'

  const weekDays = getWeekDays();

  // Aggregate nutrition per day of the week
  const data = weekDays.map((d) => {
    const dayFoods = (foods || []).filter((f) => f.entry_date === d.dateStr);
    const dayCalories = dayFoods.reduce((s, f) => s + (Number(f.calories) || 0), 0);
    const dayProtein = dayFoods.reduce((s, f) => s + (Number(f.protein) || 0), 0);
    const dayCarbs = dayFoods.reduce((s, f) => s + (Number(f.carbs) || 0), 0);
    const dayFats = dayFoods.reduce((s, f) => s + (Number(f.fats) || 0), 0);

    return {
      day: d.label,
      fullDay: d.fullDay,
      dateStr: d.dateStr,
      isToday: d.isToday,
      calories: Math.round(dayCalories),
      protein: Math.round(dayProtein),
      carbs: Math.round(dayCarbs),
      fats: Math.round(dayFats),
      itemCount: dayFoods.length,
    };
  });

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const p = payload[0].payload;
      return (
        <div className="bg-[#131722] border border-[#2b3345] px-3.5 py-2.5 rounded-xl text-xs shadow-2xl space-y-1">
          <p className="text-white font-bold m-0 flex items-center justify-between gap-3">
            <span>{p.fullDay}</span>
            <span className="text-[10px] text-[#7d8697] font-normal">{p.dateStr}</span>
          </p>
          {viewMode === 'calories' ? (
            <div>
              <span className="text-lime font-display font-bold text-sm">
                {formatNumber(p.calories)} kcal
              </span>
              <span className="text-[10px] text-[#868fa0] block">
                Target: {formatNumber(goals.calories)} kcal ({p.calories > 0 ? Math.round((p.calories / goals.calories) * 100) : 0}%)
              </span>
            </div>
          ) : (
            <div className="space-y-0.5 pt-1 text-[11px]">
              <div className="flex justify-between gap-3 text-purpleAccent">
                <span>Protein:</span>
                <b>{p.protein}g</b>
              </div>
              <div className="flex justify-between gap-3 text-orangeAccent">
                <span>Carbs:</span>
                <b>{p.carbs}g</b>
              </div>
              <div className="flex justify-between gap-3 text-blueAccent">
                <span>Fats:</span>
                <b>{p.fats}g</b>
              </div>
            </div>
          )}
          <span className="text-[10px] text-[#6d7586] block pt-1 border-t border-[#222736]">
            {p.itemCount} food item{p.itemCount === 1 ? '' : 's'} logged
          </span>
        </div>
      );
    }
    return null;
  };

  return (
    <article className="panel flex flex-col justify-between">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <small className="eyebrow block">WEEKLY NUTRITION TRENDS</small>
          <h3 className="font-display font-bold text-base text-white m-0 mt-1">
            7-day intake history
          </h3>
        </div>

        {/* View toggle */}
        <div className="flex items-center gap-1 bg-[#121620] border border-[#222838] p-1 rounded-lg">
          <button
            type="button"
            onClick={() => setViewMode('calories')}
            className={`px-2.5 py-1 rounded text-xs font-semibold transition cursor-pointer ${
              viewMode === 'calories'
                ? 'bg-lime text-black font-bold'
                : 'text-[#858d9e] hover:text-white bg-transparent border-0'
            }`}
          >
            Calories
          </button>
          <button
            type="button"
            onClick={() => setViewMode('macros')}
            className={`px-2.5 py-1 rounded text-xs font-semibold transition cursor-pointer ${
              viewMode === 'macros'
                ? 'bg-lime text-black font-bold'
                : 'text-[#858d9e] hover:text-white bg-transparent border-0'
            }`}
          >
            Macros (g)
          </button>
        </div>
      </div>

      <div className="w-full h-[220px] pt-2">
        <ResponsiveContainer width="100%" height="100%">
          {viewMode === 'calories' ? (
            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#81899a', fontSize: 11, fontWeight: 600 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#626b7c', fontSize: 10 }}
                domain={[0, 'auto']}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(200, 241, 105, 0.04)' }} />
              <ReferenceLine
                y={goals.calories}
                stroke="#4a5568"
                strokeDasharray="4 4"
                label={{
                  value: 'Goal',
                  fill: '#858d9e',
                  fontSize: 10,
                  position: 'insideTopRight',
                }}
              />
              <Bar dataKey="calories" radius={[6, 6, 0, 0]} maxBarSize={44}>
                {data.map((entry, index) => {
                  const isOver = entry.calories > goals.calories;
                  const isZero = entry.calories === 0;
                  return (
                    <Cell
                      key={`cell-${index}`}
                      fill={
                        isZero
                          ? '#1e2432'
                          : isOver
                          ? '#f87171'
                          : entry.isToday
                          ? 'var(--lime)'
                          : '#84c43a'
                      }
                    />
                  );
                })}
              </Bar>
            </BarChart>
          ) : (
            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#81899a', fontSize: 11, fontWeight: 600 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#626b7c', fontSize: 10 }}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }} />
              <Legend
                verticalAlign="top"
                align="right"
                iconType="circle"
                wrapperStyle={{ fontSize: '11px', paddingBottom: '8px' }}
              />
              <Bar dataKey="protein" name="Protein" fill="var(--purple)" stackId="a" radius={[0, 0, 0, 0]} />
              <Bar dataKey="carbs" name="Carbs" fill="var(--orange)" stackId="a" radius={[0, 0, 0, 0]} />
              <Bar dataKey="fats" name="Fats" fill="var(--blue)" stackId="a" radius={[4, 4, 0, 0]} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      <div className="flex items-center justify-between pt-3 mt-2 border-t border-[#1e2330] text-[11px] text-[#818a9b]">
        <span>Weekly daily average: <b className="text-white">
          {formatNumber(Math.round(data.reduce((s, d) => s + d.calories, 0) / 7))} kcal
        </b></span>
        <span className="text-[10px] text-[#6a7282]">
          Target: {formatNumber(goals.calories)} kcal/day
        </span>
      </div>
    </article>
  );
}
