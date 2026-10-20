import React, { useState } from 'react';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { useFitness } from '../context/FitnessContext';
import { formatNumber } from '../utils/formatters';
import {
  calculateProgressPercentage,
  calculateMacroPercentages,
} from '../utils/nutritionCalculations';
import { getFriendlyDateLabel } from '../utils/dateUtils';
import MealCard from '../components/food/MealCard';
import FoodSearchModal from '../components/food/FoodSearchModal';
import CustomFoodModal from '../components/food/CustomFoodModal';
import EditFoodModal from '../components/food/EditFoodModal';
import MicronutrientBreakdown from '../components/food/MicronutrientBreakdown';
import SavedMealsModal from '../components/food/SavedMealsModal';
import { Utensils } from 'lucide-react';

export default function FoodDiaryPage() {
  const {
    foods,
    goals,
    totals,
    caloriesRemaining,
    isOverCalorieGoal,
    selectedDate,
    setSelectedDate,
    goToPreviousDay,
    goToNextDay,
    goToToday,
    deleteFood,
    updateFood,
    duplicateFood,
  } = useFitness();

  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [savedMealsModalOpen, setSavedMealsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [activeMeal, setActiveMeal] = useState('Breakfast');

  const mealCategories = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

  const handleOpenAddFood = (mealName = 'Breakfast') => {
    setActiveMeal(mealName);
    setSearchModalOpen(true);
  };

  const handleOpenCustomFood = (mealName = 'Breakfast') => {
    setActiveMeal(mealName);
    setCustomModalOpen(true);
  };

  // Macro progress calculations
  const calPct = calculateProgressPercentage(totals.calories, goals.calories, true);
  const proteinPct = calculateProgressPercentage(totals.protein, goals.protein, true);
  const carbsPct = calculateProgressPercentage(totals.carbs, goals.carbs, true);
  const fatsPct = calculateProgressPercentage(totals.fats, goals.fats, true);

  const { proteinPct: pRatio, carbsPct: cRatio, fatsPct: fRatio } = calculateMacroPercentages(
    totals.protein,
    totals.carbs,
    totals.fats
  );

  const dateLabel = getFriendlyDateLabel(selectedDate);
  const isToday = dateLabel === 'Today';

  return (
    <section className="animate-fade-in space-y-6">
      {/* Page Heading & Top Date Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
        <div>
          <small className="eyebrow block">NUTRITION JOURNAL</small>
          <h2 className="font-display font-extrabold text-2xl md:text-3xl text-white m-0 tracking-tight">
            Food diary
          </h2>
          <p className="text-muted text-xs m-0 mt-0.5">
            Log meals, manage serving sizes, and track macros and micronutrients.
          </p>
        </div>

        {/* Action Button & Date Nav Container */}
        <div className="flex items-center gap-2">
          {/* Quick Date Switcher */}
          <div className="flex items-center bg-[#131620] border border-[#242936] rounded-xl p-1 shadow-sm">
            <button
              onClick={goToPreviousDay}
              title="Previous day"
              className="p-1.5 rounded-lg text-[#9da5b5] hover:text-white hover:bg-[#1f2533] transition border-0 bg-transparent cursor-pointer"
              aria-label="Previous day"
            >
              <ChevronLeft size={16} />
            </button>

            <div className="relative px-2 flex items-center gap-1.5 cursor-pointer">
              <Calendar size={13} className="text-lime flex-shrink-0" />
              <span className="text-xs font-semibold text-white whitespace-nowrap">
                {dateLabel}
              </span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                title="Select diary date"
              />
            </div>

            <button
              onClick={goToNextDay}
              title="Next day"
              className="p-1.5 rounded-lg text-[#9da5b5] hover:text-white hover:bg-[#1f2533] transition border-0 bg-transparent cursor-pointer"
              aria-label="Next day"
            >
              <ChevronRight size={16} />
            </button>

            {!isToday && (
              <button
                onClick={goToToday}
                className="ml-1 text-[10px] font-bold px-2 py-1 rounded-md bg-[#232938] text-lime hover:bg-[#2c3447] transition border-0 cursor-pointer"
              >
                Today
              </button>
            )}
          </div>

          <button
            onClick={() => setSavedMealsModalOpen(true)}
            className="secondary flex items-center gap-1.5 text-xs py-2 px-3 border border-[#2b3344] hover:border-lime"
            title="Saved meal templates and recipes"
          >
            <Utensils size={14} /> Saved meals
          </button>

          <button
            onClick={() => handleOpenAddFood('Breakfast')}
            className="primary flex items-center gap-1.5 text-xs py-2 px-3.5"
          >
            <Plus size={15} /> Add food
          </button>
        </div>
      </div>

      {/* Top Diary Nutrition Card: Calorie Goal, Consumed, Remaining & Macros */}
      <div className="panel p-5 md:p-6 bg-gradient-to-br from-[#151c14] via-[#10141d] to-[#0d1017] border-[#293524] shadow-lg space-y-5">
        {/* Calorie Stats Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-4 border-b border-[#212836]">
          {/* Main Calorie Remaining */}
          <div>
            <div className="flex items-center gap-2 mb-1">
              <small className="eyebrow block text-[#9cb48e]">
                {isOverCalorieGoal ? 'CALORIES OVER TARGET' : 'CALORIES REMAINING'}
              </small>
              <span
                className={`tag text-[10px] py-0.5 px-2 flex items-center gap-1 font-semibold ${
                  isOverCalorieGoal
                    ? 'bg-rose-950/80 text-rose-300 border border-rose-800/60'
                    : 'bg-[#212d1b] text-lime border border-[#3b4b2e]'
                }`}
              >
                {isOverCalorieGoal ? (
                  <>
                    <AlertTriangle size={11} /> Over goal
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={11} /> On track
                  </>
                )}
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <h2
                className={`font-display font-extrabold text-3xl md:text-5xl my-0.5 tracking-tight ${
                  isOverCalorieGoal ? 'text-rose-400' : 'text-white'
                }`}
              >
                {isOverCalorieGoal
                  ? `-${formatNumber(Math.abs(caloriesRemaining))}`
                  : formatNumber(caloriesRemaining)}
              </h2>
              <span className="text-sm text-[#9cb48e] font-normal">kcal</span>
            </div>

            <p className="text-xs text-[#9aa3b2] m-0 mt-1">
              <b className="text-white font-semibold">{formatNumber(totals.calories)}</b> consumed of{' '}
              <b className="text-white font-semibold">{formatNumber(goals.calories)}</b> kcal goal
            </p>
          </div>

          {/* Quick Macro Pills */}
          <div className="grid grid-cols-3 gap-3 md:gap-4 flex-1 max-w-[540px]">
            {/* Protein */}
            <div className="p-3 rounded-xl bg-[#131722]/80 border border-[#232938]">
              <div className="flex justify-between items-center mb-1">
                <span className="text-[11px] font-semibold text-purpleAccent">Protein</span>
                <span className="text-[10px] text-[#788194]">{proteinPct}%</span>
              </div>
              <strong className="block text-base font-display font-bold text-white">
                {Math.round(totals.protein)}{' '}
                <small className="text-[10px] text-[#81899a] font-normal">/ {goals.protein}g</small>
              </strong>
              <div className="bar h-1.5 mt-2 bg-[#202534]">
                <i style={{ width: `${Math.min(100, proteinPct)}%`, backgroundColor: 'var(--purple)' }}></i>
              </div>
            </div>

            {/* Carbs */}
            <div className="p-3 rounded-xl bg-[#131722]/80 border border-[#232938]">
              <div className="flex justify-between items-center mb-1">
                <span className="text-[11px] font-semibold text-orangeAccent">Carbs</span>
                <span className="text-[10px] text-[#788194]">{carbsPct}%</span>
              </div>
              <strong className="block text-base font-display font-bold text-white">
                {Math.round(totals.carbs)}{' '}
                <small className="text-[10px] text-[#81899a] font-normal">/ {goals.carbs}g</small>
              </strong>
              <div className="bar h-1.5 mt-2 bg-[#202534]">
                <i style={{ width: `${Math.min(100, carbsPct)}%`, backgroundColor: 'var(--orange)' }}></i>
              </div>
            </div>

            {/* Fats */}
            <div className="p-3 rounded-xl bg-[#131722]/80 border border-[#232938]">
              <div className="flex justify-between items-center mb-1">
                <span className="text-[11px] font-semibold text-blueAccent">Fats</span>
                <span className="text-[10px] text-[#788194]">{fatsPct}%</span>
              </div>
              <strong className="block text-base font-display font-bold text-white">
                {Math.round(totals.fats)}{' '}
                <small className="text-[10px] text-[#81899a] font-normal">/ {goals.fats}g</small>
              </strong>
              <div className="bar h-1.5 mt-2 bg-[#202534]">
                <i style={{ width: `${Math.min(100, fatsPct)}%`, backgroundColor: 'var(--blue)' }}></i>
              </div>
            </div>
          </div>
        </div>

        {/* Calorie Bar & Macro Percentage Ratio Bar */}
        <div>
          <div className="flex justify-between items-center text-xs text-[#959fad] mb-1.5">
            <span className="text-[11px]">Daily energy progress</span>
            <span className="text-[11px] font-bold text-white">
              {calPct}% of target {isOverCalorieGoal && '• Target exceeded'}
            </span>
          </div>
          <div className="bar h-2 bg-[#1b212d]">
            <i
              style={{
                width: `${Math.min(100, calPct)}%`,
                backgroundColor: isOverCalorieGoal ? '#f87171' : 'var(--lime)',
              }}
            ></i>
          </div>

          {totals.calories > 0 && (
            <div className="flex items-center gap-3 mt-3 text-[10px] text-[#818a9c]">
              <span>Current Caloric Split:</span>
              <span className="text-purpleAccent font-semibold">{pRatio}% Protein</span>
              <span>•</span>
              <span className="text-orangeAccent font-semibold">{cRatio}% Carbs</span>
              <span>•</span>
              <span className="text-blueAccent font-semibold">{fRatio}% Fats</span>
            </div>
          )}
        </div>
      </div>

      {/* 4 Meal Sections */}
      <div className="space-y-4">
        {mealCategories.map((meal) => {
          const mealEntries = foods.filter((f) => f.meal === meal);
          return (
            <MealCard
              key={meal}
              mealName={meal}
              entries={mealEntries}
              onAddFood={handleOpenAddFood}
              onEditFood={(item) => setEditingEntry(item)}
              onDuplicateFood={(id, m) => duplicateFood(id, m)}
              onRemoveFood={deleteFood}
            />
          );
        })}
      </div>

      {/* Expandable Micronutrient & Comprehensive Breakdown Panel */}
      <MicronutrientBreakdown totals={totals} />

      {/* Food Search & Calculator Modal */}
      <FoodSearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        initialMeal={activeMeal}
        onOpenCustomFood={() => handleOpenCustomFood(activeMeal)}
      />

      {/* Custom Food Creation Modal */}
      <CustomFoodModal
        isOpen={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        initialMeal={activeMeal}
      />

      {/* Edit Food Entry Modal */}
      <EditFoodModal
        isOpen={!!editingEntry}
        entry={editingEntry}
        onClose={() => setEditingEntry(null)}
        onSave={updateFood}
      />

      {/* Saved Meals Modal */}
      <SavedMealsModal
        isOpen={savedMealsModalOpen}
        onClose={() => setSavedMealsModalOpen(false)}
        activeMeal={activeMeal}
      />
    </section>
  );
}
