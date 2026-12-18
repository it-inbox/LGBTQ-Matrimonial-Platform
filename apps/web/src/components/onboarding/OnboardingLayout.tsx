import React from "react";
import { ArrowLeft, ArrowRight, Check, Heart } from "lucide-react";

export interface OnboardingStepMeta {
  number: number;
  title: string;
}

export const ONBOARDING_STEPS: OnboardingStepMeta[] = [
  { number: 1, title: "I am..." },
  { number: 2, title: "I'm looking for..." },
  { number: 3, title: "About me" },
  { number: 4, title: "Marital status" },
  { number: 5, title: "Education details" },
  { number: 6, title: "Career" },
  { number: 7, title: "Picture privacy" },
  { number: 8, title: "Your pictures" },
  { number: 9, title: "Bio" },
  { number: 10, title: "Lifestyle" },
];

interface OnboardingLayoutProps {
  step: number;
  totalSteps: number;
  onBack: () => void;
  onNext: () => void;
  loading?: boolean;
  error?: string | null;
  children: React.ReactNode;
}

export const OnboardingLayout: React.FC<OnboardingLayoutProps> = ({
  step,
  totalSteps,
  onBack,
  onNext,
  loading = false,
  error = null,
  children,
}) => {
  const currentMeta = ONBOARDING_STEPS[step - 1] || { number: step, title: "" };
  const stepLabel = `STEP ${String(step).padStart(2, "0")} / ${String(totalSteps).padStart(2, "0")} · ${currentMeta.title.toUpperCase()}`;

  return (
    <div className="min-h-screen bg-[#FAF6F2] text-[#22151C] flex flex-col font-sans">
      {/* Top Bar */}
      <header className="border-b border-[#E9DFD7] bg-[#FAF6F2]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-[#6B1248] text-white flex items-center justify-center">
              <Heart className="w-4 h-4 fill-current" />
            </span>
            <span className="font-serif text-xl font-semibold tracking-tight text-[#22151C]">
              Ever Pride
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left Dark Plum Sidebar */}
          <aside className="lg:col-span-4 rounded-3xl bg-[#331126] text-white p-6 sm:p-7 space-y-6">
            <div>
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#E7B7D2]">
                PROFILE SETUP
              </p>
              <h1 className="font-serif italic text-3xl mt-1.5">Make it yours.</h1>
              <p className="text-xs text-white/75 mt-1.5">
                Build a profile that feels like you.
              </p>
            </div>

            <nav className="space-y-1.5">
              {ONBOARDING_STEPS.map((item) => {
                const isCurrent = item.number === step;
                const isDone = item.number < step;
                return (
                  <div
                    key={item.number}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors ${
                      isCurrent
                        ? "bg-white/12 text-white font-semibold"
                        : isDone
                          ? "text-white/85"
                          : "text-white/55"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          isCurrent
                            ? "bg-[#F9E8B2] text-[#331126]"
                            : isDone
                              ? "bg-[#6B1248] text-white"
                              : "border border-white/30 text-white/60"
                        }`}
                      >
                        {isDone ? <Check className="w-3 h-3" /> : item.number}
                      </span>
                      <span>{item.title}</span>
                    </div>
                    {isCurrent && (
                      <span className="text-[10px] font-semibold text-[#E7B7D2]">
                        Current
                      </span>
                    )}
                  </div>
                );
              })}
            </nav>

            <div className="p-4 rounded-2xl bg-white/8 border border-white/10 space-y-1">
              <p className="text-xs font-semibold text-white">Share on your terms</p>
              <p className="text-[11px] text-white/70 leading-relaxed">
                Your gender identity and orientation stay off your public profile unless you choose to share them.
              </p>
            </div>
          </aside>

          {/* Right Form Card */}
          <section className="lg:col-span-8 rounded-3xl bg-white border border-[#EAE0D8] p-6 sm:p-9 shadow-xs">
            <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#6B1248] mb-2">
              {stepLabel}
            </p>

            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <div>{children}</div>

            {/* Bottom Navigation */}
            <div className="mt-8 pt-6 border-t border-[#F0E7E0] flex items-center justify-between">
              <button
                type="button"
                onClick={onBack}
                disabled={step === 1 || loading}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#6B1248] hover:text-[#510D36] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={onNext}
                disabled={loading}
                className="px-6 py-2.5 rounded-full bg-[#6B1248] hover:bg-[#510D36] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>
                  {loading
                    ? "Saving..."
                    : step === totalSteps
                      ? "Complete Profile"
                      : "Continue"}
                </span>
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#EAE0D8] py-4 px-4 sm:px-6 text-[11px] text-[#7B6973]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Ever Pride · United States · 18+</span>
          <div className="flex items-center gap-4 text-[#6B1248] font-medium">
            <span>Privacy</span>
            <span>Safety</span>
            <span>Help</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
