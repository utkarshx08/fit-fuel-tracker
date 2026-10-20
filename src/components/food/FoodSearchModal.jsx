import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Plus,
  Sparkles,
  Loader2,
  AlertCircle,
  ArrowLeft,
  CheckCircle,
  Tag,
  Scale,
  Flame,
  ChevronDown,
} from 'lucide-react';
import Modal from '../common/Modal';
import { searchFoodDatabase, searchLocalFoods } from '../../services/nutritionApi';
import { calculateServingNutrition, normalizeUnit } from '../../utils/nutritionCalculations';
import { useFitness } from '../../context/FitnessContext';
import { formatNumber } from '../../utils/formatters';

export default function FoodSearchModal({
  isOpen,
  onClose,
  initialMeal = 'Breakfast',
  onOpenCustomFood,
}) {
  const { customFoods, addFood } = useFitness();

  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'indian' | 'staples' | 'custom'
  const [meal, setMeal] = useState(initialMeal);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [source, setSource] = useState('');
  const [selectedFood, setSelectedFood] = useState(null);

  // Serving calculation controls
  const [quantity, setQuantity] = useState(100);
  const [servingUnit, setServingUnit] = useState('g');
  const [scaledNutrition, setScaledNutrition] = useState(null);

  useEffect(() => {
    if (initialMeal) {
      setMeal(initialMeal);
    }
  }, [initialMeal]);

  // Reset state when modal opens or closes
  useEffect(() => {
    if (!isOpen) {
      setSelectedFood(null);
      setSubmitting(false);
      setQuery('');
      setResults([]);
    } else {
      // Preload initial curated foods
      const initialList = searchLocalFoods('a', customFoods).slice(0, 15);
      setResults(initialList);
    }
  }, [isOpen, customFoods]);

  // Debounced Search with immediate local match
  useEffect(() => {
    if (!isOpen) return;

    const trimmed = query.trim();
    if (!trimmed) {
      // Default recommended list
      const defaultStaples = searchLocalFoods('a', customFoods).slice(0, 15);
      setResults(defaultStaples);
      setApiError(null);
      setSource('Curated Database');
      setLoading(false);
      return;
    }

    // 1. Instantly display local matches
    const immediateMatches = searchLocalFoods(trimmed, customFoods);
    setResults(immediateMatches);

    // 2. Query external APIs with 320ms debounce
    setLoading(true);
    setApiError(null);

    const timer = setTimeout(async () => {
      try {
        const { results: res, source: src, error } = await searchFoodDatabase(trimmed, customFoods);
        setResults(res);
        setSource(src);
        if (error) setApiError(error);
      } catch (err) {
        setApiError('External API search timed out. Curated local foods remain active.');
      } finally {
        setLoading(false);
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [query, customFoods, isOpen]);

  // Filter results by tab
  const filteredResults = useMemo(() => {
    if (activeFilter === 'all') return results;
    if (activeFilter === 'indian') {
      return results.filter(
        (r) =>
          r.category === 'Indian Staples' ||
          (r.source && r.source.includes('IFCT')) ||
          (r.brand && r.brand.toLowerCase().includes('amul'))
      );
    }
    if (activeFilter === 'custom') {
      return results.filter((r) => r.is_custom || r.source === 'Custom Food');
    }
    if (activeFilter === 'staples') {
      return results.filter((r) => r.is_verified && !r.is_custom);
    }
    return results;
  }, [results, activeFilter]);

  // When a food item is selected from search results
  const handleSelectFood = (food) => {
    setSelectedFood(food);
    const initialQty = Number(food.serving_size) || 100;
    const initialUnit = food.serving_unit || 'g';
    setQuantity(initialQty);
    setServingUnit(initialUnit);

    const calculated = calculateServingNutrition(food, initialQty, initialUnit);
    setScaledNutrition(calculated);
  };

  // Recalculate nutrition when quantity changes
  const handleQuantityChange = (val) => {
    setQuantity(val);
    const num = Number(val);
    if (selectedFood && !isNaN(num) && num > 0) {
      const calculated = calculateServingNutrition(selectedFood, num, servingUnit);
      setScaledNutrition(calculated);
    }
  };

  // When user selects a predefined serving option from dropdown
  const handleServingOptionSelect = (option) => {
    if (!option || !selectedFood) return;
    setQuantity(option.amount || 1);
    setServingUnit(option.unit || 'serving');
    const calculated = calculateServingNutrition(selectedFood, option.amount || 1, option.unit);
    setScaledNutrition(calculated);
  };

  // Submit to diary
  const handleAddToDiary = async (e) => {
    if (e) e.preventDefault();
    if (!selectedFood || submitting) return;

    const qty = Number(quantity);
    if (isNaN(qty) || qty <= 0) return;

    setSubmitting(true);
    try {
      const currentNutrition = scaledNutrition || calculateServingNutrition(selectedFood, qty, servingUnit);

      const entry = {
        food_id: selectedFood.id,
        name: selectedFood.name,
        brand: selectedFood.brand || null,
        meal,
        serving_size: qty,
        serving_unit: servingUnit,
        calories: currentNutrition.calories,
        protein: currentNutrition.protein,
        carbs: currentNutrition.carbs,
        fats: currentNutrition.fats,
        fiber: currentNutrition.fiber,
        sugar: currentNutrition.sugar,
        saturated_fat: currentNutrition.saturated_fat,
        trans_fat: currentNutrition.trans_fat,
        sodium: currentNutrition.sodium,
        potassium: currentNutrition.potassium,
        micronutrients: currentNutrition.micronutrients || {},
        source: selectedFood.source || 'Database',
        barcode: selectedFood.barcode || null,
        external_id: selectedFood.fdc_id || null,
      };

      await addFood(entry);
      setSelectedFood(null);
      setQuery('');
      setResults([]);
      onClose();
    } catch (err) {
      console.error('Failed to add food to diary:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={selectedFood ? 'Serving size & nutrition' : 'Search food'}
      eyebrow={selectedFood ? 'NUTRITION CALCULATOR' : 'FOOD DATABASE'}
      maxWidth="560px"
    >
      <div className="space-y-4">
        {/* If a food IS selected, show clean calculator view */}
        {selectedFood ? (
          <div className="space-y-4 animate-fade-in">
            {/* Top Back / Switch Food link */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSelectedFood(null)}
                className="text-xs text-[#9ca3b2] hover:text-white flex items-center gap-1.5 p-0 bg-transparent border-0 font-medium cursor-pointer"
              >
                <ArrowLeft size={13} /> Back to search results
              </button>
              <span className="tag green text-[10px]">{selectedFood.source || 'Verified'}</span>
            </div>

            {/* Food Summary Banner */}
            <div className="p-4 rounded-xl border border-lime/30 bg-[#162013]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <b className="text-white text-base block">{selectedFood.name}</b>
                  <span className="text-[#a2af97] text-xs block mt-0.5">
                    {selectedFood.brand ? `${selectedFood.brand} • ` : ''}Base reference: {selectedFood.serving_size} {selectedFood.serving_unit}
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-display font-extrabold text-2xl text-white block">
                    {scaledNutrition?.calories ?? selectedFood.calories}
                  </span>
                  <small className="text-[10px] text-[#a2af97]">kcal</small>
                </div>
              </div>
            </div>

            <form onSubmit={handleAddToDiary} className="space-y-4">
              {/* Meal Selector */}
              <div>
                <label className="text-[11px] text-[#aeb5c3] font-semibold block mb-1">
                  Target Meal
                </label>
                <select
                  value={meal}
                  onChange={(e) => setMeal(e.target.value)}
                  className="w-full bg-[#0d1016] border border-[#303645] rounded-lg p-2.5 text-white text-xs"
                >
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Dinner">Dinner</option>
                  <option value="Snacks">Snacks</option>
                </select>
              </div>

              {/* Predefined Serving Options if available */}
              {Array.isArray(selectedFood.serving_options) && selectedFood.serving_options.length > 0 && (
                <div>
                  <label className="text-[11px] text-[#aeb5c3] font-semibold block mb-1">
                    Standard Serving Sizes
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedFood.serving_options.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleServingOptionSelect(opt)}
                        className={`text-xs px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                          quantity === opt.amount && servingUnit === opt.unit
                            ? 'bg-lime text-black border-lime font-bold'
                            : 'bg-[#141822] text-[#9ba2b1] border-[#293040] hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Serving Amount and Unit Controls */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-[#aeb5c3] font-semibold block mb-1">
                    Amount / Quantity
                  </label>
                  <input
                    type="number"
                    min="0.1"
                    step="any"
                    required
                    value={quantity}
                    onChange={(e) => handleQuantityChange(e.target.value)}
                    className="w-full bg-[#0d1016] border border-[#303645] rounded-lg p-2.5 text-white text-xs"
                  />
                </div>

                <div>
                  <label className="text-[11px] text-[#aeb5c3] font-semibold block mb-1">
                    Unit
                  </label>
                  <input
                    type="text"
                    required
                    value={servingUnit}
                    onChange={(e) => {
                      setServingUnit(e.target.value);
                      if (selectedFood) {
                        setScaledNutrition(
                          calculateServingNutrition(selectedFood, quantity, e.target.value)
                        );
                      }
                    }}
                    className="w-full bg-[#0d1016] border border-[#303645] rounded-lg p-2.5 text-white text-xs"
                  />
                </div>
              </div>

              {/* Live Scaled Nutrition Breakdown Panel */}
              <div className="p-3.5 rounded-xl bg-[#0e1117] border border-[#232936] space-y-3">
                <span className="text-[10px] text-[#8e96a8] font-bold block uppercase tracking-wider">
                  Live Scaled Nutrition (for {quantity} {servingUnit})
                </span>

                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-[#141823] border border-[#202737]">
                    <span className="text-[10px] text-[#8e96a8] block">Calories</span>
                    <strong className="text-sm font-bold text-white block mt-0.5">
                      {scaledNutrition?.calories ?? 0}
                    </strong>
                    <small className="text-[9px] text-[#71798a]">kcal</small>
                  </div>

                  <div className="p-2 rounded-lg bg-[#141823] border border-[#202737]">
                    <span className="text-[10px] text-purpleAccent block">Protein</span>
                    <strong className="text-sm font-bold text-white block mt-0.5">
                      {scaledNutrition?.protein ?? 0}
                    </strong>
                    <small className="text-[9px] text-[#71798a]">grams</small>
                  </div>

                  <div className="p-2 rounded-lg bg-[#141823] border border-[#202737]">
                    <span className="text-[10px] text-orangeAccent block">Carbs</span>
                    <strong className="text-sm font-bold text-white block mt-0.5">
                      {scaledNutrition?.carbs ?? 0}
                    </strong>
                    <small className="text-[9px] text-[#71798a]">grams</small>
                  </div>

                  <div className="p-2 rounded-lg bg-[#141823] border border-[#202737]">
                    <span className="text-[10px] text-blueAccent block">Fats</span>
                    <strong className="text-sm font-bold text-white block mt-0.5">
                      {scaledNutrition?.fats ?? 0}
                    </strong>
                    <small className="text-[9px] text-[#71798a]">grams</small>
                  </div>
                </div>

                {/* Sub-macros & Key Minerals preview */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#939cae] pt-1">
                  {scaledNutrition?.fiber !== null && (
                    <span>Fiber: <b className="text-white">{scaledNutrition.fiber}g</b></span>
                  )}
                  {scaledNutrition?.sugar !== null && (
                    <span>Sugar: <b className="text-white">{scaledNutrition.sugar}g</b></span>
                  )}
                  {scaledNutrition?.saturated_fat !== null && (
                    <span>Sat. Fat: <b className="text-white">{scaledNutrition.saturated_fat}g</b></span>
                  )}
                  {scaledNutrition?.sodium !== null && (
                    <span>Sodium: <b className="text-white">{scaledNutrition.sodium}mg</b></span>
                  )}
                  {scaledNutrition?.potassium !== null && (
                    <span>Potassium: <b className="text-white">{scaledNutrition.potassium}mg</b></span>
                  )}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedFood(null)}
                  className="secondary flex-1 py-2.5 justify-center text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="primary flex-1 py-2.5 justify-center text-xs font-bold"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={13} className="animate-spin" /> Logging...
                    </>
                  ) : (
                    `Add to ${meal}`
                  )}
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* Search & Results View */
          <div className="space-y-3.5">
            {/* Search Input Bar */}
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#707889]"
              />
              <input
                type="text"
                autoFocus
                placeholder="Search roti, dal, chicken breast, oats, Amul paneer..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-10 pr-10 py-3 bg-[#0d1016] border border-[#2a3040] rounded-xl text-white text-xs placeholder:text-[#5a6273] focus:border-lime"
              />
              {loading && (
                <Loader2
                  size={15}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-lime animate-spin"
                />
              )}
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              {[
                { id: 'all', label: 'All Items' },
                { id: 'indian', label: 'Indian Cuisine 🇮🇳' },
                { id: 'staples', label: 'Verified Staples' },
                { id: 'custom', label: 'My Custom Foods' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg font-medium transition text-xs border whitespace-nowrap cursor-pointer ${
                    activeFilter === tab.id
                      ? 'bg-lime text-black border-lime font-bold'
                      : 'bg-[#131620] text-[#868e9f] border-[#242a38] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Source indication or API warning */}
            {source && !loading && (
              <div className="flex items-center justify-between text-[11px] text-[#788193]">
                <span>Showing results from: <b className="text-[#aeb5c3]">{source}</b></span>
                <span>{filteredResults.length} matches</span>
              </div>
            )}

            {apiError && (
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-[#221718] border border-[#402325] text-red-300 text-xs">
                <AlertCircle size={14} className="flex-shrink-0" />
                <span>{apiError}</span>
              </div>
            )}

            {/* Results List */}
            <div className="max-h-[340px] overflow-y-auto space-y-1.5 pr-1 divide-y divide-[#1b202c]">
              {filteredResults.length > 0 ? (
                filteredResults.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleSelectFood(item)}
                    className="p-3 rounded-xl hover:bg-[#151924] transition cursor-pointer flex items-center justify-between gap-3 group pt-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <b className="text-xs text-white block group-hover:text-lime transition truncate">
                          {item.name}
                        </b>
                        {item.brand && (
                          <span className="text-[10px] text-[#7c8596] px-1.5 py-0.2 rounded bg-[#181d28] border border-[#232835] truncate max-w-[120px]">
                            {item.brand}
                          </span>
                        )}
                        {item.is_verified && (
                          <span className="text-lime text-[10px] flex items-center gap-0.5" title="Verified dataset entry">
                            ✓
                          </span>
                        )}
                      </div>

                      <span className="text-[11px] text-[#828a9c] block mt-0.5 truncate">
                        {item.serving_size} {item.serving_unit} • {Math.round(Number(item.protein) || 0)}g P •{' '}
                        {Math.round(Number(item.carbs) || 0)}g C • {Math.round(Number(item.fats) || 0)}g F
                      </span>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <strong className="text-xs text-white block">
                        {formatNumber(item.calories)} kcal
                      </strong>
                      <span className="text-[9px] text-[#6d7586] block capitalize">
                        {item.source || 'Database'}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-[#757d8f] text-xs space-y-2">
                  <p>No foods found matching "{query}".</p>
                  <p className="text-[11px]">
                    Can't find what you're looking for? Enter it as a custom food.
                  </p>
                </div>
              )}
            </div>

            {/* Footer with Custom Food Button */}
            <div className="pt-2 border-t border-[#1e2330] flex items-center justify-between text-xs">
              <span className="text-[11px] text-[#7a8294]">
                Missing an item?
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onOpenCustomFood) onOpenCustomFood();
                }}
                className="text-xs text-lime hover:underline font-semibold flex items-center gap-1 bg-transparent border-0 p-0 cursor-pointer"
              >
                <Plus size={12} /> Create custom food
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
