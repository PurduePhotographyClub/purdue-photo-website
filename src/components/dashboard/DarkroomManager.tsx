import PaginatedList from "@/components/dashboard/PaginatedList";
import {
  useReducer,
  useEffect,
  useRef,
  useMemo,
  useCallback
} from "react";
import type { FormEvent, RefObject } from "react";
import AccessUpsellPanel from "@/components/dashboard/AccessUpsellPanel";
import DarkroomScheduleCalendar from "@/components/dashboard/DarkroomScheduleCalendar";
import { fetchApi, readErrorMessage, readJson } from "@/lib/http";
import { createKeyedStateSetter, keyedStateReducer } from "@/lib/reducer-state";

interface Stats {
  totalDeveloped: number;
  c41: number;
  bw: number;
  slide: number;
  topStocks: { name: string; rolls: number }[];
  topDevelopers: { name: string; rolls: number }[];
  format35mm: number;
  format120: number;
}

interface LogEntry {
  id: string;
  userId: string;
  filmStockId: string | null;
  userName: string;
  filmStockName: string;
  process: string;
  format: string;
  rollCount: number;
  isoShotAt: number | null;
  expired: boolean;
  pushPull: number;
  notes: string | null;
  createdAt: string;
}

interface FilmStockOption {
  id: string;
  name: string;
  brand: string | null;
  iso: number | null;
  process: string;
}

interface FilmRequestEntry {
  id: string;
  rollsRequested: number;
  reason: string | null;
  status: "pending" | "fulfilled" | "denied";
  adminNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
  resolvedByName: string | null;
}

interface DarkroomResponse {
  stats: Stats;
  recentLogs?: LogEntry[];
}

interface CreditsResponse {
  remaining?: number | null;
}

interface LogResponse {
  remainingCredits: number;
}

interface Props {
  currentUserId: string;
  userRole: string;
  userTier: string | null;
}

const medals = ["🥇", "🥈", "🥉"];

type Tab = "logs" | "requests" | "schedule";

interface DarkroomManagerState {
  activeTab: Tab;
  stats: Stats | null;
  recentLogs: LogEntry[];
  filmStocks: FilmStockOption[];
  credits: number | null;
  loading: boolean;
  error: string;
  success: string;
  filmStockId: string;
  filmSearch: string;
  showDropdown: boolean;
  format: "35mm" | "120";
  rollCount: number;
  isoShotAt: string;
  expired: boolean;
  pushPull: number;
  notes: string;
  submitting: boolean;
  showAddFilm: boolean;
  newFilmName: string;
  newFilmBrand: string;
  newFilmIso: string;
  newFilmProcess: string;
  addingFilm: boolean;
  editingFilmStock: FilmStockOption | null;
  deleteFilmStockId: string | null;
  deletingFilmStock: boolean;
  deleteLogId: string | null;
  editingLogId: string | null;
  deletingLog: boolean;
  filmRequests: FilmRequestEntry[];
  requestRolls: number;
  requestReason: string;
  submittingRequest: boolean;
}

const initialDarkroomManagerState: DarkroomManagerState = {
  activeTab: "logs",
  stats: null,
  recentLogs: [],
  filmStocks: [],
  credits: null,
  loading: true,
  error: "",
  success: "",
  filmStockId: "",
  filmSearch: "",
  showDropdown: false,
  format: "35mm",
  rollCount: 1,
  isoShotAt: "",
  expired: false,
  pushPull: 0,
  notes: "",
  submitting: false,
  showAddFilm: false,
  newFilmName: "",
  newFilmBrand: "",
  newFilmIso: "",
  newFilmProcess: "C-41",
  addingFilm: false,
  editingFilmStock: null,
  deleteFilmStockId: null,
  deletingFilmStock: false,
  deleteLogId: null,
  editingLogId: null,
  deletingLog: false,
  filmRequests: [],
  requestRolls: 5,
  requestReason: "",
  submittingRequest: false,
};

export default function DarkroomManager(props: Props) {
  const viewModel = useDarkroomManagerViewModel(props);

  if (viewModel.loading) {
    return <DarkroomLoadingSkeleton />;
  }

  return <DarkroomManagerContent viewModel={viewModel} />;
}

function useDarkroomManagerViewModel({ currentUserId, userRole, userTier }: Props) {
  const [state, dispatchState] = useReducer(
    keyedStateReducer<DarkroomManagerState>,
    initialDarkroomManagerState,
  );
  const {
    activeTab,
    stats,
    recentLogs,
    filmStocks,
    credits,
    loading,
    error,
    success,
    filmStockId,
    filmSearch,
    showDropdown,
    format,
    rollCount,
    isoShotAt,
    expired,
    pushPull,
    notes,
    submitting,
    showAddFilm,
    newFilmName,
    newFilmBrand,
    newFilmIso,
    newFilmProcess,
    addingFilm,
    editingFilmStock,
    deleteFilmStockId,
    deletingFilmStock,
    deleteLogId,
    editingLogId,
    deletingLog,
    filmRequests,
    requestRolls,
    requestReason,
    submittingRequest,
  } = state;
  const {
    setActiveTab,
    setStats,
    setRecentLogs,
    setFilmStocks,
    setCredits,
    setLoading,
    setError,
    setSuccess,
    setFilmStockId,
    setFilmSearch,
    setShowDropdown,
    setFormat,
    setRollCount,
    setIsoShotAt,
    setExpired,
    setPushPull,
    setNotes,
    setSubmitting,
    setShowAddFilm,
    setNewFilmName,
    setNewFilmBrand,
    setNewFilmIso,
    setNewFilmProcess,
    setAddingFilm,
    setEditingFilmStock,
    setDeleteFilmStockId,
    setDeletingFilmStock,
    setDeleteLogId,
    setEditingLogId,
    setDeletingLog,
    setFilmRequests,
    setRequestRolls,
    setRequestReason,
    setSubmittingRequest,
  } = useMemo(() => ({
    setActiveTab: createKeyedStateSetter(dispatchState, "activeTab"),
    setStats: createKeyedStateSetter(dispatchState, "stats"),
    setRecentLogs: createKeyedStateSetter(dispatchState, "recentLogs"),
    setFilmStocks: createKeyedStateSetter(dispatchState, "filmStocks"),
    setCredits: createKeyedStateSetter(dispatchState, "credits"),
    setLoading: createKeyedStateSetter(dispatchState, "loading"),
    setError: createKeyedStateSetter(dispatchState, "error"),
    setSuccess: createKeyedStateSetter(dispatchState, "success"),
    setFilmStockId: createKeyedStateSetter(dispatchState, "filmStockId"),
    setFilmSearch: createKeyedStateSetter(dispatchState, "filmSearch"),
    setShowDropdown: createKeyedStateSetter(dispatchState, "showDropdown"),
    setFormat: createKeyedStateSetter(dispatchState, "format"),
    setRollCount: createKeyedStateSetter(dispatchState, "rollCount"),
    setIsoShotAt: createKeyedStateSetter(dispatchState, "isoShotAt"),
    setExpired: createKeyedStateSetter(dispatchState, "expired"),
    setPushPull: createKeyedStateSetter(dispatchState, "pushPull"),
    setNotes: createKeyedStateSetter(dispatchState, "notes"),
    setSubmitting: createKeyedStateSetter(dispatchState, "submitting"),
    setShowAddFilm: createKeyedStateSetter(dispatchState, "showAddFilm"),
    setNewFilmName: createKeyedStateSetter(dispatchState, "newFilmName"),
    setNewFilmBrand: createKeyedStateSetter(dispatchState, "newFilmBrand"),
    setNewFilmIso: createKeyedStateSetter(dispatchState, "newFilmIso"),
    setNewFilmProcess: createKeyedStateSetter(dispatchState, "newFilmProcess"),
    setAddingFilm: createKeyedStateSetter(dispatchState, "addingFilm"),
    setEditingFilmStock: createKeyedStateSetter(dispatchState, "editingFilmStock"),
    setDeleteFilmStockId: createKeyedStateSetter(dispatchState, "deleteFilmStockId"),
    setDeletingFilmStock: createKeyedStateSetter(dispatchState, "deletingFilmStock"),
    setDeleteLogId: createKeyedStateSetter(dispatchState, "deleteLogId"),
    setEditingLogId: createKeyedStateSetter(dispatchState, "editingLogId"),
    setDeletingLog: createKeyedStateSetter(dispatchState, "deletingLog"),
    setFilmRequests: createKeyedStateSetter(dispatchState, "filmRequests"),
    setRequestRolls: createKeyedStateSetter(dispatchState, "requestRolls"),
    setRequestReason: createKeyedStateSetter(dispatchState, "requestReason"),
    setSubmittingRequest: createKeyedStateSetter(dispatchState, "submittingRequest"),
  }), [dispatchState]);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const hasStaffAccess = userRole === "admin" || userRole === "officer";
  const canLog = hasStaffAccess || userTier === "facilities";
  const canSchedule = hasStaffAccess || userTier === "facilities";

  const inputClass = "w-full bg-transparent border border-neutral-800 px-3 py-2.5 text-sm text-neutral-200 placeholder:text-neutral-700 focus:border-neutral-600 focus:outline-none transition-colors";
  const selectClass = "bg-neutral-950 border border-neutral-800 px-3 py-2.5 text-sm text-neutral-200 focus:border-neutral-600 focus:outline-none";

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, stocksRes, creditsRes, requestsRes] = await Promise.all([
        fetchApi("/api/darkroom"),
        fetchApi("/api/darkroom/film-stocks"),
        canLog ? fetchApi("/api/darkroom/credits") : Promise.resolve(null),
        fetchApi("/api/darkroom/requests"),
      ]);

      if (!statsRes.ok) throw new Error("Stats failed");
      const statsData = await readJson<DarkroomResponse>(statsRes);
      setStats(statsData.stats);
      setRecentLogs(statsData.recentLogs || []);

      if (stocksRes.ok) {
        setFilmStocks(await readJson<FilmStockOption[]>(stocksRes));
      }

      if (creditsRes && creditsRes.ok) {
        const creditsData = await readJson<CreditsResponse>(creditsRes);
        setCredits(creditsData.remaining ?? null);
      }

      if (requestsRes.ok) {
        setFilmRequests(await readJson<FilmRequestEntry[]>(requestsRes));
      }
    } catch {
      setError("Failed to load darkroom data. Please refresh.");
    } finally {
      setLoading(false);
    }
  }, [canLog, setCredits, setError, setFilmRequests, setFilmStocks, setLoading, setRecentLogs, setStats]);

  useEffect(() => {
    void fetchAll();
    const handleClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [fetchAll, setShowDropdown]);

  const filteredStocks = useMemo(() => {
    if (!filmSearch.trim()) return filmStocks;
    const q = filmSearch.toLowerCase();
    return filmStocks.filter((s) => s.name.toLowerCase().includes(q));
  }, [filmSearch, filmStocks]);

  const handleEditLog = (log: LogEntry) => {
    setEditingLogId(log.id);
    setFilmStockId(log.filmStockId ?? "");
    setFilmSearch(log.filmStockId ? log.filmStockName : "");
    setFormat(log.format === "120" ? "120" : "35mm");
    setRollCount(log.rollCount);
    setIsoShotAt(log.isoShotAt?.toString() ?? "");
    setExpired(log.expired);
    setPushPull(log.pushPull);
    setNotes(log.notes ?? "");
    setError("");
    setSuccess("");
  };

  const handleSubmitLog = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const isEditing = Boolean(editingLogId);
    if (!filmStockId && !isEditing) { setError("Please select a film stock."); return; }
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      const body: Record<string, unknown> = {
        format,
        rollCount,
        isoShotAt: isoShotAt || null,
        expired,
        pushPull,
        notes: notes || null,
      };
      if (filmStockId) body.filmStockId = filmStockId;
      const res = await fetchApi(isEditing ? `/api/darkroom/${editingLogId}` : "/api/darkroom", {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        if (!isEditing) {
          const data = await readJson<LogResponse>(res);
          setCredits(data.remainingCredits);
        }
        setSuccess(isEditing ? "Development log updated." : "Development logged successfully!");
        resetForm();
        void fetchAll();
      } else {
        setError(await readErrorMessage(res, "Failed to submit log."));
      }
    } catch {
      setError("Failed to submit log. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLog = async () => {
    if (!deleteLogId) return;
    setDeletingLog(true);
    setError("");
    try {
      const res = await fetchApi(`/api/darkroom/${deleteLogId}`, { method: "DELETE" });
      if (res.ok) {
        setSuccess("Log entry deleted.");
        setDeleteLogId(null);
        void fetchAll();
      } else {
        setError(await readErrorMessage(res, "Failed to delete log."));
      }
    } catch {
      setError("Failed to delete log. Please try again.");
    } finally {
      setDeletingLog(false);
    }
  };

  const handleSaveFilmStock = async () => {
    setError("");
    setAddingFilm(true);
    const isEditing = Boolean(editingFilmStock);
    try {
      const res = await fetchApi(
        isEditing ? `/api/darkroom/film-stocks/${editingFilmStock?.id}` : "/api/darkroom/film-stocks",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: newFilmName, brand: newFilmBrand || null, iso: newFilmIso || null, process: newFilmProcess }),
        },
      );
      if (res.ok) {
        const stock = await readJson<FilmStockOption>(res);
        setFilmStocks((prev) => isEditing
          ? prev.map((item) => item.id === stock.id ? stock : item).sort((a, b) => a.name.localeCompare(b.name))
          : [...prev, stock].sort((a, b) => a.name.localeCompare(b.name)));
        setFilmStockId(stock.id);
        setFilmSearch(stock.name);
        setEditingFilmStock(null);
        setNewFilmName("");
        setNewFilmBrand("");
        setNewFilmIso("");
        setShowAddFilm(false);
        setShowDropdown(false);
        setSuccess(isEditing ? "Film stock updated." : "Film stock added!");
      } else {
        setError(await readErrorMessage(res, isEditing ? "Failed to update film stock." : "Failed to add film stock."));
      }
    } catch {
      setError(isEditing ? "Failed to update film stock." : "Failed to add film stock.");
    } finally {
      setAddingFilm(false);
    }
  };

  const handleEditFilmStock = (stock: FilmStockOption) => {
    setEditingFilmStock(stock);
    setNewFilmName(stock.name);
    setNewFilmBrand(stock.brand ?? "");
    setNewFilmIso(stock.iso?.toString() ?? "");
    setNewFilmProcess(stock.process);
    setShowAddFilm(true);
    setShowDropdown(false);
  };

  const handleDeleteFilmStock = async () => {
    if (!deleteFilmStockId) return;
    setDeletingFilmStock(true);
    setError("");
    try {
      const res = await fetchApi(`/api/darkroom/film-stocks/${deleteFilmStockId}`, { method: "DELETE" });
      if (res.ok) {
        setFilmStocks((prev) => prev.filter((stock) => stock.id !== deleteFilmStockId));
        if (filmStockId === deleteFilmStockId) {
          setFilmStockId("");
          setFilmSearch("");
        }
        setEditingFilmStock(null);
        setShowAddFilm(false);
        setDeleteFilmStockId(null);
        setSuccess("Film stock deleted. Existing logs now show No assigned.");
      } else {
        setError(await readErrorMessage(res, "Failed to delete film stock."));
      }
    } catch {
      setError("Failed to delete film stock.");
    } finally {
      setDeletingFilmStock(false);
    }
  };

  const handleCancelFilmStockForm = () => {
    setEditingFilmStock(null);
    setNewFilmName("");
    setNewFilmBrand("");
    setNewFilmIso("");
    setNewFilmProcess("C-41");
    setShowAddFilm(false);
  };

  const handleAddFilmStock = () => {
    setEditingFilmStock(null);
    setNewFilmName("");
    setNewFilmBrand("");
    setNewFilmIso("");
    setNewFilmProcess("C-41");
    setShowAddFilm(true);
    setShowDropdown(false);
  };

  const resetForm = () => {
    setFilmStockId("");
    setFilmSearch("");
    setFormat("35mm");
    setRollCount(1);
    setIsoShotAt("");
    setExpired(false);
    setPushPull(0);
    setNotes("");
    setEditingLogId(null);
  };

  const handleCancelLogEdit = () => {
    resetForm();
    setError("");
  };

  const selectedStock = filmStocks.find((s) => s.id === filmStockId);

  const handleSubmitRequest = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmittingRequest(true);
    try {
      const res = await fetchApi("/api/darkroom/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rollsRequested: requestRolls, reason: requestReason || null }),
      });
      if (res.ok) {
        setSuccess("Film request submitted! An officer will review it soon.");
        setRequestRolls(5);
        setRequestReason("");
        void fetchAll();
      } else {
        setError(await readErrorMessage(res, "Failed to submit request."));
      }
    } catch {
      setError("Failed to submit request. Please try again.");
    } finally {
      setSubmittingRequest(false);
    }
  };

  const hasPendingRequest = filmRequests.some((r) => r.status === "pending");

  return {
    activeTab,
    addingFilm,
    currentUserId,
    canLog,
    canManageFilmStocks: hasStaffAccess,
    canSchedule,
    credits,
    deleteFilmStockId,
    deleteLogId,
    deletingFilmStock,
    deletingLog,
    dropdownRef,
    editingFilmStock,
    editingLogId,
    error,
    expired,
    filmRequests,
    filmSearch,
    filmStockId,
    filteredStocks,
    format,
    handleAddFilmStock,
    handleCancelFilmStockForm,
    handleCancelLogEdit,
    handleDeleteFilmStock,
    handleDeleteLog,
    handleEditFilmStock,
    handleEditLog,
    handleSaveFilmStock,
    handleSubmitLog,
    handleSubmitRequest,
    hasPendingRequest,
    inputClass,
    isoShotAt,
    loading,
    newFilmBrand,
    newFilmIso,
    newFilmName,
    newFilmProcess,
    notes,
    pushPull,
    recentLogs,
    requestReason,
    requestRolls,
    rollCount,
    selectedStock,
    selectClass,
    setActiveTab,
    setDeleteFilmStockId,
    setDeleteLogId,
    setError,
    setExpired,
    setFilmSearch,
    setFilmStockId,
    setFormat,
    setIsoShotAt,
    setNewFilmBrand,
    setNewFilmIso,
    setNewFilmName,
    setNewFilmProcess,
    setNotes,
    setPushPull,
    setRequestReason,
    setRequestRolls,
    setRollCount,
    setShowAddFilm,
    setShowDropdown,
    setSuccess,
    showAddFilm,
    showDropdown,
    stats,
    submitting,
    submittingRequest,
    success,
    userRole,
  };
}

function DarkroomManagerContent({ viewModel }: { viewModel: ReturnType<typeof useDarkroomManagerViewModel> }) {
  const {
    activeTab,
    addingFilm,
    canLog,
    canManageFilmStocks,
    canSchedule,
    credits,
    deleteFilmStockId,
    deleteLogId,
    deletingFilmStock,
    deletingLog,
    dropdownRef,
    error,
    editingFilmStock,
    editingLogId,
    expired,
    filmRequests,
    filmSearch,
    filmStockId,
    filteredStocks,
    format,
    handleAddFilmStock,
    handleCancelFilmStockForm,
    handleCancelLogEdit,
    handleDeleteFilmStock,
    handleDeleteLog,
    handleEditFilmStock,
    handleEditLog,
    handleSaveFilmStock,
    handleSubmitLog,
    handleSubmitRequest,
    hasPendingRequest,
    inputClass,
    isoShotAt,
    newFilmBrand,
    newFilmIso,
    newFilmName,
    newFilmProcess,
    notes,
    pushPull,
    recentLogs,
    requestReason,
    requestRolls,
    rollCount,
    selectedStock,
    selectClass,
    setActiveTab,
    setDeleteFilmStockId,
    setDeleteLogId,
    setError,
    setExpired,
    setFilmSearch,
    setFilmStockId,
    setFormat,
    setIsoShotAt,
    setNewFilmBrand,
    setNewFilmIso,
    setNewFilmName,
    setNewFilmProcess,
    setNotes,
    setPushPull,
    setRequestReason,
    setRequestRolls,
    setRollCount,
    setShowAddFilm,
    setShowDropdown,
    setSuccess,
    showAddFilm,
    showDropdown,
    stats,
    submitting,
    submittingRequest,
    success,
    userRole,
  } = viewModel;

  return (
    <div className="space-y-8">
      <StatusMessages error={error} success={success} />
      <RollCreditsBanner
        activeTab={activeTab}
        credits={credits}
        onRequestRolls={() => {
          setActiveTab("requests");
          setError("");
          setSuccess("");
        }}
      />
      <DarkroomTabs
        activeTab={activeTab}
        hasPendingRequest={hasPendingRequest}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setError("");
          setSuccess("");
        }}
      />

      {activeTab === "schedule" ? (
        <DarkroomScheduleCalendar canSchedule={canSchedule} />
      ) : activeTab === "requests" ? (
        <FilmRequestsPanel
          canLog={canLog}
          filmRequests={filmRequests}
          hasPendingRequest={hasPendingRequest}
          inputClass={inputClass}
          requestReason={requestReason}
          requestRolls={requestRolls}
          submittingRequest={submittingRequest}
          onRequestReasonChange={setRequestReason}
          onRequestRollsChange={setRequestRolls}
          onSubmitRequest={handleSubmitRequest}
        />
      ) : (
        <>
          <DevelopmentStats stats={stats} />
          <DevelopmentLogPanel
            addingFilm={addingFilm}
            canLog={canLog}
            canManageFilmStocks={canManageFilmStocks}
            dropdownRef={dropdownRef}
            editingFilmStock={editingFilmStock}
            editingLogId={editingLogId}
            expired={expired}
            filmSearch={filmSearch}
            filmStockId={filmStockId}
            filteredStocks={filteredStocks}
            format={format}
            inputClass={inputClass}
            isoShotAt={isoShotAt}
            newFilmBrand={newFilmBrand}
            newFilmIso={newFilmIso}
            newFilmName={newFilmName}
            newFilmProcess={newFilmProcess}
            notes={notes}
            pushPull={pushPull}
            rollCount={rollCount}
            selectedStock={selectedStock}
            selectClass={selectClass}
            showAddFilm={showAddFilm}
            showDropdown={showDropdown}
            submitting={submitting}
            onAddFilmStock={handleSaveFilmStock}
            onExpiredChange={setExpired}
            onFilmBrandChange={setNewFilmBrand}
            onFilmIsoChange={setNewFilmIso}
            onFilmNameChange={setNewFilmName}
            onFilmProcessChange={setNewFilmProcess}
            onFilmSearchChange={(value) => {
              setFilmSearch(value);
              setFilmStockId("");
              setShowDropdown(true);
            }}
            onFormatChange={setFormat}
            onHideAddFilm={handleCancelFilmStockForm}
            onCancelLogEdit={handleCancelLogEdit}
            onIsoShotAtChange={setIsoShotAt}
            onNotesChange={setNotes}
            onOpenAddFilm={handleAddFilmStock}
            onPushPullChange={setPushPull}
            onRollCountChange={setRollCount}
            onSelectStock={(stock) => {
              setFilmStockId(stock.id);
              setFilmSearch(stock.name);
              setShowDropdown(false);
            }}
            onEditFilmStock={handleEditFilmStock}
            onDeleteFilmStock={(stock) => setDeleteFilmStockId(stock.id)}
            onShowDropdownChange={setShowDropdown}
            onSubmitLog={handleSubmitLog}
          />
          <RecentDevelopmentLogs
            currentUserId={viewModel.currentUserId}
            recentLogs={recentLogs}
            userRole={userRole}
            onEditLog={handleEditLog}
            onDeleteLog={setDeleteLogId}
          />
        </>
      )}
      <DeleteLogModal
        deleteLogId={deleteLogId}
        deletingLog={deletingLog}
        onCancel={() => setDeleteLogId(null)}
        onDelete={handleDeleteLog}
      />
      <DeleteFilmStockModal
        deleteFilmStockId={deleteFilmStockId}
        deletingFilmStock={deletingFilmStock}
        onCancel={() => setDeleteFilmStockId(null)}
        onDelete={handleDeleteFilmStock}
      />
    </div>
  );
}

function DarkroomLoadingSkeleton() {
  return (
    <div className="space-y-6">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="bg-white/[0.02] border border-neutral-800 p-6 animate-pulse">
          <div className="h-4 bg-neutral-800 rounded w-1/3 mb-4" />
          <div className="h-20 bg-neutral-800/50 rounded" />
        </div>
      ))}
    </div>
  );
}

function StatusMessages({ error, success }: { error: string; success: string }) {
  return (
    <>
      {error && <p className="text-xs text-red-400 bg-red-900/10 border border-red-900/30 px-4 py-3">{error}</p>}
      {success && <p className="text-xs text-green-400 bg-green-900/10 border border-green-900/30 px-4 py-3">{success}</p>}
    </>
  );
}

interface RollCreditsBannerProps {
  activeTab: Tab;
  credits: number | null;
  onRequestRolls: () => void;
}

function RollCreditsBanner({ activeTab, credits, onRequestRolls }: RollCreditsBannerProps) {
  if (credits === null) return null;

  return (
    <section aria-label="Roll credits" className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-4 border border-neutral-800 bg-neutral-950/50 p-4 sm:p-5 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-5">
      <div
        aria-label={`${credits} roll credits remaining`}
        className={`flex size-16 items-center justify-center border text-3xl font-bold leading-none tabular-nums ${
          credits <= 3 ? "border-red-500/50 bg-red-900/10 text-red-400" : "border-neutral-700 bg-neutral-900/50 text-neutral-100"
        }`}
      >
        {credits}
      </div>
      <div className="min-w-0">
        <h2 className="mb-1 text-[10px] uppercase tracking-[0.2em] text-neutral-500">Roll Credits</h2>
        <p className={`text-sm font-bold ${credits <= 3 ? "text-red-400" : "text-neutral-100"}`}>
          {credits <= 0 ? "No rolls remaining" : credits <= 5 ? "Low balance" : "Rolls available"}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-neutral-500">
          {credits <= 5
            ? activeTab === "requests"
              ? "Use the form below to request more rolls."
              : "Request more rolls before your next development."
            : "Ready to log your next development."}
        </p>
      </div>
      {credits <= 5 && activeTab !== "requests" && (
        <button type="button"
          onClick={onRequestRolls}
          className="col-span-2 inline-flex min-h-11 items-center justify-center gap-3 border border-white bg-white px-4 py-2.5 text-[10px] uppercase tracking-[0.15em] text-black transition-colors hover:bg-neutral-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-400 lg:col-span-1"
        >
          Request Rolls
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-4 shrink-0">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-6-6 6 6-6 6" />
          </svg>
        </button>
      )}
    </section>
  );
}

interface DarkroomTabsProps {
  activeTab: Tab;
  hasPendingRequest: boolean;
  onSelectTab: (tab: Tab) => void;
}

function DarkroomTabs({ activeTab, hasPendingRequest, onSelectTab }: DarkroomTabsProps) {
  return (
    <div role="group" aria-label="Darkroom views" data-dashboard-tabs className="flex flex-wrap gap-1 border-b border-neutral-800">
      {(["logs", "schedule", "requests"] as const).map((tab) => (
        <button type="button"
          key={tab}
          aria-pressed={activeTab === tab}
          onClick={() => onSelectTab(tab)}
          className={`px-5 py-2.5 text-[10px] tracking-[0.15em] uppercase transition-colors border-b-2 -mb-px ${
            activeTab === tab
              ? "border-neutral-400 text-neutral-200"
              : "border-transparent text-neutral-600 hover:text-neutral-400"
          }`}
        >
          {tab === "logs" ? "Development" : tab === "schedule" ? "Schedule" : "Film Requests"}
          {tab === "requests" && hasPendingRequest && (
            <span className="ml-2 inline-block size-1.5 bg-amber-400 rounded-full" />
          )}
        </button>
      ))}
    </div>
  );
}

interface FilmRequestsPanelProps {
  canLog: boolean;
  filmRequests: FilmRequestEntry[];
  hasPendingRequest: boolean;
  inputClass: string;
  requestReason: string;
  requestRolls: number;
  submittingRequest: boolean;
  onRequestReasonChange: (value: string) => void;
  onRequestRollsChange: (value: number) => void;
  onSubmitRequest: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
}

function FilmRequestsPanel({
  canLog,
  filmRequests,
  hasPendingRequest,
  inputClass,
  requestReason,
  requestRolls,
  submittingRequest,
  onRequestReasonChange,
  onRequestRollsChange,
  onSubmitRequest,
}: FilmRequestsPanelProps) {
  return (
    <div className="space-y-8">
      {canLog && !hasPendingRequest && (
        <div className="bg-white/[0.02] border border-neutral-800 p-6">
          <p className="text-[9px] tracking-[0.3em] uppercase text-neutral-600 mb-5">Request More Film Rolls</p>
          <form onSubmit={onSubmitRequest} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label htmlFor="DarkroomManager-number-of-rolls" className="block text-[10px] tracking-wider uppercase text-neutral-600 mb-1.5">Number of Rolls</label>
                <input id="DarkroomManager-number-of-rolls"
                  type="number"
                  min={1}
                  max={50}
                  value={requestRolls}
                  onChange={(e) => onRequestRollsChange(parseInt(e.target.value) || 1)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="DarkroomManager-reason-optional" className="block text-[10px] tracking-wider uppercase text-neutral-600 mb-1.5">Reason (optional)</label>
                <input id="DarkroomManager-reason-optional" aria-label="Why do you need more rolls?"
                  type="text"
                  placeholder="Why do you need more rolls?"
                  value={requestReason}
                  onChange={(e) => onRequestReasonChange(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={submittingRequest}
              className="px-6 py-2.5 bg-white text-black text-[10px] tracking-[0.15em] uppercase hover:bg-neutral-200 transition-colors disabled:opacity-50"
            >
              {submittingRequest ? "Submitting" : "Submit Request"}
            </button>
          </form>
        </div>
      )}

      {hasPendingRequest && (
        <div className="bg-amber-900/10 border border-amber-900/30 px-4 py-3">
          <p className="text-xs text-amber-400">You have a pending request. Please wait for it to be reviewed before submitting another.</p>
        </div>
      )}

      {!canLog && (
        <AccessUpsellPanel
          eyebrow="Darkroom unlock"
          title="Request film rolls"
          description="Darkroom access lets you request film rolls and keep your workflow moving through the club lab."
          ctaLabel="Buy Membership"
        />
      )}

      <div>
        <p className="text-[9px] tracking-[0.3em] uppercase text-neutral-600 mb-4">Your Requests</p>
        {filmRequests.length === 0 ? (
          <p className="text-xs text-neutral-700">No film requests yet.</p>
        ) : (
          <PaginatedList items={filmRequests} label="Your film requests">
            {(pageItems) => (
              <div className="space-y-2">
                {pageItems.map((req) => (
                  <FilmRequestCard key={req.id} request={req} />
                ))}
              </div>
            )}
          </PaginatedList>
        )}
      </div>
    </div>
  );
}

function FilmRequestCard({ request }: { request: FilmRequestEntry }) {
  return (
    <div className="bg-white/[0.02] border border-neutral-800 p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <span className="text-sm text-neutral-200">{request.rollsRequested} roll{request.rollsRequested !== 1 ? "s" : ""}</span>
          <span className={`text-[9px] px-1.5 py-0.5 border uppercase tracking-wider ${
            request.status === "pending"
              ? "border-amber-800 text-amber-400 bg-amber-900/20"
              : request.status === "fulfilled"
              ? "border-green-800 text-green-400 bg-green-900/20"
              : "border-red-800 text-red-400 bg-red-900/20"
          }`}>
            {request.status === "fulfilled" ? "accepted" : request.status}
          </span>
        </div>
        <span className="text-[10px] text-neutral-700">{new Date(request.createdAt).toLocaleDateString()}</span>
      </div>
      {request.reason && (
        <p className="text-[10px] text-neutral-500 mb-1">Reason: {request.reason}</p>
      )}
      {request.adminNote && (
        <p className="text-[10px] text-neutral-400 italic">Note: {request.adminNote}</p>
      )}
      {request.resolvedAt && (
        <p className="text-[10px] text-neutral-700 mt-1">
          Resolved {new Date(request.resolvedAt).toLocaleDateString()}
          {request.resolvedByName && ` by ${request.resolvedByName}`}
        </p>
      )}
    </div>
  );
}

function DevelopmentStats({ stats }: { stats: Stats | null }) {
  const topStocks = stats?.topStocks ?? [];
  const topDevelopers = stats?.topDevelopers ?? [];
  const totalFormatRolls = (stats?.format35mm ?? 0) + (stats?.format120 ?? 0);
  const pct35 = totalFormatRolls > 0 ? Math.round(((stats?.format35mm ?? 0) / totalFormatRolls) * 100) : 0;
  const pct120 = totalFormatRolls > 0 ? 100 - pct35 : 0;

  return (
    <div>
      <p className="text-[9px] tracking-[0.3em] uppercase text-neutral-600 mb-4">Film Developed Since Fall 2025</p>

      <div className="grid grid-cols-1 gap-3 mb-6 sm:grid-cols-2 md:grid-cols-4">
        <StatCard label="Total Developed" value={stats?.totalDeveloped ?? 0} helper="C-41 + B&W + Slide" />
        <StatCard label="C-41" value={stats?.c41 ?? 0} />
        <StatCard label="B&W" value={stats?.bw ?? 0} />
        <StatCard label="E-6 / Slide" value={stats?.slide ?? 0} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <LeaderboardCard
          emptyLabel="No data yet"
          label="Top 5 Film Stocks"
          rows={topStocks.map((stock, index) => ({
            key: stock.name,
            label: stock.name,
            prefix: `#${index + 1}`,
            value: `${stock.rolls} rolls`,
          }))}
        />
        <LeaderboardCard
          emptyLabel="No data yet"
          label="Top Developers"
          rows={topDevelopers.map((developer, index) => ({
            key: developer.name,
            label: developer.name,
            prefix: medals[index] || "  ",
            value: `${developer.rolls} rolls`,
          }))}
        />
        <FormatBreakdownCard
          pct120={pct120}
          pct35={pct35}
          stats={stats}
          totalFormatRolls={totalFormatRolls}
        />
      </div>
    </div>
  );
}

function StatCard({ label, value, helper }: { label: string; value: number; helper?: string }) {
  return (
    <div className="bg-white/[0.02] border border-neutral-800 p-5">
      <p className="text-[9px] tracking-[0.3em] uppercase text-neutral-600 mb-1">{label}</p>
      <p className="text-3xl text-neutral-100 font-light" style={{ fontFamily: "'Playfair Display', serif" }}>{value}</p>
      {helper && <p className="text-[9px] text-neutral-700 mt-1">{helper}</p>}
    </div>
  );
}

interface LeaderboardCardProps {
  emptyLabel: string;
  label: string;
  rows: { key: string; label: string; prefix: string; value: string }[];
}

function LeaderboardCard({ emptyLabel, label, rows }: LeaderboardCardProps) {
  return (
    <div className="bg-white/[0.02] border border-neutral-800 p-5">
      <p className="text-[9px] tracking-[0.3em] uppercase text-neutral-600 mb-4">{label}</p>
      {rows.length === 0 ? (
        <p className="text-xs text-neutral-700">{emptyLabel}</p>
      ) : (
        <div className="space-y-2">
          {rows.map((row) => (
            <div key={row.key} className="flex justify-between items-center py-1.5 border-b border-neutral-800/50 last:border-0">
              <span className="text-xs text-neutral-400"><span className="text-neutral-600 mr-2">{row.prefix}</span>{row.label}</span>
              <span className="text-xs text-neutral-500">{row.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface FormatBreakdownCardProps {
  pct120: number;
  pct35: number;
  stats: Stats | null;
  totalFormatRolls: number;
}

function FormatBreakdownCard({ pct120, pct35, stats, totalFormatRolls }: FormatBreakdownCardProps) {
  return (
    <div className="bg-white/[0.02] border border-neutral-800 p-5">
      <p className="text-[9px] tracking-[0.3em] uppercase text-neutral-600 mb-4">35mm vs Medium Format</p>
      {totalFormatRolls === 0 ? (
        <p className="text-xs text-neutral-700">No data yet</p>
      ) : (
        <div className="space-y-3">
          <FormatProgress label="35mm" pct={pct35} rolls={stats?.format35mm ?? 0} tone="light" />
          <FormatProgress label="120 Medium Format" pct={pct120} rolls={stats?.format120 ?? 0} tone="medium" />
        </div>
      )}
    </div>
  );
}

function FormatProgress({ label, pct, rolls, tone }: { label: string; pct: number; rolls: number; tone: "light" | "medium" }) {
  return (
    <div>
      <div className="flex justify-between text-[10px] text-neutral-500 mb-1">
        <span>{label}</span>
        <span>{rolls} ({pct}%)</span>
      </div>
      <div className="h-2 bg-neutral-800 overflow-hidden">
        <div className={`h-full transition-all ${tone === "light" ? "bg-neutral-400" : "bg-neutral-600"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

interface DevelopmentLogPanelProps {
  addingFilm: boolean;
  canLog: boolean;
  canManageFilmStocks: boolean;
  dropdownRef: RefObject<HTMLDivElement | null>;
  editingFilmStock: FilmStockOption | null;
  editingLogId: string | null;
  expired: boolean;
  filmSearch: string;
  filmStockId: string;
  filteredStocks: FilmStockOption[];
  format: DarkroomManagerState["format"];
  inputClass: string;
  isoShotAt: string;
  newFilmBrand: string;
  newFilmIso: string;
  newFilmName: string;
  newFilmProcess: string;
  notes: string;
  pushPull: number;
  rollCount: number;
  selectedStock: FilmStockOption | undefined;
  selectClass: string;
  showAddFilm: boolean;
  showDropdown: boolean;
  submitting: boolean;
  onAddFilmStock: () => void | Promise<void>;
  onExpiredChange: (value: boolean) => void;
  onFilmBrandChange: (value: string) => void;
  onFilmIsoChange: (value: string) => void;
  onFilmNameChange: (value: string) => void;
  onFilmProcessChange: (value: string) => void;
  onFilmSearchChange: (value: string) => void;
  onFormatChange: (value: DarkroomManagerState["format"]) => void;
  onCancelLogEdit: () => void;
  onHideAddFilm: () => void;
  onIsoShotAtChange: (value: string) => void;
  onNotesChange: (value: string) => void;
  onOpenAddFilm: () => void;
  onPushPullChange: (value: number) => void;
  onRollCountChange: (value: number) => void;
  onSelectStock: (stock: FilmStockOption) => void;
  onEditFilmStock: (stock: FilmStockOption) => void;
  onDeleteFilmStock: (stock: FilmStockOption) => void;
  onShowDropdownChange: (value: boolean) => void;
  onSubmitLog: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
}

function DevelopmentLogPanel({
  addingFilm,
  canLog,
  canManageFilmStocks,
  dropdownRef,
  editingFilmStock,
  editingLogId,
  expired,
  filmSearch,
  filmStockId,
  filteredStocks,
  format,
  inputClass,
  isoShotAt,
  newFilmBrand,
  newFilmIso,
  newFilmName,
  newFilmProcess,
  notes,
  pushPull,
  rollCount,
  selectedStock,
  selectClass,
  showAddFilm,
  showDropdown,
  submitting,
  onAddFilmStock,
  onExpiredChange,
  onFilmBrandChange,
  onFilmIsoChange,
  onFilmNameChange,
  onFilmProcessChange,
  onFilmSearchChange,
  onFormatChange,
  onCancelLogEdit,
  onHideAddFilm,
  onIsoShotAtChange,
  onNotesChange,
  onOpenAddFilm,
  onPushPullChange,
  onRollCountChange,
  onSelectStock,
  onEditFilmStock,
  onDeleteFilmStock,
  onShowDropdownChange,
  onSubmitLog,
}: DevelopmentLogPanelProps) {
  if (!canLog && !editingLogId) {
    return (
      <AccessUpsellPanel
        eyebrow="Facilities unlock"
        title="Log film development"
        description="Facilities access unlocks roll credits, development logs, and darkroom activity tracking for your film work."
        ctaLabel="Buy Facilities"
      />
    );
  }

  return (
    <div className="bg-white/[0.02] border border-neutral-800 p-6">
      <div className="flex items-center justify-between mb-5">
        <p className="text-[9px] tracking-[0.3em] uppercase text-neutral-600">Log Development</p>
      </div>

      <form onSubmit={onSubmitLog} className="space-y-4">
        <FilmStockPicker
          dropdownRef={dropdownRef}
          filmSearch={filmSearch}
          filteredStocks={filteredStocks}
          inputClass={inputClass}
          canManageFilmStocks={canManageFilmStocks}
          showDropdown={showDropdown}
          onAddNew={onOpenAddFilm}
          onEditFilmStock={onEditFilmStock}
          onDeleteFilmStock={onDeleteFilmStock}
          onSearchChange={onFilmSearchChange}
          onSelectStock={onSelectStock}
          onShowDropdownChange={onShowDropdownChange}
        />

        {showAddFilm && (
          <AddFilmStockForm
            addingFilm={addingFilm}
            editingFilmStock={editingFilmStock}
            inputClass={inputClass}
            newFilmBrand={newFilmBrand}
            newFilmIso={newFilmIso}
            newFilmName={newFilmName}
            newFilmProcess={newFilmProcess}
            selectClass={selectClass}
            onAddFilmStock={onAddFilmStock}
            onCancel={onHideAddFilm}
            onFilmBrandChange={onFilmBrandChange}
            onFilmIsoChange={onFilmIsoChange}
            onFilmNameChange={onFilmNameChange}
            onFilmProcessChange={onFilmProcessChange}
          />
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <p className="block text-[10px] tracking-wider uppercase text-neutral-600 mb-1.5">Format</p>
            <div className="flex gap-2">
              {(["35mm", "120"] as const).map((option) => (
                <button type="button" key={option} onClick={() => onFormatChange(option)}
                  className={`flex-1 py-2.5 text-xs tracking-wider uppercase border transition-colors ${format === option ? "border-neutral-400 text-neutral-200 bg-white/5" : "border-neutral-800 text-neutral-600 hover:text-neutral-400"}`}>
                  {option}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="DarkroomManager-log-number-of-rolls" className="block text-[10px] tracking-wider uppercase text-neutral-600 mb-1.5">Number of Rolls</label>
            <input id="DarkroomManager-log-number-of-rolls" type="number" min={1} max={50} value={rollCount} onChange={(e) => onRollCountChange(parseInt(e.target.value) || 1)} className={inputClass} />
            <p className="text-[10px] text-neutral-700 mt-1">This will use {rollCount} roll credit{rollCount !== 1 ? "s" : ""}.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label htmlFor="DarkroomManager-iso-shot-at" className="block text-[10px] tracking-wider uppercase text-neutral-600 mb-1.5">ISO Shot At</label>
            <input id="DarkroomManager-iso-shot-at" type="number" placeholder={selectedStock?.iso ? `Default: ${selectedStock.iso}` : "Optional"} value={isoShotAt} onChange={(e) => onIsoShotAtChange(e.target.value)} className={inputClass} />
          </div>
          <div>
            <p className="block text-[10px] tracking-wider uppercase text-neutral-600 mb-1.5">Expired Film</p>
            <button type="button" onClick={() => onExpiredChange(!expired)}
              className={`w-full py-2.5 text-xs tracking-wider uppercase border transition-colors ${expired ? "border-amber-700 text-amber-400 bg-amber-950/20" : "border-neutral-800 text-neutral-600 hover:text-neutral-400"}`}>
              {expired ? "Yes, Expired" : "No"}
            </button>
          </div>
          <div>
            <label htmlFor="DarkroomManager-push-pull" className="block text-[10px] tracking-wider uppercase text-neutral-600 mb-1.5">Push/Pull (stops)</label>
            <div className="flex items-center gap-3">
              <input id="DarkroomManager-push-pull" type="range" min={-5} max={5} value={pushPull} onChange={(e) => onPushPullChange(parseInt(e.target.value))} className="flex-1 accent-neutral-400" />
              <span className={`text-sm w-8 text-center ${pushPull === 0 ? "text-neutral-600" : pushPull > 0 ? "text-green-400" : "text-blue-400"}`}>
                {pushPull > 0 ? `+${pushPull}` : pushPull}
              </span>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="DarkroomManager-notes-optional" className="block text-[10px] tracking-wider uppercase text-neutral-600 mb-1.5">Notes (optional)</label>
          <input id="DarkroomManager-notes-optional" aria-label="Any extra details" type="text" placeholder="Any extra details" value={notes} onChange={(e) => onNotesChange(e.target.value)} className={inputClass} />
        </div>

        <button type="submit" disabled={submitting || (!filmStockId && !editingLogId)}
          className="px-6 py-2.5 bg-white text-black text-[10px] tracking-[0.15em] uppercase hover:bg-neutral-200 transition-colors disabled:opacity-50">
          {submitting ? "Saving" : editingLogId ? "Save Log Changes" : "Submit Log"}
        </button>
        {editingLogId && (
          <button type="button" onClick={onCancelLogEdit} className="ml-3 text-[10px] text-neutral-600 hover:text-white transition-colors">
            Cancel log edit
          </button>
        )}
      </form>
    </div>
  );
}

interface FilmStockPickerProps {
  canManageFilmStocks: boolean;
  dropdownRef: RefObject<HTMLDivElement | null>;
  filmSearch: string;
  filteredStocks: FilmStockOption[];
  inputClass: string;
  showDropdown: boolean;
  onAddNew: () => void;
  onEditFilmStock: (stock: FilmStockOption) => void;
  onDeleteFilmStock: (stock: FilmStockOption) => void;
  onSearchChange: (value: string) => void;
  onSelectStock: (stock: FilmStockOption) => void;
  onShowDropdownChange: (value: boolean) => void;
}

function FilmStockPicker({
  canManageFilmStocks,
  dropdownRef,
  filmSearch,
  filteredStocks,
  inputClass,
  showDropdown,
  onAddNew,
  onEditFilmStock,
  onDeleteFilmStock,
  onSearchChange,
  onSelectStock,
  onShowDropdownChange,
}: FilmStockPickerProps) {
  return (
    <div ref={dropdownRef} className="relative">
      <label htmlFor="DarkroomManager-film-stock" className="block text-[10px] tracking-wider uppercase text-neutral-600 mb-1.5">Film Stock</label>
      <input id="DarkroomManager-film-stock" aria-label="Start typing to search"
        type="text"
        placeholder="Start typing to search"
        value={filmSearch}
        onChange={(e) => onSearchChange(e.target.value)}
        onFocus={() => onShowDropdownChange(true)}
        className={inputClass}
      />
      {showDropdown && (
        <div className="absolute z-20 left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-neutral-950 border border-neutral-800 shadow-lg">
          {filteredStocks.length === 0 ? (
            <p className="px-3 py-2 text-xs text-neutral-600">No matches</p>
          ) : (
            filteredStocks.map((stock) => (
              <div key={stock.id} className="flex items-center border-b border-neutral-900 last:border-0">
                <button
                  type="button"
                  onClick={() => onSelectStock(stock)}
                  className="flex-1 min-w-0 text-left px-3 py-2 text-xs text-neutral-300 hover:bg-white/5 transition-colors"
                >
                  {stock.name} <span className="text-neutral-600 ml-1">({stock.process})</span>
                </button>
                {canManageFilmStocks && (
                  <div className="flex items-center gap-2 px-2">
                    <button type="button" aria-label={`Edit film stock ${stock.name}`} onClick={() => onEditFilmStock(stock)} className="text-[9px] uppercase tracking-wider text-neutral-500 hover:text-white">Edit</button>
                    <button type="button" aria-label={`Delete film stock ${stock.name}`} onClick={() => onDeleteFilmStock(stock)} className="text-[9px] uppercase tracking-wider text-red-300 hover:text-red-200">Delete</button>
                  </div>
                )}
              </div>
            ))
          )}
          <button
            type="button"
            onClick={onAddNew}
            className="block w-full text-left px-3 py-2 text-xs text-amber-400 hover:bg-amber-950/20 border-t border-neutral-800 transition-colors"
          >
            + Add new film stock
          </button>
        </div>
      )}
    </div>
  );
}

interface AddFilmStockFormProps {
  addingFilm: boolean;
  editingFilmStock: FilmStockOption | null;
  inputClass: string;
  newFilmBrand: string;
  newFilmIso: string;
  newFilmName: string;
  newFilmProcess: string;
  selectClass: string;
  onAddFilmStock: () => void | Promise<void>;
  onCancel: () => void;
  onFilmBrandChange: (value: string) => void;
  onFilmIsoChange: (value: string) => void;
  onFilmNameChange: (value: string) => void;
  onFilmProcessChange: (value: string) => void;
}

function AddFilmStockForm({
  addingFilm,
  editingFilmStock,
  inputClass,
  newFilmBrand,
  newFilmIso,
  newFilmName,
  newFilmProcess,
  selectClass,
  onAddFilmStock,
  onCancel,
  onFilmBrandChange,
  onFilmIsoChange,
  onFilmNameChange,
  onFilmProcessChange,
}: AddFilmStockFormProps) {
  return (
    <div className="border border-dashed border-neutral-700 p-4 space-y-3">
      <p className="text-[10px] tracking-wider uppercase text-neutral-500">{editingFilmStock ? "Edit Film Stock" : "Add New Film Stock"}</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <input aria-label="Film name" type="text" placeholder="Film name (e.g. Kodak Gold 200)" value={newFilmName} onChange={(e) => onFilmNameChange(e.target.value)} required className={inputClass} />
        <input aria-label="Brand" type="text" placeholder="Brand (optional)" value={newFilmBrand} onChange={(e) => onFilmBrandChange(e.target.value)} className={inputClass} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <input aria-label="ISO" type="number" placeholder="ISO (optional)" value={newFilmIso} onChange={(e) => onFilmIsoChange(e.target.value)} className={inputClass} />
        <select aria-label="Film process" value={newFilmProcess} onChange={(e) => onFilmProcessChange(e.target.value)} className={selectClass}>
          <option value="C-41">C-41</option>
          <option value="B&W">B&W</option>
          <option value="E-6 Slide">E-6 Slide</option>
        </select>
      </div>
      <div className="flex gap-3">
        <button type="button" onClick={onAddFilmStock} disabled={addingFilm || !newFilmName.trim()} className="px-4 py-2 bg-white text-black text-[10px] tracking-[0.1em] uppercase hover:bg-neutral-200 transition-colors disabled:opacity-50">
          {addingFilm ? "Saving" : editingFilmStock ? "Save Film Stock" : "Add Film"}
        </button>
        <button type="button" onClick={onCancel} className="text-[10px] text-neutral-600 hover:text-white transition-colors">Cancel</button>
      </div>
    </div>
  );
}

interface RecentDevelopmentLogsProps {
  currentUserId: string;
  recentLogs: LogEntry[];
  userRole: string;
  onEditLog: (log: LogEntry) => void;
  onDeleteLog: (logId: string) => void;
}

function RecentDevelopmentLogs({ currentUserId, recentLogs, userRole, onEditLog, onDeleteLog }: RecentDevelopmentLogsProps) {
  return (
    <div>
      <p className="text-[9px] tracking-[0.3em] uppercase text-neutral-600 mb-4">Recent Logs</p>
      {recentLogs.length === 0 ? (
        <p className="text-xs text-neutral-700">No development logs yet.</p>
      ) : (
        <PaginatedList items={recentLogs} label="Development logs">
          {(pageItems) => (
            <div className="space-y-2">
              {pageItems.map((log) => (
                <div key={log.id} className="bg-white/[0.02] border border-neutral-800 p-4 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm text-neutral-200">{log.filmStockName || "No assigned"}</span>
                      <span className="text-[9px] px-1.5 py-0.5 border border-neutral-800 text-neutral-500">{log.process || "No assigned"}</span>
                      <span className="text-[10px] text-neutral-400">{log.format}</span>
                      <span className="text-[10px] text-neutral-400">×{log.rollCount}</span>
                      {log.expired && <span className="text-[10px] text-amber-500">Expired</span>}
                      {log.pushPull !== 0 && <span className="text-[10px] text-neutral-400">{log.pushPull > 0 ? `+${log.pushPull}` : log.pushPull}</span>}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[12px] text-neutral-400">{log.userName}</span>
                      <span className="text-[12px] text-neutral-400">·</span>
                      <span className="text-[12px] text-neutral-400">{new Date(log.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  {(userRole === "admin" || userRole === "officer" || log.userId === currentUserId) && (
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <button type="button" onClick={() => onEditLog(log)} className="text-[10px] text-neutral-400 hover:text-white transition-colors">Edit</button>
                      <button type="button" onClick={() => onDeleteLog(log.id)} className="text-[10px] text-red-200 hover:text-red-400 transition-colors">Delete</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </PaginatedList>
      )}
    </div>
  );
}

interface DeleteLogModalProps {
  deleteLogId: string | null;
  deletingLog: boolean;
  onCancel: () => void;
  onDelete: () => void | Promise<void>;
}

function DeleteLogModal({ deleteLogId, deletingLog, onCancel, onDelete }: DeleteLogModalProps) {
  if (!deleteLogId) return null;

  return (
    <div className="fixed inset-0 z-[120] flex h-dvh w-dvw items-center justify-center bg-black/80 p-4">
      <button type="button" aria-label="Close delete log dialog" className="absolute inset-0 cursor-default" onMouseDown={onCancel} />
      <div className="relative z-10 bg-neutral-950 border border-red-900/30 p-6 max-w-sm w-full">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm tracking-wider text-red-400">Delete Log</h3>
          <button type="button" aria-label="Close delete log dialog" disabled={deletingLog} onClick={onCancel} className="text-neutral-600 hover:text-neutral-400 disabled:opacity-50">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <p className="text-xs text-neutral-400 mb-6">
          Delete this log entry? Roll credits mapped to this development will be immediately restored.
        </p>
        <div className="flex items-center gap-3">
          <button type="button"
            onClick={onDelete}
            disabled={deletingLog}
            className="px-4 py-2 bg-red-600 text-[10px] tracking-wider uppercase text-white hover:bg-red-700 transition-colors disabled:opacity-50"
          >
            {deletingLog ? "Deleting" : "Permanently Delete"}
          </button>
          <button type="button"
            onClick={onCancel}
            disabled={deletingLog}
            className="px-4 py-2 border border-neutral-800 text-[10px] tracking-wider uppercase text-neutral-500 hover:text-neutral-300 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

interface DeleteFilmStockModalProps {
  deleteFilmStockId: string | null;
  deletingFilmStock: boolean;
  onCancel: () => void;
  onDelete: () => void | Promise<void>;
}

function DeleteFilmStockModal({ deleteFilmStockId, deletingFilmStock, onCancel, onDelete }: DeleteFilmStockModalProps) {
  if (!deleteFilmStockId) return null;

  return (
    <div className="fixed inset-0 z-[120] flex h-dvh w-dvw items-center justify-center bg-black/80 p-4">
      <button type="button" aria-label="Close delete film stock dialog" className="absolute inset-0 cursor-default" onMouseDown={onCancel} />
      <div className="relative z-10 bg-neutral-950 border border-red-900/30 p-6 max-w-sm w-full">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm tracking-wider text-red-400">Delete Film Stock</h3>
          <button type="button" aria-label="Close delete film stock dialog" disabled={deletingFilmStock} onClick={onCancel} className="text-neutral-600 hover:text-neutral-400 disabled:opacity-50">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <p className="text-xs text-neutral-400 mb-6">
          Delete this film stock? Existing logs will be kept and show No assigned.
        </p>
        <div className="flex items-center gap-3">
          <button type="button" onClick={onDelete} disabled={deletingFilmStock} className="px-4 py-2 bg-red-600 text-[10px] tracking-wider uppercase text-white hover:bg-red-700 transition-colors disabled:opacity-50">
            {deletingFilmStock ? "Deleting" : "Delete Film Stock"}
          </button>
          <button type="button" onClick={onCancel} disabled={deletingFilmStock} className="px-4 py-2 border border-neutral-800 text-[10px] tracking-wider uppercase text-neutral-500 hover:text-neutral-300 transition-colors disabled:opacity-50">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
