-- ====================================================================
-- FitFuel 2.0 Hardened Migration: Complete Nutrition & Micronutrients
-- Version: 20261018_fitfuel_2_complete_nutrition.sql
-- Non-destructive upgrade preserving all existing data and RLS policies
-- ====================================================================

-- 1. Upgrade food_diary_entries with nutrient snapshots & source metadata
ALTER TABLE public.food_diary_entries
  ADD COLUMN IF NOT EXISTS fiber NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sugar NUMERIC DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS saturated_fat NUMERIC DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS trans_fat NUMERIC DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS sodium NUMERIC DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS potassium NUMERIC DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS brand TEXT,
  ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'Verified Database',
  ADD COLUMN IF NOT EXISTS barcode TEXT,
  ADD COLUMN IF NOT EXISTS external_id TEXT,
  ADD COLUMN IF NOT EXISTS micronutrients JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS notes TEXT;

-- 2. Upgrade foods table with micronutrients, barcode, and serving options
ALTER TABLE public.foods
  ADD COLUMN IF NOT EXISTS sugar NUMERIC DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS saturated_fat NUMERIC DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS trans_fat NUMERIC DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS sodium NUMERIC DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS potassium NUMERIC DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS micronutrients JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'Verified Database',
  ADD COLUMN IF NOT EXISTS barcode TEXT,
  ADD COLUMN IF NOT EXISTS serving_options JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'General';

-- 3. Upgrade daily_goals with fiber, sodium, and micronutrient targets
ALTER TABLE public.daily_goals
  ADD COLUMN IF NOT EXISTS fiber_target NUMERIC DEFAULT 30,
  ADD COLUMN IF NOT EXISTS sugar_target NUMERIC DEFAULT 50,
  ADD COLUMN IF NOT EXISTS sodium_target NUMERIC DEFAULT 2300,
  ADD COLUMN IF NOT EXISTS micronutrient_goals JSONB DEFAULT '{}'::jsonb;

-- 4. Create performance indexes for food search and diary dates
CREATE INDEX IF NOT EXISTS idx_food_diary_user_date ON public.food_diary_entries(user_id, entry_date);
CREATE INDEX IF NOT EXISTS idx_foods_barcode ON public.foods(barcode) WHERE barcode IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_foods_category ON public.foods(category);

-- 5. Comments on key columns documenting nutrient snapshot purpose
COMMENT ON COLUMN public.food_diary_entries.micronutrients IS 'Immutable JSONB snapshot of all 18 micronutrients at the moment of logging';
COMMENT ON COLUMN public.food_diary_entries.source IS 'Source provenance: Verified Database, USDA, Open Food Facts, or Custom';

-- ====================================================================
-- Principle of Least Privilege Grants (Preserved)
-- ====================================================================
GRANT SELECT, INSERT, UPDATE, DELETE ON public.food_diary_entries TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.foods TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_goals TO authenticated;
