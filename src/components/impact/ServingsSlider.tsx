"use client";

import type { CSSProperties } from "react";
import type { Product, ProductId, AnimalKind } from "@/content/products";
import { DoodleIcon } from "@/components/doodles/Doodle";
import { cn } from "@/lib/utils";

/** The animal behind each food, shown next to its slider. */
const ANIMAL_FOR: Record<ProductId, AnimalKind> = {
  dairy: "dairyCow",
  chicken: "broiler",
  lamb: "sheep",
  fish: "fish",
  eggs: "hen",
  pork: "pig",
  beef: "beefCattle",
  shrimp: "shrimp",
};

type Props = {
  product: Product;
  value: number;
  onChange: (v: number) => void;
  /** Earlier answer shown as a marker (impact screen). */
  reference?: number;
  compact?: boolean;
};

/** Weekly servings slider on a printed card. Zero means "none". */
export function ServingsSlider({ product, value, onChange, reference, compact }: Props) {
  const id = `servings-${product.id}`;
  const changed = reference !== undefined && value !== reference;
  const fill = product.max > 0 ? (value / product.max) * 100 : 0;

  return (
    <div className={cn("sheet px-4", compact ? "py-3" : "py-4")}>
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "grid shrink-0 place-items-center rounded-full border-2 border-void-50 bg-paper shadow-stamp-sm transition-opacity",
            compact ? "h-11 w-11" : "h-16 w-16",
            value === 0 && "opacity-60"
          )}
        >
          <DoodleIcon kind={ANIMAL_FOR[product.id]} width={compact ? 36 : 52} muted={value === 0} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor={id} className="truncate font-serif text-xl text-void-50">
              {product.label}
            </label>
            <output htmlFor={id} className="shrink-0 tabular-nums" aria-live="polite">
              {value === 0 ? (
                <span className="label-type text-void-400">Never</span>
              ) : (
                <span className="text-void-50">
                  <span className="font-serif text-2xl text-dawn-300">{value}</span>
                  <span className="label-type ml-1 text-void-300">/ week</span>
                </span>
              )}
              {changed && (
                <span className={cn("label-type ml-2", value < reference! ? "text-earth-vegan-light" : "text-dawn-300")}>
                  was {reference}
                </span>
              )}
            </output>
          </div>
          {!compact && <p className="text-xs text-void-400">{product.servingHint}</p>}
        </div>
      </div>
      <div className="relative mt-3">
        <input
          id={id}
          type="range"
          min={0}
          max={product.max}
          step={1}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="range-fill w-full"
          style={{ "--fill": `${fill}%` } as CSSProperties}
          aria-valuetext={value === 0 ? "Never" : `${value} servings per week`}
        />
        {reference !== undefined && product.max > 0 && (
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-2.5 h-2.5 w-1 rounded bg-void-50"
            style={{ left: `calc(${(reference / product.max) * 100}% - 2px)` }}
            title="Your earlier answer"
          />
        )}
      </div>
    </div>
  );
}
