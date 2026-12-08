import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type {
  ActivityCategory,
  ActivityLog,
  HistoryEntry,
  QualityProject,
  UserRole,
} from '../../types/quality';
import { formatThaiDateTime } from '../../utils/workflowEngine';
import { CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../ui/uiTokens';

interface ActivityFeedSectionProps {
  activityLogs: ActivityLog[];
  projects: QualityProject[];
}

function inferCategoryFromHistory(entry: HistoryEntry): ActivityCategory {
  const text = entry.action.toLowerCase();
  if (
    entry.toStatus === 'Closed' ||
    text.includes('ยืนยัน') ||
    text.includes('ปิดโครงการ') ||
    text.includes('ประกวด') ||
    text.includes('cycle')
  ) {
    return 'confirm';
  }
  if (
    entry.actorRole === 'judge' ||
    text.includes('ตรวจ') ||
    text.includes('ประเมิน') ||
    text.includes('ส่งกลับ') ||
    text.includes('แก้ไขเพิ่มเติม')
  ) {
    return 'review';
  }
  return 'submission';
}

const CATEGORY_META: Record<
  ActivityCategory,
  {
    pillClass: string;
    labelTh: string;
    labelEn: string;
  }
> = {
  auth: {
    pillClass: 'bg-sky-50 text-sky-700 border-sky-200',
    labelTh: 'เข้า/ออกระบบ',
    labelEn: 'Auth',
  },
  submission: {
    pillClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    labelTh: 'ส่ง / แก้ไข',
    labelEn: 'Submit / Edit',
  },
  review: {
    pillClass: 'bg-amber-50 text-amber-800 border-amber-200',
    labelTh: 'ตรวจ / คอมเมนต์',
    labelEn: 'Review',
  },
  confirm: {
    pillClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    labelTh: 'ยืนยัน / ปิดงาน',
    labelEn: 'Confirm',
  },
};

const ROLE_META: Record<UserRole, { labelTh: string; labelEn: string; badgeClass: string }> = {
  admin: {
    labelTh: 'Admin',
    labelEn: 'Admin',
    badgeClass: 'text-crimson-600',
  },
  judge: {
    labelTh: 'Working Team',
    labelEn: 'Working Team',
    badgeClass: 'text-amber-700',
  },
  user: {
    labelTh: 'User',
    labelEn: 'User',
    badgeClass: 'text-navy-700',
  },
};

const PAGE_SIZE = 10;

function formatActivityAction(raw: string): string {
  return raw
    .replace(/^(User|Admin)\s+/i, '')
    .replace(/\s*\([^)]*(?:เกณฑ์|คะแนนเฉลี่ย|Closed|\d+\/\d+\s*คน)[^)]*\)/gi, '')
    .replace(/\s*·\s*รอสมาชิก\s*Working Team\s*ท่านอื่น/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function ActivityFeedSection({ activityLogs, projects }: ActivityFeedSectionProps) {
  const { lang, t } = useLanguage();
  const [categoryFilter, setCategoryFilter] = useState<'all' | ActivityCategory>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const combinedLogs = useMemo(() => {
    const seenKeys = new Set<string>();
    const merged: ActivityLog[] = [];

    for (const item of activityLogs) {
      const key = `${item.projectId ?? 'global'}|${item.actorName}|${item.action}|${item.createdAt}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      merged.push(item);
    }

    for (const project of projects) {
      for (const h of project.history ?? []) {
        const key = `${project.id}|${h.actorName}|${h.action}|${h.createdAt}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        merged.push({
          id: `hist-${project.id}-${h.id}`,
          category: inferCategoryFromHistory(h),
          action: h.action,
          actorId: project.ownerUserId,
          actorName: h.actorName,
          actorRole: h.actorRole,
          projectId: project.id,
          projectCode: project.projectCode,
          projectTitle: project.title,
          detail: h.note,
          createdAt: h.createdAt,
        });
      }
    }

    return merged.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [activityLogs, projects]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return combinedLogs.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (roleFilter !== 'all' && item.actorRole !== roleFilter) return false;
      if (!q) return true;
      return (
        item.actorName.toLowerCase().includes(q) ||
        item.action.toLowerCase().includes(q) ||
        (item.projectCode ?? '').toLowerCase().includes(q) ||
        (item.projectTitle ?? '').toLowerCase().includes(q) ||
        (item.detail ?? '').toLowerCase().includes(q)
      );
    });
  }, [combinedLogs, categoryFilter, roleFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filteredLogs.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const categoryCounts = useMemo(() => {
    const counts: Record<'all' | ActivityCategory, number> = {
      all: combinedLogs.length,
      auth: 0,
      submission: 0,
      review: 0,
      confirm: 0,
    };
    for (const item of combinedLogs) {
      counts[item.category] += 1;
    }
    return counts;
  }, [combinedLogs]);

  const handleCategoryChange = (cat: 'all' | ActivityCategory) => {
    setCategoryFilter(cat);
    setPage(1);
  };

  return (
    <section className={`${CARD_CLASS} overflow-hidden`} aria-label="System Activity Log">
      {/* Header */}
      <div className="border-b border-slate-200/80 px-5 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
              <Activity className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-navy-950">
                {t('กิจกรรมล่าสุด (Recent Activities)', 'Recent Activities')}
              </h2>
              <p className="text-xs text-slate-500">
                {t(
                  'แสดงประวัติการเข้าสู่ระบบ ส่ง-แก้ไขงาน ตรวจคอมเมนต์ และกดยืนยันทั้งหมด',
                  'History of logins, submissions, edits, review comments, and confirmations.',
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-60">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={t('ค้นหาชื่อ รหัสโครงการ...', 'Search user or code...')}
                className={`${INPUT_CLASS} h-9 pl-9 text-xs`}
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as 'all' | UserRole);
                setPage(1);
              }}
              aria-label={t('กรองตามบทบาท', 'Filter by role')}
              className={`${SELECT_CLASS} h-9 w-36 py-1 text-xs`}
            >
              <option value="all">{t('ทุกบทบาท', 'All Roles')}</option>
              <option value="user">User</option>
              <option value="judge">Working Team</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all' as const, label: t('ทั้งหมด', 'All') },
              { id: 'auth' as const, label: t('การเข้าใช้งาน', 'Access') },
              { id: 'submission' as const, label: t('การส่งและแก้ไข', 'Submissions') },
              { id: 'review' as const, label: t('การตรวจและข้อเสนอแนะ', 'Reviews') },
              { id: 'confirm' as const, label: t('การอนุมัติและปิดงาน', 'Approvals') },
            ] as const
          ).map((tab) => {
            const isActive = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleCategoryChange(tab.id)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-navy-900'
                }`}
              >
                {tab.label}{' '}
                <span className={isActive ? 'text-white/75' : 'text-slate-400'}>
                  ({categoryCounts[tab.id]})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Clean Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th className="whitespace-nowrap px-5 py-3">{t('วัน-เวลา', 'Date / Time')}</th>
              <th className="whitespace-nowrap px-4 py-3">{t('ผู้ดำเนินการ', 'User')}</th>
              <th className="whitespace-nowrap px-4 py-3">{t('ประเภท', 'Type')}</th>
              <th className="px-5 py-3">{t('รายละเอียดกิจกรรม', 'Activity')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-[13px]">
            {pageItems.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-12 text-center text-sm text-slate-400">
                  {t('ไม่พบกิจกรรมที่ตรงกับเงื่อนไข', 'No matching activities found.')}
                </td>
              </tr>
            ) : (
              pageItems.map((item) => {
                const catMeta = CATEGORY_META[item.category];
                const roleMeta = ROLE_META[item.actorRole];

                return (
                  <tr key={item.id} className="align-top transition-colors hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
                      {formatThaiDateTime(item.createdAt, lang)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="font-semibold text-navy-950">{item.actorName}</div>
                      <div className={`text-[11px] font-semibold ${roleMeta.badgeClass}`}>
                        {lang === 'th' ? roleMeta.labelTh : roleMeta.labelEn}
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5">
                      {item.category === 'auth' && item.action.includes('ออกจากระบบ') ? (
                        <span className="inline-flex rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                          {t('ออกจากระบบ', 'Logout')}
                        </span>
                      ) : item.category === 'auth' ? (
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${catMeta.pillClass}`}
                        >
                          {t('เข้าสู่ระบบ', 'Login')}
                        </span>
                      ) : item.category === 'submission' &&
                        /แก้ไข|ปรับปรุง|version\s*ใหม่|ฉบับแก้ไข|เปลี่ยนผู้ดำเนิน/i.test(item.action) ? (
                        <span className="inline-flex rounded-md border border-violet-200 bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
                          {t('แก้ไข', 'Edit')}
                        </span>
                      ) : item.category === 'submission' ? (
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${catMeta.pillClass}`}
                        >
                          {t('ส่งงาน', 'Submit')}
                        </span>
                      ) : item.category === 'review' &&
                        /ส่งกลับ|แก้ไข|ขอให้ปรับ/i.test(item.action) ? (
                        <span className="inline-flex rounded-md border border-orange-200 bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-700">
                          {t('ส่งกลับแก้ไข', 'Revision')}
                        </span>
                      ) : item.category === 'review' ? (
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${catMeta.pillClass}`}
                        >
                          {t('ตรวจประเมิน', 'Reviewed')}
                        </span>
                      ) : item.category === 'confirm' && /ปิดโครงการ/i.test(item.action) ? (
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${catMeta.pillClass}`}
                        >
                          {t('ปิดโครงการ', 'Closed')}
                        </span>
                      ) : item.category === 'confirm' && /ประกวด/i.test(item.action) ? (
                        <span className="inline-flex rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700">
                          {t('ส่งประกวด', 'Contest')}
                        </span>
                      ) : item.category === 'confirm' && /cycle/i.test(item.action) ? (
                        <span className="inline-flex rounded-md border border-cyan-200 bg-cyan-50 px-2 py-0.5 text-[11px] font-semibold text-cyan-700">
                          {t('เปิด Cycle ใหม่', 'New Cycle')}
                        </span>
                      ) : item.category === 'confirm' ? (
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${catMeta.pillClass}`}
                        >
                          {t('ยืนยัน', 'Confirmed')}
                        </span>
                      ) : (
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${catMeta.pillClass}`}
                        >
                          {lang === 'th' ? catMeta.labelTh : catMeta.labelEn}
                        </span>
                      )}
                    </td>

                    <td className="min-w-[260px] px-5 py-3.5">
                      <p className="font-medium text-slate-800">
                        {formatActivityAction(item.action)}
                      </p>
                      {item.detail && (
                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.category === 'auth' ? item.detail : `“${item.detail}”`}
                        </p>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {filteredLogs.length > 0 && (
        <div className="flex items-center justify-between border-t border-slate-200/80 bg-slate-50/50 px-5 py-3">
          <span className="text-xs text-slate-500">
            {t(
              `แสดง ${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(safePage * PAGE_SIZE, filteredLogs.length)} จาก ${filteredLogs.length} รายการ`,
              `Showing ${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(safePage * PAGE_SIZE, filteredLogs.length)} of ${filteredLogs.length}`,
            )}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label={t('หน้าก่อนหน้า', 'Previous page')}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 text-xs font-semibold text-navy-900">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label={t('หน้าถัดไป', 'Next page')}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
