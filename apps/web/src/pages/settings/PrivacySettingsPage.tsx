import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../../stores/auth.store";
import { api } from "../../lib/api";
import { QUERY_KEYS } from "../../lib/queryKeys";
import { Shield, EyeOff, Check, Lock, AlertCircle, Ban, UserCheck, Loader2, ArrowLeft, Sparkles, Ghost } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { ChoiceCard, AlertBanner, Button, Modal } from "../../components/ui";

interface BlockedItem {
  id: string;
  blockedUserId: string;
  reason?: string | null;
  createdAt: string;
  user: {
    id: string;
    displayName: string;
    city?: string | null;
    state?: string | null;
    profession?: string | null;
    avatarUrl?: string | null;
  };
}

export const PrivacySettingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { profile, setProfile, membership } = useAuthStore();
  const [photoVisibility, setPhotoVisibility] = useState(
    profile?.photoVisibility || "MUTUAL_MATCHES_ONLY"
  );
  const [ghostModeEnabled, setGhostModeEnabled] = useState(
    profile?.ghostModeEnabled || false
  );
  const [isGhostPaywallOpen, setIsGhostPaywallOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  // Blocked users query with automatic caching
  const { data: blockedUsers = [], isLoading: loadingBlocked } = useQuery<BlockedItem[]>({
    queryKey: QUERY_KEYS.blockedUsers,
    queryFn: async () => {
      const res = await api.get("/matches/blocked");
      return res.data || [];
    },
  });

  const handleUnblock = async (blockedUserId: string) => {
    setUnblockingId(blockedUserId);
    try {
      await api.post(`/matches/unblock/${blockedUserId}`);
      queryClient.setQueryData<BlockedItem[]>(QUERY_KEYS.blockedUsers, (prev = []) =>
        prev.filter((item) => item.blockedUserId !== blockedUserId)
      );
    } catch (err) {
      console.error("Failed to unblock user:", err);
    } finally {
      setUnblockingId(null);
    }
  };

  const handleToggleGhostMode = () => {
    if (!membership?.canBrowseInGhostMode && !ghostModeEnabled) {
      setIsGhostPaywallOpen(true);
      return;
    }
    setGhostModeEnabled(!ghostModeEnabled);
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await api.patch("/profiles/me/privacy", {
        photoVisibility,
        ghostModeEnabled,
      });
      if (profile) {
        setProfile({
          ...profile,
          photoVisibility,
          ghostModeEnabled,
        });
      }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
      <div>
        <Link
          to="/discover"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Discover
        </Link>

        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Privacy Safeguards</h1>
            <p className="text-xs text-slate-500">Controls and visibility of your photos and identity on EverPride</p>
          </div>
        </div>
      </div>

      {success && (
        <AlertBanner
          variant="success"
          message="Privacy preferences updated successfully."
          onClose={() => setSuccess(false)}
        />
      )}

      {/* Visibility Preferences Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div>
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">
            Photo Visibility Controls
          </h2>
          <div className="space-y-3">
            {[
              {
                id: "ALL_MEMBERS",
                title: "Visible to Verified Members",
                desc: "Any signed-in member can view your photos without requesting permission.",
              },
              {
                id: "MUTUAL_MATCHES_ONLY",
                title: "Mutual Matches Only (Recommended)",
                desc: "Photos automatically unblur only after you and another member mutually accept interest.",
              },
              {
                id: "REQUEST_REQUIRED",
                title: "Require My Approval",
                desc: "Photos are blurred for everyone by default. You receive an unblur request when someone wants to see your photos.",
              },
            ].map((tier) => (
              <ChoiceCard
                key={tier.id}
                selected={photoVisibility === tier.id}
                title={tier.title}
                description={tier.desc}
                onClick={() => setPhotoVisibility(tier.id)}
              />
            ))}
          </div>
        </div>

        {/* Ghost Mode Stealth Card Section */}
        <div className="pt-5 border-t border-slate-100">
          <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 mt-0.5 border border-purple-100">
                <Ghost className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900">Ghost Mode (Stealth Browsing)</h3>
                  <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 font-extrabold text-[10px] uppercase">
                    Pro Supreme
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5 max-w-lg">
                  Browse candidate profiles completely anonymously. Your profile is concealed from public discovery feeds and will only be visible to members you choose to connect with.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleToggleGhostMode}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                ghostModeEnabled ? "bg-rose-600" : "bg-slate-200"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                  ghostModeEnabled ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>

        <div className="pt-4 flex justify-end">
          <Button
            variant="gradient"
            size="md"
            onClick={handleSave}
            isLoading={saving}
          >
            Save Privacy Settings
          </Button>
        </div>
      </div>

      {/* Blocked Accounts Management Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <Ban className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Blocked Members
              </h2>
              <p className="text-xs text-slate-500">
                Accounts you block cannot contact you, send interests, or see your active status
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-bold text-xs">
            {blockedUsers.length}
          </span>
        </div>

        {loadingBlocked ? (
          <div className="py-8 flex flex-col items-center justify-center text-slate-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-brand-600" />
            <span className="text-xs">Loading blocked accounts...</span>
          </div>
        ) : blockedUsers.length === 0 ? (
          <div className="py-8 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-50 text-slate-400 flex items-center justify-center mx-auto mb-2">
              <UserCheck className="w-6 h-6" />
            </div>
            <p className="text-xs font-semibold text-slate-700">No blocked members</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Any member you block from their profile or chat will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {blockedUsers.map((item) => (
              <div
                key={item.id}
                className="py-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-slate-100 overflow-hidden shrink-0">
                    {item.user.avatarUrl ? (
                      <img
                        src={item.user.avatarUrl}
                        alt={item.user.displayName}
                        className="w-full h-full object-cover filter blur-xs"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs font-bold text-slate-400">
                        {item.user.displayName.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold text-slate-900 truncate">
                      {item.user.displayName}
                    </h3>
                    <p className="text-[11px] text-slate-400 truncate">
                      {[item.user.profession, item.user.city].filter(Boolean).join(" • ") || "Blocked member"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleUnblock(item.blockedUserId)}
                  disabled={unblockingId === item.blockedUserId}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-900 bg-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>
                    {unblockingId === item.blockedUserId ? "Unblocking..." : "Unblock"}
                  </span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal: Ghost Mode Paywall */}
      <Modal
        isOpen={isGhostPaywallOpen}
        onClose={() => setIsGhostPaywallOpen(false)}
        icon={<Ghost className="w-6 h-6 text-purple-600" />}
        iconContainerClassName="bg-purple-50 text-purple-600"
        title="Upgrade to Pro Supreme for Ghost Mode"
        description="Ghost Mode allows you to browse members completely privately without appearing in public discovery candidate lists. This VIP feature is exclusively included in Pro Supreme and Premier Lite plans."
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsGhostPaywallOpen(false)}
              className="flex-1"
            >
              Maybe Later
            </Button>
            <Button
              variant="gradient"
              size="sm"
              onClick={() => navigate("/membership/upgrade")}
              className="flex-1"
            >
              <Sparkles className="w-4 h-4 mr-1.5" />
              View VIP Plans
            </Button>
          </>
        }
      />
    </div>
  );
};
