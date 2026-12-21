import { DASHBOARD_PAGE_SIZE } from "@/lib/dashboard-pagination";
import { useDeferredValue, useEffect, useReducer, useRef, useState, type Dispatch, type SetStateAction } from "react";
import useSWR from "swr";
import {
  buildAdminMembersUrl,
  normalizeAdminMembersPageForUrl,
  type AdminMembersPage,
} from "@/lib/admin-members";
import {
  normalizeCompetitionPageForUrl,
  type CompetitionPage,
} from "@/lib/competition-data";
import {
  getGalleryUploadSourceValidationError,
  prepareCompetitionUploadImages,
} from "@/lib/gallery-images";
import {
  fetchApi,
  fetchJson,
  PUBLIC_API_SWR_OPTIONS,
  readErrorMessage,
} from "@/lib/http";
import { createKeyedStateSetter, keyedStateReducer } from "@/lib/reducer-state";

function changeAdminCompetitionPage(
  resetMetadataEditor: () => void,
  closeResultModal: () => void,
  closeDeleteModal: () => void,
  setPage: Dispatch<SetStateAction<number>>,
  nextPage: number,
) {
  resetMetadataEditor();
  closeResultModal();
  closeDeleteModal();
  setPage(nextPage);
}
import {
  emptyResultForm,
  type Competition,
  type CompetitionDiscordEntry,
  type CompetitionResult,
  type CompetitionStatus,
  type Member,
  type ResultFormState,
} from "./types";

const ADMIN_COMPETITIONS_PAGE_SIZE = DASHBOARD_PAGE_SIZE;
const COMPETITION_MEMBER_SEARCH_PAGE_SIZE = 30;
const ADMIN_COMPETITIONS_SWR_OPTIONS = {
  ...PUBLIC_API_SWR_OPTIONS,
  keepPreviousData: false,
};

type PreparedResultUploadImages = Awaited<ReturnType<typeof prepareCompetitionUploadImages>>;

interface AdminCompetitionsState {
  archivingCompetitionId: string | null;
  deadline: string;
  deleteConfirmation: string;
  deleteError: string;
  deleteTarget: Competition | null;
  deleting: boolean;
  editingCompetitionId: string | null;
  editingResultId: string | null;
  editorOpen: boolean;
  generalError: string;
  memberQuery: string;
  metadataError: string;
  resultError: string;
  resultForm: ResultFormState;
  resultPreview: string | null;
  savingMetadata: boolean;
  success: string;
  theme: string;
  title: string;
  uploading: boolean;
  uploadingFor: string | null;
}

const initialAdminCompetitionsState: AdminCompetitionsState = {
  archivingCompetitionId: null,
  deadline: "",
  deleteConfirmation: "",
  deleteError: "",
  deleteTarget: null,
  deleting: false,
  editingCompetitionId: null,
  editingResultId: null,
  editorOpen: false,
  generalError: "",
  memberQuery: "",
  metadataError: "",
  resultError: "",
  resultForm: emptyResultForm,
  resultPreview: null,
  savingMetadata: false,
  success: "",
  theme: "",
  title: "",
  uploading: false,
  uploadingFor: null,
};

async function fetchAdminCompetitionPage(url: string) {
  const value = await fetchJson<unknown>(url);
  return normalizeCompetitionPageForUrl<Competition>(value, url, ADMIN_COMPETITIONS_PAGE_SIZE);
}

async function fetchCompetitionMembers([url, search]: readonly [string, string]) {
  const value = await fetchJson<unknown>(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ search }),
  });
  return normalizeAdminMembersPageForUrl<Member>(
    value,
    url,
    COMPETITION_MEMBER_SEARCH_PAGE_SIZE,
  );
}

async function fetchDiscordCompetitionEntries(url: string) {
  return fetchJson<CompetitionDiscordEntry[]>(url);
}

async function prepareCompetitionResultImages(
  file: File,
): Promise<{ error: string } | { images: PreparedResultUploadImages }> {
  const validationError = await getGalleryUploadSourceValidationError(file);
  if (validationError) return { error: validationError };

  try {
    return { images: await prepareCompetitionUploadImages(file) };
  } catch {
    return { error: "Unable to optimize this JPEG. Please try another photo." };
  }
}

function appendCompetitionResultImages(
  form: FormData,
  images: PreparedResultUploadImages | null,
) {
  if (!images) return;
  form.append("file", images.file, images.file.name);
  form.append("thumbnail", images.thumbnail, images.thumbnail.name);
}


export function useAdminCompetitions() {
  const [page, setPage] = useState(1);
  const [state, dispatchState] = useReducer(
    keyedStateReducer<AdminCompetitionsState>,
    initialAdminCompetitionsState,
  );
  const {
    archivingCompetitionId,
    deadline,
    deleteConfirmation,
    deleteError,
    deleteTarget,
    deleting,
    editingCompetitionId,
    editingResultId,
    editorOpen,
    generalError,
    memberQuery,
    metadataError,
    resultError,
    resultForm,
    resultPreview,
    savingMetadata,
    success,
    theme,
    title,
    uploading,
    uploadingFor,
  } = state;
  const setArchivingCompetitionId = createKeyedStateSetter(dispatchState, "archivingCompetitionId");
  const setDeadline = createKeyedStateSetter(dispatchState, "deadline");
  const setDeleteConfirmation = createKeyedStateSetter(dispatchState, "deleteConfirmation");
  const setDeleteError = createKeyedStateSetter(dispatchState, "deleteError");
  const setDeleteTarget = createKeyedStateSetter(dispatchState, "deleteTarget");
  const setDeleting = createKeyedStateSetter(dispatchState, "deleting");
  const setEditingCompetitionId = createKeyedStateSetter(dispatchState, "editingCompetitionId");
  const setEditingResultId = createKeyedStateSetter(dispatchState, "editingResultId");
  const setEditorOpen = createKeyedStateSetter(dispatchState, "editorOpen");
  const setGeneralError = createKeyedStateSetter(dispatchState, "generalError");
  const setMemberQuery = createKeyedStateSetter(dispatchState, "memberQuery");
  const setMetadataError = createKeyedStateSetter(dispatchState, "metadataError");
  const setResultError = createKeyedStateSetter(dispatchState, "resultError");
  const setResultForm = createKeyedStateSetter(dispatchState, "resultForm");
  const setResultPreview = createKeyedStateSetter(dispatchState, "resultPreview");
  const setSavingMetadata = createKeyedStateSetter(dispatchState, "savingMetadata");
  const setSuccess = createKeyedStateSetter(dispatchState, "success");
  const setTheme = createKeyedStateSetter(dispatchState, "theme");
  const setTitle = createKeyedStateSetter(dispatchState, "title");
  const setUploading = createKeyedStateSetter(dispatchState, "uploading");
  const setUploadingFor = createKeyedStateSetter(dispatchState, "uploadingFor");
  const resultFileRef = useRef<HTMLInputElement>(null);
  const resultPreviewUrlRef = useRef<string | null>(null);
  const deferredMemberQuery = useDeferredValue(memberQuery);

  const competitionUrl = `/api/competitions?page=${page}&per_page=${ADMIN_COMPETITIONS_PAGE_SIZE}&format=page&include=results`;
  const {
    data: competitionPage,
    error: loadError,
    isLoading,
    mutate: refreshCompetitions,
  } = useSWR<CompetitionPage<Competition>>(
    competitionUrl,
    fetchAdminCompetitionPage,
    ADMIN_COMPETITIONS_SWR_OPTIONS,
  );
  const memberSearch = resultForm.userId && resultForm.userId !== "manual"
    ? resultForm.userId
    : deferredMemberQuery.trim();
  const memberSearchUrl = buildAdminMembersUrl({
    page: 1,
    perPage: COMPETITION_MEMBER_SEARCH_PAGE_SIZE,
  });
  const { data: memberPage, error: memberLoadError } = useSWR<AdminMembersPage<Member>>(
    uploadingFor && memberSearch
      ? [memberSearchUrl, memberSearch] as const
      : null,
    fetchCompetitionMembers,
    PUBLIC_API_SWR_OPTIONS,
  );
  const discordEntriesUrl = uploadingFor
    ? `/api/competitions/discord-entries?competitionId=${encodeURIComponent(uploadingFor)}`
    : null;
  const { data: discordEntries = [], error: discordEntriesLoadError } = useSWR<CompetitionDiscordEntry[]>(
    discordEntriesUrl,
    fetchDiscordCompetitionEntries,
    PUBLIC_API_SWR_OPTIONS,
  );
  const members = memberPage?.members ?? [];

  const competitions = competitionPage?.competitions ?? [];
  const activeResultCompetition = competitions.find((competition) => competition.id === uploadingFor);
  const inputClass = "min-h-11 w-full border border-neutral-800 bg-transparent px-3 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-neutral-500 focus:outline-none [color-scheme:dark]";

  const revokeResultPreviewUrl = () => {
    if (resultPreviewUrlRef.current) {
      URL.revokeObjectURL(resultPreviewUrlRef.current);
      resultPreviewUrlRef.current = null;
    }
  };

  const clearResultPreview = () => {
    revokeResultPreviewUrl();
    setResultPreview(null);
  };

  useEffect(() => () => {
    if (resultPreviewUrlRef.current) URL.revokeObjectURL(resultPreviewUrlRef.current);
  }, []);

  const resetMetadataEditor = () => {
    setEditorOpen(false);
    setEditingCompetitionId(null);
    setTitle("");
    setTheme("");
    setDeadline("");
    setMetadataError("");
  };

  const startCompetitionCreate = () => {
    resetMetadataEditor();
    setEditorOpen(true);
  };

  const startCompetitionEdit = (competition: Competition) => {
    setEditingCompetitionId(competition.id);
    setTitle(competition.title);
    setTheme(competition.theme ?? "");
    setDeadline(competition.submissionDeadline?.slice(0, 10) ?? "");
    setMetadataError("");
    setEditorOpen(true);
  };

  const saveCompetition = async (event: React.FormEvent) => {
    event.preventDefault();
    setMetadataError("");
    setSavingMetadata(true);

    try {
      const endpoint = editingCompetitionId
        ? `/api/competitions/${editingCompetitionId}`
        : "/api/competitions";
      const metadata = {
        title,
        theme: theme.trim() || null,
        submissionDeadline: deadline || null,
      };
      const res = await fetchApi(endpoint, {
        method: editingCompetitionId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingCompetitionId ? metadata : { ...metadata, status: "draft" }),
      });

      if (!res.ok) {
        setMetadataError(await readErrorMessage(res, editingCompetitionId ? "Failed to update competition." : "Failed to create competition."));
        return;
      }

      const wasEditing = Boolean(editingCompetitionId);
      resetMetadataEditor();
      setSuccess(wasEditing ? "Competition updated." : "Competition created as a draft.");
      if (!wasEditing && page !== 1) {
        setPage(1);
      } else {
        await refreshCompetitions();
      }
    } catch {
      setMetadataError(editingCompetitionId ? "Unable to update competition. Please try again." : "Unable to create competition. Please try again.");
    } finally {
      setSavingMetadata(false);
    }
  };

  const advanceStatus = async (competition: Competition, nextStatus: CompetitionStatus) => {
    const message = {
      draft: "",
      open: `Open ${competition.title}? The competition will accept entries on Discord.`,
      judging: `Start voting for ${competition.title}? This will close entries and open voting on Discord.`,
      closed: `End ${competition.title}? This will close voting and make saved results public.`,
    }[nextStatus];
    if (!message || !window.confirm(message)) return;
    setGeneralError("");
    try {
      const res = await fetchApi(`/api/competitions/${competition.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        setGeneralError(await readErrorMessage(res, "Failed to update competition status."));
        return;
      }
      const label = nextStatus === "judging" ? "Voting" : nextStatus === "closed" ? "Ended" : "Open for entries";
      setSuccess(`Competition moved to ${label}.`);
      await refreshCompetitions();
    } catch {
      setGeneralError("Unable to update competition status. Please try again.");
    }
  };

  const handleResultFileChange = async () => {
    const file = resultFileRef.current?.files?.[0];
    setResultError("");
    if (!file) {
      clearResultPreview();
      return;
    }

    const validationError = await getGalleryUploadSourceValidationError(file);
    if (resultFileRef.current?.files?.[0] !== file) return;
    if (validationError) {
      clearResultPreview();
      setResultError(validationError);
      if (resultFileRef.current) resultFileRef.current.value = "";
      return;
    }

    revokeResultPreviewUrl();
    const nextPreview = URL.createObjectURL(file);
    resultPreviewUrlRef.current = nextPreview;
    setResultPreview(nextPreview);
  };

  const closeResultModal = () => {
    clearResultPreview();
    if (resultFileRef.current) resultFileRef.current.value = "";
    setUploadingFor(null);
    setEditingResultId(null);
    setResultForm(emptyResultForm);
    setMemberQuery("");
    setResultError("");
  };

  const startResultUpload = (competitionId: string, place = 1) => {
    clearResultPreview();
    setUploadingFor(competitionId);
    setEditingResultId(null);
    setResultForm({ ...emptyResultForm, place: String(place) });
    setMemberQuery("");
    setResultError("");
    if (resultFileRef.current) resultFileRef.current.value = "";
  };

  const startResultEdit = (competitionId: string, result: CompetitionResult) => {
    revokeResultPreviewUrl();
    setUploadingFor(competitionId);
    setEditingResultId(result.id);
    setResultForm({
      discordEntryId: result.discordEntryId ?? "",
      place: String(result.place),
      title: result.entryTitle ?? "",
      photographerName: result.pairedUserId ? "" : result.photographerName ?? "",
      photographerInstagram: result.photographerInstagram ?? "",
      medium: result.medium ?? "digital",
      userId: result.pairedUserId ?? "manual",
    });
    setMemberQuery("");
    setResultPreview(result.thumbnailUrl ?? result.imageUrl);
    setResultError("");
    if (resultFileRef.current) resultFileRef.current.value = "";
  };

  const uploadResult = async (event: React.FormEvent) => {
    event.preventDefault();
    if (uploading || !uploadingFor || !activeResultCompetition) return;

    const file = resultFileRef.current?.files?.[0];
    if (!editingResultId && !file) {
      setResultError("Choose an image before uploading a result.");
      return;
    }
    if (!resultForm.discordEntryId) {
      setResultError("Select the original Discord entry.");
      return;
    }
    if (resultForm.userId !== "manual" && !resultForm.userId) {
      setResultError("Search for and select a member, or use a manual photographer name.");
      return;
    }

    const resultAction = editingResultId ? "Update" : "Save";
    const visibility = activeResultCompetition.status === "closed"
      ? "This result will appear on the public competition page."
      : "This result will become public when the competition ends.";
    if (!window.confirm(`${resultAction} this result for ${activeResultCompetition.title}? ${visibility}`)) return;
    setUploading(true);
    setResultError("");
    let preparedImages: PreparedResultUploadImages | null = null;

    try {
      if (file) {
        const prepared = await prepareCompetitionResultImages(file);
        if (resultFileRef.current?.files?.[0] !== file) return;
        if ("error" in prepared) {
          setResultError(prepared.error);
          return;
        }
        preparedImages = prepared.images;
      }

      const form = new FormData();
      if (editingResultId) form.append("resultId", editingResultId);
      form.append("discordEntryId", resultForm.discordEntryId);
      form.append("place", resultForm.place);
      form.append("title", resultForm.title);
      form.append("photographerName", resultForm.photographerName);
      form.append("photographerInstagram", resultForm.photographerInstagram);
      form.append("medium", resultForm.medium);
      form.append("userId", resultForm.userId);
      appendCompetitionResultImages(form, preparedImages);

      const res = await fetchApi(`/api/competitions/${uploadingFor}/results`, {
        method: editingResultId ? "PATCH" : "POST",
        body: form,
      });
      if (!res.ok) {
        setResultError(await readErrorMessage(res, editingResultId ? "Failed to save result." : "Failed to upload result."));
        return;
      }

      setSuccess(editingResultId ? "Competition result updated." : "Competition result uploaded.");
      closeResultModal();
      await refreshCompetitions();
    } catch {
      setResultError(editingResultId ? "Unable to save result. Please try again." : "Unable to upload result. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const requestDelete = (competition: Competition) => {
    setDeleteTarget(competition);
    setDeleteConfirmation("");
    setDeleteError("");
  };

  const retryDiscordSync = async (competitionId: string) => {
    setGeneralError("");
    try {
      const res = await fetchApi(`/api/competitions/${competitionId}/sync`, { method: "POST" });
      if (!res.ok) {
        setGeneralError(await readErrorMessage(res, "Failed to retry Discord sync."));
        return;
      }
      setSuccess("Discord forum sync retried.");
      await refreshCompetitions();
    } catch {
      setGeneralError("Unable to retry Discord sync. Please try again.");
    }
  };

  const archiveDiscordForum = async ({ id: competitionId, title: competitionTitle }: Competition) => {
    if (archivingCompetitionId || !window.confirm(`Archive the Discord forum for ${competitionTitle}? This moves it to the competition archive.`)) return;
    setArchivingCompetitionId(competitionId);
    setGeneralError("");
    try {
      const res = await fetchApi(`/api/competitions/${competitionId}/archive`, {
        method: "POST",
      });
      if (!res.ok) {
        setGeneralError(await readErrorMessage(res, "Failed to archive the Discord forum."));
        return;
      }
      setSuccess("Discord forum archived.");
    } catch {
      setGeneralError("Unable to archive the Discord forum. Please try again.");
    } finally {
      setArchivingCompetitionId(null);
    }
  };

  const closeDeleteModal = () => {
    if (deleting) return;
    setDeleteTarget(null);
    setDeleteConfirmation("");
    setDeleteError("");
  };

  const deleteCompetition = async () => {
    if (!deleteTarget || deleteConfirmation !== "DELETE") return;
    setDeleting(true);
    setDeleteError("");

    try {
      const res = await fetchApi(`/api/competitions/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) {
        setDeleteError(await readErrorMessage(res, "Failed to delete competition."));
        return;
      }

      setDeleteTarget(null);
      setDeleteConfirmation("");
      setSuccess("Competition and its stored images were deleted.");
      const refreshedPage = await refreshCompetitions();
      if (refreshedPage && refreshedPage.meta.page !== page) {
        setPage(refreshedPage.meta.page);
      }
    } catch {
      setDeleteError("Unable to delete competition. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  const handlePageChange = (nextPage: number) => {
    if (!competitionPage || nextPage < 1 || nextPage > competitionPage.meta.totalPages || nextPage === competitionPage.meta.page) return;
    changeAdminCompetitionPage(resetMetadataEditor, closeResultModal, closeDeleteModal, setPage, nextPage);
  };

  return {
    activeResultCompetition,
    advanceStatus,
    archiveDiscordForum,
    archivingCompetitionId,
    closeDeleteModal,
    closeResultModal,
    competitionPage,
    competitions,
    deadline,
    deleteCompetition,
    deleteConfirmation,
    deleteError,
    deleteTarget,
    deleting,
    discordEntries,
    discordEntriesLoadError,
    editingCompetitionId,
    editingResultId,
    editorOpen,
    generalError,
    handlePageChange,
    handleResultFileChange,
    inputClass,
    isLoading,
    loadError,
    memberLoadError,
    memberQuery,
    members,
    metadataError,
    refreshCompetitions,
    requestDelete,
    retryDiscordSync,
    resetMetadataEditor,
    resultError,
    resultFileRef,
    resultForm,
    resultPreview,
    saveCompetition,
    savingMetadata,
    setDeadline,
    setDeleteConfirmation,
    setMemberQuery,
    setResultForm,
    setTheme,
    setTitle,
    startCompetitionCreate,
    startCompetitionEdit,
    startResultEdit,
    startResultUpload,
    success,
    theme,
    title,
    uploadResult,
    uploading,
    uploadingFor,
  };
}
