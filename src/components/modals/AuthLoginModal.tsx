import React, { useState, useMemo, useEffect } from 'react';
import {
  AuthUserSession,
  BranchItem,
  CashTillItem,
  CenterInfo,
  CustomerGroupItem,
  StaffMember
} from '../../types';
import { normalizeRole } from '../../services/securityService';
import {
  authenticateStaffByPhoneAndPin,
  PhonePinAuthResult,
  resolveBranchCashTill,
  resolveBranchCustomerGroups,
  sanitizePhoneInput,
  sanitizePinInput
} from '../../utils/branchIsolation';
import brandLogoUrl from '../../assets/brandLogo';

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
  invitedStaffMember?: StaffMember | null;
  invitedStaffParamPresent?: boolean;
  invitedPhone?: string | null;
  onClearInviteParams?: () => void;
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
  invitedStaffMember = null,
  invitedStaffParamPresent = false,
  invitedPhone = null,
  onClearInviteParams,
  onLoginSuccess,
  onLogout,
  onShowToast
}) => {
  const [adminTab, setAdminTab] = useState<'phone_pin' | 'branch_lock'>('phone_pin');
  const [phoneInput, setPhoneInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [showPinChars, setShowPinChars] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginErrorCode, setLoginErrorCode] = useState<PhonePinAuthResult['errorCode'] | null>(null);

  const currentRoleNormalized = normalizeRole(currentSession.role);
  const isAlreadyAdmin = !isForcedLogin && currentRoleNormalized === 'admin';

  useEffect(() => {
    if (!isOpen) {
      setPhoneInput('');
      setPinInput('');
      setShowPinChars(false);
      setLoginError(null);
      setLoginErrorCode(null);
      setAdminTab('phone_pin');
    } else {
      if (revocationMessage) {
        setLoginError(revocationMessage);
        setLoginErrorCode('suspended');
      } else if (invitedStaffMember && invitedStaffMember.active === false) {
        setLoginError('تم إيقاف صلاحية دخول هذا الحساب مؤقتاً، يرجى مراجعة الإدارة لإعادة التفعيل.');
        setLoginErrorCode('suspended');
      } else if (invitedStaffParamPresent && !invitedStaffMember) {
        setLoginError('رابط الدخول المباشر غير صالح أو تم حذف الموظف المرتبط به — يرجى إدخال رقم الجوال المسجل يدوياً.');
        setLoginErrorCode('not_found');
      }

      if (invitedStaffMember && invitedStaffMember.active !== false) {
        setPhoneInput(sanitizePhoneInput(invitedStaffMember.phone || ''));
        setAdminTab('phone_pin');
      } else if (invitedPhone) {
        setPhoneInput(sanitizePhoneInput(invitedPhone));
        setAdminTab('phone_pin');
      }
    }
  }, [isOpen, revocationMessage, invitedStaffMember, invitedStaffParamPresent, invitedPhone]);

  const branchCashierPresets = useMemo(() => {
    return branches.map((b, idx) => {
      const slug = b.id.replace('br-mabarzi-', '').replace('br-', '') || `branch${idx + 1}`;
      return {
        email: `cashier.${slug}@mabarzi-optics.ye`,
        name: `موظف مبيعات ${b.name}`,
        role: 'sales' as const,
        branchId: b.id,
        branchName: b.name,
        description: `قفل مؤقت على (${b.name}): المبيعات، سندات القبض، المصروفات، السلف، ومشتريات العدسات`
      };
    });
  }, [branches]);

  if (!isOpen) return null;

  const completeLogin = (session: AuthUserSession) => {
    setPhoneInput('');
    setPinInput('');
    setShowPinChars(false);
    setLoginError(null);
    setLoginErrorCode(null);
    onLoginSuccess(session);
    if (!isForcedLogin) {
      onClose();
    }
  };

  const handlePhonePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginErrorCode(null);

    const sanitizedPhone = sanitizePhoneInput(phoneInput);
    const sanitizedPin = sanitizePinInput(pinInput);
    if (sanitizedPhone !== phoneInput) setPhoneInput(sanitizedPhone);
    if (sanitizedPin !== pinInput) setPinInput(sanitizedPin);

    const result = authenticateStaffByPhoneAndPin(
      sanitizedPhone,
      sanitizedPin,
      staff,
      branches,
      cashTills,
      customerGroups,
      center
    );

    if (!result.ok || !result.session) {
      const msg = result.message || 'تعذر تسجيل الدخول، يرجى التأكد من رقم الجوال ورمز PIN.';
      setLoginError(msg);
      setLoginErrorCode(result.errorCode || 'wrong_pin');
      onShowToast(msg, 'error');
      return;
    }

    completeLogin(result.session);
  };

  const getDiagnosticHint = (): string => {
    switch (loginErrorCode) {
      case 'missing_phone':
      case 'not_found':
        return 'تأكد من كتابة رقم الجوال المسجل لدى الإدارة بالأرقام الإنجليزية بدون مسافات (مثال: 73XXXXXXX أو 77XXXXXXX).';
      case 'no_pin':
        return 'لم يتم تفعيل رمز الدخول الشخصي (PIN) لهذا الموظف من شاشة الإعدادات بعد. اطلب من المدير العام تعيين رمز PIN من 4 أرقام لحسابك.';
      case 'missing_pin':
      case 'wrong_pin':
        return 'رقم الجوال مسجل، لكن رمز الدخول (PIN) غير مطابق. استخدم زر «👁️ إظهار» لمراجعة الرمز قبل الإرسال.';
      case 'suspended':
        return 'تم إيقاف هذا الحساب مؤقتاً. يرجى مراجعة المدير العام أو المحاسب لإعادة التفعيل.';
      case 'no_branch':
        return 'الحساب غير مربوط بفرع معتمد حالياً. يرجى مراجعة الإدارة لتخصيص الفرع.';
      default:
        return 'يرجى التأكد من رقم الجوال ورمز الدخول الشخصي أو مراجعة الإدارة لتفعيل حسابك.';
    }
  };

  const handleSelectBranchLockPreset = (acc: {
    email: string;
    name: string;
    role: 'sales';
    branchId: string;
    branchName: string;
  }) => {
    const till = resolveBranchCashTill(acc.branchId, branches, cashTills);
    const grp = resolveBranchCustomerGroups(acc.branchId, branches, customerGroups, true)[0];
    completeLogin({
      email: acc.email,
      name: acc.name,
      role: 'sales',
      branchId: acc.branchId,
      branchName: acc.branchName,
      assignedCashTillId: till?.id,
      assignedCustomerGroupId: grp?.id,
      token: `branch-lock-${Date.now()}`,
      loginTime: new Date().toISOString()
    });
  };

  // Full-Screen Mandatory Login Gate when unauthenticated or revoked
  if (isForcedLogin) {
    return (
      <div
        className="min-h-screen w-full bg-slate-950 text-slate-100 flex items-center justify-center p-4 sm:p-6 overflow-auto"
        style={{ touchAction: 'auto', WebkitOverflowScrolling: 'touch' }}
        dir="rtl"
      >
        <div className="w-full max-w-md bg-slate-900/95 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-auto">
          {/* Branded Gate Header */}
          <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/60 border-b border-slate-800 p-5 sm:p-6 text-center space-y-3">
            <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-2xl bg-gradient-to-tr from-sky-500 via-teal-400 to-emerald-400 p-0.5 shadow-lg shadow-sky-900/40 overflow-hidden">
              <img
                src={brandLogoUrl}
                alt={center?.name || 'المبرزي للبصريات والسمعيات'}
                className="w-full h-full object-cover rounded-[14px] bg-slate-950"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-300 text-[11px] font-bold">
                <span>🔒</span>
                <span>بوابة الدخول الموثقة</span>
              </span>
              <h1 className="text-lg sm:text-xl font-black text-white">
                {center?.name || 'المبرزي للبصريات والسمعيات'}
              </h1>
              <p className="text-xs text-slate-400 leading-relaxed">
                أدخل رقم الجوال المسجل ورمز الدخول الشخصي (PIN) لفتح واجهة فرعك المخصصة
              </p>
            </div>
          </div>

          {/* Login Form Body */}
          <form onSubmit={handlePhonePinSubmit} className="p-5 sm:p-6 space-y-4 text-xs">
            {invitedStaffMember && invitedStaffMember.active !== false && (
              <div className="p-3.5 rounded-2xl bg-sky-950/60 border border-sky-500/40 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-sky-200 text-xs sm:text-sm">
                    👋 مرحباً {invitedStaffMember.name}
                  </span>
                  {onClearInviteParams && (
                    <button
                      type="button"
                      onClick={() => {
                        onClearInviteParams();
                        setPhoneInput('');
                        setPinInput('');
                        setLoginError(null);
                      }}
                      className="text-[11px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold cursor-pointer"
                    >
                      تبديل رقم آخر
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-300">
                  الصلاحية: <strong className="text-white">{invitedStaffMember.roleLabel}</strong> · النطاق:{' '}
                  <strong className="text-emerald-300">
                    {invitedStaffMember.branchId === 'all' ? 'عام لجميع الفروع' : invitedStaffMember.branchName}
                  </strong>
                </p>
                <p className="text-[11px] text-sky-300 font-bold">
                  🔑 أدخل رمز الدخول الشخصي (PIN) فقط للانتقال مباشرة إلى واجهة فرعك.
                </p>
              </div>
            )}

            {(revocationMessage || loginError) && (
              <div
                role="alert"
                className="p-3.5 rounded-2xl bg-rose-950/85 border border-rose-500/60 text-rose-100 flex items-start gap-2.5 shadow-md"
              >
                <span className="text-lg shrink-0">⛔</span>
                <div className="space-y-1">
                  <p className="font-black text-xs sm:text-sm text-rose-200">
                    {loginError || revocationMessage}
                  </p>
                  <p className="text-[11px] text-rose-300/90 leading-relaxed">
                    {getDiagnosticHint()}
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="login-phone-input" className="block text-slate-200 font-bold text-xs">
                رقم الجوال المسجل *:
              </label>
              <div className="relative flex items-center">
                <span className="absolute right-3 text-base pointer-events-none">📱</span>
                <input
                  id="login-phone-input"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  dir="ltr"
                  required
                  value={phoneInput}
                  onChange={(e) => {
                    setPhoneInput(sanitizePhoneInput(e.target.value));
                    setLoginError(null);
                    setLoginErrorCode(null);
                  }}
                  placeholder="73XXXXXXX"
                  className="w-full min-h-[48px] bg-slate-950 border border-slate-700 rounded-2xl pr-10 pl-4 py-2.5 text-white font-mono text-sm sm:text-base text-left tracking-wide placeholder:text-slate-600 focus:outline-none focus:border-sky-500 transition"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-pin-input" className="block text-sky-300 font-bold text-xs">
                رمز الدخول الشخصي (PIN) *:
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1 flex items-center">
                  <span className="absolute right-3 text-base pointer-events-none">🔑</span>
                  <input
                    id="login-pin-input"
                    type={showPinChars ? 'text' : 'password'}
                    inputMode="numeric"
                    autoComplete="current-password"
                    autoFocus={Boolean(invitedStaffMember && invitedStaffMember.active !== false)}
                    dir="ltr"
                    required
                    value={pinInput}
                    onChange={(e) => {
                      setPinInput(sanitizePinInput(e.target.value));
                      setLoginError(null);
                      setLoginErrorCode(null);
                    }}
                    placeholder="••••"
                    className="w-full min-h-[48px] bg-slate-950 border border-slate-700 rounded-2xl pr-10 pl-4 py-2.5 text-white font-mono text-base text-left tracking-[0.25em] placeholder:text-slate-600 focus:outline-none focus:border-sky-500 transition"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowPinChars((v) => !v)}
                  className="min-h-[48px] px-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-bold text-xs cursor-pointer touch-manipulation active:scale-95 shrink-0 flex items-center gap-1"
                  title={showPinChars ? 'إخفاء الرمز' : 'إظهار الرمز'}
                  aria-label={showPinChars ? 'إخفاء الرمز' : 'إظهار الرمز'}
                >
                  <span>{showPinChars ? '🙈' : '👁️'}</span>
                  <span>{showPinChars ? 'إخفاء' : 'إظهار'}</span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] py-3 px-4 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 hover:to-teal-400 text-white font-black rounded-2xl text-sm shadow-lg shadow-sky-600/25 transition cursor-pointer active:scale-98 touch-manipulation flex items-center justify-center gap-2"
            >
              <span>🔓</span>
              <span>تسجيل الدخول وفتح النظام</span>
            </button>

            <div className="p-3 bg-slate-950/70 rounded-2xl border border-slate-800/90 text-[11px] text-slate-400 space-y-1 leading-relaxed">
              <p className="font-bold text-slate-300 flex items-center gap-1.5">
                <span>🛡️</span>
                <span>ضوابط العزل والأمان التلقائي:</span>
              </p>
              <p>• يتم فتح واجهة فرعك وصندوقك المعزولة تلقائياً فور التحقق من رقم الجوال ورمز PIN.</p>
              <p>• الصلاحيات الإدارية وإدارة بقية الفروع محصورة بحساب المدير العام فقط.</p>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Modal view when already authenticated inside the workspace
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/90 backdrop-blur-md animate-fadeIn"
      style={{ touchAction: 'auto' }}
      dir="rtl"
    >
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Sticky Top Navigation Bar with Back & Close Buttons */}
        <div className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-slate-900/95 backdrop-blur border-b border-slate-800 gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer touch-manipulation"
          >
            <span>← رجوع</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <span className="text-base shrink-0">🔐</span>
            <h3 className="text-sm font-black text-white truncate">الحساب النشط وتبديل المستخدم</h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-800/80 hover:bg-rose-900/40 text-slate-400 hover:text-rose-400 font-bold transition text-sm cursor-pointer touch-manipulation shrink-0"
            title="إغلاق"
          >
            ×
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          className="flex-1 overflow-auto p-4 pb-24 space-y-4 text-xs"
          style={{ touchAction: 'auto', WebkitOverflowScrolling: 'touch' }}
        >
          {/* Current Active Session Card */}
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
                    : currentRoleNormalized === 'branch_manager'
                    ? 'bg-sky-500/15 border border-sky-500/30 text-sky-300'
                    : 'bg-amber-500/15 border border-amber-500/30 text-amber-300'
                }`}
              >
                {currentRoleNormalized === 'admin'
                  ? '🛡️ المدير العام'
                  : currentRoleNormalized === 'branch_manager'
                  ? '🏢 مدير الفرع'
                  : '💼 موظف المبيعات'}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs gap-2">
              <span className="font-black text-white truncate">{currentSession.name}</span>
              <span className="font-mono text-sky-400 text-[11px] shrink-0">{currentSession.branchName}</span>
            </div>

            <div className="text-[11px] text-slate-400 flex items-center justify-between border-t border-slate-800 pt-1.5">
              <span>نطاق العرض: <strong className="text-slate-200">{currentSession.branchName}</strong></span>
              <span className="text-[10px] text-slate-500 font-mono">
                {currentRoleNormalized !== 'admin' ? '🔒 فرع معزول' : '🌐 كافة الفروع'}
              </span>
            </div>
          </div>

          {/* Admin Switch Tabs */}
          {isAlreadyAdmin && (
            <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-2xl border border-slate-800">
              <button
                type="button"
                onClick={() => setAdminTab('phone_pin')}
                className={`py-2 px-2 rounded-xl font-bold transition cursor-pointer text-xs ${
                  adminTab === 'phone_pin' ? 'bg-sky-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>📱 دخول برقم الجوال وPIN</span>
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('branch_lock')}
                className={`py-2 px-2 rounded-xl font-bold transition cursor-pointer text-xs ${
                  adminTab === 'branch_lock' ? 'bg-sky-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>⚡ قفل سريع على فرع</span>
              </button>
            </div>
          )}

          {/* Switch Account by Phone + PIN */}
          {(!isAlreadyAdmin || adminTab === 'phone_pin') && (
            <form
              onSubmit={handlePhonePinSubmit}
              className="space-y-3 p-4 bg-slate-950/90 rounded-2xl border border-sky-500/35"
            >
              <div className="flex items-start gap-2.5">
                <span className="text-xl">🔑</span>
                <div className="space-y-0.5">
                  <h4 className="font-black text-white text-xs sm:text-sm">
                    تبديل المستخدم برقم الجوال ورمز PIN
                  </h4>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    أدخل رقم جوال الموظف أو المدير العام ورمز الدخول الشخصي للانتقال الآمن.
                  </p>
                </div>
              </div>

              {invitedStaffMember && invitedStaffMember.active !== false && (
                <div className="p-3 rounded-xl bg-sky-950/60 border border-sky-500/40 text-sky-200 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black">👋 مرحباً {invitedStaffMember.name}</span>
                    {onClearInviteParams && (
                      <button
                        type="button"
                        onClick={() => {
                          onClearInviteParams();
                          setPhoneInput('');
                          setPinInput('');
                          setLoginError(null);
                        }}
                        className="text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold cursor-pointer"
                      >
                        تغيير الرقم
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-300">
                    {invitedStaffMember.roleLabel} — {invitedStaffMember.branchId === 'all' ? 'عام لجميع الفروع' : invitedStaffMember.branchName}
                  </p>
                </div>
              )}

              {loginError && (
                <div role="alert" className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/60 text-rose-200 text-xs space-y-1">
                  <div className="font-bold flex items-center gap-2">
                    <span>⛔</span>
                    <span>{loginError}</span>
                  </div>
                  <p className="text-[11px] text-rose-300/90 leading-relaxed">{getDiagnosticHint()}</p>
                </div>
              )}

              <div>
                <label className="block text-slate-300 font-bold text-xs mb-1">رقم الجوال المسجل *:</label>
                <input
                  type="tel"
                  inputMode="tel"
                  dir="ltr"
                  required
                  value={phoneInput}
                  onChange={(e) => {
                    setPhoneInput(sanitizePhoneInput(e.target.value));
                    setLoginError(null);
                    setLoginErrorCode(null);
                  }}
                  placeholder="73XXXXXXX"
                  className="w-full min-h-[44px] bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-sm text-left focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-sky-300 font-bold text-xs mb-1">رمز الدخول الشخصي (PIN) *:</label>
                <div className="flex items-center gap-2">
                  <input
                    type={showPinChars ? 'text' : 'password'}
                    inputMode="numeric"
                    dir="ltr"
                    required
                    value={pinInput}
                    onChange={(e) => {
                      setPinInput(sanitizePinInput(e.target.value));
                      setLoginError(null);
                      setLoginErrorCode(null);
                    }}
                    placeholder="••••"
                    className="flex-1 min-h-[44px] bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-sm text-left tracking-widest focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPinChars((v) => !v)}
                    className="min-h-[44px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-bold text-xs cursor-pointer touch-manipulation shrink-0 flex items-center gap-1"
                    title={showPinChars ? 'إخفاء الرمز' : 'إظهار الرمز'}
                    aria-label={showPinChars ? 'إخفاء الرمز' : 'إظهار الرمز'}
                  >
                    <span>{showPinChars ? '🙈' : '👁️'}</span>
                    <span>{showPinChars ? 'إخفاء' : 'إظهار'}</span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] py-2.5 px-4 bg-gradient-to-r from-sky-600 to-teal-500 hover:from-sky-500 text-white font-black rounded-xl text-xs shadow-lg transition cursor-pointer active:scale-98 touch-manipulation"
              >
                🔐 تحقق وتبديل الحساب
              </button>
            </form>
          )}

          {/* Admin-Only Quick Branch Kiosk Lock */}
          {isAlreadyAdmin && adminTab === 'branch_lock' && (
            <div className="space-y-2.5">
              <label className="text-slate-300 font-bold block">اختر الفرع لقفل الجهاز عليه مؤقتاً:</label>
              {branchCashierPresets.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => handleSelectBranchLockPreset(acc)}
                  className="w-full text-right p-3 rounded-2xl border bg-slate-950/70 border-slate-800 hover:border-sky-500/50 hover:bg-slate-950 transition cursor-pointer active:scale-98 flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-black text-white text-xs flex items-center gap-1.5">
                      <span>💼</span>
                      <span>{acc.name}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 border border-amber-500/30 text-amber-300">
                      🔒 {acc.branchName}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400">{acc.description}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Modal Sticky Footer */}
        <div className="p-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onLogout();
              onClose();
            }}
            className="min-h-[42px] py-2 px-3.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/35 font-bold rounded-xl text-xs transition cursor-pointer flex items-center gap-1.5"
          >
            <span>🚪</span>
            <span>تسجيل الخروج</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] py-2 px-5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
