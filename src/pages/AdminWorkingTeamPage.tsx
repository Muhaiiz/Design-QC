import { AlertCircle, CheckCircle2, Eye, Search, Send, UserCheck, Users, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageBackTop } from '../components/ui/PageBackNav';
import { StatusBadge } from '../components/ui/StatusBadge';
import { BTN, CARD_CLASS, INPUT_CLASS, SELECT_CLASS } from '../components/ui/uiTokens';
import { useLanguage } from '../context/LanguageContext';
import { useQuality } from '../context/QualityContext';
import {
  HOSPITAL_DEPARTMENTS,
  canAdminReviewAbstract,
  sortQueueOldestFirst,
} from '../utils/workflowEngine';

type TeamTab = 'assign' | 'members';

export function AdminWorkingTeamPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { projects, accounts, adminReviewAbstract, toggleAccountActive } = useQuality();

  const [activeTab, setActiveTab] = useState<TeamTab>('assign');
  const [selectedIdsByProject, setSelectedIdsByProject] = useState<Record<string, string[]>>({});
  const [memberSearch, setMemberSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const workingTeamMembers = accounts.filter((a) => a.role === 'judge');
  const activeMembers = workingTeamMembers.filter((a) => a.active);
  const filteredActiveMembers = activeMembers.filter((m) => {
    if (deptFilter !== 'all' && m.department !== deptFilter) return false;
    const q = memberSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) ||
      m.department.toLowerCase().includes(q) ||
      (m.specialty ?? '').toLowerCase().includes(q)
    );
  });
  const assignQueue = sortQueueOldestFirst(projects.filter(canAdminReviewAbstract));

  const handleAddMember = (projectId: string, memberId: string) => {
    if (!memberId) return;
    setSelectedIdsByProject((prev) => {
      const current = prev[projectId] ?? [];
      if (current.includes(memberId)) return prev;
      return { ...prev, [projectId]: [...current, memberId] };
    });
  };

  const handleRemoveMember = (projectId: string, memberId: string) => {
    setSelectedIdsByProject((prev) => ({
      ...prev,
      [projectId]: (prev[projectId] ?? []).filter((id) => id !== memberId),
    }));
  };

  const handleAssign = (projectId: string, projectCode: string) => {
    setNotice(null);
    const chosenIds = selectedIdsByProject[projectId] ?? [];
    if (chosenIds.length < 3) {
      setNotice({
        type: 'err',
        text: t(
          `กรุณาเลือกสมาชิก Working Team อย่างน้อย 3 คน (เลือกแล้ว ${chosenIds.length}/3 คน)`,
          `Please select at least 3 Working Team members (${chosenIds.length}/3 selected).`,
        ),
      });
      return;
    }
    const res = adminReviewAbstract(projectId, 'forwarded', '', chosenIds);
    if (!res.ok) {
      setNotice({ type: 'err', text: res.error || t('มอบหมายไม่สำเร็จ', 'Assignment failed.') });
      return;
    }
    const names = chosenIds
      .map((id) => workingTeamMembers.find((m) => m.id === id)?.name)
      .filter(Boolean)
      .join(', ');
    setNotice({
      type: 'ok',
      text: t(
        `มอบหมายโครงการ ${projectCode} ให้ Working Team (${chosenIds.length} คน: ${names}) เรียบร้อยแล้ว`,
        `Assigned ${projectCode} to Working Team (${chosenIds.length} members: ${names}).`,
      ),
    });
  };

  return (
    <div className="space-y-6">
      <PageBackTop />

      <div className="border-b border-navy-200/70 pb-5">
        <p className="font-mono text-xs font-bold text-crimson-600">
          {t('ผู้ดูแลระบบ (Admin) · Working Team', 'Admin · Working Team')}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-950">
          {t('จัดการ Working Team', 'Manage Working Team')}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t(
            'มอบหมายสมาชิกผู้ตรวจผลงานให้โครงการ และดูภาระงานของสมาชิก Working Team',
            'Assign Working Team reviewers to projects and view reviewer workloads.',
          )}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('assign')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
            activeTab === 'assign'
              ? 'bg-navy-900 text-white shadow-xs'
              : 'border border-navy-200 bg-white text-navy-800 hover:bg-navy-50'
          }`}
        >
          <UserCheck className="h-4 w-4" aria-hidden="true" />
          <span>{t('มอบหมายผู้ตรวจผลงาน', 'Assign Reviewers')}</span>
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-xs tabular-nums ${
              activeTab === 'assign' ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {assignQueue.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('members')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
            activeTab === 'members'
              ? 'bg-navy-900 text-white shadow-xs'
              : 'border border-navy-200 bg-white text-navy-800 hover:bg-navy-50'
          }`}
        >
          <Users className="h-4 w-4" aria-hidden="true" />
          <span>{t('รายชื่อ Working Team', 'Team Roster')}</span>
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-xs tabular-nums ${
              activeTab === 'members' ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {workingTeamMembers.length}
          </span>
        </button>
      </div>

      {notice && (
        <div
          role={notice.type === 'err' ? 'alert' : 'status'}
          className={`flex items-start gap-2.5 rounded-2xl border p-4 text-sm ${
            notice.type === 'err'
              ? 'border-rose-200/80 bg-rose-50/70 text-rose-900'
              : 'border-emerald-200/80 bg-emerald-50/70 text-emerald-900'
          }`}
        >
          {notice.type === 'err' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {activeTab === 'assign' ? (
        assignQueue.length === 0 ? (
          <div className={`${CARD_CLASS} p-10 text-center`}>
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" aria-hidden="true" />
            <p className="mt-3 text-base font-semibold text-slate-900">
              {t('ไม่มีโครงการรอมอบหมาย Working Team ในขณะนี้', 'No projects waiting for assignment.')}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Search & Department Filter for Working Team pool */}
            <div className={`${CARD_CLASS} grid grid-cols-1 gap-3 p-4 sm:grid-cols-3`}>
              <div className="relative sm:col-span-2">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder={t(
                    'ค้นหาสมาชิก Working Team (ชื่อ, หน่วยงาน, ความเชี่ยวชาญ)...',
                    'Search Working Team members...',
                  )}
                  className={`${INPUT_CLASS} pl-10`}
                />
              </div>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className={`h-[42px] w-full ${SELECT_CLASS}`}
              >
                <option value="all">{t('ทุกหน่วยงาน', 'All Departments')}</option>
                {HOSPITAL_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            {assignQueue.map((project) => {
              const selectedIds = selectedIdsByProject[project.id] ?? [];
              const availableMembers = filteredActiveMembers.filter(
                (m) => !selectedIds.includes(m.id),
              );
              const isReady = selectedIds.length >= 3;

              return (
                <div key={project.id} className={`${CARD_CLASS} space-y-4 p-5`}>
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-crimson-600 tabular-nums">
                          {project.projectCode} · {project.category} · {project.department}
                        </span>
                        <StatusBadge status={project.status} />
                      </div>
                      <h2 className="mt-1.5 text-base font-bold text-navy-950">{project.title}</h2>
                      <p className="mt-1 text-xs text-slate-500">
                        {t('ผู้รับผิดชอบ', 'Owner')}: {project.ownerName}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(`/admin/projects/${project.id}`)}
                      className={BTN.secondarySm}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('ดูรายละเอียด', 'View Detail')}</span>
                    </button>
                  </div>

                  {/* Selected Working Team Chips */}
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-navy-900">
                        {t(
                          'สมาชิก Working Team ที่เลือก (อย่างน้อย 3 คน)',
                          'Selected Working Team (min. 3 members)',
                        )}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
                          isReady
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                        }`}
                      >
                        {selectedIds.length} / 3+
                      </span>
                    </div>

                    {selectedIds.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {selectedIds.map((memberId, idx) => {
                          const member = workingTeamMembers.find((m) => m.id === memberId);
                          if (!member) return null;
                          return (
                            <span
                              key={memberId}
                              className="inline-flex items-center gap-1.5 rounded-full border border-navy-200 bg-white px-3 py-1 text-xs font-medium text-navy-900"
                            >
                              <span className="font-mono text-[10px] font-bold text-slate-400">
                                {idx + 1}.
                              </span>
                              <span>{member.name}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveMember(project.id, memberId)}
                                aria-label={t('นำออก', 'Remove')}
                                className="cursor-pointer rounded-full p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <X className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <select
                        value=""
                        onChange={(e) => handleAddMember(project.id, e.target.value)}
                        aria-label={t('เพิ่มสมาชิก Working Team', 'Add Working Team member')}
                        className={`${SELECT_CLASS} h-10 min-w-[240px] flex-1`}
                      >
                        <option value="">
                          {t('+ เลือกเพิ่มสมาชิก Working Team...', '+ Add Working Team member...')}
                        </option>
                        {availableMembers.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.name} — {member.department}
                            {member.specialty ? ` (${member.specialty})` : ''}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => handleAssign(project.id, project.projectCode)}
                        className={BTN.primary}
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('บันทึกการมอบหมาย', 'Save Assignment')}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className={`${CARD_CLASS} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-navy-100 text-left text-sm">
              <thead className="bg-navy-950 text-xs font-semibold text-white">
                <tr>
                  <th className="px-4 py-3">{t('ชื่อ - นามสกุล', 'Name')}</th>
                  <th className="px-4 py-3">{t('หน่วยงาน', 'Department')}</th>
                  <th className="px-4 py-3">{t('ความเชี่ยวชาญ', 'Specialty')}</th>
                  <th className="px-4 py-3 text-center">{t('งานที่รับผิดชอบ', 'Assigned')}</th>
                  <th className="px-4 py-3 text-center">{t('สถานะ', 'Status')}</th>
                  <th className="px-4 py-3 text-right">{t('จัดการ', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {workingTeamMembers.map((member) => {
                  const assignedCount = projects.filter(
                    (p) => p.assignedJudgeId === member.id,
                  ).length;
                  return (
                    <tr key={member.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-semibold text-navy-950">{member.name}</td>
                      <td className="px-4 py-3.5 text-slate-600">{member.department}</td>
                      <td className="px-4 py-3.5 text-slate-600">{member.specialty || '-'}</td>
                      <td className="px-4 py-3.5 text-center font-mono text-xs font-semibold tabular-nums">
                        {assignedCount}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            member.active
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                              : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'
                          }`}
                        >
                          {member.active ? t('พร้อมตรวจ', 'Active') : t('ระงับชั่วคราว', 'Inactive')}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => toggleAccountActive(member.id)}
                          className={BTN.secondarySm}
                        >
                          {member.active ? t('ระงับชั่วคราว', 'Disable') : t('เปิดใช้งาน', 'Enable')}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
