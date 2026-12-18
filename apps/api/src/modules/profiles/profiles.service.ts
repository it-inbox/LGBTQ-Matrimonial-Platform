import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { PaymentsService } from "../payments/payments.service.js";
import {
  CreateProfileInput,
  UpdateProfileInput,
  UpdatePrivacySettingsInput,
  Gender,
  Orientation,
  OutnessStatus,
  PhotoVisibility,
  sortEducationsByQualification,
} from "@everpride/shared";

@Injectable()
export class ProfilesService {
  constructor(
    private prisma: PrismaService,
    private paymentsService: PaymentsService
  ) { }

  async getMyProfile(userId: string) {
    const profile = await this.prisma.client.profile.findUnique({
      where: { userId },
      include: {
        photos: {
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        },
        user: {
          select: {
            updatedAt: true,
          },
        },
        educations: {
          orderBy: { createdAt: "asc" },
        },
        partnerPreference: true,
      },
    });

    if (!profile) {
      throw new NotFoundException("Profile has not been created yet");
    }
    return {
      ...profile,
      educations: sortEducationsByQualification(profile.educations),
    };
  }

  async getProfileByUserId(targetUserId: string, currentUserId: string) {
    const profile = await this.prisma.client.profile.findFirst({
      where: {
        OR: [
          { userId: targetUserId },
          { id: targetUserId },
        ],
      },
      include: {
        photos: {
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        },
        user: {
          select: {
            updatedAt: true,
          },
        },
        educations: {
          orderBy: { createdAt: "asc" },
        },
        partnerPreference: true,
      },
    });

    if (!profile) {
      throw new NotFoundException("Profile not found");
    }

    profile.educations = sortEducationsByQualification(profile.educations);

    // Always normalize targetUserId to the profile's underlying userId
    const canonicalTargetUserId = profile.userId;

    // Check if viewing own profile
    const isOwn = canonicalTargetUserId === currentUserId;

    // Check photo visibility permissions
    let canViewOriginal = isOwn || profile.photoVisibility === "ALL_MEMBERS";

    if (!canViewOriginal && profile.photoVisibility === "MUTUAL_MATCHES_ONLY") {
      const mutualInterest = await this.prisma.client.matchInterest.findFirst({
        where: {
          OR: [
            { senderId: currentUserId, receiverId: canonicalTargetUserId, status: "ACCEPTED" },
            { senderId: canonicalTargetUserId, receiverId: currentUserId, status: "ACCEPTED" },
          ],
        },
      });
      if (mutualInterest) {
        canViewOriginal = true;
      }
    }

    if (!canViewOriginal) {
      const photoGrant = await this.prisma.client.photoAccessRequest.findFirst({
        where: {
          requesterId: currentUserId,
          targetId: canonicalTargetUserId,
          status: "ACCEPTED",
          isHidden: false,
        },
      });
      if (photoGrant) {
        canViewOriginal = true;
      }
    }

    // Check current interaction status (sent/received interest, sent/received photo access request, block status)
    const [sentInterest, receivedInterest, sentPhotoRequest, receivedPhotoRequest, blockedByMe, blockedMe] = await Promise.all([
      this.prisma.client.matchInterest.findFirst({
        where: { senderId: currentUserId, receiverId: canonicalTargetUserId },
      }),
      this.prisma.client.matchInterest.findFirst({
        where: { senderId: canonicalTargetUserId, receiverId: currentUserId },
      }),
      this.prisma.client.photoAccessRequest.findFirst({
        where: { requesterId: currentUserId, targetId: canonicalTargetUserId },
      }),
      this.prisma.client.photoAccessRequest.findFirst({
        where: { requesterId: canonicalTargetUserId, targetId: currentUserId },
      }),
      this.prisma.client.blockedUser.findUnique({
        where: {
          userId_blockedId: {
            userId: currentUserId,
            blockedId: canonicalTargetUserId,
          },
        },
      }),
      this.prisma.client.blockedUser.findUnique({
        where: {
          userId_blockedId: {
            userId: canonicalTargetUserId,
            blockedId: currentUserId,
          },
        },
      }),
    ]);

    const isMutualMatch =
      (sentInterest?.status === "ACCEPTED" || receivedInterest?.status === "ACCEPTED");

    const sanitizedPhotos = profile.photos.map((p) => ({
      id: p.id,
      isPrimary: p.isPrimary,
      url: canViewOriginal ? p.originalUrl : (p.blurredUrl || p.originalUrl),
      originalUrl: canViewOriginal ? p.originalUrl : undefined,
      blurredUrl: p.blurredUrl || undefined,
      isBlurred: !canViewOriginal,
    }));

    return {
      ...profile,
      lastActiveAt: (profile as any).user?.updatedAt || profile.updatedAt,
      photos: sanitizedPhotos,
      interaction: {
        isOwn,
        isMutualMatch,
        isBlocked: !!(blockedByMe || blockedMe),
        isBlockedByMe: !!blockedByMe,
        hasBlockedMe: !!blockedMe,
        sentInterestStatus: sentInterest?.status || null,
        sentInterestId: sentInterest?.id || null,
        receivedInterestStatus: receivedInterest?.status || null,
        receivedInterestId: receivedInterest?.id || null,
        photoAccessStatus: sentPhotoRequest?.status || null,
        photoAccessId: sentPhotoRequest?.id || null,
        photoAccessDeclineCount: sentPhotoRequest?.declineCount || 0,
        photoAccessIsHidden: sentPhotoRequest?.isHidden || false,
        photoAccessIsRevoked: sentPhotoRequest?.isRevoked || false,
        receivedPhotoAccessStatus: receivedPhotoRequest?.status || null,
        receivedPhotoAccessId: receivedPhotoRequest?.id || null,
        receivedPhotoAccessIsHidden: receivedPhotoRequest?.isHidden || false,
        receivedPhotoAccessIsRevoked: receivedPhotoRequest?.isRevoked || false,
      },
    };
  }

  async createProfile(userId: string, data: CreateProfileInput) {
    const existing = await this.prisma.client.profile.findUnique({
      where: { userId },
    });
    if (existing) {
      throw new ConflictException("Profile already exists");
    }

    return this.prisma.client.profile.create({
      data: {
        userId,
        displayName: data.displayName,
        gender: data.gender as Gender,
        transgenderIdentity: data.transgenderIdentity || null,
        orientation: data.orientation as Orientation,
        pronouns: data.pronouns,
        outnessStatus: data.outnessStatus as OutnessStatus,
        dateOfBirth: new Date(data.dateOfBirth),
        heightCm: data.heightCm,
        nationality: data.nationality,
        ethnicity: data.ethnicity || null,
        religion: data.religion,
        motherTongue: data.motherTongue,
        languagesSpoken: data.languagesSpoken || [],
        maritalStatus: data.maritalStatus,
        city: data.city,
        state: data.state,
        country: data.country,
        originCountry: data.originCountry || null,
        originCity: data.originCity || null,
        education: data.education,
        degree: data.degree,
        sector: data.sector,
        profession: data.profession,
        company: data.company,
        salaryRange: data.salaryRange || null,
        bio: data.bio,
        diet: data.diet,
        drinking: data.drinking,
        smoking: data.smoking,
        pets: data.pets,
        children: data.children || null,
        hobbies: data.hobbies || [],
        photoVisibility: data.photoVisibility as PhotoVisibility,
        ghostModeEnabled: data.ghostModeEnabled,
        ...(data.photos && data.photos.length > 0 && {
          photos: {
            create: data.photos.map((url, idx) => ({
              originalUrl: url,
              isPrimary: idx === 0,
            })),
          },
        }),
        ...(data.educations && data.educations.length > 0 && {
          educations: {
            create: sortEducationsByQualification(data.educations).map((edu) => ({
              qualification: edu.qualification || edu.degree,
              degree: edu.degreeName || edu.degree,
              degreeName: edu.degreeName || null,
              major: edu.major || null,
              institution: edu.institution,
              year: edu.year || null,
            })),
          },
        }),
        ...(data.partnerPreference && {
          partnerPreference: {
            create: {
              preferredGenders: data.partnerPreference.preferredGenders as Gender[],
              preferredOrientations: data.partnerPreference.preferredOrientations as Orientation[],
              minAge: data.partnerPreference.minAge,
              maxAge: data.partnerPreference.maxAge,
              maxDistanceKm: data.partnerPreference.maxDistanceKm,
            },
          },
        }),
      },
      include: {
        photos: true,
        educations: true,
        partnerPreference: true,
      },
    });
  }

  async updateProfile(userId: string, data: UpdateProfileInput) {
    const profile = await this.prisma.client.profile.findUnique({
      where: { userId },
      include: { partnerPreference: true },
    });
    if (!profile) {
      throw new NotFoundException("Profile not found");
    }

    const { dateOfBirth, gender, orientation, outnessStatus, photoVisibility, partnerPreference, photos, educations, ...rest } = data;

    // If photos are provided, diff and update preserving existing photo IDs
    if (photos && Array.isArray(photos)) {
      const existingPhotos = await this.prisma.client.profilePhoto.findMany({
        where: { profileId: profile.id },
      });

      const existingUrls = new Set(existingPhotos.map((p) => p.originalUrl));
      const targetUrls = new Set(photos);

      // 1. Delete photos that are no longer in the list
      const toDelete = existingPhotos.filter((p) => !targetUrls.has(p.originalUrl));
      if (toDelete.length > 0) {
        await this.prisma.client.profilePhoto.deleteMany({
          where: { id: { in: toDelete.map((p) => p.id) } },
        });
      }

      // 2. Update isPrimary for remaining photos
      for (const p of existingPhotos) {
        if (targetUrls.has(p.originalUrl)) {
          const newIsPrimary = photos[0] === p.originalUrl;
          if (p.isPrimary !== newIsPrimary) {
            await this.prisma.client.profilePhoto.update({
              where: { id: p.id },
              data: { isPrimary: newIsPrimary },
            });
          }
        }
      }

      // 3. Insert newly added photos
      const newUrls = photos.filter((url) => !existingUrls.has(url));
      if (newUrls.length > 0) {
        await this.prisma.client.profilePhoto.createMany({
          data: newUrls.map((url) => ({
            profileId: profile.id,
            originalUrl: url,
            isPrimary: photos[0] === url,
            isApproved: true,
          })),
        });
      }
    }

    // If educations are provided, replace existing educations with the updated list
    if (educations && Array.isArray(educations)) {
      const sortedEducations = sortEducationsByQualification(educations);
      await this.prisma.client.profileEducation.deleteMany({
        where: { profileId: profile.id },
      });

      if (sortedEducations.length > 0) {
        await this.prisma.client.profileEducation.createMany({
          data: sortedEducations.map((edu) => ({
            profileId: profile.id,
            qualification: edu.qualification || edu.degree,
            degree: edu.degreeName || edu.degree,
            degreeName: edu.degreeName || null,
            major: edu.major || null,
            institution: edu.institution,
            year: edu.year || null,
          })),
        });
      }
    }

    return this.prisma.client.profile.update({
      where: { userId },
      data: {
        ...rest,
        ...(dateOfBirth && { dateOfBirth: new Date(dateOfBirth) }),
        ...(gender && { gender: gender as Gender }),
        ...(orientation && { orientation: orientation as Orientation }),
        ...(outnessStatus && { outnessStatus: outnessStatus as OutnessStatus }),
        ...(photoVisibility && { photoVisibility: photoVisibility as PhotoVisibility }),
        ...(partnerPreference && {
          partnerPreference: {
            upsert: {
              create: {
                preferredGenders: (partnerPreference.preferredGenders || []) as Gender[],
                preferredOrientations: (partnerPreference.preferredOrientations || []) as Orientation[],
                minAge: partnerPreference.minAge ?? 21,
                maxAge: partnerPreference.maxAge ?? 50,
                maxDistanceKm: partnerPreference.maxDistanceKm,
              },
              update: {
                ...(partnerPreference.preferredGenders && {
                  preferredGenders: partnerPreference.preferredGenders as Gender[],
                }),
                ...(partnerPreference.preferredOrientations && {
                  preferredOrientations: partnerPreference.preferredOrientations as Orientation[],
                }),
                ...(partnerPreference.minAge !== undefined && { minAge: partnerPreference.minAge }),
                ...(partnerPreference.maxAge !== undefined && { maxAge: partnerPreference.maxAge }),
                ...(partnerPreference.maxDistanceKm !== undefined && { maxDistanceKm: partnerPreference.maxDistanceKm }),
              },
            },
          },
        }),
      },
      include: {
        photos: {
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        },
        partnerPreference: true,
      },
    });
  }

  async updatePrivacy(userId: string, data: UpdatePrivacySettingsInput) {
    if (data.ghostModeEnabled === true) {
      const membership = await this.paymentsService.getMembership(userId);
      if (!membership.canBrowseInGhostMode) {
        throw new ForbiddenException({
          code: "GHOST_MODE_REQUIRES_PRO_SUPREME",
          message: "Ghost Mode stealth browsing requires a Pro Supreme or Premier membership.",
        });
      }
    }

    return this.prisma.client.profile.update({
      where: { userId },
      data: {
        ...(data.photoVisibility && { photoVisibility: data.photoVisibility as PhotoVisibility }),
        ...(data.ghostModeEnabled !== undefined && { ghostModeEnabled: data.ghostModeEnabled }),
      },
      select: {
        photoVisibility: true,
        ghostModeEnabled: true,
      },
    });
  }
}
