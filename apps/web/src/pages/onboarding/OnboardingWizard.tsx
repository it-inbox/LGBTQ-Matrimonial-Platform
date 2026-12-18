import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ImageCropModal } from "../../components/common/ImageCropModal";
import { api } from "../../lib/api";
import { useAuthStore } from "../../stores/auth.store";
import {
  Shield,
  Check,
  ArrowRight,
  ArrowLeft,
  UserCheck,
  Heart,
  Phone,
  Mail,
  User,
  Sparkles,
  Camera,
  BookOpen,
  Briefcase,
  Coffee,
  CheckCircle2,
  UploadCloud,
  X,
  Plus,
  Trash2,
  GraduationCap,
  Lock,
  Eye,
  Users,
} from "lucide-react";
import {
  ALL_COUNTRIES,
  GENDER_OPTIONS,
  TRANSGENDER_IDENTITY_OPTIONS,
  ORIENTATION_OPTIONS,
  OUTNESS_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  QUALIFICATION_OPTIONS,
  sortEducationsByQualification,
  DEGREE_OPTIONS,
  DEGREE_OPTIONS_BY_QUALIFICATION,
  getDegreesForQualification,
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
} from "@everpride/shared";
import { SearchableSelect } from "../../components/common/SearchableSelect";
import { MultiSearchableSelect } from "../../components/common/MultiSearchableSelect";
import { AgeRangeSlider } from "../../components/common/AgeRangeSlider";
import { SelectableChip, ChoiceCard, AlertBanner } from "../../components/ui";
import { getStatesForCountry, getCitiesForState, getCitiesForCountry } from "../../data/locations";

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
  ethnicity?: string;
  originCountry?: string;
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
  photoVisibility: string;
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

export const OnboardingWizard: React.FC = () => {
  const navigate = useNavigate();
  const { fetchProfile, setProfile, user, isAuthenticated } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sameAsResidenceCountry, setSameAsResidenceCountry] = useState(true);
  const [customHobbyInput, setCustomHobbyInput] = useState("");
  const [editingEduIndex, setEditingEduIndex] = useState<number | null>(null);
  const [cropQueue, setCropQueue] = useState<string[]>([]);

  // Default Form State
  const initialFormData: OnboardingFormData = {
    // Step 1: About You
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

    // Step 2: Identity
    gender: "",
    transgenderIdentity: "",
    orientation: "",
    pronouns: "",
    outnessStatus: "",

    // Step 3: Marital Status
    maritalStatus: "Never Married",

    // Step 4: Education & Work
    education: "Bachelor's Degree",
    degree: "",
    educations: [],
    sector: "Private / IT",
    profession: "",
    salaryRange: "",

    // Step 5: Upload Photos
    photos: [],
    photoVisibility: "MUTUAL_MATCHES_ONLY",

    // Step 6: Bio
    bio: "",

    // Step 7: More About You (Lifestyle)
    diet: "",
    drinking: "Non-drinker",
    smoking: "Non-smoker",
    pets: "",
    children: "",
    hobbies: [],

    // Privacy (retained from system)
    ghostModeEnabled: false,

    // Partner Preferences (Looking for)
    preferredGenders: [],
    preferredOrientations: [],
    minAge: 22,
    maxAge: 32,
  };

  const storageKey = user?.id ? `everpride_onboarding_draft_${user.id}` : "everpride_onboarding_draft";

  // Form State initialized from localStorage draft if present
  const [formData, setFormData] = useState<OnboardingFormData>(() => {
    try {
      const saved = localStorage.getItem(user?.id ? `everpride_onboarding_draft_${user.id}` : "everpride_onboarding_draft");
      if (saved) {
        const parsed = JSON.parse(saved);
        // Clean legacy cached strings with parenthetical examples
        if (parsed.educations && Array.isArray(parsed.educations)) {
          parsed.educations = parsed.educations.map((edu: any) => ({
            ...edu,
            degree: (edu.degree || "")
              .replace(/\s*\(MBA.*?\)/i, "")
              .replace(/\s*\(BTech.*?\)/i, "")
              .replace(/\s*\/\s*Associate Degree/i, "")
              .trim() || "Bachelor's Degree",
          }));
        }
        return { ...initialFormData, ...parsed };
      }
    } catch { }
    return initialFormData;
  });

  // Step initialized from localStorage if present.
  // If user came via "Let's Begin" (has saved hero preferences), skip Step 1 (Looking For) and start directly at Step 2!
  const [step, setStep] = useState<number>(() => {
    try {
      const key = user?.id ? `everpride_onboarding_step_${user.id}` : "everpride_onboarding_step";
      const savedStep = localStorage.getItem(key);
      if (savedStep) {
        const parsed = parseInt(savedStep, 10);
        if (parsed >= 1 && parsed <= 10) return parsed;
      }
    } catch { }
    return 1;
  });

  // Auto-save form data changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(formData));
    } catch { }
  }, [formData, storageKey]);

  // Auto-save step changes to localStorage
  useEffect(() => {
    try {
      const stepKey = user?.id ? `everpride_onboarding_step_${user.id}` : "everpride_onboarding_step";
      localStorage.setItem(stepKey, step.toString());
    } catch { }
  }, [step, user?.id]);

  // Pull initial preferences from landing page hero if available and no draft saved
  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem(storageKey);
      if (!savedDraft) {
        const heroPref = localStorage.getItem("everpride_hero_preferences");
        if (heroPref) {
          const parsed = JSON.parse(heroPref);
          setFormData((prev) => ({
            ...prev,
            preferredGenders: [parsed.gender || "MAN"],
            preferredOrientations: [parsed.orientation || "GAY"],
            minAge: parsed.minAge || 22,
            maxAge: parsed.maxAge || 32,
          }));
        }
      }
    } catch { }
  }, [storageKey]);

  // Track whether the user selected preferences on the landing page ("Let's Begin" flow)
  const hasLandingPreferences = Boolean(localStorage.getItem("everpride_hero_preferences"));
  const minStep = 1;
  const totalSteps = 10;
  const effectiveTotalSteps = hasLandingPreferences ? 9 : 10;
  const effectiveCurrentStep = hasLandingPreferences && step >= 3 ? step - 1 : step;
  const progressPercent = Math.round((effectiveCurrentStep / effectiveTotalSteps) * 100);

  const stepTitles = [
    "I am...",
    "I'm looking for...",
    "About Me",
    "Marital Status",
    "Education Details",
    "Career",
    "Picture Privacy Settings",
    "Your Pictures",
    "Bio",
    "Lifestyle",
  ];

  const handleChange = (field: string, value: any) => {
    setError(null);
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const toggleArrayItem = (field: "languagesSpoken" | "hobbies", value: string) => {
    setError(null);
    setFormData((prev) => {
      const current = prev[field] as string[];
      if (current.includes(value)) {
        return { ...prev, [field]: current.filter((x) => x !== value) };
      } else {
        return { ...prev, [field]: [...current, value] };
      }
    });
  };

  const handleAddEducation = () => {
    const nextIdx = (formData.educations || []).length;
    setFormData((prev) => ({
      ...prev,
      educations: [
        ...(prev.educations || []),
        { degree: "Bachelor's Degree", major: "", institution: "" },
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
        // Sync primary education/degree for cards & preview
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
        degree: updated[0]?.degreeName || updated[0]?.major || "",
      };
    });
  };

  // STEP VALIDATIONS
  const validateCurrentStep = (): boolean => {
    setError(null);

    // Step 2: Looking For (Partner Preferences)
    if (step === 2) {
      if (!formData.preferredGenders || formData.preferredGenders.length === 0) {
        setError("Please select at least one preferred gender.");
        return false;
      }
      if (formData.minAge > formData.maxAge) {
        setError("Minimum age cannot be greater than maximum age.");
        return false;
      }
    }

    // Step 3: About Me
    if (step === 3) {
      if (!formData.dateOfBirth) {
        setError("Date of birth is required.");
        return false;
      }
      const dob = new Date(formData.dateOfBirth);
      if (isNaN(dob.getTime())) {
        setError("Please select a valid date of birth.");
        return false;
      }
      const ageDiffMs = Date.now() - dob.getTime();
      const ageDate = new Date(ageDiffMs);
      const age = Math.abs(ageDate.getUTCFullYear() - 1970);
      if (age < 18) {
        setError("You must be at least 18 years old to create a profile.");
        return false;
      }
      if (!formData.country.trim()) {
        setError("Please select your Country of Residence.");
        return false;
      }
      if (!formData.state.trim() || !formData.city.trim()) {
        setError("Please select your State and City.");
        return false;
      }
    }

    // Step 1: I am...
    if (step === 1) {
      if (!formData.displayName.trim() || formData.displayName.trim().length < 2) {
        setError("Display Name is required (at least 2 characters).");
        return false;
      }
      if (!formData.gender) {
        setError("Please select your Gender.");
        return false;
      }
      if (!formData.transgenderIdentity) {
        setError("Please indicate whether you identify as Transgender.");
        return false;
      }
      if (!formData.orientation) {
        setError("Please select your Sexual Orientation.");
        return false;
      }
      if (!formData.outnessStatus) {
        setError("Please select your Outness Status.");
        return false;
      }
    }

    // Step 7: Photo Privacy Shield Setting (defaults to MUTUAL_MATCHES_ONLY)
    if (step === 7) {
      if (!formData.photoVisibility) {
        setError("Please select a Photo Privacy Shield setting.");
        return false;
      }
    }

    // Step 8: Upload Photos (optional to skip, but must be valid if uploaded)
    if (step === 8) {
      // Photo uploading can be optional or populated
    }

    return true;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      setError(null);
      if (step === 1 && hasLandingPreferences) {
        setStep(3);
      } else if (step < totalSteps) {
        setStep(step + 1);
      } else {
        handleSubmit();
      }
    }
  };

  const handleBack = () => {
    setError(null);
    if (step === 3 && hasLandingPreferences) {
      setStep(1);
    } else if (step > minStep) {
      setStep(step - 1);
    }
  };

  // Handle real device photo upload with client-side compression
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
    const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

    Array.from(files).forEach((file) => {
      if (formData.photos.length >= 6) return;
      if (!ALLOWED_TYPES.has(file.type)) {
        setError("Unsupported file format. Please upload JPG, PNG, or WebP images only.");
        return;
      }
      if (file.size > MAX_BYTES) {
        setError(`"${file.name}" exceeds the 10 MB maximum file size limit.`);
        return;
      }
      setError(null);

      const reader = new FileReader();
      reader.onload = (event) => {
        const rawDataUrl = event.target?.result as string;
        if (!rawDataUrl) return;
        setCropQueue((prev) => [...prev, rawDataUrl]);
      };
      reader.readAsDataURL(file);
    });
    // Reset file input value to allow uploading the same file again if desired
    e.target.value = "";
  };

  const handleRemovePhoto = (index: number) => {
    handleChange(
      "photos",
      formData.photos.filter((_, i) => i !== index)
    );
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      // Create the profile
      const payload = {
        displayName: formData.displayName.trim(),
        gender: formData.gender,
        transgenderIdentity: formData.transgenderIdentity || undefined,
        orientation: formData.orientation,
        pronouns: formData.pronouns.trim() || undefined,
        outnessStatus: formData.outnessStatus,
        dateOfBirth: formData.dateOfBirth,
        heightCm: formData.heightCm ? Number(formData.heightCm) : undefined,
        nationality: formData.nationality.trim() || "India",
        ethnicity: formData.ethnicity?.trim() || undefined,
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
        degree: (formData.educations?.[0]?.degreeName || formData.educations?.[0]?.major || formData.degree || "").trim() || undefined,
        educations: (formData.educations || [])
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
      setProfile(res.data);
      localStorage.removeItem("everpride_hero_preferences");
      localStorage.removeItem(storageKey);
      localStorage.removeItem(user?.id ? `everpride_onboarding_step_${user.id}` : "everpride_onboarding_step");
      localStorage.removeItem("everpride_onboarding_draft");
      localStorage.removeItem("everpride_onboarding_step");
      navigate("/discover");
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to complete onboarding. Please check your details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] pt-6 pb-36 px-4 max-w-2xl mx-auto">
      {/* ONBOARDING COMPLETION PERCENTAGE HEADER */}
      <div className="mb-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              STEP {effectiveCurrentStep} OF {effectiveTotalSteps}
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-xs font-extrabold text-brand-600 truncate max-w-[220px] sm:max-w-none">
              {stepTitles[step - 1]}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-black text-slate-900">{progressPercent}%</span>
            <span className="text-[11px] text-slate-400 font-semibold">Completed</span>
          </div>
        </div>

        {/* Dynamic Rainbow Progress Bar */}
        <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200/60">
          <div
            className="h-full bg-gradient-to-r from-brand-600 via-pink-500 to-emerald-500 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-100/80 p-6 sm:p-8">
        {error && (
          <AlertBanner
            variant="error"
            message={error}
            onClose={() => setError(null)}
            className="mb-6 animate-shake"
          />
        )}

        {/* ── STEP 2: LOOKING FOR (PARTNER PREFERENCES) ── */}
        {step === 2 && (
          <div className="space-y-8">
            <div className="pb-2">
              <h2 className="text-xl sm:text-2xl font-black text-rose-600 tracking-tight">I'm looking for...</h2>
            </div>

            {/* Preferred Genders */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  PREFERRED GENDER(S) <span className="text-rose-500">*</span>
                </label>
                {(() => {
                  const allowedGenders = GENDER_OPTIONS.filter((g) =>
                    isPreferredGenderAllowed(formData.gender, formData.orientation, g.value)
                  ).map((g) => g.value);
                  const allSelected =
                    allowedGenders.length > 0 &&
                    allowedGenders.every((g) => formData.preferredGenders.includes(g));
                  return (
                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={(e) =>
                          handleChange("preferredGenders", e.target.checked ? allowedGenders : [])
                        }
                        className="w-4 h-4 accent-brand-600 rounded"
                      />
                      <span className="text-xs font-semibold text-slate-600">Select All</span>
                    </label>
                  );
                })()}
              </div>
              <div className="flex flex-wrap gap-2">
                {GENDER_OPTIONS.map((g) => {
                  const allowed = isPreferredGenderAllowed(formData.gender, formData.orientation, g.value);
                  const selected = formData.preferredGenders.includes(g.value);
                  return (
                    <SelectableChip
                      key={g.value}
                      selected={selected}
                      disabled={!allowed}
                      shape="rect"
                      onClick={() => {
                        if (!allowed) return;
                        const current = formData.preferredGenders;
                        const next = current.includes(g.value)
                          ? current.filter((x) => x !== g.value)
                          : [...current, g.value];
                        handleChange("preferredGenders", next);
                      }}
                    >
                      {g.label}
                    </SelectableChip>
                  );
                })}
              </div>
            </div>

            {/* Partner Age Range Slider */}
            <div className="pt-2 border-t border-slate-100">
              <AgeRangeSlider
                minAge={formData.minAge}
                maxAge={formData.maxAge}
                onChange={(min, max) => {
                  handleChange("minAge", min);
                  handleChange("maxAge", max);
                }}
              />
            </div>
          </div>
        )}

        {/* ── STEP 3: ABOUT ME ── */}
        {step === 3 && (
          <div className="space-y-8">
            <div className="pb-2">
              <h2 className="text-xl sm:text-2xl font-black text-rose-600 tracking-tight">About Me</h2>
            </div>

            {/* DOB */}
            <div className="pt-2 border-t border-slate-100">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                DATE OF BIRTH <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={formData.dateOfBirth}
                onChange={(e) => handleChange("dateOfBirth", e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
              />
            </div>

            {/* Height */}
            <div className="pt-2 border-t border-slate-100">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                HEIGHT (CM)
              </label>
              <input
                type="number"
                value={formData.heightCm}
                onChange={(e) => handleChange("heightCm", parseInt(e.target.value) || 170)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
              />
            </div>

            {/* Current Residence Section */}
            <div className="pt-2 border-t border-slate-100">
              <span className="text-sm font-extrabold text-slate-800 uppercase tracking-wider block mb-4">
                Current Residence
              </span>
              <div className="space-y-4">
                <SearchableSelect
                  label="COUNTRY"
                  required
                  value={formData.country}
                  options={ALL_COUNTRIES.map((c) => ({ label: c.name, value: c.name }))}
                  placeholder="Select country..."
                  onChange={(newCountry) => {
                    handleChange("country", newCountry);
                    handleChange("state", "");
                    handleChange("city", "");
                    if (sameAsResidenceCountry) {
                      handleChange("nationality", newCountry);
                      handleChange("originCountry", newCountry);
                    }
                  }}
                />

                <SearchableSelect
                  label="STATE"
                  required
                  disabled={!formData.country}
                  disabledMessage="Select Country First"
                  value={formData.state}
                  options={
                    formData.country
                      ? getStatesForCountry(formData.country)
                      : []
                  }
                  placeholder="Select state..."
                  onChange={(newState) => {
                    handleChange("state", newState);
                    handleChange("city", "");
                  }}
                />

                <SearchableSelect
                  label="CITY"
                  required
                  disabled={!formData.state}
                  disabledMessage="Select State First"
                  value={formData.city}
                  options={
                    formData.country && formData.state
                      ? getCitiesForState(formData.country, formData.state)
                      : []
                  }
                  placeholder="Select city..."
                  onChange={(newCity) => handleChange("city", newCity)}
                />
              </div>
            </div>

            {/* Origin & Demographics Section */}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between gap-2 mb-4">
                <span className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">
                  Origin & Citizenship
                </span>
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={sameAsResidenceCountry}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setSameAsResidenceCountry(next);
                      if (next && formData.country) {
                        handleChange("nationality", formData.country);
                        handleChange("originCountry", formData.country);
                      } else if (!next) {
                        handleChange("nationality", "");
                        handleChange("originCountry", "");
                      }
                    }}
                    className="w-4 h-4 accent-brand-600 rounded"
                  />
                  <span className="text-xs font-semibold text-slate-600">
                    Same as Country of Residence
                  </span>
                </label>
              </div>
              <div className="space-y-4">
                <SearchableSelect
                  label="NATIONALITY / CITIZENSHIP"
                  value={formData.nationality}
                  disabled={sameAsResidenceCountry}
                  disabledMessage={formData.country || "Select Country of Residence first"}
                  options={ALL_COUNTRIES.map((c) => ({ label: c.name, value: c.name }))}
                  placeholder="Select nationality..."
                  onChange={(newNat) => handleChange("nationality", newNat)}
                />

                <SearchableSelect
                  label="COUNTRY OF ORIGIN"
                  value={formData.originCountry || ""}
                  disabled={sameAsResidenceCountry}
                  disabledMessage={formData.country || "Select Country of Residence first"}
                  options={ALL_COUNTRIES.map((c) => ({ label: c.name, value: c.name }))}
                  placeholder="Select origin country..."
                  onChange={(newOrig) => handleChange("originCountry", newOrig)}
                />

                <SearchableSelect
                  label="HOMETOWN"
                  value={formData.originCity || ""}
                  disabled={!formData.originCountry && !formData.nationality}
                  disabledMessage="Select Country of Origin or Nationality First"
                  options={
                    (formData.originCountry || formData.nationality)
                      ? getCitiesForCountry(formData.originCountry || formData.nationality)
                      : []
                  }
                  placeholder="Select hometown..."
                  onChange={(newCity) => handleChange("originCity", newCity)}
                />
              </div>
            </div>

            {/* Ethnicity */}
            <div className="pt-2 border-t border-slate-100">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                ETHNICITY
              </label>
              <select
                value={formData.ethnicity || ""}
                onChange={(e) => handleChange("ethnicity", e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
              >
                <option value="">Select</option>
                {ETHNICITY_OPTIONS.map((eth) => (
                  <option key={eth} value={eth}>
                    {eth}
                  </option>
                ))}
              </select>
            </div>

            {/* Religion */}
            <div className="pt-2 border-t border-slate-100">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                RELIGION
              </label>
              <select
                value={formData.religion}
                onChange={(e) => handleChange("religion", e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
              >
                <option value="">Select</option>
                {RELIGION_OPTIONS.map((rel) => (
                  <option key={rel} value={rel}>
                    {rel}
                  </option>
                ))}
              </select>
            </div>

            {/* Languages */}
            <div className="pt-2 border-t border-slate-100">
              <MultiSearchableSelect
                label="LANGUAGES"
                values={formData.languagesSpoken}
                options={LANGUAGE_OPTIONS}
                placeholder="Search & select languages..."
                onChange={(newLangs) => handleChange("languagesSpoken", newLangs)}
              />
            </div>
          </div>
        )}

        {/* ── STEP 1: I AM... ── */}
        {step === 1 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-rose-600 tracking-tight">I am...</h2>
            </div>

            {/* Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                NAME <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.displayName}
                onChange={(e) => handleChange("displayName", e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
              />
              <p className="text-[11px] text-slate-400 mt-1.5">
                Note: You do not need to use your legal name. You may use your chosen name or alias.
              </p>
            </div>

            {/* Gender */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                GENDER <span className="text-rose-500">*</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {GENDER_OPTIONS.map((g) => {
                  const selected = formData.gender === g.value;
                  return (
                    <SelectableChip
                      key={g.value}
                      selected={selected}
                      shape="rect"
                      onClick={() => {
                        handleChange("gender", g.value);
                        if (!isOrientationAllowedForGender(g.value, formData.orientation)) {
                          handleChange("orientation", "");
                        }
                      }}
                    >
                      {g.label}
                    </SelectableChip>
                  );
                })}
              </div>
            </div>

            {/* Do you identify as Transgender? */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                DO YOU IDENTIFY AS TRANSGENDER? <span className="text-rose-500">*</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {TRANSGENDER_IDENTITY_OPTIONS.map((opt) => (
                  <SelectableChip
                    key={opt}
                    selected={formData.transgenderIdentity === opt}
                    shape="rect"
                    onClick={() =>
                      handleChange(
                        "transgenderIdentity",
                        formData.transgenderIdentity === opt ? "" : opt
                      )
                    }
                  >
                    {opt}
                  </SelectableChip>
                ))}
              </div>
            </div>

            {/* Sexual Orientation */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                SEXUAL ORIENTATION <span className="text-rose-500">*</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {ORIENTATION_OPTIONS.map((o) => {
                  const allowed = isOrientationAllowedForGender(formData.gender, o.value);
                  const selected = formData.orientation === o.value;
                  return (
                    <SelectableChip
                      key={o.value}
                      selected={selected}
                      disabled={!allowed}
                      shape="rect"
                      onClick={() => {
                        if (!allowed) return;
                        handleChange("orientation", o.value);
                        const allowedGenders = GENDER_OPTIONS.filter((g) =>
                          isPreferredGenderAllowed(formData.gender, o.value, g.value)
                        ).map((g) => g.value);
                        handleChange("preferredGenders", allowedGenders);
                      }}
                    >
                      {o.label}
                    </SelectableChip>
                  );
                })}
              </div>
            </div>

            {/* Pronouns */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                PRONOUNS
              </label>
              <input
                type="text"
                placeholder="e.g. he/him, she/her, they/them"
                value={formData.pronouns}
                onChange={(e) => handleChange("pronouns", e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
              />
            </div>

            {/* Outness Status */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                HOW OPEN ARE YOU ABOUT YOUR IDENTITY? <span className="text-rose-500">*</span>
              </label>
              <div className="space-y-2">
                {OUTNESS_OPTIONS.map((out) => {
                  const selected = formData.outnessStatus === out.id;
                  return (
                    <button
                      type="button"
                      key={out.id}
                      onClick={() => handleChange("outnessStatus", out.id)}
                      className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${selected
                        ? "bg-rose-50/70 border-rose-500 text-rose-700 font-bold"
                        : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300 font-medium"
                        }`}
                    >
                      <span className="text-xs">{out.label}</span>
                      {selected && <Check className="w-4 h-4 text-rose-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 4: MARITAL STATUS ── */}
        {step === 4 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-rose-600 tracking-tight">Marital Status</h2>
            </div>

            <div className="space-y-3">
              {MARITAL_STATUS_OPTIONS.map((status) => (
                <ChoiceCard
                  key={status.id}
                  selected={formData.maritalStatus === status.id}
                  title={status.id}
                  onClick={() => handleChange("maritalStatus", status.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* ── STEP 5: EDUCATION ── */}
        {step === 5 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-rose-600 tracking-tight">Education Details</h2>
            </div>

            {/* Qualifications & Degrees (Multiple) */}
            <div className="space-y-4">
              {/* + Add Qualification Button (Above qualification cards) */}
              <div>
                <button
                  type="button"
                  onClick={handleAddEducation}
                  className="px-4 py-2 text-xs font-bold text-brand-600 bg-brand-50 hover:bg-brand-100 rounded-xl border border-brand-200 flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Qualification</span>
                </button>
              </div>

              <div className="space-y-3">
                {(formData.educations || []).map((edu, idx) => {
                  const isEditing = editingEduIndex === idx;
                  if (!isEditing) {
                    return (
                      <div
                        key={idx}
                        className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {edu.degreeName || edu.degree}
                            {edu.major ? ` • ${edu.major}` : ""}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {edu.institution || "Institution not specified"}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingEduIndex(idx)}
                            className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              handleRemoveEducation(idx);
                              setEditingEduIndex(null);
                            }}
                            title="Remove qualification"
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3 relative group"
                  >
                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          handleRemoveEducation(idx);
                          setEditingEduIndex(null);
                        }}
                        title="Remove qualification"
                        className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-2">
                          QUALIFICATION <span className="text-rose-500">*</span>
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {QUALIFICATION_OPTIONS.map((q) => {
                            const isSelected = edu.degree === q;
                            return (
                              <SelectableChip
                                key={q}
                                selected={isSelected}
                                shape="rect"
                                onClick={() => handleUpdateEducation(idx, "degree", q)}
                              >
                                {q}
                              </SelectableChip>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-3">
                        {edu.degree !== "High School" && (
                          <>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                                DEGREE <span className="text-rose-500">*</span>
                              </label>
                              <select
                                value={edu.degreeName || ""}
                                onChange={(e) => handleUpdateEducation(idx, "degreeName", e.target.value)}
                                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-brand-500 font-medium"
                              >
                                <option value="">Select Degree</option>
                                {getDegreesForQualification(edu.degree).map((d) => (
                                  <option key={d} value={d}>
                                    {d}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                                FIELD OF STUDY
                              </label>
                              <input
                                type="text"
                                value={edu.major || ""}
                                onChange={(e) => handleUpdateEducation(idx, "major", e.target.value)}
                                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-brand-500"
                              />
                            </div>
                          </>
                        )}

                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                            {edu.degree === "High School"
                              ? "SCHOOL"
                              : edu.degree === "Diploma" || edu.degree === "Other"
                                ? "INSTITUTION"
                                : "UNIVERSITY"}{" "}
                            <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={edu.institution}
                            onChange={(e) => handleUpdateEducation(idx, "institution", e.target.value)}
                            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-brand-500"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!edu.institution.trim()) {
                            setError("Please enter the institution / school / university.");
                            return;
                          }
                          if (edu.degree !== "High School" && !edu.degreeName) {
                            setError("Please select a degree.");
                            return;
                          }
                          setError(null);
                          setFormData((prev) => ({
                            ...prev,
                            educations: sortEducationsByQualification(prev.educations || []),
                          }));
                          setEditingEduIndex(null);
                        }}
                        className="px-4 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold cursor-pointer transition-colors"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 6: CAREER ── */}
        {step === 6 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-rose-600 tracking-tight">Career</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  SECTOR OF WORK
                </label>
                <select
                  value={formData.sector}
                  onChange={(e) => handleChange("sector", e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
                >
                  <option value="">Select</option>
                  {SECTOR_OPTIONS.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  JOB TITLE
                </label>
                <input
                  type="text"
                  value={formData.profession}
                  onChange={(e) => handleChange("profession", e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  SALARY RANGE
                </label>
                <select
                  value={formData.salaryRange || ""}
                  onChange={(e) => handleChange("salaryRange", e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
                >
                  <option value="">Select</option>
                  {SALARY_RANGE_OPTIONS.map((sal) => (
                    <option key={sal} value={sal}>
                      {sal}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 7: PICTURE PRIVACY SETTINGS ── */}
        {step === 7 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-rose-600 tracking-tight">Picture Privacy Settings</h2>
            </div>

            {/* Centered Visual Preview Card */}
            <div className="flex justify-center pb-2">
              <div className="w-36 sm:w-44 aspect-[3/4] rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 relative shadow-md">
                <img
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80"
                  alt="Privacy Demo"
                  className={`w-full h-full object-cover transition-all duration-500 ease-in-out ${formData.photoVisibility === "ALL_MEMBERS"
                    ? "blur-0 scale-100"
                    : "filter blur-3xl scale-125"
                    }`}
                />

                {formData.photoVisibility !== "ALL_MEMBERS" && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center p-2 bg-slate-950/45 backdrop-blur-md text-white text-center transition-colors">
                    <div className="px-3 py-1 rounded-full text-[10px] font-bold bg-white text-slate-900 shadow-md">
                      Request Photo
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Concise Selection Cards */}
            <div className="space-y-2.5">
              {[
                {
                  id: "MUTUAL_MATCHES_ONLY",
                  title: "Mutual Matches Only",
                  badge: "Recommended",
                  badgeColor: "bg-emerald-100 text-emerald-700 border-emerald-200",
                  icon: Users,
                  desc: "Photos stay blurred until you both match.",
                },
                {
                  id: "REQUEST_REQUIRED",
                  title: "Require My Approval",
                  badge: "Maximum Privacy",
                  badgeColor: "bg-indigo-100 text-indigo-700 border-indigo-200",
                  icon: Lock,
                  desc: "Photos stay blurred until you personally accept their photo request.",
                },
                {
                  id: "ALL_MEMBERS",
                  title: "Visible to All Members",
                  badge: "Open",
                  badgeColor: "bg-amber-100 text-amber-700 border-amber-200",
                  icon: Eye,
                  desc: "Photos are visible to all members.",
                },
              ].map((tier) => {
                const IconComponent = tier.icon;
                const isSelected = formData.photoVisibility === tier.id;
                return (
                  <ChoiceCard
                    key={tier.id}
                    selected={isSelected}
                    title={tier.title}
                    description={`${tier.desc}`}
                    icon={<IconComponent className="w-4 h-4" />}
                    badge={
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md border ${tier.badgeColor}`}>
                        {tier.badge}
                      </span>
                    }
                    onClick={() => handleChange("photoVisibility", tier.id)}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* ── STEP 8: YOUR PICTURES ── */}
        {step === 8 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-rose-600 tracking-tight">Your Pictures</h2>
            </div>

            {/* Photo Preview Grid */}
            <div className="grid grid-cols-3 gap-3">
              {formData.photos.map((url, idx) => (
                <div key={idx} className="relative aspect-square rounded-2xl overflow-hidden border border-slate-200 group">
                  <img src={url} alt={`Upload ${idx}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(idx)}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-900/70 text-white flex items-center justify-center hover:bg-rose-600 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  {idx === 0 && (
                    <span className="absolute bottom-1.5 left-1.5 text-[9px] font-bold bg-brand-600 text-white px-2 py-0.5 rounded-full">
                      Primary
                    </span>
                  )}
                </div>
              ))}

              {formData.photos.length < 6 && (
                <label className="aspect-square rounded-2xl border-2 border-dashed border-slate-300 hover:border-brand-500 flex flex-col items-center justify-center gap-1.5 text-slate-500 hover:text-brand-600 transition-all cursor-pointer bg-slate-50/50 hover:bg-brand-50/20 p-2 text-center group">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <UploadCloud className="w-6 h-6 group-hover:scale-110 transition-transform text-slate-400 group-hover:text-brand-600" />
                  <span className="text-[11px] font-bold text-slate-700 group-hover:text-brand-600">
                    + Upload Photo
                  </span>
                  <span className="text-[9px] text-slate-400">JPG, PNG, WebP (Max 10 MB)</span>
                </label>
              )}
            </div>

            <div className="text-xs text-slate-400 space-y-1">
              <p className="font-semibold text-slate-500">Note:</p>
              <ul className="list-disc list-inside space-y-0.5 pl-1">
                <li>You can upload up to 6 photos.</li>
                <li>Supported formats: JPG, PNG, WebP.</li>
                <li>Max size per photo: 10 MB</li>
                <li>The first photo will be your primary profile picture.</li>
              </ul>
            </div>
          </div>
        )}

        {/* ── STEP 9: BIO ── */}
        {step === 9 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-rose-600 tracking-tight">Bio</h2>
            </div>

            <div>
              <textarea
                rows={6}
                value={formData.bio}
                onChange={(e) => handleChange("bio", e.target.value)}
                placeholder="Share your values, personality, passions, and what kind of life partner you hope to build a future with..."
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:border-brand-500 leading-relaxed"
              />
            </div>
          </div>
        )}

        {/* ── STEP 10: MORE ABOUT YOU (LIFESTYLE) ── */}
        {step === 10 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-rose-600 tracking-tight">Lifestyle</h2>
            </div>

            {/* Dietary Preferences */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                DIETARY PREFERENCE
              </label>
              <select
                value={formData.diet}
                onChange={(e) => handleChange("diet", e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
              >
                <option value="">Select</option>
                {DIET_OPTIONS.map((dietOption) => (
                  <option key={dietOption} value={dietOption}>
                    {dietOption}
                  </option>
                ))}
              </select>
            </div>

            {/* Drinking Habits (Separately) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                DRINKING
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { id: "Non-drinker", label: "Non-drinker" },
                  { id: "Socially", label: "Social drinker" },
                  { id: "Regularly", label: "Regularly" },
                ].map((drinkOption) => (
                  <SelectableChip
                    key={drinkOption.id}
                    selected={formData.drinking === drinkOption.id}
                    shape="rect"
                    onClick={() => handleChange("drinking", drinkOption.id)}
                  >
                    {drinkOption.label}
                  </SelectableChip>
                ))}
              </div>
            </div>

            {/* Smoking Habits (Separately) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                SMOKING
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { id: "Non-smoker", label: "Non-smoker" },
                  { id: "Occasionally", label: "Occasionally" },
                  { id: "Regularly", label: "Regularly" },
                  { id: "Trying to quit", label: "Trying to quit" },
                ].map((smokeOption) => (
                  <SelectableChip
                    key={smokeOption.id}
                    selected={formData.smoking === smokeOption.id}
                    shape="rect"
                    onClick={() => handleChange("smoking", smokeOption.id)}
                  >
                    {smokeOption.label}
                  </SelectableChip>
                ))}
              </div>
            </div>

            {/* Pet Preferences */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                PETS
              </label>
              <div className="flex flex-wrap gap-2">
                {PET_OPTIONS.map((petOption) => (
                  <SelectableChip
                    key={petOption}
                    selected={formData.pets === petOption}
                    shape="rect"
                    onClick={() => handleChange("pets", formData.pets === petOption ? "" : petOption)}
                  >
                    {petOption}
                  </SelectableChip>
                ))}
              </div>
            </div>

            {/*  */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                CHILDREN
              </label>
              <div className="flex flex-wrap gap-2">
                {CHILDREN_OPTIONS.map((childOption) => (
                  <SelectableChip
                    key={childOption}
                    selected={formData.children === childOption}
                    shape="rect"
                    onClick={() => handleChange("children", formData.children === childOption ? "" : childOption)}
                  >
                    {childOption}
                  </SelectableChip>
                ))}
              </div>
            </div>

            {/* Hobbies - Unified Broad Categories in One Section */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    HOBBIES
                  </label>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
                  {formData.hobbies.length} selected
                </span>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {Array.from(new Set([...HOBBY_OPTIONS, ...formData.hobbies])).map((hobby) => {
                  const selected = formData.hobbies.includes(hobby);
                  return (
                    <SelectableChip
                      key={hobby}
                      selected={selected}
                      shape="pill"
                      onClick={() => toggleArrayItem("hobbies", hobby)}
                    >
                      {hobby}
                    </SelectableChip>
                  );
                })}
              </div>

              {/* Add Custom Hobby */}
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={customHobbyInput}
                  maxLength={30}
                  onChange={(e) => setCustomHobbyInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const trimmed = customHobbyInput.trim();
                      if (trimmed.length >= 2 && !formData.hobbies.some((h) => h.toLowerCase() === trimmed.toLowerCase())) {
                        handleChange("hobbies", [...formData.hobbies, trimmed]);
                        setCustomHobbyInput("");
                      }
                    }
                  }}
                  placeholder="Add a custom hobby..."
                  className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-brand-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = customHobbyInput.trim();
                    if (trimmed.length >= 2 && !formData.hobbies.some((h) => h.toLowerCase() === trimmed.toLowerCase())) {
                      handleChange("hobbies", [...formData.hobbies, trimmed]);
                      setCustomHobbyInput("");
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  + Add
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* NAVIGATION CONTROLS (FIXED / ABSOLUTE AT BOTTOM) */}
      <div className="fixed bottom-0 left-0 right-0 z-60 bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] py-3 px-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
          {step > minStep ? (
            <button
              type="button"
              onClick={handleBack}
              className="py-2.5 px-5 rounded-xl font-bold text-xs text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleNext}
            className="py-2.5 px-6 rounded-xl font-bold text-xs text-white bg-gradient-to-r from-brand-600 to-pink-600 hover:from-brand-700 hover:to-pink-700 shadow-md shadow-brand-500/25 flex items-center gap-2 cursor-pointer transition-all ml-auto"
          >
            {step === totalSteps ? (
              loading ? "Creating Profile..." : "Complete Profile & Discover Matches"
            ) : (
              <>
                Next Step <ArrowRight className="w-4 h-4" />
              </>
            )}
            {step === totalSteps && !loading && <UserCheck className="w-4 h-4" />}
          </button>
        </div>
      </div>
      {cropQueue.length > 0 && (
        <ImageCropModal
          imageSrc={cropQueue[0]}
          onCancel={() => setCropQueue((prev) => prev.slice(1))}
          onCropComplete={(croppedDataUrl) => {
            setFormData((prev) => {
              if (prev.photos.length >= 6) return prev;
              return { ...prev, photos: [...prev.photos, croppedDataUrl] };
            });
            setCropQueue((prev) => prev.slice(1));
          }}
        />
      )}
    </div>
  );
};
