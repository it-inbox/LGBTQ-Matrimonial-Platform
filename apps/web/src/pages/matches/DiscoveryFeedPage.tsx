import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { QUERY_KEYS } from "../../lib/queryKeys";
import { ActivitySidebar } from "../../components/layout/ActivitySidebar";
import {
  Heart,
  Lock,
  Unlock,
  MapPin,
  Briefcase,
  SlidersHorizontal,
  Sparkles,
  CheckCircle,
  Search,
  X,
  Loader2,
  MessageCircle,
  Phone,
  GraduationCap,
  Send,
  MessageSquare,
} from "lucide-react";
import { UniversalProfileCard } from "../../components/activity/UniversalProfileCard";
import { allCountries } from "../../data/countries";
import { Modal, Button, EmptyState } from "../../components/ui";
import { formatActivityStatus } from "@everpride/shared";

const DISCOVERY_SESSION_STORAGE_KEY = "everpride_discovery_session_filters";

interface DiscoverySavedFilters {
  searchQuery?: string;
  activeQuickFilter?: string;
  currentPage?: number;
  appliedFilters?: {
    nationalities: string[];
    religions: string[];
    maritalStatuses: string[];
    minAge: number;
    maxAge: number;
  };
}

const getSavedDiscoveryFilters = (): DiscoverySavedFilters => {
  if (typeof window === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(DISCOVERY_SESSION_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error("Failed to parse saved discovery session filters:", e);
  }
  return {};
};

export const DiscoveryFeedPage: React.FC = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const savedFilters = React.useMemo(() => getSavedDiscoveryFilters(), []);

  const [interestMessage, setInterestMessage] = useState("");
  const [activeModalProfile, setActiveModalProfile] = useState<any | null>(null);
  const [modalType, setModalType] = useState<"interest" | "photo" | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState(savedFilters.searchQuery || "");
  const [appliedSearchQuery, setAppliedSearchQuery] = useState(savedFilters.searchQuery || "");

  const handleExecuteSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAppliedSearchQuery(searchInput.trim());
    setCurrentPage(1);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setAppliedSearchQuery("");
    setCurrentPage(1);
  };
  const [activeQuickFilter, setActiveQuickFilter] = useState<string>(savedFilters.activeQuickFilter || "All");
  const [ignoredProfileIds, setIgnoredProfileIds] = useState<string[]>([]);

  // Draft filter state (inside modal)
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [selectedNationalities, setSelectedNationalities] = useState<string[]>(
    savedFilters.appliedFilters?.nationalities || []
  );
  const [nationalitySearchInput, setNationalitySearchInput] = useState("");
  const [selectedReligions, setSelectedReligions] = useState<string[]>(
    savedFilters.appliedFilters?.religions || []
  );
  const [selectedMaritalStatuses, setSelectedMaritalStatuses] = useState<string[]>(
    savedFilters.appliedFilters?.maritalStatuses || []
  );
  const [filterAgeMin, setFilterAgeMin] = useState<number>(
    savedFilters.appliedFilters?.minAge ?? 18
  );
  const [filterAgeMax, setFilterAgeMax] = useState<number>(
    savedFilters.appliedFilters?.maxAge ?? 60
  );

  // Applied filter state (drives the actual feed query on the page)
  const [appliedFilters, setAppliedFilters] = useState<{
    nationalities: string[];
    religions: string[];
    maritalStatuses: string[];
    minAge: number;
    maxAge: number;
  }>({
    nationalities: savedFilters.appliedFilters?.nationalities || [],
    religions: savedFilters.appliedFilters?.religions || [],
    maritalStatuses: savedFilters.appliedFilters?.maritalStatuses || [],
    minAge: savedFilters.appliedFilters?.minAge ?? 18,
    maxAge: savedFilters.appliedFilters?.maxAge ?? 60,
  });

  const [currentPage, setCurrentPage] = useState<number>(savedFilters.currentPage || 1);

  // Synchronize filter state to sessionStorage whenever it changes
  React.useEffect(() => {
    try {
      const payload: DiscoverySavedFilters = {
        searchQuery: appliedSearchQuery,
        activeQuickFilter,
        currentPage,
        appliedFilters,
      };
      sessionStorage.setItem(DISCOVERY_SESSION_STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      console.error("Failed to save discovery filters to sessionStorage:", e);
    }
  }, [appliedSearchQuery, activeQuickFilter, currentPage, appliedFilters]);

  const toggleFilter = (list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, item: string) => {
    if (list.includes(item)) {
      setList(list.filter((x) => x !== item));
    } else {
      setList([...list, item]);
    }
  };

  // Open modal and sync draft state with currently applied filters
  const openFilterModal = () => {
    setSelectedNationalities([...appliedFilters.nationalities]);
    setSelectedReligions([...appliedFilters.religions]);
    setSelectedMaritalStatuses([...appliedFilters.maritalStatuses]);
    setFilterAgeMin(appliedFilters.minAge);
    setFilterAgeMax(appliedFilters.maxAge);
    setIsFilterModalOpen(true);
  };

  // Fetch matches from NestJS API with database-level multi-select filtering & search
  const { data: feedResult, isLoading, isFetching, error } = useQuery({
    queryKey: [
      "matches-feed",
      currentPage,
      appliedSearchQuery,
      activeQuickFilter,
      [...appliedFilters.nationalities].sort().join(","),
      [...appliedFilters.religions].sort().join(","),
      [...appliedFilters.maritalStatuses].sort().join(","),
      appliedFilters.minAge,
      appliedFilters.maxAge,
    ],
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({
        page: String(currentPage),
        limit: "20",
      });

      if (appliedSearchQuery) params.set("search", appliedSearchQuery);
      if (activeQuickFilter !== "All") params.set("quickFilter", activeQuickFilter);
      if (appliedFilters.nationalities.length > 0) params.set("nationalities", appliedFilters.nationalities.join(","));
      if (appliedFilters.religions.length > 0) params.set("religions", appliedFilters.religions.join(","));
      if (appliedFilters.maritalStatuses.length > 0) params.set("maritalStatuses", appliedFilters.maritalStatuses.join(","));
      if (appliedFilters.minAge > 18) params.set("minAge", String(appliedFilters.minAge));
      if (appliedFilters.maxAge < 60) params.set("maxAge", String(appliedFilters.maxAge));

      const res = await api.get(`/matches/feed?${params.toString()}`, { signal });
      return res.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes cache TTL: navigating between tabs won't re-trigger API/DB calls
    gcTime: 10 * 60 * 1000, // Keep in garbage collection memory for 10 minutes
    refetchOnWindowFocus: false, // Prevent refetching every time the user refocuses the browser window
  });

  const matches = feedResult?.data || (Array.isArray(feedResult) ? feedResult : []);

  // Mutation to send interest
  const sendInterestMutation = useMutation({
    mutationFn: async ({ targetUserId, message }: { targetUserId: string; message?: string }) => {
      return api.post("/matches/interest", { targetUserId, message });
    },
    onSuccess: () => {
      setSuccessToast("Interest request sent privately!");
      closeModal();
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.matchesFeed() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.sentInterests });
      setTimeout(() => setSuccessToast(null), 4000);
    },
    onError: (err: any) => {
      const errData = err.response?.data;
      if (errData?.code === "DAILY_INTEREST_LIMIT_REACHED" || err.response?.status === 403) {
        closeModal();
        navigate("/membership/upgrade");
      } else {
        alert(errData?.message || "Failed to send interest request");
      }
    },
  });

  // Mutation to request photo access
  const requestPhotoMutation = useMutation({
    mutationFn: async (targetUserId: string) => {
      return api.post("/matches/photo-access", { targetUserId });
    },
    onSuccess: () => {
      setSuccessToast("Photo access requested. You'll be notified when approved!");
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.matchesFeed() });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.sentUnblur });
      closeModal();
      setTimeout(() => setSuccessToast(null), 4000);
    },
  });

  const closeModal = () => {
    setActiveModalProfile(null);
    setModalType(null);
    setInterestMessage("");
  };

  const getOutnessBadge = (status: string) => {
    switch (status) {
      case "DISCREET_NOT_OUT":
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
            Discreet
          </span>
        );
      case "OUT_TO_SELECT_FEW":
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
            Out to friends
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
            Openly Out
          </span>
        );
    }
  };

  const calculateAge = (dobString?: string) => {
    if (!dobString) return null;
    const diff = Date.now() - new Date(dobString).getTime();
    return Math.abs(new Date(diff).getUTCFullYear() - 1970);
  };

  // Profile filter for local exclusions (e.g. user dismissed in current session)
  const filteredMatches = matches?.filter((profile: any) => {
    if (ignoredProfileIds.includes(profile.id)) return false;
    return true;
  });

  const activeFilterCount =
    (appliedFilters.nationalities.length > 0 ? 1 : 0) +
    (appliedFilters.religions.length > 0 ? 1 : 0) +
    (appliedFilters.maritalStatuses.length > 0 ? 1 : 0) +
    (appliedFilters.minAge !== 18 || appliedFilters.maxAge !== 60 ? 1 : 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-0 h-full flex flex-col">
      {successToast && (
        <div className="mb-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 shadow-sm animate-fade-in shrink-0">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          {successToast}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 flex-1 min-h-0">
        {/* Left Navigation Sidebar matching Jeevansathi */}
        <ActivitySidebar />

        {/* Center Main Content: Stationary filter bar + independently scrollable cards */}
        <main className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
          {/* Top Search & Filter Bar: completely stationary */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 mb-4 shadow-xs space-y-3 shrink-0">
            <form onSubmit={handleExecuteSearch} className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by Name, City, State, Country, Nationality, Religion, or Profession..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleExecuteSearch();
                  }
                }}
                className="w-full pl-10 pr-28 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-brand-500 text-slate-900 placeholder:text-slate-400"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                {isFetching && (
                  <Loader2 className="w-3.5 h-3.5 text-brand-500 animate-spin mr-0.5" />
                )}
                {searchInput && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer p-1 rounded-md transition-colors"
                    title="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="submit"
                  className="px-3 py-1 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1 shadow-xs"
                  title="Search (or press Enter)"
                >
                  <span>Search</span>
                </button>
              </div>
            </form>

            {/* Quick Filter Pill Buttons */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs">
              <button
                type="button"
                onClick={openFilterModal}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold shrink-0 shadow-xs cursor-pointer transition-colors ${activeFilterCount > 0
                  ? "bg-rose-600 text-white border border-rose-600"
                  : "bg-white border border-slate-200 hover:border-slate-300 text-slate-700"
                  }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="w-4 h-4 rounded-full bg-white text-rose-600 text-[10px] font-extrabold flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {["All", "Nearby", "With Photos", "Recently Active"].map((pill) => (
                <button
                  type="button"
                  key={pill}
                  onClick={() => setActiveQuickFilter(pill)}
                  className={`px-3 py-1.5 rounded-full font-semibold shrink-0 cursor-pointer transition-colors ${activeQuickFilter === pill
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                >
                  {pill}
                </button>
              ))}
            </div>
          </div>

          {/* Feed List Cards container: Only user cards scrollable, extends to the bottom */}
          <div className="flex-1 overflow-y-auto pr-2 sm:pr-3 space-y-4 pb-6">
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-64 sm:h-72 rounded-2xl bg-white border border-slate-200/90 shadow-card flex flex-row overflow-hidden animate-pulse"
                  >
                    {/* Photo skeleton */}
                    <div className="w-36 xs:w-44 sm:w-56 md:w-60 h-full shrink-0 bg-slate-200/70 relative" />
                    {/* Content skeleton */}
                    <div className="p-4 sm:p-6 flex-1 flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="h-4 w-28 bg-slate-200 rounded-md" />
                          <div className="h-4 w-16 bg-slate-100 rounded-full" />
                        </div>
                        <div className="h-5 w-44 bg-slate-200 rounded-md" />
                        <div className="h-3.5 w-32 bg-slate-100 rounded-md" />
                        <div className="space-y-2 pt-2">
                          <div className="h-3 w-48 bg-slate-100 rounded-md" />
                          <div className="h-3 w-40 bg-slate-100 rounded-md" />
                          <div className="h-3 w-36 bg-slate-100 rounded-md" />
                        </div>
                      </div>
                      <div className="h-10 -mx-4 sm:-mx-6 -mb-4 sm:-mb-6 border-t border-slate-100 bg-slate-50/70" />
                    </div>
                  </div>
                ))}
              </div>
            ) : !filteredMatches || filteredMatches.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs">
                <EmptyState
                  icon={<Heart className="w-7 h-7" />}
                  title="No matching profiles found"
                  description="Try loosening your filters or check back soon as more verified members complete onboarding."
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedNationalities([]);
                        setSelectedReligions([]);
                        setSelectedMaritalStatuses([]);
                        setFilterAgeMin(18);
                        setFilterAgeMax(60);
                        setAppliedFilters({
                          nationalities: [],
                          religions: [],
                          maritalStatuses: [],
                          minAge: 18,
                          maxAge: 60,
                        });
                        setCurrentPage(1);
                        setActiveQuickFilter("all");
                      }}
                    >
                      Reset Filters
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="space-y-4">
                {filteredMatches.map((profile: any) => {
                  const activityStatus = formatActivityStatus(profile.lastActiveAt || profile.updatedAt);
                  return (
                    <UniversalProfileCard
                      key={profile.id}
                      profile={profile}
                      userId={profile.userId || profile.id}
                      headerStatusLeft={
                        activityStatus ? (
                          <span className="text-xs font-semibold text-slate-500">
                            {activityStatus.label}
                          </span>
                        ) : undefined
                      }
                      onRequestUnblur={() => {
                        setActiveModalProfile(profile);
                        setModalType("photo");
                      }}
                      actionsFooter={
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveModalProfile(profile);
                              setModalType("interest");
                            }}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-1 text-rose-600 hover:bg-rose-100/60 transition-colors font-bold text-xs cursor-pointer group"
                          >
                            <Send className="w-3.5 h-3.5 text-rose-600 group-hover:scale-110 transition-transform" />
                            <span>Interest</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setIgnoredProfileIds((prev) => [...prev, profile.id]);
                              setSuccessToast(`Ignored ${profile.displayName}`);
                              setTimeout(() => setSuccessToast(null), 3000);
                            }}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-1 text-rose-600 hover:bg-rose-100/60 transition-colors font-bold text-xs cursor-pointer group"
                          >
                            <X className="w-3.5 h-3.5 text-rose-600 group-hover:scale-110 transition-transform" />
                            <span>Ignore</span>
                          </button>
                        </>
                      }
                    />
                  );
                })}

                {/* Feed Pagination Controls */}
                {feedResult?.pagination && (feedResult.pagination.total > 20 || currentPage > 1) && (
                  <div className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-200/90 shadow-xs mt-6 text-xs font-semibold">
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Previous Page
                    </button>
                    <span className="text-slate-500">
                      Page {feedResult.pagination.page} of {Math.ceil(feedResult.pagination.total / feedResult.pagination.limit)} ({feedResult.pagination.total} profiles)
                    </span>
                    <button
                      type="button"
                      disabled={!feedResult.pagination.hasMore}
                      onClick={() => setCurrentPage((p) => p + 1)}
                      className="px-4 py-2 rounded-xl bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Next Page
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Modal: Send Interest */}
      <Modal
        isOpen={modalType === "interest" && !!activeModalProfile}
        onClose={closeModal}
        title={`Express Interest in ${activeModalProfile?.displayName || "Member"}`}
        description="Add a respectful, sincere note to accompany your match request."
        icon={<Heart className="w-5 h-5" />}
        iconVariant="brand"
        footer={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={closeModal}
              disabled={sendInterestMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                sendInterestMutation.mutate({
                  targetUserId: activeModalProfile.userId,
                  message: interestMessage,
                })
              }
              isLoading={sendInterestMutation.isPending}
            >
              Confirm & Send
            </Button>
          </>
        }
      >
        <textarea
          rows={3}
          value={interestMessage}
          onChange={(e) => setInterestMessage(e.target.value)}
          placeholder="Hi, I resonated with your profile and values..."
          className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-brand-500 mb-2"
        />
      </Modal>

      {/* Modal: Request Photo Access */}
      <Modal
        isOpen={modalType === "photo" && !!activeModalProfile}
        onClose={closeModal}
        title="Request Photo Access"
        description={`${activeModalProfile?.displayName || "Member"} has chosen to protect their identity. A private authorization request will be sent to them.`}
        icon={<Unlock className="w-5 h-5" />}
        iconVariant="brand"
        footer={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={closeModal}
              disabled={requestPhotoMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => requestPhotoMutation.mutate(activeModalProfile.userId)}
              isLoading={requestPhotoMutation.isPending}
            >
              Send Unblur Request
            </Button>
          </>
        }
      />

      {/* Modal: Filter Criteria */}
      {isFilterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 animate-scale-in">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  Filter Criteria
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsFilterModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs max-h-[70vh] overflow-y-auto pr-1">
              {/* Nationality Filter (Multi-Select, searchable across entire world) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-bold text-slate-700">
                    Nationality {selectedNationalities.length > 0 && <span className="text-rose-600 font-semibold">({selectedNationalities.length} selected)</span>}
                  </label>
                  {selectedNationalities.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedNationalities([])}
                      className="text-[11px] text-slate-400 hover:text-rose-600 font-medium cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Search Nationality Input with Floating Dropdown Overlay */}
                <div className="relative mb-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={nationalitySearchInput}
                      onChange={(e) => setNationalitySearchInput(e.target.value)}
                      placeholder="Search any nationality in the world (e.g. Indian, Canadian, British)..."
                      className="w-full pl-8 pr-7 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-rose-400 shadow-2xs"
                    />
                    {nationalitySearchInput && (
                      <button
                        type="button"
                        onClick={() => setNationalitySearchInput("")}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Floating Dropdown Overlay (appears over, not in-between) */}
                  {nationalitySearchInput.trim() && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 max-h-56 overflow-y-auto border border-slate-200 rounded-xl bg-white shadow-xl p-1 divide-y divide-slate-100 z-50 animate-fade-in">
                      {allCountries
                        .filter((c) =>
                          c.name.toLowerCase().includes(nationalitySearchInput.toLowerCase())
                        )
                        .slice(0, 35)
                        .map((c) => {
                          const isSelected = selectedNationalities.includes(c.name);
                          return (
                            <button
                              key={c.code}
                              type="button"
                              onClick={() => {
                                toggleFilter(selectedNationalities, setSelectedNationalities, c.name);
                                setNationalitySearchInput("");
                              }}
                              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-between cursor-pointer ${isSelected
                                ? "bg-rose-50 text-rose-700 font-bold"
                                : "text-slate-700 hover:bg-slate-50"
                                }`}
                            >
                              <span>{c.name}</span>
                              {isSelected ? (
                                <span className="text-[10px] text-rose-600 font-bold">Selected</span>
                              ) : (
                                <span className="text-[10px] text-rose-500 font-semibold">+ Add</span>
                              )}
                            </button>
                          );
                        })}
                      {allCountries.filter((c) =>
                        c.name.toLowerCase().includes(nationalitySearchInput.toLowerCase())
                      ).length === 0 && (
                          <div className="p-3 text-center text-xs text-slate-400">
                            No nationality found matching "{nationalitySearchInput}"
                          </div>
                        )}
                    </div>
                  )}
                </div>

                {/* Selected Nationality Tags */}
                {selectedNationalities.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {selectedNationalities.map((nat) => (
                      <span
                        key={nat}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-600 text-white shadow-2xs"
                      >
                        {nat}
                        <button
                          type="button"
                          onClick={() => toggleFilter(selectedNationalities, setSelectedNationalities, nat)}
                          className="hover:text-rose-200 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Religion Filter (Multi-Select, matching Onboarding list) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-bold text-slate-700">
                    Community / Religion {selectedReligions.length > 0 && <span className="text-rose-600 font-semibold">({selectedReligions.length} selected)</span>}
                  </label>
                  {selectedReligions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedReligions([])}
                      className="text-[11px] text-slate-400 hover:text-rose-600 font-medium cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "Christianity",
                    "Islam",
                    "Hinduism",
                    "Buddhism",
                    "Folk Religion / Shinto / Taoism",
                    "Sikhism",
                    "Judaism",
                    "Jainism",
                    "Baháʼí",
                    "Spiritual but not religious",
                    "Atheist / Agnostic",
                    "Other",
                  ].map((rel) => {
                    const isSelected = selectedReligions.includes(rel);
                    return (
                      <button
                        key={rel}
                        type="button"
                        onClick={() => toggleFilter(selectedReligions, setSelectedReligions, rel)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${isSelected
                          ? "bg-rose-600 border-rose-600 text-white font-semibold shadow-xs"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:border-slate-300"
                          }`}
                      >
                        {rel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Marital Status Filter (Multi-Select) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-bold text-slate-700">
                    Marital Status {selectedMaritalStatuses.length > 0 && <span className="text-rose-600 font-semibold">({selectedMaritalStatuses.length} selected)</span>}
                  </label>
                  {selectedMaritalStatuses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedMaritalStatuses([])}
                      className="text-[11px] text-slate-400 hover:text-rose-600 font-medium cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {["Never Married", "Divorced", "Widowed", "Awaiting Divorce", "Annulled"].map((status) => {
                    const isSelected = selectedMaritalStatuses.includes(status);
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => toggleFilter(selectedMaritalStatuses, setSelectedMaritalStatuses, status)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${isSelected
                          ? "bg-rose-600 border-rose-600 text-white font-semibold shadow-xs"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:border-slate-300"
                          }`}
                      >
                        {status}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Combined Age Range Dragger */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="font-bold text-slate-700">Age Range</label>
                  <span className="font-bold text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-full text-xs">
                    {filterAgeMin} – {filterAgeMax} yrs
                  </span>
                </div>

                {/* Visual Combined Dual Range Slider */}
                <div className="relative h-7 flex items-center px-1">
                  {/* Background Track */}
                  <div className="absolute left-1 right-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                    {/* Active highlighted range connector bar */}
                    <div
                      className="absolute top-0 bottom-0 bg-rose-500 rounded-full"
                      style={{
                        left: `${((filterAgeMin - 18) / (60 - 18)) * 100}%`,
                        width: `${((filterAgeMax - filterAgeMin) / (60 - 18)) * 100}%`,
                      }}
                    />
                  </div>

                  {/* Min Age Slider */}
                  <input
                    type="range"
                    min={18}
                    max={60}
                    value={filterAgeMin}
                    onChange={(e) => {
                      const val = Math.min(Number(e.target.value), filterAgeMax);
                      setFilterAgeMin(val);
                    }}
                    style={{ zIndex: filterAgeMin > 50 ? 5 : 3 }}
                    className="absolute left-0 w-full h-2 appearance-none bg-transparent pointer-events-none cursor-pointer
                      [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-rose-600 [&::-webkit-slider-thumb]:shadow-md hover:[&::-webkit-slider-thumb]:scale-110 active:[&::-webkit-slider-thumb]:scale-110
                      [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-rose-600 [&::-moz-range-thumb]:shadow-md hover:[&::-moz-range-thumb]:scale-110 active:[&::-moz-range-thumb]:scale-110"
                  />

                  {/* Max Age Slider */}
                  <input
                    type="range"
                    min={18}
                    max={60}
                    value={filterAgeMax}
                    onChange={(e) => {
                      const val = Math.max(Number(e.target.value), filterAgeMin);
                      setFilterAgeMax(val);
                    }}
                    style={{ zIndex: 4 }}
                    className="absolute left-0 w-full h-2 appearance-none bg-transparent pointer-events-none cursor-pointer
                      [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-rose-600 [&::-webkit-slider-thumb]:shadow-md hover:[&::-webkit-slider-thumb]:scale-110 active:[&::-webkit-slider-thumb]:scale-110
                      [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-rose-600 [&::-moz-range-thumb]:shadow-md hover:[&::-moz-range-thumb]:scale-110 active:[&::-moz-range-thumb]:scale-110"
                  />
                </div>

                <div className="flex justify-between text-[11px] text-slate-400 mt-1 font-medium px-1">
                  <span>18 yrs</span>
                  <span>30 yrs</span>
                  <span>45 yrs</span>
                  <span>60 yrs</span>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center gap-3 pt-5 mt-5 border-t border-slate-100">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSelectedNationalities([]);
                  setNationalitySearchInput("");
                  setSelectedReligions([]);
                  setSelectedMaritalStatuses([]);
                  setFilterAgeMin(18);
                  setFilterAgeMax(60);
                  setAppliedFilters({
                    nationalities: [],
                    religions: [],
                    maritalStatuses: [],
                    minAge: 18,
                    maxAge: 60,
                  });
                  setCurrentPage(1);
                  setIsFilterModalOpen(false);
                }}
                className="w-1/3"
              >
                Reset All
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => {
                  setAppliedFilters({
                    nationalities: [...selectedNationalities],
                    religions: [...selectedReligions],
                    maritalStatuses: [...selectedMaritalStatuses],
                    minAge: filterAgeMin,
                    maxAge: filterAgeMax,
                  });
                  setCurrentPage(1);
                  setIsFilterModalOpen(false);
                }}
                className="w-2/3"
              >
                Apply Criteria {feedResult?.pagination?.total ? `(${feedResult.pagination.total.toLocaleString()} Matches)` : ""}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
