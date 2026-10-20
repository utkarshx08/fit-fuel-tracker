import React, { useState } from 'react';
import Modal from '../common/Modal';
import { useFitness } from '../../context/FitnessContext';
import { Loader2 } from 'lucide-react';

export default function CustomFoodModal({ isOpen, onClose, initialMeal = 'Breakfast' }) {
  const { addFood, addCustomFood } = useFitness();

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [meal, setMeal] = useState(initialMeal);
  const [nutritionBasis, setNutritionBasis] = useState('serving'); // 'serving' | '100g'
  const [servingSize, setServingSize] = useState('1');
  const [servingUnit, setServingUnit] = useState('serving');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fats, setFats] = useState('');
  const [fiber, setFiber] = useState('');
  const [sugar, setSugar] = useState('');
  const [saturatedFat, setSaturatedFat] = useState('');
  const [sodium, setSodium] = useState('');
  const [potassium, setPotassium] = useState('');
  const [saveToCustoms, setSaveToCustoms] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // When switching nutrition basis
  const handleBasisChange = (basis) => {
    setNutritionBasis(basis);
    if (basis === '100g') {
      setServingSize('100');
      setServingUnit('g');
    } else {
      setServingSize('1');
      setServingUnit('serving');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || calories === '' || submitting) return;

    const calNum = Number(calories);
    const pNum = Number(protein) || 0;
    const cNum = Number(carbs) || 0;
    const fNum = Number(fats) || 0;
    const sizeNum = Number(servingSize) || (nutritionBasis === '100g' ? 100 : 1);

    if (calNum < 0 || pNum < 0 || cNum < 0 || fNum < 0 || sizeNum <= 0) {
      alert('Please enter valid positive values for serving size and nutrition.');
      return;
    }

    setSubmitting(true);
    try {
      const foodData = {
        name: name.trim(),
        brand: brand.trim() || 'Custom Food',
        serving_size: sizeNum,
        serving_unit: servingUnit.trim() || 'serving',
        calories: calNum,
        protein: pNum,
        carbs: cNum,
        fats: fNum,
        fiber: fiber !== '' ? Number(fiber) : null,
        sugar: sugar !== '' ? Number(sugar) : null,
        saturated_fat: saturatedFat !== '' ? Number(saturatedFat) : null,
        sodium: sodium !== '' ? Number(sodium) : null,
        potassium: potassium !== '' ? Number(potassium) : null,
        is_custom: true,
        source: 'Custom Food',
      };

      // Save as persistent custom food if checked
      let savedFoodId = null;
      if (saveToCustoms) {
        const saved = await addCustomFood(foodData);
        savedFoodId = saved?.id;
      }

      // Add to today's diary
      await addFood({
        ...foodData,
        food_id: savedFoodId,
        meal,
        source: 'Custom Entry',
      });

      // Reset and close
      setName('');
      setBrand('');
      setCalories('');
      setProtein('');
      setCarbs('');
      setFats('');
      setFiber('');
      setSugar('');
      setSaturatedFat('');
      setSodium('');
      setPotassium('');
      onClose();
    } catch (err) {
      console.error('Failed to save custom food:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create custom food"
      eyebrow="MANUAL NUTRITION ENTRY"
      maxWidth="500px"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Basis Toggle: Per Serving vs Per 100g */}
        <div>
          <label className="text-[11px] text-[#aeb5c3] font-semibold block mb-1.5">
            Nutrition Reference Basis
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleBasisChange('serving')}
              className={`py-2 px-3 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                nutritionBasis === 'serving'
                  ? 'bg-lime text-black border-lime'
                  : 'bg-[#121620] text-[#9aa2b2] border-[#252c3c] hover:text-white'
              }`}
            >
              Per Serving / Item
            </button>
            <button
              type="button"
              onClick={() => handleBasisChange('100g')}
              className={`py-2 px-3 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                nutritionBasis === '100g'
                  ? 'bg-lime text-black border-lime'
                  : 'bg-[#121620] text-[#9aa2b2] border-[#252c3c] hover:text-white'
              }`}
            >
              Per 100 grams
            </button>
          </div>
        </div>

        <div>
          <label className="text-[11px] text-[#aeb5c3] font-semibold block mb-1">
            Food name <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Homemade Paneer Bhurji, Protein Shake"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-[#0d1016] border border-[#2a3040] rounded-lg p-2.5 text-white text-xs"
            autoFocus
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] text-[#aeb5c3] font-semibold block mb-1">
              Brand or Source (optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Homemade, Local Bakery"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="w-full bg-[#0d1016] border border-[#2a3040] rounded-lg p-2.5 text-white text-xs"
            />
          </div>

          <div>
            <label className="text-[11px] text-[#aeb5c3] font-semibold block mb-1">
              Add to Meal
            </label>
            <select
              value={meal}
              onChange={(e) => setMeal(e.target.value)}
              className="w-full bg-[#0d1016] border border-[#2a3040] rounded-lg p-2.5 text-white text-xs"
            >
              <option value="Breakfast">Breakfast</option>
              <option value="Lunch">Lunch</option>
              <option value="Dinner">Dinner</option>
              <option value="Snacks">Snacks</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] text-[#aeb5c3] font-semibold block mb-1">
              Serving size <span className="text-red-400">*</span>
            </label>
            <input
              type="number"
              min="0.01"
              step="any"
              required
              value={servingSize}
              onChange={(e) => setServingSize(e.target.value)}
              className="w-full bg-[#0d1016] border border-[#2a3040] rounded-lg p-2.5 text-white text-xs"
            />
          </div>

          <div>
            <label className="text-[11px] text-[#aeb5c3] font-semibold block mb-1">
              Serving unit <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. g, ml, bowl, piece"
              required
              value={servingUnit}
              onChange={(e) => setServingUnit(e.target.value)}
              className="w-full bg-[#0d1016] border border-[#2a3040] rounded-lg p-2.5 text-white text-xs"
            />
          </div>
        </div>

        {/* Primary Macros */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-[#0f1218] border border-[#222736]">
          <div>
            <label className="text-[10px] text-[#aeb5c3] font-semibold block mb-1">
              Calories (kcal) <span className="text-red-400">*</span>
            </label>
            <input
              type="number"
              min="0"
              required
              placeholder="320"
              value={calories}
              onChange={(e) => setCalories(e.target.value)}
              className="w-full bg-[#090b10] border border-[#2f3545] rounded p-2 text-white text-xs"
            />
          </div>

          <div>
            <label className="text-[10px] text-purpleAccent font-semibold block mb-1">
              Protein (g)
            </label>
            <input
              type="number"
              min="0"
              step="0.1"
              placeholder="20"
              value={protein}
              onChange={(e) => setProtein(e.target.value)}
              className="w-full bg-[#090b10] border border-[#2f3545] rounded p-2 text-white text-xs"
            />
          </div>

          <div>
            <label className="text-[10px] text-orangeAccent font-semibold block mb-1">
              Carbs (g)
            </label>
            <input
              type="number"
              min="0"
              step="0.1"
              placeholder="35"
              value={carbs}
              onChange={(e) => setCarbs(e.target.value)}
              className="w-full bg-[#090b10] border border-[#2f3545] rounded p-2 text-white text-xs"
            />
          </div>

          <div>
            <label className="text-[10px] text-blueAccent font-semibold block mb-1">
              Fats (g)
            </label>
            <input
              type="number"
              min="0"
              step="0.1"
              placeholder="10"
              value={fats}
              onChange={(e) => setFats(e.target.value)}
              className="w-full bg-[#090b10] border border-[#2f3545] rounded p-2 text-white text-xs"
            />
          </div>
        </div>

        {/* Sub-macros & Micronutrients */}
        <div className="p-3 rounded-xl bg-[#0f1218] border border-[#222736] space-y-2.5">
          <span className="text-[10px] text-[#828a9c] font-bold block uppercase tracking-wider">
            Optional Micronutrients & Sub-macros
          </span>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="text-[10px] text-[#9da5b5] block mb-1">Fiber (g)</label>
              <input
                type="number"
                min="0"
                step="0.1"
                placeholder="e.g. 4.5"
                value={fiber}
                onChange={(e) => setFiber(e.target.value)}
                className="w-full bg-[#090b10] border border-[#2f3545] rounded p-1.5 text-white text-xs"
              />
            </div>

            <div>
              <label className="text-[10px] text-[#9da5b5] block mb-1">Sugar (g)</label>
              <input
                type="number"
                min="0"
                step="0.1"
                placeholder="e.g. 2.0"
                value={sugar}
                onChange={(e) => setSugar(e.target.value)}
                className="w-full bg-[#090b10] border border-[#2f3545] rounded p-1.5 text-white text-xs"
              />
            </div>

            <div>
              <label className="text-[10px] text-[#9da5b5] block mb-1">Sat. Fat (g)</label>
              <input
                type="number"
                min="0"
                step="0.1"
                placeholder="e.g. 1.2"
                value={saturatedFat}
                onChange={(e) => setSaturatedFat(e.target.value)}
                className="w-full bg-[#090b10] border border-[#2f3545] rounded p-1.5 text-white text-xs"
              />
            </div>

            <div>
              <label className="text-[10px] text-[#9da5b5] block mb-1">Sodium (mg)</label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 240"
                value={sodium}
                onChange={(e) => setSodium(e.target.value)}
                className="w-full bg-[#090b10] border border-[#2f3545] rounded p-1.5 text-white text-xs"
              />
            </div>

            <div>
              <label className="text-[10px] text-[#9da5b5] block mb-1">Potassium (mg)</label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 350"
                value={potassium}
                onChange={(e) => setPotassium(e.target.value)}
                className="w-full bg-[#090b10] border border-[#2f3545] rounded p-1.5 text-white text-xs"
              />
            </div>
          </div>
        </div>

        {/* Checkbox */}
        <div className="flex items-center gap-2 pt-1">
          <input
            type="checkbox"
            id="saveCustoms"
            checked={saveToCustoms}
            onChange={(e) => setSaveToCustoms(e.target.checked)}
            className="w-4 h-4 rounded border-gray-600 text-lime focus:ring-lime cursor-pointer"
          />
          <label htmlFor="saveCustoms" className="text-xs text-[#aeb5c3] cursor-pointer">
            Save to my permanent Custom Foods list for future reuse
          </label>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={submitting}
          className="primary w-full py-3 justify-center text-xs font-bold mt-2"
        >
          {submitting ? (
            <>
              <Loader2 size={13} className="animate-spin" /> Saving food...
            </>
          ) : (
            'Save & Add to Diary'
          )}
        </button>
      </form>
    </Modal>
  );
}
