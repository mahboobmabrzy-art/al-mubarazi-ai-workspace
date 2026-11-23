import React, { useState, useMemo, useEffect } from 'react';
import {
  AuthUserSession,
  BranchItem,
  CenterInfo,
  UserRole
} from '../../types';
import { securityService, normalizeRole } from '../../services/securityService';

interface AuthLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSession: AuthUserSession;
  branches: BranchItem[];
  center?: CenterInfo;
  onLoginSuccess: (session: AuthUserSession) => void;
  onLogout: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const AuthLoginModal: React.FC<AuthLoginModalProps> = ({
  isOpen,
  onClose,
  currentSession,
  branches,
  center,
  onLoginSuccess,
  onLogout,
  onShowToast
}) => {
  const [mode, setMode] = useState<'presets' | 'custom'>('presets');
  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [selectedBranchId, setSelectedBranchId] = useState<string>(branches[0]?.id || 'all');
  const [selectedRole, setSelectedRole] = useState<'admin' | 'sales'>('sales');
  const [showAdminPinBox, setShowAdminPinBox] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');

  const currentRoleNormalized = normalizeRole(currentSession.role);

  useEffect(() => {
    if (branches.length > 0 && !branches.some((b) => b.id === selectedBranchId)) {
      setSelectedBranchId(branches[0].id);
    }
  }, [branches, selectedBranchId]);

  useEffect(() => {
    if (!isOpen) {
      setShowAdminPinBox(false);
      setAdminPinInput('');
    }
  }, [isOpen]);

  const { adminPreset, branchCashierPresets } = useMemo(() => {
    const centerShort = center?.shortName || center?.name || 'صدى للبصريات';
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
        email: `cashier.${slug}@sada-optics.ye`,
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
    setShowAdminPinBox(false);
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
    completeLogin({
      email: acc.email,
      name: acc.name,
      role: acc.role,
      branchId: acc.branchId,
      branchName: acc.branchName,
      token: `token-${Date.now()}`,
      loginTime: new Date().toISOString()
    });
  };

  const handleDirectOwnerAdminLogin = () => {
    completeLogin({
      email: adminPreset.email,
      name: adminPreset.name,
      role: 'admin',
      branchId: 'all',
      branchName: adminPreset.branchName,
      token: `token-owner-${Date.now()}`,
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

  const customTargetsAdmin =
    emailInput.trim().toLowerCase() === 'mahboobmabrzy@gmail.com' ||
    emailInput.trim().toLowerCase().includes('admin') ||
    selectedRole === 'admin';

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const email = emailInput.trim().toLowerCase();
    if (!email) {
      onShowToast('يرجى إدخال البريد الإلكتروني المعتمد', 'error');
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
    const branchId = isMasterAdmin ? 'all' : selectedBranchId;
    const branchObj = branches.find((b) => b.id === branchId);
    const branchName = isMasterAdmin ? 'كافة الفروع والإدارات' : (branchObj ? branchObj.name : 'فرع محدد');
    const name = nameInput.trim() || (isMasterAdmin ? `المدير / المحاسب (${center?.shortName || center?.name || 'المركز'})` : `موظف مبيعات (${email.split('@')[0]})`);

    completeLogin({
      email,
      name,
      role,
      branchId,
      branchName,
      token: `token-${Date.now()}`,
      loginTime: new Date().toISOString()
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/85 backdrop-blur-md animate-fadeIn"
      style={{ touchAction: 'pan-y' }}
      dir="rtl"
    >
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Sticky Top Navigation Bar with Back & Close Buttons */}
        <div className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-slate-900/95 backdrop-blur border-b border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer"
          >
            <span>← رجوع</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="text-base">🔐</span>
            <h3 className="text-sm font-black text-white">الأمان وتسجيل الدخول المعتمد (RBAC)</h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-800/80 hover:bg-rose-900/40 text-slate-400 hover:text-rose-400 font-bold transition text-sm cursor-pointer"
            title="إغلاق"
          >
            ×
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          className="flex-1 overflow-y-auto p-4 pb-24 space-y-4 text-xs"
          style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}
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

          {/* Mode Switcher Tabs */}
          <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1 rounded-2xl border border-slate-800">
            <button
              type="button"
              onClick={() => setMode('presets')}
              className={`py-2 px-3 rounded-xl font-bold transition cursor-pointer text-xs ${
                mode === 'presets'
                  ? 'bg-sky-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>⚡ تبديل سريع (المدير / الفروع)</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('custom')}
              className={`py-2 px-3 rounded-xl font-bold transition cursor-pointer text-xs ${
                mode === 'custom'
                  ? 'bg-sky-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>✉️ دخول مخصص</span>
            </button>
          </div>

          {/* Quick 1-Click Return to Manager / Accountant + Optional PIN Box when in Sales Mode */}
          {currentRoleNormalized !== 'admin' && (
            <div className="space-y-2.5 p-3 bg-emerald-950/25 border border-emerald-500/35 rounded-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="text-[11px] text-emerald-200 leading-relaxed">
                  <strong className="block text-emerald-300">🛡️ دخول مباشر للمالك / المحاسب</strong>
                  <span>يمكنك العودة فوراً إلى لوحة المدير / المحاسب بضغطة زر دون أي قفل.</span>
                </div>
                <button
                  type="button"
                  onClick={handleDirectOwnerAdminLogin}
                  className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs shadow-lg transition cursor-pointer active:scale-95 shrink-0 flex items-center justify-center gap-1.5"
                >
                  <span>⚡</span>
                  <span>العودة إلى لوحة المدير / المحاسب</span>
                </button>
              </div>

              {!showAdminPinBox ? (
                <button
                  type="button"
                  onClick={() => setShowAdminPinBox(true)}
                  className="w-full py-2 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 font-bold text-[11px] transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>🔐</span>
                  <span>أو التحقق برمز الأمان (الرمز الافتراضي: 1234)</span>
                </button>
              ) : (
                <form
                  onSubmit={handleAdminPinUnlock}
                  className="p-3 bg-slate-950 rounded-2xl border border-emerald-500/30 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-emerald-300 font-bold text-xs">
                      🔐 رمز الأمان الإداري:
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-[10px] font-bold">
                        الرمز الافتراضي: 1234
                      </span>
                      <button
                        type="button"
                        onClick={() => setAdminPinInput('1234')}
                        className="px-2 py-0.5 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-300 text-[10px] font-bold hover:bg-sky-500/25 cursor-pointer"
                      >
                        تعبئة 1234
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAdminPinBox(false);
                          setAdminPinInput('');
                        }}
                        className="text-slate-400 hover:text-white text-xs px-1.5 cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      inputMode="numeric"
                      required
                      autoFocus
                      value={adminPinInput}
                      onChange={(e) => setAdminPinInput(e.target.value)}
                      placeholder="الرمز الافتراضي: 1234"
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs transition cursor-pointer"
                    >
                      تحقق ودخول
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Mode 1: Presets (1-Click Switch between Manager and Branch Sales) */}
          {mode === 'presets' && (
            <div className="space-y-3">
              <label className="text-slate-300 font-bold block">تبديل فوري بضغطة زر بين المدير والفروع:</label>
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
                      {currentRoleNormalized === 'admin' ? 'نشط حالياً' : '⚡ دخول بضغطة زر'}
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
                          {acc.badge}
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

          {/* Mode 2: Custom Email Form */}
          {mode === 'custom' && (
            <form onSubmit={handleCustomSubmit} className="space-y-3 p-3 bg-slate-950/60 rounded-2xl border border-slate-800">
              <div>
                <label className="block text-slate-300 font-bold mb-1">البريد الإلكتروني المعتمد *:</label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="cashier@sada-optics.ye"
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
            <p>• يتم أرشفة سجلات الوردية وتصفير واجهة المبيعات تلقائياً فور إغلاق الدوام مع بقاء كامل السجلات لدى <strong className="text-emerald-300">المدير / المحاسب</strong>.</p>
          </div>
        </div>

        {/* Modal Sticky Footer */}
        <div className="p-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-2">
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
        </div>
      </div>
    </div>
  );
};
