export interface ActivityStatus {
  label: string;
  isActiveRecently: boolean;
}

/**
 * Formats a user/profile's last active timestamp into user-friendly text:
 * - < 15 mins: "Active Now" (green pulse)
 * - < 24 hours: "Active Today" (green pulse)
 * - < 48 hours: "Active Yesterday"
 * - <= 7 days: "Active Xd ago"
 * - > 7 days: "Last active on DD/MM/YYYY"
 */
export function formatActivityStatus(date?: string | Date | null): ActivityStatus | null {
  if (!date) return null;

  const d = new Date(date);
  if (isNaN(d.getTime())) return null;

  const now = Date.now();
  const diffMs = now - d.getTime();

  // If in the future or clock skew, treat as Active Now
  if (diffMs < 0) {
    return { label: "Active Now", isActiveRecently: true };
  }

  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMinutes < 15) {
    return { label: "Active Now", isActiveRecently: true };
  }

  if (diffHours < 24) {
    return { label: "Active Today", isActiveRecently: true };
  }

  if (diffHours < 48) {
    return { label: "Active Yesterday", isActiveRecently: false };
  }

  if (diffDays <= 7) {
    return { label: `Active ${diffDays}d ago`, isActiveRecently: false };
  }

  // Fallback for > 7 days
  const formattedDate = d.toLocaleDateString("en-GB"); // DD/MM/YYYY
  return { label: `Last active on ${formattedDate}`, isActiveRecently: false };
}

/**
 * Standardize outness status label across platforms:
 * - "OUT_TO_ALL" -> "Openly Out"
 * - "OUT_TO_SELECT_FEW" -> "Out to select few"
 * - "DISCREET_NOT_OUT" -> "Not out"
 */
export function formatOutnessStatus(status?: string | null): string {
  if (!status) return "";
  switch (status) {
    case "OUT_TO_ALL":
      return "Open to everyone";
    case "OUT_TO_SELECT_FEW":
      return "Open to select few";
    case "DISCREET_NOT_OUT":
      return "Not open yet";
    default:
      return status.replace(/_/g, " ");
  }
}
