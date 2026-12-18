import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
  Modal,
  Alert,
} from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { authStorage, onboardingStorage } from "../lib/storage";
import { QUERY_KEYS } from "../lib/queryKeys";
import { useAuthStore } from "../stores/auth.store";
import {
  Heart,
  Sparkles,
  User,
  Briefcase,
  GraduationCap,
  Shield,
  Camera,
  BookOpen,
  Coffee,
  Check,
  ArrowRight,
  ArrowLeft,
  UserCheck,
  Plus,
  Trash2,
  X,
  ChevronDown,
  Search,
  UploadCloud,
  Sliders,
} from "lucide-react-native";
import {
  ALL_COUNTRIES,
  CountryData,
  GENDER_OPTIONS,
  TRANSGENDER_IDENTITY_OPTIONS,
  ORIENTATION_OPTIONS,
  OUTNESS_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  QUALIFICATION_OPTIONS,
  sortEducationsByQualification,
  SECTOR_OPTIONS,
  RELIGION_OPTIONS,
  ETHNICITY_OPTIONS,
  SALARY_RANGE_OPTIONS,
  isOrientationAllowedForGender,
  isPreferredGenderAllowed,
  LANGUAGE_OPTIONS,
  HOBBY_OPTIONS,
  DIET_OPTIONS,
  DRINKING_OPTIONS,
  SMOKING_OPTIONS,
  PHOTO_VISIBILITY_OPTIONS,
  PET_OPTIONS,
  CHILDREN_OPTIONS,
  getDegreesForQualification,
} from "@everpride/shared";
import { getStatesForCountry, getCitiesForState, getCitiesForCountry } from "../data/locations";
import { MobileAgeRangeSlider } from "../components/MobileAgeRangeSlider";

export interface EducationEntry {
  qualification?: string;
  degree: string;
  degreeName?: string;
  major?: string;
  institution: string;
  year?: number;
}

export interface OnboardingFormData {
  displayName: string;
  dateOfBirth: string;
  heightCm: number;
  country: string;
  state: string;
  city: string;
  nationality: string;
  originCountry?: string;
  ethnicity?: string;
  originCity?: string;
  religion: string;
  languagesSpoken: string[];
  gender: string;
  transgenderIdentity?: string;
  orientation: string;
  pronouns: string;
  outnessStatus: string;
  maritalStatus: string;
  education: string;
  degree: string;
  educations: EducationEntry[];
  sector: string;
  profession: string;
  salaryRange?: string;
  photos: string[];
  photoVisibility: "MUTUAL_MATCHES_ONLY" | "REQUEST_REQUIRED" | "ALL_MEMBERS";
  bio: string;
  diet: string;
  drinking: string;
  smoking: string;
  pets?: string;
  children?: string;
  hobbies: string[];
  ghostModeEnabled: boolean;
  preferredGenders: string[];
  preferredOrientations: string[];
  minAge: number;
  maxAge: number;
}

interface OnboardingScreenProps {
  onSuccess: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onSuccess }) => {
  const queryClient = useQueryClient();
  const { setProfile, fetchProfile, user } = useAuthStore();

  const [step, setStep] = useState(1);
  const totalSteps = 10;

  // Single Source of Truth defaults matching Web exactly
  const [formData, setFormData] = useState<OnboardingFormData>({
    displayName: "",
    dateOfBirth: "2000-01-01",
    heightCm: 170,
    nationality: "United States",
    ethnicity: "",
    originCountry: "United States",
    originCity: "",
    country: "United States",
    state: "",
    city: "",
    religion: "",
    languagesSpoken: ["English"],
    gender: "",
    transgenderIdentity: "",
    orientation: "",
    pronouns: "",
    outnessStatus: "",
    maritalStatus: "Never Married",
    education: "Bachelor's Degree",
    degree: "",
    educations: [],
    sector: "Private / IT",
    profession: "",
    salaryRange: "",
    photos: [],
    photoVisibility: "MUTUAL_MATCHES_ONLY",
    bio: "",
    diet: "",
    drinking: "Non-drinker",
    smoking: "Non-smoker",
    pets: "",
    children: "",
    hobbies: [],
    ghostModeEnabled: false,
    preferredGenders: [],
    preferredOrientations: [],
    minAge: 22,
    maxAge: 32,
  });

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sameAsResidenceCountry, setSameAsResidenceCountry] = useState(true);
  const [customHobbyInput, setCustomHobbyInput] = useState("");

  // Searchable modal pickers
  const [activeModal, setActiveModal] = useState<"country" | "nationality" | "originCountry" | "originCity" | "state" | "city" | "ethnicity" | "religion" | "language" | "salaryRange" | "sector" | "diet" | null>(null);
  const [degreePickerIndex, setDegreePickerIndex] = useState<number | null>(null);
  const [editingEduIndex, setEditingEduIndex] = useState<number | null>(null);
  const [searchFilter, setSearchFilter] = useState("");
  const isInitialMount = useRef(true);

  // Restore draft on mount if available
  useEffect(() => {
    (async () => {
      const draft = await onboardingStorage.getDraft();
      if (draft?.formData) {
        setFormData((prev) => ({ ...prev, ...draft.formData }));
        if (draft.step && draft.step >= 1 && draft.step <= totalSteps) {
          setStep(draft.step);
        }
      }
    })();
  }, []);

  // Debounced auto-save draft on changes
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    const timer = setTimeout(() => {
      onboardingStorage.saveDraft(formData, step);
    }, 400);

    return () => clearTimeout(timer);
  }, [formData, step]);

  const stepTitles = [
    "I am...",
    "I'm looking for...",
    "About Me",
    "Marital Status",
    "Education Details",
    "Work & Career",
    "Privacy Safeguards",
    "Pictures & Gallery",
    "Bio",
    "Lifestyle",
  ];

  const progressPercent = Math.round((step / totalSteps) * 100);

  const availableStates = formData.country ? getStatesForCountry(formData.country) : [];
  const availableCities =
    formData.country && formData.state
      ? getCitiesForState(formData.country, formData.state)
      : [];
  const availableOriginCities =
    formData.originCountry || formData.nationality
      ? getCitiesForCountry(formData.originCountry || formData.nationality)
      : [];

  const ageOptions = [
    ...Array.from({ length: 23 }, (_, i) => ({ value: 18 + i, label: `${18 + i}` })),
    { value: 41, label: "40+" },
  ];

  const handleChange = (field: keyof OnboardingFormData, value: any) => {
    setErrorMsg(null);
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const toggleArrayItem = (field: "languagesSpoken" | "hobbies", value: string) => {
    setErrorMsg(null);
    setFormData((prev) => {
      const current = prev[field] as string[];
      if (current.includes(value)) {
        return { ...prev, [field]: current.filter((x) => x !== value) };
      } else {
        return { ...prev, [field]: [...current, value] };
      }
    });
  };

  const togglePreferenceGender = (gVal: string) => {
    setErrorMsg(null);
    setFormData((prev) => {
      const current = prev.preferredGenders;
      if (current.includes(gVal)) {
        if (current.length === 1) return prev; // Keep at least one selected
        return { ...prev, preferredGenders: current.filter((x) => x !== gVal) };
      } else {
        return { ...prev, preferredGenders: [...current, gVal] };
      }
    });
  };

  const togglePreferenceOrientation = (oVal: string) => {
    setErrorMsg(null);
    setFormData((prev) => {
      const current = prev.preferredOrientations;
      if (current.includes(oVal)) {
        if (current.length === 1) return prev; // Keep at least one selected
        return { ...prev, preferredOrientations: current.filter((x) => x !== oVal) };
      } else {
        return { ...prev, preferredOrientations: [...current, oVal] };
      }
    });
  };

  const handleAddEducation = () => {
    const nextIdx = (formData.educations || []).length;
    setFormData((prev) => ({
      ...prev,
      educations: [
        ...(prev.educations || []),
        { degree: "Bachelor's Degree", degreeName: "", major: "", institution: "" },
      ],
    }));
    setEditingEduIndex(nextIdx);
  };

  const handleUpdateEducation = (index: number, field: keyof EducationEntry, value: any) => {
    setFormData((prev) => {
      const updated = [...(prev.educations || [])];
      let newEntry = { ...updated[index], [field]: value };
      if (field === "degree" && value !== updated[index]?.degree) {
        const validDegrees = getDegreesForQualification(value);
        if (newEntry.degreeName && !validDegrees.includes(newEntry.degreeName)) {
          newEntry.degreeName = "";
        }
      }
      updated[index] = newEntry;
      return {
        ...prev,
        educations: updated,
        education: updated[0]?.degree || prev.education,
        degree: updated[0]?.degreeName || updated[0]?.major || prev.degree,
      };
    });
  };

  const handleRemoveEducation = (index: number) => {
    setFormData((prev) => {
      const updated = (prev.educations || []).filter((_, i) => i !== index);
      return {
        ...prev,
        educations: updated,
        education: updated[0]?.degree || "",
        degree: updated[0]?.degreeName || "",
      };
    });
  };

  const handlePickImage = async () => {
    setErrorMsg(null);
    if (formData.photos.length >= 6) {
      setErrorMsg("Maximum of 6 photos allowed.");
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [3, 4],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        let photoUri = asset.uri;
        if (asset.base64) {
          photoUri = `data:image/jpeg;base64,${asset.base64}`;
        }
        setFormData((prev) => ({
          ...prev,
          photos: [...prev.photos, photoUri],
        }));
      }
    } catch (err: any) {
      setErrorMsg("Failed to pick image: " + (err.message || "Unknown error"));
    }
  };

  const handleRemovePhoto = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index),
    }));
  };

  // STEP VALIDATION
  const validateStep = (): boolean => {
    setErrorMsg(null);

    // Step 2: Looking For (Partner Preferences)
    if (step === 2) {
      if (!formData.preferredGenders || formData.preferredGenders.length === 0) {
        setErrorMsg("Please select at least one gender preference.");
        return false;
      }
      if (formData.minAge > formData.maxAge) {
        setErrorMsg("Minimum age cannot be greater than maximum age.");
        return false;
      }
    }

    // Step 3: About Me
    if (step === 3) {
      if (!formData.dateOfBirth) {
        setErrorMsg("Date of birth is required.");
        return false;
      }
      const dob = new Date(formData.dateOfBirth);
      if (isNaN(dob.getTime())) {
        setErrorMsg("Please select a valid date of birth (YYYY-MM-DD).");
        return false;
      }
      const ageDiff = Date.now() - dob.getTime();
      const age = Math.abs(new Date(ageDiff).getUTCFullYear() - 1970);
      if (age < 18) {
        setErrorMsg("You must be at least 18 years old to create a profile.");
        return false;
      }
      if (!formData.nationality.trim()) {
        setErrorMsg("Please select your Nationality.");
        return false;
      }
      if (!formData.country.trim()) {
        setErrorMsg("Please select your Country of Residence.");
        return false;
      }
      if (!formData.state.trim() || !formData.city.trim()) {
        setErrorMsg("Please select your State and City.");
        return false;
      }
    }

    // Step 1: I am...
    if (step === 1) {
      if (!formData.displayName.trim() || formData.displayName.trim().length < 2) {
        setErrorMsg("Display Name must be at least 2 characters.");
        return false;
      }
      if (!formData.gender) {
        setErrorMsg("Please select your Gender.");
        return false;
      }
      if (!formData.transgenderIdentity) {
        setErrorMsg("Please indicate whether you identify as Transgender.");
        return false;
      }
      if (!formData.orientation) {
        setErrorMsg("Please select your Sexual Orientation.");
        return false;
      }
      if (!formData.outnessStatus) {
        setErrorMsg("Please select your Outness Status.");
        return false;
      }
    }

    // Step 5: Education (optional / skippable - only validate non-empty rows)
    if (step === 5) {
      for (let i = 0; i < formData.educations.length; i++) {
        const edu = formData.educations[i];
        if (formData.educations.length > 1 && !edu.institution.trim()) {
          setErrorMsg(`Please enter the institution for qualification #${i + 1} or remove it.`);
          return false;
        }
      }
    }

    return true;
  };

  const createProfileMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        displayName: formData.displayName.trim(),
        gender: formData.gender,
        transgenderIdentity: formData.transgenderIdentity || undefined,
        ethnicity: formData.ethnicity?.trim() || undefined,
        orientation: formData.orientation,
        pronouns: formData.pronouns.trim() || undefined,
        outnessStatus: formData.outnessStatus,
        dateOfBirth: new Date(formData.dateOfBirth).toISOString(),
        heightCm: formData.heightCm ? Number(formData.heightCm) : undefined,
        nationality: formData.nationality.trim() || "India",
        religion: formData.religion.trim() || undefined,
        motherTongue: formData.languagesSpoken[0] || "English",
        languagesSpoken: formData.languagesSpoken,
        maritalStatus: formData.maritalStatus,
        phoneNumber: user?.phoneNumber || undefined,
        city: formData.city.trim(),
        state: formData.state.trim(),
        country: formData.country.trim() || "India",
        originCountry: formData.originCountry?.trim() || undefined,
        originCity: formData.originCity?.trim() || undefined,
        education: (formData.educations?.[0]?.degree || formData.education || "").trim() || undefined,
        degree: (formData.educations?.[0]?.degreeName || formData.degree || "").trim() || undefined,
        educations: formData.educations
          .filter((e) => e.degree && e.institution.trim())
          .map((e) => ({
            qualification: e.degree.trim(),
            degree: (e.degreeName || e.degree).trim(),
            degreeName: e.degreeName?.trim() || null,
            major: e.major?.trim() || null,
            institution: e.institution.trim(),
            year: e.year ? Number(e.year) : null,
          })),
        sector: formData.sector.trim() || undefined,
        profession: formData.profession.trim() || undefined,
        salaryRange: formData.salaryRange?.trim() || undefined,
        photos: formData.photos,
        bio: formData.bio.trim() || undefined,
        diet: formData.diet.trim() || undefined,
        drinking: formData.drinking || undefined,
        smoking: formData.smoking || undefined,
        pets: formData.pets ? formData.pets.trim() : undefined,
        children: formData.children ? formData.children.trim() : undefined,
        hobbies: formData.hobbies,
        photoVisibility: formData.photoVisibility,
        ghostModeEnabled: formData.ghostModeEnabled,
        partnerPreference: {
          preferredGenders: formData.preferredGenders,
          preferredOrientations: formData.preferredOrientations,
          minAge: Number(formData.minAge),
          maxAge: Number(formData.maxAge),
        },
      };

      const res = await api.post("/profiles", payload);
      return res.data;
    },
    onSuccess: (data) => {
      onboardingStorage.clearDraft();
      setProfile(data);
      fetchProfile();
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myProfile });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.matchesFeed(1) });
      onSuccess();
    },
    onError: (err: any) => {
      setErrorMsg(
        err.response?.data?.message || "Failed to create profile. Please check your inputs."
      );
    },
  });

  const handleNext = () => {
    if (validateStep()) {
      if (step < totalSteps) {
        setStep(step + 1);
      } else {
        createProfileMutation.mutate();
      }
    }
  };

  const handleBack = () => {
    setErrorMsg(null);
    if (step > 1) {
      setStep(step - 1);
    }
  };

  return (
    <View className="flex-1 bg-slate-50">
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 16, paddingBottom: 100 }}>
        {/* ── HEADER PROGRESS TRACKER ── */}
        <View className="bg-white border border-slate-200/90 rounded-2xl p-4 mb-4 shadow-sm">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-1.5 flex-1 pr-2">
              <Text className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                STEP {step} OF {totalSteps}
              </Text>
              <Text className="text-slate-300">•</Text>
              <Text className="text-xs font-bold text-rose-600 truncate flex-1">
                {stepTitles[step - 1]}
              </Text>
            </View>
            <View className="flex-row items-center">
              <Text className="text-xs font-bold text-slate-800 mr-1">{progressPercent}%</Text>
              <Text className="text-[10px] text-slate-400">Done</Text>
            </View>
          </View>

          {/* Progress Bar */}
          <View className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
            <View
              style={{ width: `${progressPercent}%` }}
              className="h-full bg-rose-600 rounded-full"
            />
          </View>
        </View>

        {/* ── ERROR NOTICE ── */}
        {errorMsg && (
          <View className="bg-rose-50 border border-rose-200 rounded-xl p-3 mb-4 flex-row items-center">
            <Text className="text-rose-700 text-xs font-medium flex-1">{errorMsg}</Text>
          </View>
        )}

        {/* ── MAIN CARD STEP VIEW ── */}
        <View className="bg-white border border-slate-200/90 rounded-2xl p-5 mb-4 shadow-sm">
          {/* ── STEP 2: LOOKING FOR (PARTNER PREFERENCES) ── */}
          {step === 2 && (
            <View className="space-y-7">
              <View className="mb-2">
                <Text className="text-rose-600 text-xl font-bold">I'm looking for...</Text>
              </View>

              {/* I'm looking for a (Genders) */}
              <View className="mt-2">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider">
                    PREFERRED GENDER(S) <Text className="text-rose-500">*</Text>
                  </Text>
                  {(() => {
                    const allowedGenders = GENDER_OPTIONS.filter((g) =>
                      isPreferredGenderAllowed(formData.gender, formData.orientation, g.value)
                    ).map((g) => g.value);
                    const allSelected =
                      allowedGenders.length > 0 &&
                      allowedGenders.every((g) => formData.preferredGenders.includes(g));
                    return (
                      <TouchableOpacity
                        onPress={() =>
                          handleChange("preferredGenders", allSelected ? [] : allowedGenders)
                        }
                        className="flex-row items-center gap-1.5"
                      >
                        <View className={`w-4 h-4 rounded border items-center justify-center ${allSelected ? "bg-rose-600 border-rose-600" : "bg-white border-slate-300"}`}>
                          {allSelected && <Text className="text-white text-[10px] font-bold">✓</Text>}
                        </View>
                        <Text className="text-slate-600 text-[11px] font-semibold">Select All</Text>
                      </TouchableOpacity>
                    );
                  })()}
                </View>
                <View className="flex-row flex-wrap gap-2">
                  {GENDER_OPTIONS.map((g) => {
                    const allowed = isPreferredGenderAllowed(formData.gender, formData.orientation, g.value);
                    const sel = formData.preferredGenders.includes(g.value);
                    return (
                      <TouchableOpacity
                        key={g.value}
                        disabled={!allowed}
                        onPress={() => allowed && togglePreferenceGender(g.value)}
                        className={`px-3 py-2 rounded-xl border ${!allowed ? "bg-slate-100 border-slate-200 opacity-40" : sel ? "bg-rose-600 border-rose-600" : "bg-slate-50 border-slate-200"
                          }`}
                      >
                        <Text
                          className={`text-xs ${!allowed ? "text-slate-400 font-medium" : sel ? "text-white font-bold" : "text-slate-700 font-medium"
                            }`}
                        >
                          {g.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Partner Age Range Slider */}
              <View className="mt-4 pt-2 border-t border-slate-100">
                <MobileAgeRangeSlider
                  minAge={formData.minAge}
                  maxAge={formData.maxAge}
                  onChange={(min, max) => {
                    handleChange("minAge", min);
                    handleChange("maxAge", max);
                  }}
                />
              </View>
            </View>
          )}

          {/* ── STEP 3: ABOUT ME ── */}
          {step === 3 && (
            <View className="space-y-7">
              <View className="mb-2">
                <Text className="text-rose-600 text-xl font-bold">About Me</Text>
              </View>

              {/* Date of Birth */}
              <View className="mt-4 pt-3 border-t border-slate-100">
                <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                  DATE OF BIRTH <Text className="text-rose-500">*</Text>
                </Text>
                {Platform.OS === "web" ? (
                  // @ts-ignore
                  <input
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e: any) => handleChange("dateOfBirth", e.target.value)}
                    style={{
                      backgroundColor: "#f8fafc",
                      color: "#0f172a",
                      padding: "12px",
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      fontSize: "14px",
                      width: "100%",
                      outline: "none",
                    }}
                  />
                ) : (
                  <TextInput
                    value={formData.dateOfBirth}
                    onChangeText={(val) => handleChange("dateOfBirth", val)}
                    className="bg-slate-50 text-slate-900 p-3 rounded-xl border border-slate-200 text-sm"
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor="#94a3b8"
                  />
                )}
              </View>

              {/* Height */}
              <View className="mt-4 pt-3 border-t border-slate-100">
                <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">HEIGHT (CM)</Text>
                <TextInput
                  value={String(formData.heightCm || 170)}
                  onChangeText={(val) => handleChange("heightCm", parseInt(val, 10) || 170)}
                  keyboardType="numeric"
                  className="bg-slate-50 text-slate-900 p-3 rounded-xl border border-slate-200 text-sm"
                  placeholder="170"
                  placeholderTextColor="#94a3b8"
                />
              </View>

              {/* Current Residence Section */}
              <View className="mt-6 pt-5 border-t border-slate-100">
                <Text className="text-slate-800 text-sm font-extrabold uppercase tracking-wider mb-3">
                  Current Residence
                </Text>

                <View className="mb-3">
                  <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                    COUNTRY <Text className="text-rose-500">*</Text>
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      setSearchFilter("");
                      setActiveModal("country");
                    }}
                    className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex-row items-center justify-between"
                  >
                    <Text className="text-slate-900 text-xs font-medium truncate flex-1 pr-1">
                      {formData.country || "Select"}
                    </Text>
                    <ChevronDown size={14} color="#64748b" />
                  </TouchableOpacity>
                </View>

                <View className="mb-3">
                  <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                    STATE <Text className="text-rose-500">*</Text>
                  </Text>
                  <TouchableOpacity
                    disabled={!formData.country}
                    onPress={() => {
                      setSearchFilter("");
                      setActiveModal("state");
                    }}
                    className={`p-3 rounded-xl border flex-row items-center justify-between ${!formData.country ? "bg-slate-100 border-slate-200 opacity-50" : "bg-slate-50 border-slate-200"}`}
                  >
                    <Text className={`text-xs font-medium truncate flex-1 pr-1 ${!formData.country ? "text-slate-400" : "text-slate-900"}`}>
                      {!formData.country ? "Select Country First" : (formData.state || "Select")}
                    </Text>
                    <ChevronDown size={14} color={!formData.country ? "#94a3b8" : "#64748b"} />
                  </TouchableOpacity>
                </View>

                <View className="mb-1">
                  <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                    CITY <Text className="text-rose-500">*</Text>
                  </Text>
                  <TouchableOpacity
                    disabled={!formData.country || !formData.state}
                    onPress={() => {
                      setSearchFilter("");
                      setActiveModal("city");
                    }}
                    className={`p-3 rounded-xl border flex-row items-center justify-between ${(!formData.country || !formData.state) ? "bg-slate-100 border-slate-200 opacity-50" : "bg-slate-50 border-slate-200"}`}
                  >
                    <Text className={`text-xs font-medium truncate flex-1 pr-1 ${(!formData.country || !formData.state) ? "text-slate-400" : "text-slate-900"}`}>
                      {!formData.country ? "Select Country First" : !formData.state ? "Select State First" : (formData.city || "Select")}
                    </Text>
                    <ChevronDown size={14} color={(!formData.country || !formData.state) ? "#94a3b8" : "#64748b"} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Origin & Citizenship Section */}
              <View className="mt-6 pt-5 border-t border-slate-100">
                <View className="flex-row items-center justify-between mb-3">
                  <Text className="text-slate-800 text-sm font-extrabold uppercase tracking-wider">
                    Origin & Citizenship
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      const next = !sameAsResidenceCountry;
                      setSameAsResidenceCountry(next);
                      if (next && formData.country) {
                        handleChange("nationality", formData.country);
                        handleChange("originCountry", formData.country);
                      } else if (!next) {
                        handleChange("nationality", "");
                        handleChange("originCountry", "");
                        handleChange("originCity", "");
                      }
                    }}
                    className="flex-row items-center gap-1.5"
                  >
                    <View className={`w-4 h-4 rounded border items-center justify-center ${sameAsResidenceCountry ? "bg-rose-600 border-rose-600" : "bg-white border-slate-300"}`}>
                      {sameAsResidenceCountry && <Text className="text-white text-[10px] font-bold">✓</Text>}
                    </View>
                    <Text className="text-slate-600 text-[11px] font-semibold">Same as Country of Residence</Text>
                  </TouchableOpacity>
                </View>

                <View className="mb-3">
                  <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                    NATIONALITY / CITIZENSHIP <Text className="text-rose-500">*</Text>
                  </Text>
                  <TouchableOpacity
                    disabled={sameAsResidenceCountry}
                    onPress={() => {
                      setSearchFilter("");
                      setActiveModal("nationality");
                    }}
                    className={`p-3 rounded-xl border flex-row items-center justify-between ${sameAsResidenceCountry ? "bg-slate-100 border-slate-200 opacity-50" : "bg-slate-50 border-slate-200"}`}
                  >
                    <Text className={`text-xs font-medium truncate flex-1 pr-1 ${sameAsResidenceCountry ? "text-slate-400" : "text-slate-900"}`}>
                      {sameAsResidenceCountry ? (formData.country || "Select Country of Residence first") : (formData.nationality || "Select")}
                    </Text>
                    <ChevronDown size={14} color={sameAsResidenceCountry ? "#94a3b8" : "#64748b"} />
                  </TouchableOpacity>
                </View>

                <View className="mb-3">
                  <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                    COUNTRY OF ORIGIN
                  </Text>
                  <TouchableOpacity
                    disabled={sameAsResidenceCountry}
                    onPress={() => {
                      setSearchFilter("");
                      setActiveModal("originCountry");
                    }}
                    className={`p-3 rounded-xl border flex-row items-center justify-between ${sameAsResidenceCountry ? "bg-slate-100 border-slate-200 opacity-50" : "bg-slate-50 border-slate-200"}`}
                  >
                    <Text className={`text-xs font-medium truncate flex-1 pr-1 ${sameAsResidenceCountry ? "text-slate-400" : "text-slate-900"}`}>
                      {sameAsResidenceCountry ? (formData.country || "Select Country of Residence first") : (formData.originCountry || "Select")}
                    </Text>
                    <ChevronDown size={14} color={sameAsResidenceCountry ? "#94a3b8" : "#64748b"} />
                  </TouchableOpacity>
                </View>

                <View className="mb-3">
                  <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                    HOMETOWN
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      if (!formData.originCountry && !formData.nationality) {
                        setErrorMsg("Please select Nationality or Country of Origin first.");
                        return;
                      }
                      setSearchFilter("");
                      setActiveModal("originCity");
                    }}
                    className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex-row items-center justify-between"
                  >
                    <Text className="text-slate-900 text-xs font-medium truncate flex-1 pr-1">
                      {formData.originCity || "Select Hometown"}
                    </Text>
                    <ChevronDown size={14} color="#64748b" />
                  </TouchableOpacity>
                </View>

                <View className="mb-1 mt-4 pt-3 border-t border-slate-100">
                  <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                    ETHNICITY
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      setSearchFilter("");
                      setActiveModal("ethnicity");
                    }}
                    className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex-row items-center justify-between"
                  >
                    <Text className="text-slate-900 text-xs font-medium truncate flex-1 pr-1">
                      {formData.ethnicity || "Select"}
                    </Text>
                    <ChevronDown size={14} color="#64748b" />
                  </TouchableOpacity>
                </View>

                <View className="mb-1 mt-4 pt-3 border-t border-slate-100">
                  <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                    RELIGION
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      setSearchFilter("");
                      setActiveModal("religion");
                    }}
                    className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex-row items-center justify-between"
                  >
                    <Text className="text-slate-900 text-xs font-medium truncate flex-1 pr-1">
                      {formData.religion || "Select"}
                    </Text>
                    <ChevronDown size={14} color="#64748b" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Languages Spoken Dropdown */}
              <View className="mt-5 pt-4 border-t border-slate-100">
                <View className="flex-row items-center justify-between mb-1.5">
                  <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider">
                    LANGUAGES
                  </Text>
                  {formData.languagesSpoken.length > 0 && (
                    <Text className="text-rose-600 text-[10px] font-bold">
                      {formData.languagesSpoken.length} selected
                    </Text>
                  )}
                </View>
                <TouchableOpacity
                  onPress={() => {
                    setSearchFilter("");
                    setActiveModal("language");
                  }}
                  className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex-row items-center justify-between"
                >
                  <Text className="text-slate-900 text-xs font-medium truncate flex-1 pr-1">
                    {formData.languagesSpoken.length > 0
                      ? formData.languagesSpoken.join(", ")
                      : "Select languages"}
                  </Text>
                  <ChevronDown size={14} color="#64748b" />
                </TouchableOpacity>
                {/* Selected Pills under the dropdown for quick removal without scrolling */}
                {formData.languagesSpoken.length > 0 && (
                  <View className="flex-row flex-wrap gap-1.5 mt-2">
                    {formData.languagesSpoken.map((lang) => (
                      <TouchableOpacity
                        key={lang}
                        onPress={() => toggleArrayItem("languagesSpoken", lang)}
                        className="bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-full flex-row items-center"
                      >
                        <Text className="text-rose-700 text-[11px] font-semibold mr-1">{lang}</Text>
                        <X size={12} color="#e11d48" />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            </View>
          )}

          {/* ── STEP 1: I AM... ── */}
          {step === 1 && (
            <View className="space-y-7">
              <View className="mb-2">
                <Text className="text-rose-600 text-xl font-bold">I am...</Text>
              </View>

              <View className="mt-2">
                <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                  NAME <Text className="text-rose-500">*</Text>
                </Text>
                <TextInput
                  value={formData.displayName}
                  onChangeText={(val) => handleChange("displayName", val)}
                  className="bg-slate-50 text-slate-900 p-3 rounded-xl border border-slate-200 text-sm"
                  placeholderTextColor="#94a3b8"
                />
                <Text className="text-[10px] text-slate-400 mt-1">
                  You can use a chosen name or alias to protect your privacy.
                </Text>
              </View>

              {/* Gender */}
              <View className="mt-2">
                <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-2">
                  GENDER <Text className="text-rose-500">*</Text>
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {GENDER_OPTIONS.map((g) => {
                    const sel = formData.gender === g.value;
                    return (
                      <TouchableOpacity
                        key={g.value}
                        onPress={() => {
                          handleChange("gender", g.value);
                          if (!isOrientationAllowedForGender(g.value, formData.orientation)) {
                            handleChange("orientation", "");
                          }
                        }}
                        className={`px-3 py-2 rounded-xl border ${sel ? "bg-rose-600 border-rose-600" : "bg-slate-50 border-slate-200"
                          }`}
                      >
                        <Text className={`text-xs ${sel ? "text-white font-bold" : "text-slate-700"}`}>
                          {g.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Do you identify as Transgender? */}
              <View className="mt-4">
                <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-2">
                  DO YOU IDENTIFY AS TRANSGENDER? <Text className="text-rose-500">*</Text>
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {TRANSGENDER_IDENTITY_OPTIONS.map((opt) => {
                    const sel = formData.transgenderIdentity === opt;
                    return (
                      <TouchableOpacity
                        key={opt}
                        onPress={() => handleChange("transgenderIdentity", sel ? "" : opt)}
                        className={`px-3 py-2 rounded-xl border ${sel ? "bg-rose-600 border-rose-600" : "bg-slate-50 border-slate-200"}`}
                      >
                        <Text className={`text-xs ${sel ? "text-white font-bold" : "text-slate-700"}`}>
                          {opt}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Sexual Orientation */}
              <View className="mt-4">
                <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-2">
                  SEXUAL ORIENTATION <Text className="text-rose-500">*</Text>
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {ORIENTATION_OPTIONS.map((o) => {
                    const allowed = isOrientationAllowedForGender(formData.gender, o.value);
                    const sel = formData.orientation === o.value;
                    return (
                      <TouchableOpacity
                        key={o.value}
                        disabled={!allowed}
                        onPress={() => {
                          if (!allowed) return;
                          handleChange("orientation", o.value);
                          const allowedGenders = GENDER_OPTIONS.filter((g) =>
                            isPreferredGenderAllowed(formData.gender, o.value, g.value)
                          ).map((g) => g.value);
                          handleChange("preferredGenders", allowedGenders);
                        }}
                        className={`px-3 py-2 rounded-xl border ${!allowed ? "bg-slate-100 border-slate-200 opacity-40" : sel ? "bg-rose-600 border-rose-600" : "bg-slate-50 border-slate-200"}`}
                      >
                        <Text className={`text-xs ${!allowed ? "text-slate-400 font-medium" : sel ? "text-white font-bold" : "text-slate-700"}`}>
                          {o.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Pronouns */}
              <View className="mt-4">
                <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">PRONOUNS</Text>
                <TextInput
                  value={formData.pronouns}
                  onChangeText={(val) => handleChange("pronouns", val)}
                  className="bg-slate-50 text-slate-900 p-3 rounded-xl border border-slate-200 text-sm"
                  placeholder="e.g. he/him, she/her, they/them"
                  placeholderTextColor="#94a3b8"
                />
              </View>

              {/* Outness Status */}
              <View className="mt-4">
                <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-2">
                  HOW OPEN ARE YOU ABOUT YOUR IDENTITY? <Text className="text-rose-500">*</Text>
                </Text>
                <View className="space-y-2">
                  {OUTNESS_OPTIONS.map((out) => {
                    const sel = formData.outnessStatus === out.id;
                    return (
                      <TouchableOpacity
                        key={out.id}
                        onPress={() => handleChange("outnessStatus", out.id)}
                        className={`p-3 rounded-xl border flex-row items-center justify-between ${sel ? "bg-rose-50 border-rose-500" : "bg-slate-50 border-slate-200"
                          }`}
                      >
                        <Text className={`text-xs ${sel ? "text-rose-700 font-bold" : "text-slate-700"}`}>
                          {out.label}
                        </Text>
                        {sel && <Check size={16} color="#e11d48" />}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>
          )}

          {/* ── STEP 4: MARITAL STATUS ── */}
          {step === 4 && (
            <View className="space-y-7">
              <View className="mb-2">
                <Text className="text-rose-600 text-xl font-bold">Marital Status</Text>
              </View>

              <View className="space-y-2 mt-2">
                {MARITAL_STATUS_OPTIONS.map((ms) => {
                  const sel = formData.maritalStatus === ms.id;
                  return (
                    <TouchableOpacity
                      key={ms.id}
                      onPress={() => handleChange("maritalStatus", ms.id)}
                      className={`p-3.5 rounded-xl border flex-row items-center justify-between ${sel ? "bg-rose-50 border-rose-500" : "bg-slate-50 border-slate-200"
                        }`}
                    >
                      <View className="flex-1 pr-2">
                        <Text className={`text-sm font-normal ${sel ? "text-rose-700" : "text-slate-900"}`}>
                          {ms.id}
                        </Text>
                      </View>
                      {sel && <Check size={18} color="#e11d48" />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* ── STEP 5: EDUCATION ── */}
          {step === 5 && (
            <View className="space-y-7">
              <View className="mb-2">
                <Text className="text-rose-600 text-xl font-bold">Education Details</Text>
              </View>

              <TouchableOpacity
                onPress={handleAddEducation}
                className="py-2.5 border border-dashed border-rose-300 rounded-xl items-center flex-row justify-center bg-rose-50/50 mb-3"
              >
                <Plus size={16} color="#e11d48" />
                <Text className="text-rose-600 text-xs font-bold ml-1.5">Add Qualification</Text>
              </TouchableOpacity>

              {formData.educations?.map((edu, idx) => {
                const isEditing = editingEduIndex === idx;
                if (!isEditing) {
                  return (
                    <View
                      key={idx}
                      className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 mb-3 flex-row items-center justify-between gap-3"
                    >
                      <View className="flex-1">
                        <Text className="text-slate-800 text-xs font-bold" numberOfLines={1}>
                          {edu.degree || "Qualification"}
                          {edu.degreeName ? ` • ${edu.degreeName}` : ""}
                        </Text>
                        <Text className="text-slate-500 text-xs mt-0.5" numberOfLines={1}>
                          {edu.institution || "Institution not specified"}
                          {edu.major ? ` — ${edu.major}` : ""}
                        </Text>
                      </View>
                      <View className="flex-row items-center gap-2">
                        <TouchableOpacity
                          onPress={() => setEditingEduIndex(idx)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200"
                        >
                          <Text className="text-rose-600 text-xs font-semibold">Edit</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => {
                            handleRemoveEducation(idx);
                            if (editingEduIndex === idx) setEditingEduIndex(null);
                          }}
                          className="p-1.5"
                        >
                          <Trash2 size={16} color="#ef4444" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                }

                return (
                <View key={idx} className="bg-slate-50 p-4 rounded-xl border border-slate-200 mb-3">
                  <View className="flex-row items-center justify-end mb-2">
                    <TouchableOpacity
                      onPress={() => {
                        handleRemoveEducation(idx);
                        if (editingEduIndex === idx) setEditingEduIndex(null);
                      }}
                    >
                      <Trash2 size={16} color="#ef4444" />
                    </TouchableOpacity>
                  </View>

                  {/* Qualification Level Chips */}
                  <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                    QUALIFICATION <Text className="text-rose-500">*</Text>
                  </Text>
                  <View className="flex-row flex-wrap gap-1.5 mb-3">
                    {QUALIFICATION_OPTIONS.map((q) => {
                      const sel = edu.degree === q;
                      return (
                        <TouchableOpacity
                          key={q}
                          onPress={() => handleUpdateEducation(idx, "degree", q)}
                          className={`px-2.5 py-1.5 rounded-lg border ${sel ? "bg-rose-600 border-rose-600" : "bg-white border-slate-200"
                            }`}
                        >
                          <Text className={`text-xs ${sel ? "text-white font-bold" : "text-slate-700"}`}>
                            {q}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {edu.degree !== "High School" && (
                    <>
                      <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                        DEGREE <Text className="text-rose-500">*</Text>
                      </Text>
                      <TouchableOpacity
                        onPress={() => {
                          setSearchFilter("");
                          setDegreePickerIndex(idx);
                        }}
                        className="bg-white p-2.5 rounded-lg border border-slate-200 flex-row items-center justify-between mb-2.5"
                      >
                        <Text
                          className={`text-xs ${edu.degreeName ? "text-slate-900 font-medium" : "text-slate-400"
                            }`}
                        >
                          {edu.degreeName || "Select Degree"}
                        </Text>
                        <ChevronDown size={16} color="#64748b" />
                      </TouchableOpacity>

                      <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                        FIELD OF STUDY
                      </Text>
                      <TextInput
                        value={edu.major || ""}
                        onChangeText={(val) => handleUpdateEducation(idx, "major", val)}
                        className="bg-white text-slate-900 p-2.5 rounded-lg border border-slate-200 text-xs mb-2.5"
                      />
                    </>
                  )}

                  <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                    {edu.degree === "High School"
                      ? "SCHOOL"
                      : edu.degree === "Diploma" || edu.degree === "Other"
                        ? "INSTITUTION"
                        : "UNIVERSITY"}{" "}
                    <Text className="text-rose-500">*</Text>
                  </Text>
                  <TextInput
                    value={edu.institution}
                    onChangeText={(val) => handleUpdateEducation(idx, "institution", val)}
                    className="bg-white text-slate-900 p-2.5 rounded-lg border border-slate-200 text-xs"
                  />

                  <View className="flex-row justify-end mt-3">
                    <TouchableOpacity
                      onPress={() => {
                        if (!edu.institution?.trim()) {
                          Alert.alert("Required", "Please enter your School / College / University.");
                          return;
                        }
                        if (edu.degree !== "High School" && !edu.degreeName) {
                          Alert.alert("Required", "Please select a Degree / Program.");
                          return;
                        }
                        setFormData((prev) => ({
                          ...prev,
                          educations: sortEducationsByQualification(prev.educations || []),
                        }));
                        setEditingEduIndex(null);
                      }}
                      className="px-4 py-2 rounded-xl bg-rose-600"
                    >
                      <Text className="text-white text-xs font-bold">Save</Text>
                    </TouchableOpacity>
                  </View>
                </View>
                );
              })}
            </View>
          )}

          {/* ── STEP 6: CAREER ── */}
          {step === 6 && (
            <View className="space-y-7">
              <View className="mb-2">
                <Text className="text-rose-600 text-xl font-bold">Career</Text>
              </View>

              <View className="mt-2">
                <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                  SECTOR OF WORK
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setSearchFilter("");
                    setActiveModal("sector");
                  }}
                  className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex-row items-center justify-between"
                >
                  <Text className="text-slate-900 text-xs font-medium truncate flex-1 pr-1">
                    {formData.sector || "Select"}
                  </Text>
                  <ChevronDown size={14} color="#64748b" />
                </TouchableOpacity>
              </View>

              <View className="mt-4">
                <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                  JOB TITLE
                </Text>
                <TextInput
                  value={formData.profession}
                  onChangeText={(val) => handleChange("profession", val)}
                  className="bg-slate-50 text-slate-900 p-3 rounded-xl border border-slate-200 text-sm"
                />
              </View>

              <View className="mt-4">
                <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                  SALARY RANGE
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setSearchFilter("");
                    setActiveModal("salaryRange");
                  }}
                  className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex-row items-center justify-between"
                >
                  <Text className="text-slate-900 text-xs font-medium truncate flex-1 pr-1">
                    {formData.salaryRange || "Select"}
                  </Text>
                  <ChevronDown size={14} color="#64748b" />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* ── STEP 7: PICTURE PRIVACY SETTINGS ── */}
          {step === 7 && (
            <View className="space-y-4">
              <View className="mb-1">
                <Text className="text-rose-600 text-xl font-bold">Picture Privacy Settings</Text>
              </View>

              {/* Centered Visual Preview Card */}
              <View className="items-center justify-center py-2">
                <View className="w-32 h-44 rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 relative justify-center items-center shadow-md">
                  <Image
                    source={{
                      uri: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80",
                    }}
                    className="w-full h-full"
                    contentFit="cover"
                    blurRadius={formData.photoVisibility === "ALL_MEMBERS" ? 0 : 50}
                  />

                  {formData.photoVisibility !== "ALL_MEMBERS" && (
                    <View className="absolute inset-0 bg-slate-950/45 items-center justify-center p-2 z-10">
                      <View className="px-3 py-1 rounded-full bg-white">
                        <Text className="text-slate-900 text-[10px] font-bold">Request Photo</Text>
                      </View>
                    </View>
                  )}
                </View>
              </View>

              <View className="space-y-2.5 mt-1">
                {PHOTO_VISIBILITY_OPTIONS.map((opt) => {
                  const sel = formData.photoVisibility === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      onPress={() => handleChange("photoVisibility", opt.id)}
                      className={`p-3.5 rounded-xl border flex-row items-center justify-between ${sel ? "bg-rose-50 border-rose-500" : "bg-slate-50 border-slate-200"
                        }`}
                    >
                      <View className="flex-1 pr-3">
                        <Text className={`text-sm font-bold ${sel ? "text-rose-700" : "text-slate-900"}`}>
                          {opt.title}
                        </Text>
                        <Text className="text-slate-500 text-xs mt-0.5">{opt.desc}</Text>
                      </View>
                      {sel && <Check size={18} color="#e11d48" />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* ── STEP 8: YOUR PICTURES ── */}
          {step === 8 && (
            <View className="space-y-7">
              <View className="mb-2">
                <Text className="text-rose-600 text-xl font-bold">Your Pictures</Text>
              </View>

              {/* Photo Grid */}
              <View className="flex-row flex-wrap gap-2.5 mt-2">
                {formData.photos.map((p, idx) => (
                  <View key={idx} className="w-24 h-32 rounded-xl overflow-hidden relative border border-slate-200 shadow-xs">
                    <Image source={{ uri: p }} className="w-full h-full" contentFit="cover" />
                    <TouchableOpacity
                      onPress={() => handleRemovePhoto(idx)}
                      className="absolute top-1.5 right-1.5 bg-black/60 p-1 rounded-full"
                    >
                      <X size={12} color="#ffffff" />
                    </TouchableOpacity>
                    {idx === 0 && (
                      <View className="absolute bottom-1 left-1 bg-rose-600 px-1.5 py-0.5 rounded">
                        <Text className="text-white text-[9px] font-bold">Primary</Text>
                      </View>
                    )}
                  </View>
                ))}

                {formData.photos.length < 6 && (
                  <TouchableOpacity
                    onPress={handlePickImage}
                    className="w-24 h-32 rounded-xl border-2 border-dashed border-rose-300 bg-rose-50/50 items-center justify-center p-2"
                  >
                    <UploadCloud size={24} color="#e11d48" />
                    <Text className="text-rose-700 text-[10px] font-bold mt-1.5 text-center">
                      + Upload Photo
                    </Text>
                    <Text className="text-slate-400 text-[8px] mt-0.5">Device Gallery</Text>
                  </TouchableOpacity>
                )}
              </View>
              <View className="mt-1 space-y-0.5">
                <Text className="text-[11px] font-semibold text-slate-500">Note:</Text>
                <Text className="text-[11px] text-slate-400">• You can upload up to 6 photos.</Text>
                <Text className="text-[11px] text-slate-400">• Supported formats: JPG, PNG, WebP.</Text>
                <Text className="text-[11px] text-slate-400">• Max size per photo: 10 MB</Text>
                <Text className="text-[11px] text-slate-400">• The first photo will be your primary profile picture.</Text>
              </View>
            </View>
          )}

          {/* ── STEP 9: BIO ── */}
          {step === 9 && (
            <View className="space-y-7">
              <View className="mb-2">
                <Text className="text-rose-600 text-xl font-bold">Bio</Text>
              </View>

              <View className="mt-2">
                <TextInput
                  value={formData.bio}
                  onChangeText={(val) => handleChange("bio", val)}
                  multiline
                  numberOfLines={5}
                  className="bg-slate-50 text-slate-900 p-3.5 rounded-xl border border-slate-200 text-sm h-32 leading-5"
                  placeholder="Share your values, personality, passions, and what kind of life partner you hope to build a future with..."
                  placeholderTextColor="#94a3b8"
                />
              </View>
            </View>
          )}

          {/* ── STEP 10: LIFESTYLE & HABITS ── */}
          {step === 10 && (
            <View className="space-y-7">
              <View className="mb-2">
                <Text className="text-rose-600 text-xl font-bold">Lifestyle</Text>
              </View>

              {/* Diet */}
              <View className="mt-2">
                <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-1.5">
                  DIETARY PREFERENCE
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setSearchFilter("");
                    setActiveModal("diet");
                  }}
                  className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex-row items-center justify-between"
                >
                  <Text className="text-slate-900 text-xs font-medium truncate flex-1 pr-1">
                    {formData.diet || "Select"}
                  </Text>
                  <ChevronDown size={14} color="#64748b" />
                </TouchableOpacity>
              </View>

              {/* Drinking Habits */}
              <View className="mt-4">
                <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-2">
                  DRINKING
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {DRINKING_OPTIONS.map((dr) => {
                    const sel = formData.drinking === dr.id;
                    return (
                      <TouchableOpacity
                        key={dr.id}
                        onPress={() => handleChange("drinking", dr.id)}
                        className={`px-3.5 py-2 rounded-xl border ${sel ? "bg-rose-600 border-rose-600" : "bg-slate-50 border-slate-200"
                          }`}
                      >
                        <Text
                          className={`text-xs ${sel ? "text-white font-bold" : "text-slate-700 font-medium"
                            }`}
                        >
                          {dr.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Smoking Habits */}
              <View className="mt-4">
                <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-2">
                  SMOKING
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {SMOKING_OPTIONS.map((sm) => {
                    const sel = formData.smoking === sm.id;
                    return (
                      <TouchableOpacity
                        key={sm.id}
                        onPress={() => handleChange("smoking", sm.id)}
                        className={`px-3.5 py-2 rounded-xl border ${sel ? "bg-rose-600 border-rose-600" : "bg-slate-50 border-slate-200"
                          }`}
                      >
                        <Text
                          className={`text-xs ${sel ? "text-white font-bold" : "text-slate-700 font-medium"
                            }`}
                        >
                          {sm.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Pet Preferences */}
              <View className="mt-4">
                <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-2">
                  PETS
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {PET_OPTIONS.map((petOpt) => {
                    const sel = formData.pets === petOpt;
                    return (
                      <TouchableOpacity
                        key={petOpt}
                        onPress={() => handleChange("pets", sel ? "" : petOpt)}
                        className={`px-3.5 py-2 rounded-xl border ${sel ? "bg-rose-600 border-rose-600" : "bg-slate-50 border-slate-200"
                          }`}
                      >
                        <Text
                          className={`text-xs ${sel ? "text-white font-bold" : "text-slate-700 font-medium"
                            }`}
                        >
                          {petOpt}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Children */}
              <View className="mt-4">
                <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider mb-2">
                  CHILDREN
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {CHILDREN_OPTIONS.map((childOpt) => {
                    const sel = formData.children === childOpt;
                    return (
                      <TouchableOpacity
                        key={childOpt}
                        onPress={() => handleChange("children", sel ? "" : childOpt)}
                        className={`px-3.5 py-2 rounded-xl border ${sel ? "bg-rose-600 border-rose-600" : "bg-slate-50 border-slate-200"
                          }`}
                      >
                        <Text
                          className={`text-xs ${sel ? "text-white font-bold" : "text-slate-700 font-medium"
                            }`}
                        >
                          {childOpt}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Hobbies */}
              <View className="mt-4">
                <View className="flex-row items-center justify-between mb-3">
                  <Text className="text-slate-700 text-xs font-bold uppercase tracking-wider">
                    HOBBIES
                  </Text>
                  <Text className="text-rose-600 text-[10px] font-bold">
                    {formData.hobbies.length} selected
                  </Text>
                </View>
                <View className="flex-row flex-wrap gap-2">
                  {Array.from(new Set([...HOBBY_OPTIONS, ...formData.hobbies])).map((hobby) => {
                    const sel = formData.hobbies.includes(hobby);
                    return (
                      <TouchableOpacity
                        key={hobby}
                        onPress={() => toggleArrayItem("hobbies", hobby)}
                        className={`px-3 py-1.5 rounded-full border ${sel ? "bg-rose-600 border-rose-600 shadow-xs" : "bg-white border-slate-200"
                          }`}
                      >
                        <Text
                          className={`text-xs ${sel ? "text-white font-bold" : "text-slate-700 font-medium"
                            }`}
                        >
                          {hobby}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <View className="mt-3 flex-row items-center gap-2">
                  <TextInput
                    value={customHobbyInput}
                    maxLength={30}
                    onChangeText={setCustomHobbyInput}
                    placeholder="Add a custom hobby..."
                    className="flex-1 bg-slate-50 text-slate-900 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <TouchableOpacity
                    onPress={() => {
                      const trimmed = customHobbyInput.trim();
                      if (trimmed.length >= 2 && !formData.hobbies.some((h) => h.toLowerCase() === trimmed.toLowerCase())) {
                        handleChange("hobbies", [...formData.hobbies, trimmed]);
                        setCustomHobbyInput("");
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-900"
                  >
                    <Text className="text-white text-xs font-bold">+ Add</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* ── STICKY BOTTOM NAVIGATION BUTTONS ── */}
      <View className="absolute bottom-0 left-0 right-0 bg-white/95 border-t border-slate-200 px-4 py-3 flex-row items-center justify-between gap-3 shadow-lg">
        {step > 1 ? (
          <TouchableOpacity
            onPress={handleBack}
            className="bg-white border border-slate-200 px-5 py-3.5 rounded-xl flex-row items-center shadow-xs"
          >
            <ArrowLeft size={16} color="#475569" />
            <Text className="text-slate-700 text-xs font-bold ml-2">Back</Text>
          </TouchableOpacity>
        ) : (
          <View />
        )}

        <TouchableOpacity
          onPress={handleNext}
          disabled={createProfileMutation.isPending}
          className="bg-rose-600 px-6 py-3.5 rounded-xl flex-row items-center justify-center flex-1 ml-auto max-w-[240px] shadow-xs active:bg-rose-700"
        >
          {createProfileMutation.isPending ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <>
              <Text className="text-white text-xs font-bold mr-2">
                {step === totalSteps ? "Complete Profile" : "Next Step"}
              </Text>
              {step === totalSteps ? (
                <UserCheck size={16} color="#ffffff" />
              ) : (
                <ArrowRight size={16} color="#ffffff" />
              )}
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Cascading Location Picker Modal (Nationality, State, City) */}
      <Modal visible={activeModal !== null} transparent animationType="slide">
        <View className="flex-1 bg-black/60 justify-end">
          <View className="bg-white border-t border-slate-200 rounded-t-3xl p-5 max-h-[80%]">
            <View className="flex-row items-center justify-between pb-3 border-b border-slate-100">
              <Text className="text-slate-900 font-bold text-base capitalize">
                Select {activeModal}
              </Text>
              <TouchableOpacity onPress={() => setActiveModal(null)}>
                <X size={20} color="#64748b" />
              </TouchableOpacity>
            </View>

            {/* Search Filter */}
            <View className="flex-row items-center bg-slate-50 rounded-xl px-3 py-2 my-3 border border-slate-200">
              <Search size={16} color="#94a3b8" />
              <TextInput
                value={searchFilter}
                onChangeText={setSearchFilter}
                placeholder={`Search ${activeModal}...`}
                placeholderTextColor="#94a3b8"
                className="flex-1 text-slate-800 text-xs ml-2 py-0"
              />
            </View>

            <ScrollView className="space-y-1">
              {(activeModal === "country" || activeModal === "nationality" || activeModal === "originCountry") &&
                ALL_COUNTRIES
                  .filter((c) =>
                    c.name.toLowerCase().includes(searchFilter.toLowerCase())
                  )
                  .map((c) => (
                    <TouchableOpacity
                      key={c.code}
                      onPress={() => {
                        if (activeModal === "country") {
                          handleChange("country", c.name);
                          handleChange("state", "");
                          handleChange("city", "");
                          if (sameAsResidenceCountry) {
                            handleChange("nationality", c.name);
                            handleChange("originCountry", c.name);
                          }
                        } else if (activeModal === "nationality") {
                          handleChange("nationality", c.name);
                        } else if (activeModal === "originCountry") {
                          handleChange("originCountry", c.name);
                        }
                        setActiveModal(null);
                      }}
                      className={`p-3 rounded-xl flex-row items-center justify-between ${(activeModal === "country" && formData.country === c.name) ||
                        (activeModal === "nationality" && formData.nationality === c.name) ||
                        (activeModal === "originCountry" && formData.originCountry === c.name)
                        ? "bg-rose-50 border border-rose-200"
                        : "active:bg-slate-50"
                        }`}
                    >
                      <Text className="text-slate-800 text-xs font-medium">{c.name}</Text>
                      {((activeModal === "country" && formData.country === c.name) ||
                        (activeModal === "nationality" && formData.nationality === c.name) ||
                        (activeModal === "originCountry" && formData.originCountry === c.name)) && (
                          <Check size={16} color="#e11d48" />
                        )}
                    </TouchableOpacity>
                  ))}

              {activeModal === "state" &&
                availableStates
                  .filter((st) => st.toLowerCase().includes(searchFilter.toLowerCase()))
                  .map((st) => (
                    <TouchableOpacity
                      key={st}
                      onPress={() => {
                        handleChange("state", st);
                        handleChange("city", "");
                        setActiveModal(null);
                      }}
                      className={`p-3 rounded-xl flex-row items-center justify-between ${formData.state === st
                        ? "bg-rose-50 border border-rose-200"
                        : "active:bg-slate-50"
                        }`}
                    >
                      <Text className="text-slate-800 text-xs font-medium">{st}</Text>
                      {formData.state === st && <Check size={16} color="#e11d48" />}
                    </TouchableOpacity>
                  ))}

              {activeModal === "city" &&
                availableCities
                  .filter((ct) => ct.toLowerCase().includes(searchFilter.toLowerCase()))
                  .map((ct) => (
                    <TouchableOpacity
                      key={ct}
                      onPress={() => {
                        handleChange("city", ct);
                        setActiveModal(null);
                      }}
                      className={`p-3 rounded-xl flex-row items-center justify-between ${formData.city === ct
                        ? "bg-rose-50 border border-rose-200"
                        : "active:bg-slate-50"
                        }`}
                    >
                      <Text className="text-slate-800 text-xs font-medium">{ct}</Text>
                      {formData.city === ct && <Check size={16} color="#e11d48" />}
                    </TouchableOpacity>
                  ))}

              {activeModal === "originCity" &&
                availableOriginCities
                  .filter((ct) => ct.toLowerCase().includes(searchFilter.toLowerCase()))
                  .map((ct) => (
                    <TouchableOpacity
                      key={ct}
                      onPress={() => {
                        handleChange("originCity", ct);
                        setActiveModal(null);
                      }}
                      className={`p-3 rounded-xl flex-row items-center justify-between ${formData.originCity === ct
                        ? "bg-rose-50 border border-rose-200"
                        : "active:bg-slate-50"
                        }`}
                    >
                      <Text className="text-slate-800 text-xs font-medium">{ct}</Text>
                      {formData.originCity === ct && <Check size={16} color="#e11d48" />}
                    </TouchableOpacity>
                  ))}

              {activeModal === "diet" &&
                DIET_OPTIONS
                  .filter((d) => d.toLowerCase().includes(searchFilter.toLowerCase()))
                  .map((d) => (
                    <TouchableOpacity
                      key={d}
                      onPress={() => {
                        handleChange("diet", d);
                        setActiveModal(null);
                      }}
                      className={`py-3 px-2 border-b border-slate-100 flex-row items-center justify-between ${formData.diet === d ? "bg-rose-50" : ""}`}
                    >
                      <Text className={`text-sm ${formData.diet === d ? "text-rose-600 font-bold" : "text-slate-800"}`}>
                        {d}
                      </Text>
                      {formData.diet === d && <Text className="text-rose-600 text-sm font-bold">✓</Text>}
                    </TouchableOpacity>
                  ))}

              {activeModal === "sector" &&
                SECTOR_OPTIONS
                  .filter((s) => s.toLowerCase().includes(searchFilter.toLowerCase()))
                  .map((s) => (
                    <TouchableOpacity
                      key={s}
                      onPress={() => {
                        handleChange("sector", s);
                        setActiveModal(null);
                      }}
                      className={`py-3 px-2 border-b border-slate-100 flex-row items-center justify-between ${formData.sector === s ? "bg-rose-50" : ""}`}
                    >
                      <Text className={`text-sm ${formData.sector === s ? "text-rose-600 font-bold" : "text-slate-800"}`}>
                        {s}
                      </Text>
                      {formData.sector === s && <Text className="text-rose-600 text-sm font-bold">✓</Text>}
                    </TouchableOpacity>
                  ))}

              {activeModal === "salaryRange" &&
                SALARY_RANGE_OPTIONS
                  .filter((s) => s.toLowerCase().includes(searchFilter.toLowerCase()))
                  .map((s) => (
                    <TouchableOpacity
                      key={s}
                      onPress={() => {
                        handleChange("salaryRange", s);
                        setActiveModal(null);
                      }}
                      className={`py-3 px-2 border-b border-slate-100 flex-row items-center justify-between ${formData.salaryRange === s ? "bg-rose-50" : ""}`}
                    >
                      <Text className={`text-sm ${formData.salaryRange === s ? "text-rose-600 font-bold" : "text-slate-800"}`}>
                        {s}
                      </Text>
                      {formData.salaryRange === s && <Text className="text-rose-600 text-sm font-bold">✓</Text>}
                    </TouchableOpacity>
                  ))}

              {activeModal === "ethnicity" &&
                ETHNICITY_OPTIONS
                  .filter((e) => e.toLowerCase().includes(searchFilter.toLowerCase()))
                  .map((e) => (
                    <TouchableOpacity
                      key={e}
                      onPress={() => {
                        handleChange("ethnicity", e);
                        setActiveModal(null);
                      }}
                      className={`py-3 px-2 border-b border-slate-100 flex-row items-center justify-between ${formData.ethnicity === e ? "bg-rose-50" : ""}`}
                    >
                      <Text className={`text-sm ${formData.ethnicity === e ? "text-rose-600 font-bold" : "text-slate-800"}`}>
                        {e}
                      </Text>
                      {formData.ethnicity === e && <Text className="text-rose-600 text-sm font-bold">✓</Text>}
                    </TouchableOpacity>
                  ))}

              {activeModal === "religion" &&
                RELIGION_OPTIONS
                  .filter((r) => r.toLowerCase().includes(searchFilter.toLowerCase()))
                  .map((r) => (
                    <TouchableOpacity
                      key={r}
                      onPress={() => {
                        handleChange("religion", r);
                        setActiveModal(null);
                      }}
                      className={`p-3 rounded-xl flex-row items-center justify-between ${formData.religion === r
                        ? "bg-rose-50 border border-rose-200"
                        : "active:bg-slate-50"
                        }`}
                    >
                      <Text className="text-slate-800 text-xs font-medium">{r}</Text>
                      {formData.religion === r && <Check size={16} color="#e11d48" />}
                    </TouchableOpacity>
                  ))}

              {activeModal === "language" &&
                LANGUAGE_OPTIONS
                  .filter((l) => l.toLowerCase().includes(searchFilter.toLowerCase()))
                  .map((l) => {
                    const sel = formData.languagesSpoken.includes(l);
                    return (
                      <TouchableOpacity
                        key={l}
                        onPress={() => toggleArrayItem("languagesSpoken", l)}
                        className={`p-3 rounded-xl flex-row items-center justify-between ${sel ? "bg-rose-50 border border-rose-200" : "active:bg-slate-50"
                          }`}
                      >
                        <Text
                          className={`text-xs ${sel ? "text-rose-700 font-bold" : "text-slate-800 font-medium"
                            }`}
                        >
                          {l}
                        </Text>
                        {sel && <Check size={16} color="#e11d48" />}
                      </TouchableOpacity>
                    );
                  })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Degree Selection Modal */}
      <Modal visible={degreePickerIndex !== null} transparent animationType="slide">
        <View className="flex-1 bg-black/60 justify-end">
          <View className="bg-white border-t border-slate-200 rounded-t-3xl p-5 max-h-[80%]">
            <View className="flex-row items-center justify-between pb-3 border-b border-slate-100">
              <Text className="text-slate-900 font-bold text-base">
                Select Degree
              </Text>
              <TouchableOpacity onPress={() => setDegreePickerIndex(null)}>
                <X size={20} color="#64748b" />
              </TouchableOpacity>
            </View>

            {/* Search Filter */}
            <View className="flex-row items-center bg-slate-50 rounded-xl px-3 py-2 my-3 border border-slate-200">
              <Search size={16} color="#94a3b8" />
              <TextInput
                value={searchFilter}
                onChangeText={setSearchFilter}
                placeholder="Search degree..."
                placeholderTextColor="#94a3b8"
                className="flex-1 text-slate-800 text-xs ml-2 py-0"
              />
            </View>

            <ScrollView className="space-y-1">
              {degreePickerIndex !== null &&
                getDegreesForQualification(formData.educations[degreePickerIndex]?.degree)
                  .filter((d) => d.toLowerCase().includes(searchFilter.toLowerCase()))
                  .map((d) => {
                    const sel = formData.educations[degreePickerIndex]?.degreeName === d;
                    return (
                      <TouchableOpacity
                        key={d}
                        onPress={() => {
                          handleUpdateEducation(degreePickerIndex, "degreeName", d);
                          setDegreePickerIndex(null);
                        }}
                        className={`p-3 rounded-xl flex-row items-center justify-between ${sel ? "bg-rose-50 border border-rose-200" : "active:bg-slate-50"
                          }`}
                      >
                        <Text
                          className={`text-xs ${sel ? "text-rose-700 font-bold" : "text-slate-800 font-medium"
                            }`}
                        >
                          {d}
                        </Text>
                        {sel && <Check size={16} color="#e11d48" />}
                      </TouchableOpacity>
                    );
                  })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};
