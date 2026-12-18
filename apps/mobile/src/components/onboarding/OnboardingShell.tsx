import React from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { ArrowLeft, ArrowRight, Heart } from "lucide-react-native";

const STEP_TITLES = [
  "I am...",
  "I'm looking for...",
  "About me",
  "Marital status",
  "Education details",
  "Career",
  "Picture privacy",
  "Your pictures",
  "Bio",
  "Lifestyle",
];

interface OnboardingShellProps {
  step: number;
  totalSteps: number;
  onBack: () => void;
  onNext: () => void;
  loading?: boolean;
  error?: string | null;
  children: React.ReactNode;
}

export const OnboardingShell: React.FC<OnboardingShellProps> = ({
  step,
  totalSteps,
  onBack,
  onNext,
  loading = false,
  error = null,
  children,
}) => {
  const title = STEP_TITLES[step - 1] || "";
  const stepLabel = `STEP ${String(step).padStart(2, "0")} / ${String(totalSteps).padStart(2, "0")} · ${title.toUpperCase()}`;

  return (
    <View className="flex-1 bg-[#FAF6F2]">
      {/* Top Bar */}
      <View className="px-5 pt-12 pb-3.5 border-b border-[#E9DFD7] flex-row items-center gap-2.5 bg-[#FAF6F2]">
        <View className="w-8 h-8 rounded-full bg-[#6B1248] items-center justify-center">
          <Heart size={15} color="#ffffff" fill="#ffffff" />
        </View>
        <Text className="text-xl font-bold text-[#22151C]">Ever Pride</Text>
      </View>

      {/* Scrollable Card */}
      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="rounded-3xl bg-white border border-[#EAE0D8] p-5">
          <Text className="text-[11px] font-bold tracking-widest uppercase text-[#6B1248] mb-2">
            {stepLabel}
          </Text>

          {error ? (
            <View className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200">
              <Text className="text-xs font-medium text-rose-700">{error}</Text>
            </View>
          ) : null}

          {children}
        </View>
      </ScrollView>

      {/* Bottom Sticky Navigation */}
      <View className="px-5 py-3.5 border-t border-[#EAE0D8] bg-[#FAF6F2] flex-row items-center justify-between">
        <TouchableOpacity
          onPress={onBack}
          disabled={step === 1 || loading}
          className="flex-row items-center gap-1.5 py-2 px-1"
          style={{ opacity: step === 1 || loading ? 0.4 : 1 }}
        >
          <ArrowLeft size={16} color="#6B1248" />
          <Text className="text-sm font-semibold text-[#6B1248]">Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onNext}
          disabled={loading}
          className="px-6 py-3 rounded-full bg-[#6B1248] flex-row items-center gap-2"
          style={{ opacity: loading ? 0.6 : 1 }}
        >
          <Text className="text-white text-sm font-semibold">
            {loading ? "Saving..." : step === totalSteps ? "Complete" : "Continue"}
          </Text>
          {!loading && <ArrowRight size={16} color="#ffffff" />}
        </TouchableOpacity>
      </View>
    </View>
  );
};
