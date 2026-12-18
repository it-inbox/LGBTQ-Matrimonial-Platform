import React, { useState } from "react";
import { formatDisplayDate } from "@everpride/shared";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { QUERY_KEYS } from "../../lib/queryKeys";
import { ActivitySidebar } from "../../components/layout/ActivitySidebar";
import { EmptyActivityState } from "../../components/layout/EmptyActivityState";
import { UnblurHeader } from "../../components/layout/UnblurHeader";
import { UniversalProfileCard } from "../../components/activity/UniversalProfileCard";
import {
  Check,
  X,
  CheckCircle2,
  Clock,
  XCircle,
  Eye,
  EyeOff,
  ShieldBan,
  AlertTriangle,
} from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";

interface UnblurActivityPageProps {
  initialTab?: "received" | "sent";
}

export const UnblurActivityPage: React.FC<UnblurActivityPageProps> = ({
  initialTab = "received",
}) => {
  const queryClient = useQueryClient();
  const [currentTab, setCurrentTab] = useState<"received" | "sent">(initialTab);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PENDING" | "ACCEPTED" | "DECLINED">("ALL");
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Revoke confirmation modal state
  const [revokingRequest, setRevokingRequest] = useState<any | null>(null);

  // Unsend confirmation modal state
  const [unsendPhotoTarget, setUnsendPhotoTarget] = useState<any | null>(null);

  // Sync tab if prop changes
  React.useEffect(() => {
    setCurrentTab(initialTab);
    setStatusFilter("ALL");
  }, [initialTab]);

  // Fetch Received Unblur Requests
  const { data: receivedData, isLoading: isLoadingReceived } = useQuery({
    queryKey: QUERY_KEYS.receivedUnblur,
    queryFn: async () => {
      const res = await api.get("/matches/photo-access/received");
      return res.data;
    },
    enabled: currentTab === "received",
  });

  // Fetch Sent Unblur Requests
  const { data: sentData, isLoading: isLoadingSent } = useQuery({
    queryKey: QUERY_KEYS.sentUnblur,
    queryFn: async () => {
      const res = await api.get("/matches/photo-access/sent");
      return res.data;
    },
    enabled: currentTab === "sent",
  });

  const respondMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "ACCEPTED" | "DECLINED" }) => {
      return api.post(`/matches/photo-access/${id}/respond`, { status });
    },
    onSuccess: (_, variables) => {
      setSuccessToast(
        variables.status === "ACCEPTED"
          ? "Photo request approved! They can now view your original photos."
          : "Photo request declined."
      );
      queryClient.setQueryData(QUERY_KEYS.receivedUnblur, (old: any[]) => {
        if (!Array.isArray(old)) return old;
        return old.map((item) => (item.id === variables.id ? { ...item, status: variables.status } : item));
      });
      setTimeout(() => setSuccessToast(null), 4000);
    },
  });

  const toggleHideMutation = useMutation({
    mutationFn: async ({ id, isHidden }: { id: string; isHidden?: boolean }) => {
      return api.post(`/matches/photo-access/${id}/toggle-hide`, { isHidden });
    },
    onSuccess: (res, variables) => {
      const isNowHidden = res.data?.isHidden;
      setSuccessToast(
        isNowHidden
          ? "Photos temporarily hidden from this member. They will see blurred photos until you unhide."
          : "Photos unhidden. The member can now view your original photos again."
      );
      queryClient.setQueryData(QUERY_KEYS.receivedUnblur, (old: any[]) => {
        if (!Array.isArray(old)) return old;
        return old.map((item) => (item.id === variables.id ? { ...item, isHidden: isNowHidden } : item));
      });
      setTimeout(() => setSuccessToast(null), 4000);
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      return api.post(`/matches/photo-access/${id}/revoke`);
    },
    onSuccess: (_, variables) => {
      setSuccessToast("Photo access completely revoked. They must send a new photo request to view your pictures.");
      setRevokingRequest(null);
      queryClient.setQueryData(QUERY_KEYS.receivedUnblur, (old: any[]) => {
        if (!Array.isArray(old)) return old;
        return old.map((item) => (item.id === variables.id ? { ...item, isRevoked: true, status: "REVOKED" } : item));
      });
      setTimeout(() => setSuccessToast(null), 4000);
    },
  });

  const unsendPhotoMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.post(`/matches/photo-access/${id}/unsend`);
    },
    onSuccess: (_, unsentId) => {
      setSuccessToast("Photo request has been unsent and cancelled.");
      queryClient.setQueryData(QUERY_KEYS.sentUnblur, (old: any[]) => {
        if (!Array.isArray(old)) return old;
        return old.filter((item) => item.id !== unsentId);
      });
      setTimeout(() => setSuccessToast(null), 4000);
    },
  });


  const rawList = currentTab === "received" ? receivedData : sentData;
  const isLoading = currentTab === "received" ? isLoadingReceived : isLoadingSent;

  const filteredList = (rawList || []).filter((item: any) => {
    if (statusFilter === "ALL") return true;
    return item.status === statusFilter;
  });

  const renderStatusBadge = (status: string, isHidden?: boolean, isRevoked?: boolean) => {
    switch (status) {
      case "ACCEPTED":
        if (isHidden) {
          return (
            <Badge variant="warning" icon={<EyeOff className="w-3.5 h-3.5" />}>
              Temporarily Hidden
            </Badge>
          );
        }
        return (
          <Badge variant="success" icon={<CheckCircle2 className="w-3.5 h-3.5" />}>
            Approved
          </Badge>
        );
      case "DECLINED":
        if (isRevoked) {
          return (
            <Badge variant="danger" icon={<ShieldBan className="w-3.5 h-3.5" />}>
              Revoked
            </Badge>
          );
        }
        return (
          <Badge variant="danger" icon={<XCircle className="w-3.5 h-3.5" />}>
            Declined
          </Badge>
        );
      default:
        return (
          <Badge variant="warning" icon={<Clock className="w-3.5 h-3.5" />}>
            Pending
          </Badge>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-0 h-full flex flex-col">
      {successToast && (
        <div className="mb-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 shadow-sm animate-fade-in shrink-0">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          {successToast}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 flex-1 min-h-0">
        <ActivitySidebar activeTab={currentTab} />

        {/* Center Main Content: Stationary filter bar + independently scrollable cards */}
        <main className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
          {/* Standalone Filter Card: completely stationary */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 mb-4 shadow-xs space-y-3.5 shrink-0">
            <UnblurHeader activeTab={currentTab} />

            {/* Quick Status Segmented Filters */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs">
              {(["ALL", "PENDING", "ACCEPTED", "DECLINED"] as const).map((filter) => {
                const count = (rawList || []).filter((item: any) =>
                  filter === "ALL" ? true : item.status === filter
                ).length;
                const isSelected = statusFilter === filter;
                return (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setStatusFilter(filter)}
                    className={`px-3 py-1.5 rounded-full font-semibold shrink-0 cursor-pointer transition-colors ${isSelected
                        ? "bg-slate-900 text-white shadow-2xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                  >
                    {filter === "ALL" ? "All Requests" : filter.charAt(0) + filter.slice(1).toLowerCase()} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* User Cards List: Only cards scrollable, extends to the bottom */}
          <div className="flex-1 overflow-y-auto pr-2 sm:pr-3 space-y-4 pb-6">
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-64 bg-slate-100 rounded-2xl animate-pulse border border-slate-200" />
                ))}
              </div>
            ) : filteredList.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-8 shadow-xs text-center">
                <EmptyActivityState type={currentTab === "received" ? "unblur-received" : "unblur-sent"} />
              </div>
            ) : (
              <div className="space-y-4">
                {filteredList.map((item: any) => {
                  const targetProfile = currentTab === "received" ? item.requester?.profile : item.target?.profile;
                  if (!targetProfile) return null;

                  return (
                    <UniversalProfileCard
                      key={item.id}
                      profile={targetProfile}
                      userId={currentTab === "received" ? item.requester?.id : item.target?.id}
                      showPhotoLock
                      headerStatusLeft={
                        <span>
                          {currentTab === "received" ? "Received on " : "Sent on "}
                          {formatDisplayDate(item.createdAt)}
                        </span>
                      }
                      headerStatusRight={renderStatusBadge(item.status, item.isHidden, item.isRevoked)}
                      actionsFooter={
                        currentTab === "received" ? (
                          item.status === "PENDING" ? (
                            <>
                              <button
                                type="button"
                                disabled={respondMutation.isPending}
                                onClick={() =>
                                  respondMutation.mutate({ id: item.id, status: "ACCEPTED" })
                                }
                                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-1 text-emerald-600 hover:bg-emerald-50 transition-colors font-bold text-xs cursor-pointer disabled:opacity-50 group"
                              >
                                <Check className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
                                <span>Allow Photo</span>
                              </button>
                              <button
                                type="button"
                                disabled={respondMutation.isPending}
                                onClick={() =>
                                  respondMutation.mutate({ id: item.id, status: "DECLINED" })
                                }
                                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-1 text-rose-600 hover:bg-rose-50 transition-colors font-bold text-xs cursor-pointer disabled:opacity-50 group"
                              >
                                <X className="w-4 h-4 text-rose-600 group-hover:scale-110 transition-transform" />
                                <span>Decline</span>
                              </button>
                            </>
                          ) : (
                            <div className="flex-1 flex flex-col sm:flex-row items-center justify-between gap-2 py-2 px-3 bg-slate-50/70 rounded-xl">
                              <div className="text-xs text-slate-600 font-medium text-center sm:text-left">
                                {item.status === "ACCEPTED" ? (
                                  item.isHidden ? (
                                    <span className="text-amber-700 font-semibold flex items-center gap-1.5 justify-center sm:justify-start">
                                      <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                                      <span>Photos temporarily hidden from this member</span>
                                    </span>
                                  ) : (
                                    <span className="text-emerald-700 font-semibold flex items-center gap-1.5 justify-center sm:justify-start">
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                      <span>Photo access active</span>
                                    </span>
                                  )
                                ) : item.isRevoked ? (
                                  <span className="text-rose-700 font-semibold flex items-center gap-1.5 justify-center sm:justify-start">
                                    <ShieldBan className="w-3.5 h-3.5 text-rose-600" />
                                    <span>You revoked photo access for this member.</span>
                                  </span>
                                ) : (
                                  "You declined this photo request."
                                )}
                              </div>

                              {/* Management Actions for ACCEPTED requests */}
                              {item.status === "ACCEPTED" && (
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    disabled={toggleHideMutation.isPending}
                                    onClick={() =>
                                      toggleHideMutation.mutate({
                                        id: item.id,
                                        isHidden: !item.isHidden,
                                      })
                                    }
                                    className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer border ${item.isHidden
                                        ? "bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200"
                                        : "bg-white hover:bg-slate-100 text-slate-700 border-slate-200"
                                      }`}
                                    title={item.isHidden ? "Unhide pictures" : "Temporarily hide pictures"}
                                  >
                                    {item.isHidden ? (
                                      <>
                                        <Eye className="w-3.5 h-3.5 text-amber-600" />
                                        <span>Unhide Pictures</span>
                                      </>
                                    ) : (
                                      <>
                                        <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                                        <span>Temporarily Hide</span>
                                      </>
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    disabled={revokeMutation.isPending}
                                    onClick={() => setRevokingRequest(item)}
                                    className="px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                                    title="Completely revoke photo access"
                                  >
                                    <ShieldBan className="w-3.5 h-3.5 text-rose-600" />
                                    <span>Revoke</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          )
                        ) : (
                          <div className="flex-1 flex flex-col sm:flex-row items-center justify-between gap-2 px-4 py-2">
                            <span className="text-slate-600 font-medium text-xs truncate">
                              {item.status === "ACCEPTED"
                                ? item.isHidden
                                  ? "Member has temporarily hidden their photos."
                                  : "Member approved your request! Their original photos are visible."
                                : item.isRevoked
                                  ? (item.declineCount ?? 0) >= 2
                                    ? "Photo request declined twice."
                                    : "Photo request is declined. Maybe try again in 24 hours."
                                  : item.status === "DECLINED"
                                    ? (item.declineCount ?? 0) >= 2
                                      ? "Photo request declined twice."
                                      : "Photo request is declined. Maybe try again in 24 hours."
                                    : "Waiting for the member to approve photo access."}
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              {renderStatusBadge(item.status, item.isHidden, item.isRevoked)}
                              {item.status === "PENDING" && (
                                <button
                                  type="button"
                                  disabled={unsendPhotoMutation.isPending}
                                  onClick={() => setUnsendPhotoTarget(item)}
                                  className="px-2.5 py-1 rounded-lg text-rose-600 hover:text-rose-700 hover:bg-rose-50 border border-rose-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                                  title="Unsend photo request"
                                >
                                  Unsend
                                </button>
                              )}
                            </div>
                          </div>
                        )
                      }
                    />
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Revoke Confirmation Modal */}
      <Modal
        isOpen={!!revokingRequest}
        onClose={() => setRevokingRequest(null)}
        icon={<ShieldBan className="w-5 h-5 text-rose-600" />}
        iconContainerClassName="bg-rose-50 text-rose-600"
        title="Revoke Photo Access?"
        description={
          <>
            Are you sure you want to revoke photo access for{" "}
            <strong className="text-zinc-800">
              {revokingRequest?.requester?.profile?.displayName || "this member"}
            </strong>
            ? Their access to your pictures will be completely removed and they will have to send another photo request for you to approve.
          </>
        }
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRevokingRequest(null)}
              disabled={revokeMutation.isPending}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => revokeMutation.mutate({ id: revokingRequest.id })}
              isLoading={revokeMutation.isPending}
              className="flex-1"
            >
              Revoke Access
            </Button>
          </>
        }
      />

      {/* Unsend Photo Request Confirmation Modal */}
      <Modal
        isOpen={!!unsendPhotoTarget}
        onClose={() => setUnsendPhotoTarget(null)}
        icon={<AlertTriangle className="w-5 h-5 text-rose-600" />}
        iconContainerClassName="bg-rose-50 text-rose-600"
        title="Unsend Photo Request?"
        description={
          <>
            Are you sure you want to unsend and cancel your photo request to{" "}
            <strong className="text-zinc-800">
              {unsendPhotoTarget?.target?.profile?.displayName || "this member"}
            </strong>
            ? They will no longer see your request in their pending photo approval list.
          </>
        }
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setUnsendPhotoTarget(null)}
              disabled={unsendPhotoMutation.isPending}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                if (unsendPhotoTarget?.id) {
                  unsendPhotoMutation.mutate(unsendPhotoTarget.id);
                  setUnsendPhotoTarget(null);
                }
              }}
              isLoading={unsendPhotoMutation.isPending}
              className="flex-1"
            >
              Yes, Unsend Request
            </Button>
          </>
        }
      />
    </div>
  );
};
