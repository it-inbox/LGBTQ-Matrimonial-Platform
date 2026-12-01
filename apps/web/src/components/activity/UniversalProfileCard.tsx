import React from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronRight,
  Heart,
  Briefcase,
  GraduationCap,
} from "lucide-react";
import { formatOutnessStatus } from "@everpride/shared";
import { ProfileAvatarWithShield } from "../ui/ProfileAvatarWithShield";

export interface ProfileCardData {
  id: string;
  userId?: string;
  displayName: string;
  pronouns?: string | null;
  dateOfBirth?: string | Date | null;
  gender?: string | null;
  orientation?: string | null;
  outnessStatus?: string | null;
  heightCm?: number | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  religion?: string | null;
  profession?: string | null;
  education?: string | null;
  maritalStatus?: string | null;
  photoVisibility?: string | null;
  photoAccessStatus?: string | null;
  photoAccessIsHidden?: boolean;
  photoAccessIsRevoked?: boolean;
  photos?: Array<{
    id?: string;
    url?: string;
    originalUrl?: string;
    blurredUrl?: string;
    isPrimary?: boolean;
    isBlurred?: boolean;
  }>;
}

interface UniversalProfileCardProps {
  profile: ProfileCardData;
  userId?: string;
  headerStatusLeft?: React.ReactNode;
  headerStatusRight?: React.ReactNode;
  messageSnippet?: string | null;
  actionsFooter?: React.ReactNode;
  onRequestUnblur?: () => void;
  showPhotoLock?: boolean;
  badge?: "matched" | "outness" | null;
}

export const UniversalProfileCard: React.FC<UniversalProfileCardProps> = ({
  profile,
  userId,
  headerStatusLeft,
  headerStatusRight,
  messageSnippet,
  actionsFooter,
  onRequestUnblur,
  showPhotoLock = false,
}) => {
  const navigate = useNavigate();

  const calculateAge = (dobString?: string | Date | null) => {
    if (!dobString) return null;
    const diff = Date.now() - new Date(dobString).getTime();
    return Math.abs(new Date(diff).getUTCFullYear() - 1970);
  };

  const targetUserId = userId || profile.userId || profile.id;

  const handleNavigateToProfile = (e: React.MouseEvent) => {
    // Only navigate if click didn't come from a button, link or unblur request
    const target = e.target as HTMLElement;
    if (target.closest("button") || target.closest("a") || target.closest("input")) {
      return;
    }
    if (targetUserId) {
      navigate(`/profile/${targetUserId}`);
    }
  };

  const primaryPhoto =
    profile.photos?.find((p) => p.isPrimary) || profile.photos?.[0];
  const photoUrl =
    primaryPhoto?.url || primaryPhoto?.originalUrl || primaryPhoto?.blurredUrl;
  const isBlurred = primaryPhoto?.isBlurred ?? false;
  const age = calculateAge(profile.dateOfBirth);

  const formatHeight = (heightCm?: number | null) => {
    if (!heightCm) return null;
    const totalInches = heightCm / 2.54;
    const feet = Math.floor(totalInches / 12);
    const inches = Math.round(totalInches % 12);
    return `${feet}ft ${inches}in`;
  };

  const identityRow = [
    profile.gender?.replace(/_/g, " "),
    profile.orientation,
    formatOutnessStatus(profile.outnessStatus),
  ]
    .filter(Boolean)
    .join(" • ");

  const locationString = [profile.city, profile.country || profile.state].filter(Boolean).join(", ");
  const heightLocationRow = [
    formatHeight(profile.heightCm),
    locationString,
  ]
    .filter(Boolean)
    .join(" • ");

  return (
    <div
      onClick={handleNavigateToProfile}
      className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200 flex flex-row group w-full h-64 sm:h-72 cursor-pointer relative"
    >
      {/* Photo Section: Fixed horizontal aspect on mobile, tablet, and desktop */}
      <ProfileAvatarWithShield
        photoUrl={photoUrl}
        displayName={profile.displayName}
        isBlurred={isBlurred}
        photoVisibility={profile.photoVisibility}
        photoCount={profile.photos?.length}
        onRequestUnblur={profile.photoAccessStatus ? undefined : onRequestUnblur}
        showLockOnBlur={showPhotoLock}
        photoAccessStatus={profile.photoAccessStatus}
        photoAccessIsHidden={profile.photoAccessIsHidden}
        photoAccessIsRevoked={profile.photoAccessIsRevoked}
        className="w-36 xs:w-44 sm:w-56 md:w-60 h-full shrink-0"
      />

      {/* Details Container */}
      <div className="p-3 sm:p-5 flex-1 min-w-0 flex flex-col justify-between h-full overflow-hidden">
        <div className="min-w-0">
          {/* Row 1: Header Status Bar (Note on left, Badge on right) */}
          {(headerStatusLeft || headerStatusRight) && (
            <div className="flex items-center justify-between mb-1 gap-1.5 flex-wrap">
              <div className="text-[11px] sm:text-xs font-semibold text-slate-500 truncate">
                {headerStatusLeft}
              </div>
              <div className="text-[11px] sm:text-xs">{headerStatusRight}</div>
            </div>
          )}

          {/* Row 2: Name & Age */}
          <h2 className="text-base sm:text-lg font-display font-bold text-slate-900 flex items-center gap-1.5 group-hover:text-brand-600 transition-colors tracking-tight truncate">
            <span className="truncate">{profile.displayName || "Member"}</span>
            {age ? <span className="font-sans font-medium text-slate-600 shrink-0">, {age}</span> : ""}
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-brand-600 group-hover:translate-x-0.5 transition-all ml-auto hidden sm:block shrink-0" />
          </h2>

          {/* Row 3: (Pronouns) */}
          {profile.pronouns && (
            <p className="text-xs font-normal text-slate-400 -mt-0.5 mb-1 truncate">
              ({profile.pronouns})
            </p>
          )}

          {/* Row 4: Gender • Sexual Orientation • Outness Status */}
          {identityRow && (
            <p className="text-xs font-semibold text-rose-600 tracking-wide uppercase truncate mt-0.5">
              {identityRow}
            </p>
          )}

          {/* Row 5: Height • City, Country */}
          {heightLocationRow && (
            <p className="text-xs text-slate-600 font-medium truncate mt-1">
              {heightLocationRow}
            </p>
          )}

          {/* Row 6: Marital Status */}
          {profile.maritalStatus && (
            <p className="text-xs text-slate-600 truncate mt-0.5 flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{profile.maritalStatus.replace(/_/g, " ")}</span>
            </p>
          )}

          {/* Row 7: Profession */}
          {profile.profession && (
            <p className="text-xs text-slate-600 truncate mt-0.5 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{profile.profession}</span>
            </p>
          )}

          {/* Row 8: Education */}
          {profile.education && (
            <p className="text-xs text-slate-600 truncate mt-0.5 flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{profile.education}</span>
            </p>
          )}

          {messageSnippet && (
            <div className="text-xs italic text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-100 mt-1 truncate max-w-full">
              "{messageSnippet}"
            </div>
          )}
        </div>

        {/* Footer Actions: Seamless edge-to-edge full width buttons matching reference */}
        {actionsFooter && (
          <div className="border-t border-rose-100 -mx-3 sm:-mx-5 -mb-3 sm:-mb-5 bg-rose-50/50 flex items-stretch divide-x divide-rose-100/80 text-xs font-semibold shrink-0 h-11">
            {actionsFooter}
          </div>
        )}
      </div>
    </div>
  );
};
