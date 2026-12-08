import { MOCK_ACCOUNTS, MOCK_SCHEDULE_SLOTS, createInitialMockStore } from '../data/mockData';
import type {
  EvaluationFormConfig,
  QualityProject,
  QualityStoreState,
  UploadedFileMeta,
  UserAccount,
} from '../types/quality';
import { formatVersionLabel, migrateLegacyProject, createDefaultEvaluationConfig, createDefaultHeroBanners } from '../utils/workflowEngine';

function normalizeEvaluationConfig(cfg?: EvaluationFormConfig): EvaluationFormConfig {
  if (!cfg || !Array.isArray(cfg.sections) || cfg.sections.length === 0) {
    return createDefaultEvaluationConfig();
  }
  const legacyKeys = new Set(['Value', 'Acceptable', 'Suitable', 'Feasible', 'Enduring']);
  const hasLegacyFlatDimensions = cfg.sections.some(
    (s) => legacyKeys.has(s.id) && (!s.subItems || s.subItems.length === 0),
  );
  if (hasLegacyFlatDimensions) {
    const def = createDefaultEvaluationConfig();
    const legacySecs = cfg.sections.filter((s) => legacyKeys.has(s.id));
    const extraSecs = cfg.sections.filter((s) => !legacyKeys.has(s.id));
    def.sections[0].subItems = legacySecs.map((s) => ({
      id: s.id,
      title: s.title,
      description: s.description,
      scoreType: s.scoreType,
      maxScore: s.maxScore,
      ratingOptions: s.ratingOptions,
    }));
    return {
      ...def,
      sections: [...def.sections, ...extraSecs],
      programLevelTitle: cfg.programLevelTitle || def.programLevelTitle,
      programLevelDescription: cfg.programLevelDescription || def.programLevelDescription,
      programLevelOptions:
        cfg.programLevelOptions && cfg.programLevelOptions.length > 0
          ? cfg.programLevelOptions
          : def.programLevelOptions,
    };
  }
  if (cfg.programLevelTitle === 'เกณฑ์ระดับโครงการ & Simple (บังคับ)') {
    return { ...cfg, programLevelTitle: defTitleFix() };
  }
  return cfg;
}

function defTitleFix() {
  return 'เกณฑ์ระดับโครงการ';
}
import { clearUploadedFileBlobs } from './pdfDocumentService';

const STORAGE_KEY = 'hospital_quality_center_demo_v1';

function enrichFileMeta(
  file: UploadedFileMeta | null | undefined,
  projectId: string,
  fallbackStep: 1 | 2 | 4,
  cycleNumber = 1,
): UploadedFileMeta | null {
  if (!file) return null;
  const step = file.step ?? fallbackStep;
  const version = file.version ?? 1;
  const hasDottedVersion =
    file.versionLabel && /^(Plan|Result|Final)\s+v\d+\.\d+$/i.test(file.versionLabel);
  return {
    ...file,
    projectId: file.projectId ?? projectId,
    storagePath: file.storagePath ?? `/api/files/${encodeURIComponent(file.id)}`,
    version,
    versionLabel: hasDottedVersion
      ? file.versionLabel
      : formatVersionLabel(step, version, cycleNumber),
  };
}

export function normalizeProjects(rawProjects: QualityProject[]): QualityProject[] {
  return rawProjects.map((raw) => {
    const project = migrateLegacyProject(raw);
    const cycle = project.cycleNumber ?? 1;

    const abstractFile = enrichFileMeta(project.abstractFile, project.id, 1, cycle);
    const fullSubmissionFile = enrichFileMeta(project.fullSubmissionFile, project.id, 2, cycle);
    const finalSubmissionFile = enrichFileMeta(
      project.finalSubmissionFile,
      project.id,
      project.finalSubmissionFile?.step ?? 4,
      cycle,
    );

    const rawHistory = Array.isArray(project.fileHistory) ? project.fileHistory : [];
    const normalizedHistory = rawHistory
      .map((f) => enrichFileMeta(f, project.id, f.step, cycle))
      .filter((f): f is UploadedFileMeta => f !== null);

    const seen = new Set(normalizedHistory.map((f) => f.id));
    const fileHistory = [...normalizedHistory];
    if (abstractFile && !seen.has(abstractFile.id)) {
      fileHistory.unshift(abstractFile);
    }

    return {
      ...project,
      aiSummary: project.aiSummary ?? '',
      abstractFile,
      fullSubmissionFile,
      finalSubmissionFile,
      fileHistory,
    };
  });
}

export function normalizeAccounts(rawAccounts: UserAccount[]): UserAccount[] {
  const existingUsernames = new Set(
    rawAccounts.map((a) => (a.username ?? a.email.split('@')[0]).toLowerCase()),
  );
  const quickAccounts = MOCK_ACCOUNTS.filter(
    (a) =>
      ['user', 'admin', 'judge'].includes((a.username ?? '').toLowerCase()) &&
      !existingUsernames.has((a.username ?? '').toLowerCase()),
  );
  return [...quickAccounts, ...rawAccounts].map((account, idx) => ({
    ...account,
    employeeId: account.employeeId?.trim() || String(100001 + idx),
    password:
      !account.password || account.password === 'password123' ? '1234' : account.password,
  }));
}

export class StorageRepository {
  async fetchRemoteState(): Promise<{
    exists: boolean;
    state: Omit<QualityStoreState, 'currentUserId'> | null;
    updatedAt?: string;
    migratedLegacy?: boolean;
  } | null> {
    if (typeof window === 'undefined') return null;
    try {
      const res = await fetch('/api/store', { cache: 'no-store' });
      if (!res.ok) return null;
      const json = (await res.json()) as {
        ok: boolean;
        exists: boolean;
        state: (Partial<QualityStoreState> & { updatedAt?: string }) | null;
      };
      if (!json.ok) return null;
      if (
        !json.exists ||
        !json.state ||
        !Array.isArray(json.state.projects) ||
        !Array.isArray(json.state.accounts)
      ) {
        return { exists: false, state: null };
      }
      const migratedLegacy = json.state.projects.some((p) =>
        [
          'Abstract Approved',
          'Planning Scheduled',
          'Pending Admin Full Submission',
          'Full Submission Revision Required',
          'Final Submission',
          'Final Approved',
          'Pending Judge Final Change Review',
          'Presentation Scheduled',
        ].includes(p.status),
      );
      return {
        exists: true,
        updatedAt: json.state.updatedAt,
        migratedLegacy,
        state: {
          version: json.state.version ?? 2,
          projects: normalizeProjects(json.state.projects),
          accounts: normalizeAccounts(json.state.accounts),
          scheduleSlots: Array.isArray(json.state.scheduleSlots)
            ? json.state.scheduleSlots
            : structuredClone(MOCK_SCHEDULE_SLOTS),
          notifications: Array.isArray(json.state.notifications) ? json.state.notifications : [],
          activityLogs: Array.isArray(json.state.activityLogs) ? json.state.activityLogs : [],
          evaluationConfig: normalizeEvaluationConfig(json.state.evaluationConfig),
          heroBanners:
            Array.isArray(json.state.heroBanners) && json.state.heroBanners.length > 0
              ? json.state.heroBanners
              : createDefaultHeroBanners(),
        },
      };
    } catch {
      return null;
    }
  }

  async pushRemoteState(state: QualityStoreState): Promise<string | undefined> {
    if (typeof window === 'undefined') return undefined;
    try {
      const res = await fetch('/api/store', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: state.version,
          projects: state.projects,
          accounts: state.accounts,
          scheduleSlots: state.scheduleSlots ?? [],
          notifications: state.notifications ?? [],
          activityLogs: state.activityLogs ?? [],
          evaluationConfig: state.evaluationConfig ?? createDefaultEvaluationConfig(),
          heroBanners: state.heroBanners ?? createDefaultHeroBanners(),
        }),
      });
      if (!res.ok) return undefined;
      const json = (await res.json()) as { state?: { updatedAt?: string } };
      return json.state?.updatedAt;
    } catch {
      return undefined;
    }
  }

  async resetRemoteState(freshState: QualityStoreState): Promise<string | undefined> {
    if (typeof window === 'undefined') return undefined;
    try {
      const res = await fetch('/api/store/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: freshState.version,
          projects: freshState.projects,
          accounts: freshState.accounts,
          scheduleSlots: freshState.scheduleSlots ?? [],
          notifications: freshState.notifications ?? [],
          activityLogs: freshState.activityLogs ?? [],
          evaluationConfig: freshState.evaluationConfig ?? createDefaultEvaluationConfig(),
          heroBanners: freshState.heroBanners ?? createDefaultHeroBanners(),
        }),
      });
      if (!res.ok) return undefined;
      const json = (await res.json()) as { state?: { updatedAt?: string } };
      return json.state?.updatedAt;
    } catch {
      return undefined;
    }
  }

  loadState(): QualityStoreState {
    if (typeof window === 'undefined') {
      return createInitialMockStore();
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createInitialMockStore();
        this.saveState(seed);
        return seed;
      }
      const parsed = JSON.parse(raw) as Partial<QualityStoreState>;
      if (
        !parsed ||
        !Array.isArray(parsed.projects) ||
        !Array.isArray(parsed.accounts) ||
        parsed.projects.length === 0 ||
        parsed.accounts.length === 0
      ) {
        const seed = createInitialMockStore();
        this.saveState(seed);
        return seed;
      }
      return {
        version: parsed.version ?? 2,
        projects: normalizeProjects(parsed.projects),
        accounts: normalizeAccounts(parsed.accounts),
        scheduleSlots: Array.isArray(parsed.scheduleSlots)
          ? parsed.scheduleSlots
          : structuredClone(MOCK_SCHEDULE_SLOTS),
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
        activityLogs: Array.isArray(parsed.activityLogs) ? parsed.activityLogs : [],
        evaluationConfig: normalizeEvaluationConfig(parsed.evaluationConfig),
        heroBanners:
          Array.isArray(parsed.heroBanners) && parsed.heroBanners.length > 0
            ? parsed.heroBanners
            : createDefaultHeroBanners(),
        currentUserId: parsed.currentUserId ?? null,
      };
    } catch {
      const seed = createInitialMockStore();
      this.saveState(seed);
      return seed;
    }
  }

  saveState(state: QualityStoreState): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted sandboxes
    }
  }

  resetDemoData(keepCurrentUserId: string | null = null): QualityStoreState {
    void clearUploadedFileBlobs();
    const fresh = createInitialMockStore();
    const validUserExists = keepCurrentUserId
      ? fresh.accounts.some((acc) => acc.id === keepCurrentUserId && acc.active)
      : false;
    const nextState: QualityStoreState = {
      ...fresh,
      currentUserId: validUserExists ? keepCurrentUserId : null,
    };
    this.saveState(nextState);
    return nextState;
  }
}

export const storageRepository = new StorageRepository();
