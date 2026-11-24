import React, { useState, useMemo, useEffect } from 'react';
import {
  AuthUserSession,
  BranchItem,
  CashTillItem,
  CenterInfo,
  CustomerGroupItem,
  StaffMember,
  UserRole
} from '../../types';
import { securityService, normalizeRole } from '../../services/securityService';
import {
  REVOCATION_ALERT_MESSAGE,
  resolveBranchCashTill,
  resolveBranchCustomerGroups
} from '../../utils/branchIsolation';

interface AuthLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSession: AuthUserSession;
  branches: BranchItem[];
  staff?: StaffMember[];
  cashTills?: CashTillItem[];
  customerGroups?: CustomerGroupItem[];
  center?: CenterInfo;
  revocationMessage?: string | null;
  isForcedLogin?: boolean;
  onLoginSuccess: (session: AuthUserSession) => void;
  onLogout: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const AuthLoginModal: React.FC<AuthLoginModalProps> = ({
  isOpen,
  onClose,
  currentSession,
  branches,
  staff = [],
  cashTills = [],
  customerGroups = [],
  center,
  revocationMessage = null,
  isForcedLogin = false,
  onLoginSuccess,
  onLogout,
  onShowToast
}) => {
  const [mode, setMode] = useState<'presets' | 'staff_pin' | 'custom'>('presets');
  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [selectedBranchId, setSelectedBranchId] = useState<string>(branches[0]?.id || 'all');
  const [selectedRole, setSelectedRole] = useState<'admin' | 'sales'>('sales');
  const [adminPinInput, setAdminPinInput] = useState('');
  const [selectedStaffId, setSelectedStaffId] = useState<string>(() => {
    const firstActiveNonAdmin = staff.find((s) => s.active !== false && s.role !== 'admin');
    return firstActiveNonAdmin?.id || staff[0]?.id || '';
  });
  const [staffPinInput, setStaffPinInput] = useState('');
  const [showStaffPinChars, setShowStaffPinChars] = useState(false);
  const [staffLoginError, setStaffLoginError] = useState<string | null>(null);

  const currentRoleNormalized = normalizeRole(currentSession.role);

  useEffect(() => {
    if (branches.length > 0 && !branches.some((b) => b.id === selectedBranchId)) {
      setSelectedBranchId(branches[0].id);
    }
  }, [branches, selectedBranchId]);

  useEffect(() => {
    if (staff.length > 0 && !staff.some((s) => s.id === selectedStaffId)) {
      const firstActive = staff.find((s) => s.active !== false && s.role !== 'admin') || staff[0];
      setSelectedStaffId(firstActive?.id || '');
    }
  }, [staff, selectedStaffId]);

  useEffect(() => {
    if (!isOpen) {
      setAdminPinInput('');
      setStaffPinInput('');
      setStaffLoginError(null);
    } else if (revocationMessage) {
      setStaffLoginError(revocationMessage);
    }
  }, [isOpen, revocationMessage]);

  const { adminPreset, branchCashierPresets } = useMemo(() => {
    const centerShort = center?.shortName || center?.name || 'المبرزي للبصريات';
    const adminAcc = {
      email: 'mahboobmabrzy@gmail.com',
      name: `المدير العام والمحاسب (${centerShort})`,
      role: 'admin' as const,
      branchId: 'all',
      branchName: 'كافة الفروع والإدارات',
      badge: 'المدير / المحاسب',
      badgeColor: 'emerald',
      description: 'صلاحيات كاملة: الفروع، المعامل، الصناديق، جداول جوجل، والتقارير الشاملة'
    };

    const cashiers = branches.map((b, idx) => {
      const slug = b.id.replace('br-mabarzi-', '').replace('br-', '') || `branch${idx + 1}`;
      return {
        email: `cashier.${slug}@mabarzi-optics.ye`,
        name: `موظف مبيعات ${b.name}`,
        role: 'sales' as const,
        branchId: b.id,
        branchName: b.name,
        badge: 'موظف المبيعات',
        badgeColor: 'amber',
        description: `مقيد بـ (${b.name}): المبيعات، سندات القبض، المصروفات اليومية، السلف، ومشتريات العدسات والإطارات`
      };
    });

    return { adminPreset: adminAcc, branchCashierPresets: cashiers };
  }, [branches, center]);

  if (!isOpen) return null;

  const completeLogin = (session: AuthUserSession) => {
    setAdminPinInput('');
    setStaffPinInput('');
    setStaffLoginError(null);
    onLoginSuccess(session);
    onShowToast(`تم تسجيل الدخول بنجاح بحساب: ${session.name}`, 'success');
    onClose();
  };

  const handleSelectPreset = (acc: {
    email: string;
    name: string;
    role: 'admin' | 'sales';
    branchId: string;
    branchName: string;
    badge: string;
    badgeColor: string;
    description: string;
  }) => {
    const till = acc.role === 'sales' ? resolveBranchCashTill(acc.branchId, branches, cashTills) : undefined;
    const grp = acc.role === 'sales' ? resolveBranchCustomerGroups(acc.branchId, branches, customerGroups, true)[0] : undefined;
    completeLogin({
      email: acc.email,
      name: acc.name,
      role: acc.role,
      branchId: acc.branchId,
      branchName: acc.branchName,
      assignedCashTillId: till?.id,
      assignedCustomerGroupId: grp?.id,
      token: `token-${Date.now()}`,
      loginTime: new Date().toISOString()
    });
  };

  const handleAdminPinUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!securityService.verifyPin(adminPinInput)) {
      onShowToast('رمز الأمان الإداري غير صحيح ❌', 'error');
      return;
    }
    completeLogin({
      email: adminPreset.email,
      name: adminPreset.name,
      role: 'admin',
      branchId: 'all',
      branchName: adminPreset.branchName,
      token: `token-${Date.now()}`,
      loginTime: new Date().toISOString()
    });
  };

  const handleStaffPinLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setStaffLoginError(null);

    const member = staff.find((s) => s.id === selectedStaffId);
    if (!member) {
      setStaffLoginError(REVOCATION_ALERT_MESSAGE);
      onShowToast(REVOCATION_ALERT_MESSAGE, 'error');
      return;
    }

    if (member.active === false) {
      setStaffLoginError(REVOCATION_ALERT_MESSAGE);
      onShowToast(REVOCATION_ALERT_MESSAGE, 'error');
      return;
    }

    const entered = staffPinInput.trim();
    if (!entered) {
      onShowToast('يرجى إدخال رمز الدخول الشخصي (PIN)', 'error');
      return;
    }

    const isAdminStaff = normalizeRole(member.role) === 'admin';
    const expectedPin = String(member.pin || '').trim();
    const isValidPin = isAdminStaff
      ? securityService.verifyPin(entered) || (expectedPin.length > 0 && entered === expectedPin)
      : expectedPin.length > 0 && entered === expectedPin;

    if (!isValidPin) {
      setStaffLoginError('رمز الدخول (PIN) غير صحيح ❌');
      onShowToast('رمز الدخول (PIN) غير صحيح ❌', 'error');
      return;
    }

    const normalizedRole = normalizeRole(member.role);
    const branch = branches.find((b) => b.id === member.branchId) || branches[0];
    const branchId = normalizedRole === 'admin' ? 'all' : (branch?.id || member.branchId);
    const branchName = normalizedRole === 'admin' ? 'كافة الفروع والإدارات' : (branch?.name || member.branchName);
    const resolvedTill =
      normalizedRole === 'admin'
        ? undefined
        : resolveBranchCashTill(branchId, branches, cashTills, member.assignedCashTillId);
    const resolvedGroup =
      normalizedRole === 'admin'
        ? undefined
        : resolveBranchCustomerGroups(branchId, branches, customerGroups, true, member.assignedCustomerGroupId)[0];

    completeLogin({
      staffId: member.id,
      email: member.email || `staff.${member.id}@mabarzi-optics.ye`,
      name: member.name,
      role: normalizedRole,
      branchId,
      branchName,
      assignedCashTillId: resolvedTill?.id,
      assignedCustomerGroupId: resolvedGroup?.id,
      permissions: member.permissions,
      token: `staff-token-${Date.now()}`,
      loginTime: new Date().toISOString()
    });
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const email = emailInput.trim().toLowerCase();
    if (!email) {
      onShowToast('يرجى إدخال البريد الإلكتروني المعتمد', 'error');
      return;
    }

    const matchedStaff = staff.find((s) => s.email && s.email.trim().toLowerCase() === email);
    if (matchedStaff && matchedStaff.active === false) {
      setStaffLoginError(REVOCATION_ALERT_MESSAGE);
      onShowToast(REVOCATION_ALERT_MESSAGE, 'error');
      return;
    }

    const isMasterAdmin =
      email === 'mahboobmabrzy@gmail.com' ||
      email.includes('admin') ||
      selectedRole === 'admin';

    if (isMasterAdmin && currentRoleNormalized !== 'admin') {
      if (!securityService.verifyPin(adminPinInput)) {
        onShowToast('يرجى إدخال رمز الأمان الإداري الصحيح لتسجيل دخول المدير / المحاسب 🔒', 'error');
        return;
      }
    }

    const role: UserRole = isMasterAdmin ? 'admin' : 'sales';
    const branchId = isMasterAdmin ? 'all' : (matchedStaff?.branchId || selectedBranchId);
    const branchObj = branches.find((b) => b.id === branchId);
    const branchName = isMasterAdmin ? 'كافة الفروع والإدارات' : (branchObj ? branchObj.name : 'فرع محدد');
    const name =
      nameInput.trim() ||
      matchedStaff?.name ||
      (isMasterAdmin ? `المدير / المحاسب (${center?.shortName || center?.name || 'المركز'})` : `موظف مبيعات (${email.split('@')[0]})`);

    const resolvedTill =
      role === 'sales'
        ? resolveBranchCashTill(branchId, branches, cashTills, matchedStaff?.assignedCashTillId)
        : undefined;
    const resolvedGroup =
      role === 'sales'
        ? resolveBranchCustomerGroups(branchId, branches, customerGroups, true, matchedStaff?.assignedCustomerGroupId)[0]
        : undefined;

    completeLogin({
      staffId: matchedStaff?.id,
      email,
      name,
      role,
      branchId,
      branchName,
      assignedCashTillId: resolvedTill?.id,
      assignedCustomerGroupId: resolvedGroup?.id,
      permissions: matchedStaff?.permissions,
      token: `token-${Date.now()}`,
      loginTime: new Date().toISOString()
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/90 backdrop-blur-md animate-fadeIn"
      style={{ touchAction: 'pan-y' }}
      dir="rtl"
    >
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Sticky Top Navigation Bar with Back & Close Buttons (locked when forced login is active) */}
        <div className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-slate-900/95 backdrop-blur border-b border-slate-800 gap-2">
          {!isForcedLogin ? (
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1 text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer touch-manipulation"
            >
              <span>← رجوع</span>
            </button>
          ) : (
            <span className="px-2.5 py-1 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-bold">
              🔒 دخول إلزامي
            </span>
          )}

          <div className="flex items-center gap-2 min-w-0">
            <span className="text-base shrink-0">🔐</span>
            <h3 className="text-sm font-black text-white truncate">الأمان وتسجيل الدخول المعتمد (RBAC)</h3>
          </div>

          {!isForcedLogin ? (
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-800/80 hover:bg-rose-900/40 text-slate-400 hover:text-rose-400 font-bold transition text-sm cursor-pointer touch-manipulation shrink-0"
              title="إغلاق"
            >
              ×
            </button>
          ) : (
            <span className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-800/60 text-slate-500 text-xs shrink-0">
              ⛔
            </span>
          )}
        </div>

        {/* Scrollable Body */}
        <div
          className="flex-1 overflow-y-auto p-4 pb-24 space-y-4 text-xs"
          style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}
        >
          {/* Forced Revocation Banner */}
          {(revocationMessage || staffLoginError) && (
            <div className="p-3.5 rounded-2xl bg-rose-950/80 border border-rose-500/60 text-rose-100 flex items-start gap-2.5 shadow-lg">
              <span className="text-xl shrink-0">⛔</span>
              <div className="space-y-0.5">
                <p className="font-black text-xs sm:text-sm text-rose-200">
                  {revocationMessage || staffLoginError}
                </p>
                <p className="text-[11px] text-rose-300/90 leading-relaxed">
                  لا يمكن متابعة العمل بحساب موقوف أو محذوف. يرجى تسجيل الدخول بحساب مفعّل أو إدخال رمز المدير العام.
                </p>
              </div>
            </div>
          )}

          {/* Current Active Session Card */}
          {!isForcedLogin && (
            <div className="p-3.5 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 rounded-2xl border border-sky-500/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-bold flex items-center gap-1.5">
                  <span>👤</span>
                  <span>الحساب النشط حالياً:</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    currentRoleNormalized === 'admin'
                      ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
                      : 'bg-amber-500/15 border border-amber-500/30 text-amber-300'
                  }`}
                >
                  {currentRoleNormalized === 'admin' ? '🛡️ المدير / المحاسب' : '💼 موظف المبيعات'}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="font-black text-white">{currentSession.name}</span>
                <span className="font-mono text-sky-400 text-[11px]">{currentSession.email}</span>
              </div>

              <div className="text-[11px] text-slate-400 flex items-center justify-between border-t border-slate-800 pt-1.5">
                <span>الفرع المخصص: <strong className="text-slate-200">{currentSession.branchName}</strong></span>
                <span className="text-[10px] text-slate-500 font-mono">
                  {currentRoleNormalized === 'sales' ? '🔒 مقيد بالوردية والفرع' : '🌐 صلاحية إدارية شاملة'}
                </span>
              </div>
            </div>
          )}

          {/* Employee PIN Login Form (available in non-admin, forced login, or Admin 'staff_pin' tab) */}
          {(currentRoleNormalized !== 'admin' || isForcedLogin || mode === 'staff_pin') && (
            <form
              onSubmit={handleStaffPinLogin}
              className="space-y-3 p-4 bg-slate-950/90 rounded-2xl border border-sky-500/35"
            >
              <div className="flex items-start gap-2.5">
                <span className="text-xl">🔑</span>
                <div className="space-y-0.5">
                  <h4 className="font-black text-white text-xs sm:text-sm">
                    دخول الموظف بالرمز الشخصي (PIN)
                  </h4>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    يتم التحقق الفوري من حالة الحساب (مفعّل/موقوف) وربط الفرع والصندوق المخصص تلقائياً.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-bold text-xs mb-1">اختر الموظف:</label>
                <select
                  value={selectedStaffId}
                  onChange={(e) => {
                    setSelectedStaffId(e.target.value);
                    setStaffLoginError(null);
                  }}
                  className="w-full min-h-[42px] bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-bold focus:outline-none focus:border-sky-500 cursor-pointer"
                >
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {s.branchName} {s.active === false ? '⛔ (موقوف)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sky-300 font-bold text-xs mb-1">رمز الدخول (PIN) *:</label>
                <div className="flex items-center gap-2">
                  <input
                    type={showStaffPinChars ? 'text' : 'password'}
                    inputMode="numeric"
                    required
                    value={staffPinInput}
                    onChange={(e) => {
                      setStaffPinInput(e.target.value);
                      setStaffLoginError(null);
                    }}
                    placeholder="أدخل رمز PIN الخاص بالموظف..."
                    className="flex-1 min-h-[44px] bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-sm tracking-widest focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowStaffPinChars((v) => !v)}
                    className="min-h-[44px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs cursor-pointer touch-manipulation"
                    title={showStaffPinChars ? 'إخفاء الرمز' : 'إظهار الرمز'}
                  >
                    {showStaffPinChars ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] py-2.5 px-4 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white font-black rounded-xl text-xs shadow-lg transition cursor-pointer active:scale-98 touch-manipulation"
              >
                🔑 دخول الموظف وتفعيل الصلاحية
              </button>
            </form>
          )}

          {/* Strict Admin PIN Gate when locked in Employee / Branch Mode or Forced Login */}
          {currentRoleNormalized !== 'admin' || isForcedLogin ? (
            <form
              onSubmit={handleAdminPinUnlock}
              className="space-y-3 p-4 bg-slate-950 rounded-2xl border border-amber-500/35"
            >
              <div className="flex items-start gap-2.5">
                <span className="text-xl">🔒</span>
                <div className="space-y-0.5">
                  <h4 className="font-black text-white text-xs sm:text-sm">
                    فك قفل الإدارة / دخول المدير العام
                  </h4>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {isForcedLogin
                      ? 'يمكن للمدير العام الدخول مباشرة برمز الأمان الإداري لإدارة الحسابات والصلاحيات.'
                      : `الجلسة مقفلة حالياً على فرع ${currentSession.branchName}. أدخل رمز الأمان الإداري المعتمد لدى المدير العام للمتابعة.`}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-emerald-300 font-bold text-xs mb-1.5">
                  رمز الأمان الإداري (Admin PIN) *:
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  value={adminPinInput}
                  onChange={(e) => setAdminPinInput(e.target.value)}
                  placeholder="أدخل رمز الأمان الإداري..."
                  className="w-full min-h-[44px] bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-sm tracking-widest focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] py-2.5 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black rounded-xl text-xs shadow-lg transition cursor-pointer active:scale-98 touch-manipulation"
              >
                🔐 تحقق وفتح واجهة المدير / المحاسب
              </button>
            </form>
          ) : (
            <>
              {/* Mode Switcher Tabs (Admin Only) */}
              <div className="grid grid-cols-3 gap-1.5 bg-slate-950 p-1 rounded-2xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => setMode('presets')}
                  className={`py-2 px-2 rounded-xl font-bold transition cursor-pointer text-[11px] ${
                    mode === 'presets'
                      ? 'bg-sky-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <span>⚡ قفل على فرع</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('staff_pin')}
                  className={`py-2 px-2 rounded-xl font-bold transition cursor-pointer text-[11px] ${
                    mode === 'staff_pin'
                      ? 'bg-sky-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <span>🔑 دخول موظف</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('custom')}
                  className={`py-2 px-2 rounded-xl font-bold transition cursor-pointer text-[11px] ${
                    mode === 'custom'
                      ? 'bg-sky-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <span>✉️ دخول مخصص</span>
                </button>
              </div>

              {/* Mode 1: Presets (Admin selects branch cashier to lock device to that branch) */}
              {mode === 'presets' && (
                <div className="space-y-3">
                  <label className="text-slate-300 font-bold block">اختر حساب الفرع لقفل الجلسة عليه:</label>
                  <div className="space-y-2">
                    <button
                      key={adminPreset.email}
                      type="button"
                      onClick={() => handleSelectPreset(adminPreset)}
                      className={`w-full text-right p-3 rounded-2xl border transition cursor-pointer active:scale-98 flex flex-col gap-1.5 ${
                        currentRoleNormalized === 'admin'
                          ? 'bg-sky-950/40 border-sky-500/60 ring-1 ring-sky-500/50'
                          : 'bg-emerald-950/25 border-emerald-500/40 hover:border-emerald-400 hover:bg-emerald-950/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-base">🛡️</span>
                          <span className="font-black text-white text-xs">{adminPreset.name}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                          نشط حالياً
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="font-mono text-sky-400">{adminPreset.email}</span>
                        <span>{adminPreset.branchName}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 border-t border-slate-800/80 pt-1 text-right">
                        {adminPreset.description}
                      </p>
                    </button>

                    {branchCashierPresets.map((acc) => {
                      const isCurrent = currentSession.email === acc.email;
                      return (
                        <button
                          key={acc.email}
                          type="button"
                          onClick={() => handleSelectPreset(acc)}
                          className={`w-full text-right p-3 rounded-2xl border transition cursor-pointer active:scale-98 flex flex-col gap-1.5 ${
                            isCurrent
                              ? 'bg-sky-950/40 border-sky-500/60 ring-1 ring-sky-500/50'
                              : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 hover:bg-slate-950'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-base">💼</span>
                              <span className="font-black text-white text-xs">{acc.name}</span>
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 border border-amber-500/30 text-amber-300">
                              🔒 قفل على {acc.branchName}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span className="font-mono text-sky-400">{acc.email}</span>
                            <span>{acc.branchName}</span>
                          </div>

                          <p className="text-[10px] text-slate-400 border-t border-slate-800/80 pt-1 text-right">
                            {acc.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Mode 2: Custom Email Form (Admin Only) */}
          {currentRoleNormalized === 'admin' && !isForcedLogin && mode === 'custom' && (
            <form onSubmit={handleCustomSubmit} className="space-y-3 p-3 bg-slate-950/60 rounded-2xl border border-slate-800">
              <div>
                <label className="block text-slate-300 font-bold mb-1">البريد الإلكتروني المعتمد *:</label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="cashier@mabarzi-optics.ye"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">اسم الموظف / المستخدم:</label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="مثال: أحمد علي"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">نوع الصلاحية (Role):</label>
                  <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value as 'admin' | 'sales')}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white text-xs font-bold focus:outline-none focus:border-sky-500 cursor-pointer"
                  >
                    <option value="sales">موظف المبيعات (مقيد بالفرع)</option>
                    <option value="admin">المدير / المحاسب (كامل الصلاحيات)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">الفرع المخصص:</label>
                  <select
                    value={selectedBranchId}
                    onChange={(e) => setSelectedBranchId(e.target.value)}
                    disabled={selectedRole === 'admin'}
                    className={`w-full bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-white text-xs font-bold focus:outline-none focus:border-sky-500 ${
                      selectedRole === 'admin' ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                    }`}
                  >
                    {selectedRole === 'admin' && <option value="all">كافة الفروع والإدارات</option>}
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">كلمة المرور:</label>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-sky-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-500 hover:to-teal-500 text-white font-black rounded-xl shadow-lg transition active:scale-98 cursor-pointer text-xs"
              >
                دخول واعتماد الحساب 🚀
              </button>
            </form>
          )}

          {/* Security & Isolation Notes */}
          <div className="p-3 bg-slate-950/50 rounded-2xl border border-slate-800 space-y-1 text-[11px] text-slate-400">
            <p className="font-bold text-slate-300">🛡️ ضوابط الصلاحيات وسرية البيانات:</p>
            <p>• دور <strong className="text-amber-300">موظف المبيعات</strong> مقتصر على إدخال حركة الوردية اليومية فقط (مبيعات، سند قبض، مصروف، سلفة شخصية، مشتريات عدسات/إطارات).</p>
            <p>• يتم أرشفة سجلات الوردية وتصفير واجهة المبيعات تلقائياً فور إغلاق الدوام، وإخراج أي حساب موقوف فوراً لحماية بيانات <strong className="text-emerald-300">{center?.shortName || 'المركز'}</strong>.</p>
          </div>
        </div>

        {/* Modal Sticky Footer */}
        <div className="p-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-2">
          {!isForcedLogin ? (
            <>
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="py-2.5 px-3 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-bold rounded-xl text-xs transition cursor-pointer"
              >
                تسجيل الخروج 🚪
              </button>

              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition cursor-pointer"
              >
                إغلاق النافذة
              </button>
            </>
          ) : (
            <div className="w-full text-center text-[11px] text-rose-300 font-bold py-1">
              ⛔ الجلسة مغلقة أمنياً — سجل الدخول بحساب مفعّل للمتابعة
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
