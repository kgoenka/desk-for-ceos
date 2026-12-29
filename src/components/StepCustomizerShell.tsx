import React from 'react';
import { ArrowLeft, ArrowRight, Bookmark, Check, Plus } from 'lucide-react';
import { formatInr } from '../config/brand';

export interface ConfiguratorStepDef {
  id: string;
  shortLabel: string;
  title: string;
  subtitle?: string;
}

interface StepCustomizerShellProps {
  steps: ConfiguratorStepDef[];
  currentStep: number; // 0-indexed
  onStepChange: (stepIndex: number) => void;
  totalExclGst: number;
  includeGst: boolean;
  addToCartLabel?: string;
  onAddToCart: () => void;
  onSaveBuild?: () => void;
  savingBuild?: boolean;
  savedNotice?: string | null;
  children: React.ReactNode;
}

export const StepCustomizerShell: React.FC<StepCustomizerShellProps> = ({
  steps,
  currentStep,
  onStepChange,
  totalExclGst,
  includeGst,
  addToCartLabel = 'Add to Cart',
  onAddToCart,
  onSaveBuild,
  savingBuild = false,
  savedNotice,
  children,
}) => {
  const isFirst = currentStep === 0;
  const isLast = currentStep === steps.length - 1;
  const stepDef = steps[currentStep];
  const nextStepDef = steps[currentStep + 1];

  return (
    <div className="bg-[var(--bg-elevated)] border hairline-border flex flex-col justify-between">
      {/* Clean Stepper Progress Header */}
      <div className="p-5 sm:p-6 border-b hairline-border bg-[var(--bg-canvas)]/60 space-y-4">
        <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
          <span className="font-medium text-[#9E7B42]">
            Step {currentStep + 1} of {steps.length}
          </span>
          <span>Click any step to jump</span>
        </div>

        {/* Clickable Step Indicators */}
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
          {steps.map((s, idx) => {
            const active = idx === currentStep;
            const completed = idx < currentStep;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onStepChange(idx)}
                className={`text-left px-2.5 py-2 border transition cursor-pointer ${
                  active
                    ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                    : completed
                      ? 'bg-[#FAF8F3] text-[var(--ink-primary)] border-[#9E7B42]/50 hover:border-[#9E7B42]'
                      : 'bg-[var(--bg-elevated)] text-[var(--ink-tertiary)] hairline-border hover:border-[#9E7B42]'
                }`}
              >
                <div className="flex items-center gap-1 text-[10px] font-medium">
                  {completed ? (
                    <Check className="w-3 h-3 text-[#9E7B42] shrink-0" />
                  ) : (
                    <span className={active ? 'text-[#C59B57]' : ''}>{idx + 1}.</span>
                  )}
                  <span className="truncate">{s.shortLabel}</span>
                </div>
              </button>
            );
          })}
        </div>

        <div>
          <h2 className="font-display text-2xl sm:text-3xl text-[var(--ink-primary)]">
            {stepDef.title}
          </h2>
          {stepDef.subtitle && (
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1 leading-relaxed">
              {stepDef.subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Focused Single-Step Body */}
      <div className="p-5 sm:p-6 space-y-5 flex-1">{children}</div>

      {/* Sticky Bottom Price + Step Navigation Bar */}
      <div className="p-5 sm:p-6 border-t hairline-border bg-[var(--bg-canvas)]/70 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <div className="text-xs text-[var(--ink-tertiary)]">
              Estimated Total ({includeGst ? 'Incl. 18% GST' : 'Excl. GST'})
            </div>
            <div className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--ink-primary)]">
              {formatInr(totalExclGst, includeGst)}
            </div>
          </div>
          <div className="text-right text-xs text-[var(--ink-tertiary)]">
            Free setup in 8 cities
            <div>18% GST invoice included</div>
          </div>
        </div>

        {savedNotice && (
          <div className="p-2.5 bg-[#e6f4ea] border border-[#137333]/30 text-xs text-[#137333]">
            {savedNotice}
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          {!isFirst && (
            <button
              type="button"
              onClick={() => onStepChange(currentStep - 1)}
              className="px-4 py-3 border hairline-border bg-[var(--bg-elevated)] hover:border-[#9E7B42] text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
          )}

          {!isLast ? (
            <button
              type="button"
              onClick={() => onStepChange(currentStep + 1)}
              className="flex-1 py-3 px-5 bg-[#181614] text-[#FAF8F3] hover:bg-[#2C2722] text-sm font-medium inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <span>Next: {nextStepDef?.shortLabel}</span>
              <ArrowRight className="w-4 h-4 text-[#C59B57]" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onAddToCart}
                className="flex-1 py-3 px-5 bg-[#181614] text-[#FAF8F3] hover:bg-[#2C2722] text-sm font-medium inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#C59B57]" />
                {addToCartLabel}
              </button>
              {onSaveBuild && (
                <button
                  type="button"
                  disabled={savingBuild}
                  onClick={onSaveBuild}
                  className="px-4 py-3 border hairline-border bg-[var(--bg-elevated)] hover:border-[#9E7B42] text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  title="Save this custom build to your account"
                >
                  <Bookmark className="w-4 h-4 text-[#9E7B42]" />
                  <span className="hidden sm:inline">{savingBuild ? 'Saving...' : 'Save'}</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
