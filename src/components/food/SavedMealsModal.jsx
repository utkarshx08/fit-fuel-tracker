import React, { useState } from 'react';
import Modal from '../common/Modal';
import { useFitness } from '../../context/FitnessContext';
import { Plus, Trash2, Utensils, Check, Sparkles, Loader2 } from 'lucide-react';
import { formatNumber } from '../../utils/formatters';

export default function SavedMealsModal({ isOpen, onClose, activeMeal = 'Lunch' }) {
  const { savedMeals, addSavedMeal, deleteSavedMeal, logSavedMeal } = useFitness();

  const [isCreating, setIsCreating] = useState(false);
  const [mealName, setMealName] = useState('');
  const [description, setDescription] = useState('');
  const [targetLogMeal, setTargetLogMeal] = useState(activeMeal);
  const [items, setItems] = useState([
    { name: '', serving_size: 1, serving_unit: 'serving', calories: '', protein: '', carbs: '', fats: '' },
  ]);
  const [loggingId, setLoggingId] = useState(null);

  // Compute combined nutrition for the new meal
  const combinedCalories = items.reduce((sum, it) => sum + (Number(it.calories) || 0), 0);
  const combinedProtein = items.reduce((sum, it) => sum + (Number(it.protein) || 0), 0);
  const combinedCarbs = items.reduce((sum, it) => sum + (Number(it.carbs) || 0), 0);
  const combinedFats = items.reduce((sum, it) => sum + (Number(it.fats) || 0), 0);

  const handleAddItemRow = () => {
    setItems([
      ...items,
      { name: '', serving_size: 1, serving_unit: 'serving', calories: '', protein: '', carbs: '', fats: '' },
    ]);
  };

  const handleRemoveItemRow = (index) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  const handleItemChange = (index, field, value) => {
    setItems(
      items.map((it, i) => (i === index ? { ...it, [field]: value } : it))
    );
  };

  const handleSaveMeal = async (e) => {
    e.preventDefault();
    if (!mealName.trim() || combinedCalories <= 0) return;

    const validItems = items
      .filter((it) => it.name.trim() && Number(it.calories) > 0)
      .map((it) => ({
        name: it.name.trim(),
        serving_size: Number(it.serving_size) || 1,
        serving_unit: it.serving_unit || 'serving',
        calories: Math.round(Number(it.calories) || 0),
        protein: Math.round(Number(it.protein) || 0),
        carbs: Math.round(Number(it.carbs) || 0),
        fats: Math.round(Number(it.fats) || 0),
      }));

    await addSavedMeal({
      name: mealName.trim(),
      description: description.trim(),
      items: validItems,
      calories: combinedCalories,
      protein: combinedProtein,
      carbs: combinedCarbs,
      fats: combinedFats,
    });

    setIsCreating(false);
    setMealName('');
    setDescription('');
    setItems([
      { name: '', serving_size: 1, serving_unit: 'serving', calories: '', protein: '', carbs: '', fats: '' },
    ]);
  };

  const handleLogToDiary = async (meal) => {
    setLoggingId(meal.id);
    try {
      await logSavedMeal(meal, targetLogMeal);
      onClose();
    } finally {
      setLoggingId(null);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isCreating ? 'Create saved meal recipe' : 'Saved meals & recipes'}
      eyebrow="MULTI-INGREDIENT MEALS"
      maxWidth="580px"
    >
      <div className="space-y-4">
        {isCreating ? (
          /* Create Form */
          <form onSubmit={handleSaveMeal} className="space-y-4 animate-fade-in">
            <div>
              <label className="text-[11px] text-[#aeb5c3] font-semibold block mb-1">
                Meal Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g., Post-Workout Mass Shake, Daily Lunch Combo"
                value={mealName}
                onChange={(e) => setMealName(e.target.value)}
                className="w-full bg-[#0d1016] border border-[#2a3040] rounded-lg p-2.5 text-white text-xs"
              />
            </div>

            <div>
              <label className="text-[11px] text-[#aeb5c3] font-semibold block mb-1">
                Description (optional)
              </label>
              <input
                type="text"
                placeholder="e.g. 50g oats + 1 scoop whey + 1 banana + 250ml milk"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-[#0d1016] border border-[#2a3040] rounded-lg p-2.5 text-white text-xs"
              />
            </div>

            {/* Ingredients rows */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] text-[#aeb5c3] font-semibold block">
                  Ingredients in this meal
                </label>
                <button
                  type="button"
                  onClick={handleAddItemRow}
                  className="text-xs text-lime flex items-center gap-1 bg-transparent border-0 p-0 cursor-pointer hover:underline"
                >
                  <Plus size={12} /> Add ingredient
                </button>
              </div>

              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg bg-[#0e1219] border border-[#232838] grid grid-cols-12 gap-2 items-center"
                  >
                    <div className="col-span-4">
                      <input
                        type="text"
                        placeholder="Food name"
                        required
                        value={item.name}
                        onChange={(e) => handleItemChange(idx, 'name', e.target.value)}
                        className="w-full bg-[#090b10] border border-[#2c3242] rounded p-1.5 text-white text-[11px]"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        placeholder="kcal"
                        required
                        min="0"
                        value={item.calories}
                        onChange={(e) => handleItemChange(idx, 'calories', e.target.value)}
                        className="w-full bg-[#090b10] border border-[#2c3242] rounded p-1.5 text-white text-[11px]"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        placeholder="P (g)"
                        min="0"
                        value={item.protein}
                        onChange={(e) => handleItemChange(idx, 'protein', e.target.value)}
                        className="w-full bg-[#090b10] border border-[#2c3242] rounded p-1.5 text-white text-[11px]"
                      />
                    </div>
                    <div className="col-span-3 flex items-center gap-1">
                      <input
                        type="number"
                        placeholder="C (g)"
                        min="0"
                        value={item.carbs}
                        onChange={(e) => handleItemChange(idx, 'carbs', e.target.value)}
                        className="w-full bg-[#090b10] border border-[#2c3242] rounded p-1.5 text-white text-[11px]"
                      />
                    </div>
                    <div className="col-span-1 text-right">
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItemRow(idx)}
                          className="text-[#6d7586] hover:text-red-400 p-1 border-0 bg-transparent cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Combined Nutrition summary */}
            <div className="p-3 rounded-xl bg-[#141823] border border-lime/30 flex items-center justify-between text-xs">
              <span className="text-[#aeb5c3] font-semibold">Total Meal Nutrition:</span>
              <div className="flex items-center gap-3">
                <b className="text-white">{combinedCalories} kcal</b>
                <span className="text-purpleAccent">{combinedProtein}g P</span>
                <span className="text-orangeAccent">{combinedCarbs}g C</span>
                <span className="text-blueAccent">{combinedFats}g F</span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="secondary flex-1 py-2 text-xs"
              >
                Back to saved meals
              </button>
              <button
                type="submit"
                className="primary flex-1 py-2 text-xs font-bold"
              >
                Save Meal Template
              </button>
            </div>
          </form>
        ) : (
          /* List of Saved Meals */
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#8c94a5]">
                {savedMeals.length} saved meal template{savedMeals.length === 1 ? '' : 's'}
              </span>
              <button
                type="button"
                onClick={() => setIsCreating(true)}
                className="border border-[#2f3545] rounded-lg px-2.5 py-1 text-xs text-lime bg-[#141822] hover:bg-[#1a2030] flex items-center gap-1 cursor-pointer font-semibold"
              >
                <Plus size={13} /> Create new meal
              </button>
            </div>

            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-[#0f121a] border border-[#232838] text-xs">
              <span className="text-[#8c94a5]">Log saved meal to:</span>
              <select
                value={targetLogMeal}
                onChange={(e) => setTargetLogMeal(e.target.value)}
                className="bg-[#181d2a] border border-[#30384a] rounded px-2 py-1 text-white text-xs cursor-pointer"
              >
                <option value="Breakfast">Breakfast</option>
                <option value="Lunch">Lunch</option>
                <option value="Dinner">Dinner</option>
                <option value="Snacks">Snacks</option>
              </select>
            </div>

            <div className="max-h-[350px] overflow-y-auto space-y-2 pr-1">
              {savedMeals.length > 0 ? (
                savedMeals.map((meal) => (
                  <div
                    key={meal.id}
                    className="p-3.5 rounded-xl bg-[#121620] border border-[#222838] flex items-center justify-between gap-3 hover:bg-[#151a27] transition"
                  >
                    <div className="min-w-0 flex-1">
                      <b className="text-xs text-white block truncate">{meal.name}</b>
                      {meal.description && (
                        <span className="text-[11px] text-[#788194] block mt-0.5 truncate">
                          {meal.description}
                        </span>
                      )}
                      <div className="flex items-center gap-2 text-[10px] text-[#828a9c] mt-1.5">
                        <span className="font-bold text-white">{meal.calories} kcal</span>
                        <span>•</span>
                        <span className="text-purpleAccent">{meal.protein}g P</span>
                        <span>•</span>
                        <span className="text-orangeAccent">{meal.carbs}g C</span>
                        <span>•</span>
                        <span className="text-blueAccent">{meal.fats}g F</span>
                        {Array.isArray(meal.items) && (
                          <>
                            <span>•</span>
                            <span>{meal.items.length} ingredients</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => handleLogToDiary(meal)}
                        disabled={loggingId === meal.id}
                        className="primary text-xs py-1.5 px-3 flex items-center gap-1 font-bold"
                      >
                        {loggingId === meal.id ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          'Log this meal'
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteSavedMeal(meal.id)}
                        className="text-[#6b7383] hover:text-red-400 p-1.5 rounded hover:bg-[#1f2535] transition border-0 bg-transparent cursor-pointer"
                        title="Delete saved meal"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-[#727a8c] text-xs space-y-2">
                  <Utensils size={28} className="mx-auto text-[#484f60] mb-2" />
                  <p className="font-medium text-white">No saved meals yet.</p>
                  <p className="text-[11px]">
                    Create reusable recipes like smoothies or meal combos to log them in a single click.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
