"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ServingsSlider } from "@/components/impact/ServingsSlider";
import { dietFromConsumption, emptyLifestyleAnswers, type LifestyleAnswers } from "@/lib/lifestyle";
import { AGE_BRACKETS, SURVEY_PRODUCTS, type AgeBracket, type ProductId } from "@/content/products";
import { cn } from "@/lib/utils";

type Props = {
  loading?: boolean;
  error?: string | null;
  onSubmit: (answers: LifestyleAnswers) => void;
};

/** One landscape screen: food sliders on the left (zero = never), age and "Be born" on the right. */
export function LifestyleQuiz({ loading, error, onSubmit }: Props) {
  const [servings, setServings] = useState<Partial<Record<ProductId, number>>>(() =>
    Object.fromEntries(SURVEY_PRODUCTS.map((p) => [p.id, 0]))
  );
  const [age, setAge] = useState<AgeBracket | null>(null);

  function submit() {
    if (!age) return;
    const consumption = Object.fromEntries(SURVEY_PRODUCTS.map((p) => [p.id, servings[p.id] ?? 0])) as Partial<
      Record<ProductId, number>
    >;
    onSubmit({ ...emptyLifestyleAnswers(), consumption, ageBracket: age, diet: dietFromConsumption(consumption) });
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-[1.25fr_1fr] items-center gap-6 px-6 sm:gap-12 sm:px-10">
      <div className="space-y-[3cqh]">
        <motion.header initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="space-y-3">
          <p className="label-type inline-block rotate-1 bg-riso-pink/80 px-3 py-1 text-ink">The life you are leaving</p>
          <h2 className="riso-title font-serif text-[clamp(1.75rem,7.5cqh,3.5rem)] leading-[1.05] text-void-50">
            In a normal week, I eat…
          </h2>
        </motion.header>

        <div className="space-y-3">
          {SURVEY_PRODUCTS.map((p, i) => (
            <motion.div key={p.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.1, duration: 0.6 }}>
              <ServingsSlider product={p} value={servings[p.id] ?? 0} onChange={(v) => setServings((s) => ({ ...s, [p.id]: v }))} />
            </motion.div>
          ))}
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.4, duration: 0.7 }}
        className="sheet space-y-[2.5cqh] p-[clamp(1rem,3.5cqh,2rem)]"
      >
        <fieldset className="space-y-3">
          <legend className="mb-3 font-serif text-[clamp(1.1rem,4cqh,1.6rem)] text-void-50">…and I am</legend>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Age range">
            {AGE_BRACKETS.map((a) => {
              const on = age === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAge(a.id)}
                  aria-pressed={on}
                  className={cn(
                    "rounded-full border-2 px-3.5 py-1.5 text-sm font-bold transition-all",
                    on
                      ? "-rotate-2 border-void-50 bg-riso-blue text-paper shadow-stamp-sm"
                      : "border-void-50/40 text-void-200 hover:border-void-50 hover:text-void-50"
                  )}
                >
                  {a.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <button type="button" onClick={submit} disabled={!age || loading} className="btn-stamp w-full px-8 py-3.5 text-lg">
          {loading ? "…" : age ? "Be born" : "Pick your age"}
        </button>

        {error && (
          <p className="text-sm font-bold text-alert" role="alert">
            {error}
          </p>
        )}
      </motion.div>
    </div>
  );
}
