import { z } from "zod";
import { GenderEnum, OrientationEnum, OutnessStatusEnum, PhotoVisibilityEnum } from "../enums.js";
import { isOrientationAllowedForGender, isPreferredGenderAllowed } from "../constants/profileOptions.js";

const baseProfileSchema = z.object({
  displayName: z.string().min(2, "Display name must be at least 2 characters").max(50).trim(),
  gender: GenderEnum,
  transgenderIdentity: z.string().max(40).trim().optional().nullable(),
  orientation: OrientationEnum,
  pronouns: z.string().max(30).trim().optional(),
  outnessStatus: OutnessStatusEnum.default("DISCREET_NOT_OUT"),
  dateOfBirth: z.string().refine((val: string) => !isNaN(Date.parse(val)), {
    message: "Valid date of birth is required",
  }),
  heightCm: z.number().int().min(120).max(250).optional(),
  nationality: z.string().max(100).trim().optional(),
  ethnicity: z.string().max(100).trim().optional().nullable(),
  religion: z.string().max(100).trim().optional(),
  motherTongue: z.string().max(50).trim().optional(),
  languagesSpoken: z.array(z.string().trim()).default([]),
  maritalStatus: z.string().max(50).trim().optional(),

  // Contact
  phoneNumber: z.string().max(30).trim().optional(),

  // Location (Current Residence)
  city: z.string().min(1, "City is required").max(100).trim(),
  state: z.string().min(1, "State is required").max(100).trim(),
  country: z.string().max(100).default("India"),

  // Origin & Background
  originCountry: z.string().max(100).trim().optional().nullable(),
  originCity: z.string().max(100).trim().optional().nullable(),

  // Education & Work
  education: z.string().max(100).trim().optional(),
  degree: z.string().max(100).trim().optional(),
  sector: z.string().max(100).trim().optional(),
  profession: z.string().max(100).trim().optional(),
  company: z.string().max(100).trim().optional(),
  salaryRange: z.string().max(60).trim().optional().nullable(),
  educations: z
    .array(
      z.object({
        qualification: z.string().optional().nullable(),
        degree: z.string().min(1, "Degree/Qualification is required"),
        degreeName: z.string().optional().nullable(),
        major: z.string().optional().nullable(),
        institution: z.string().min(1, "Institution/College is required"),
        year: z.number().int().optional().nullable(),
      })
    )
    .optional(),

  // Bio & Lifestyle
  bio: z.string().max(1000).trim().optional(),
  diet: z.string().max(50).trim().optional(),
  drinking: z.string().max(50).trim().optional(),
  smoking: z.string().max(50).trim().optional(),
  pets: z.string().max(50).trim().optional(),
  children: z.string().max(50).trim().optional(),
  hobbies: z.array(z.string().trim()).default([]),
  photos: z.array(z.string()).default([]),

  photoVisibility: PhotoVisibilityEnum.default("MUTUAL_MATCHES_ONLY"),
  ghostModeEnabled: z.boolean().default(false),
  partnerPreference: z
    .object({
      preferredGenders: z.array(GenderEnum).default([]),
      preferredOrientations: z.array(OrientationEnum).default([]),
      minAge: z.number().int().min(18).max(80).default(21),
      maxAge: z.number().int().min(18).max(100).default(50),
      maxDistanceKm: z.number().int().min(5).max(1000).optional().nullable(),
    })
    .optional(),
});

export const createProfileSchema = baseProfileSchema.superRefine((data, ctx) => {
  if (!isOrientationAllowedForGender(data.gender, data.orientation)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["orientation"],
      message: "Selected orientation is not compatible with the selected gender identity.",
    });
  }
  if (data.partnerPreference?.preferredGenders?.length) {
    const invalid = data.partnerPreference.preferredGenders.some(
      (g) => !isPreferredGenderAllowed(data.gender, data.orientation, g)
    );
    if (invalid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["partnerPreference", "preferredGenders"],
        message: "One or more preferred genders are incompatible with your orientation.",
      });
    }
  }
});
export type CreateProfileInput = z.infer<typeof createProfileSchema>;

export const updateProfileSchema = baseProfileSchema.partial().superRefine((data, ctx) => {
  if (data.gender && data.orientation && !isOrientationAllowedForGender(data.gender, data.orientation)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["orientation"],
      message: "Selected orientation is not compatible with the selected gender identity.",
    });
  }
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const updatePrivacySettingsSchema = z.object({
  photoVisibility: PhotoVisibilityEnum.optional(),
  ghostModeEnabled: z.boolean().optional(),
});
export type UpdatePrivacySettingsInput = z.infer<typeof updatePrivacySettingsSchema>;
