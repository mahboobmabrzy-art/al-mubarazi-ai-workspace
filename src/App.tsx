import React, { useState } from 'react';
import { Sidebar } from './components/navigation/Sidebar';
import { AppHeader } from './components/navigation/AppHeader';
import { Toast, ToastData } from './components/ui/Toast';
import { DashboardView } from './components/views/DashboardView';
import { SalesInvoicesView } from './components/views/SalesInvoicesView';
import { CustomersView } from './components/views/CustomersView';
import { SuppliersView } from './components/views/SuppliersView';
import { ExpensesWorkshopView } from './components/views/ExpensesWorkshopView';
import { BranchesBanksView } from './components/views/BranchesBanksView';
import { StaffAttendanceAdvancesView } from './components/views/StaffAttendanceAdvancesView';
import { SettingsRolesView } from './components/views/SettingsRolesView';
import { AuditControlCenterModal } from './components/modals/AuditControlCenterModal';
import { ThermalReceiptModal } from './components/ThermalReceiptModal';
import { PWAInstallModal } from './components/PWAInstallModal';
import { storageService } from './services/storageService';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  AppNavTab,
  UserRole,
  InvoiceRecord,
  PatientExamRecord,
  ReceiptVoucher,
  MaintenanceTicket,
  ProductItem,
  CenterInfo,
  BranchItem,
  CashTillItem,
  BankAccountItem,
  CustomerGroupItem,
  CustomerItem,
  SupplierItem,
  StaffMember,
  ExpenseItem,
  StaffAttendanceRecord,
  StaffAdvanceRecord,
  BankDepositConfirmation,
  AuditAlert
} from './types';

export default function App() {
  // Core Entities State from storageService
  const [centerInfo, setCenterInfo] = useState<CenterInfo>(storageService.getCenterInfo());
  const [products, setProducts] = useState<ProductItem[]>(storageService.getProducts());
  const [invoices, setInvoices] = useState<InvoiceRecord[]>(storageService.getInvoices());
  const [exams, setExams] = useState<PatientExamRecord[]>(storageService.getExams());
  const [receipts, setReceipts] = useState<ReceiptVoucher[]>(storageService.getReceipts());
  const [tickets, setTickets] = useState<MaintenanceTicket[]>(storageService.getMaintenance());
  const [branches, setBranches] = useState<BranchItem[]>(storageService.getBranches());
  const [cashTills, setCashTills] = useState<CashTillItem[]>(storageService.getCashTills());
  const [bankAccounts, setBankAccounts] = useState<BankAccountItem[]>(storageService.getBankAccounts());
  const [customerGroups, setCustomerGroups] = useState<CustomerGroupItem[]>(storageService.getCustomerGroups());
  const [customers, setCustomers] = useState<CustomerItem[]>(storageService.getCustomers());
  const [suppliers, setSuppliers] = useState<SupplierItem[]>(storageService.getSuppliers());
  const [staff, setStaff] = useState<StaffMember[]>(storageService.getStaff());
  const [expenses, setExpenses] = useState<ExpenseItem[]>(storageService.getExpenses());
  const [attendance, setAttendance] = useState<StaffAttendanceRecord[]>(storageService.getAttendance());
  const [advances, setAdvances] = useState<StaffAdvanceRecord[]>(storageService.getAdvances());
  const [bankDeposits, setBankDeposits] = useState<BankDepositConfirmation[]>(storageService.getBankDeposits());
  const [auditAlerts, setAuditAlerts] = useState<AuditAlert[]>(storageService.getAuditAlerts());

  // Navigation & User Role State
  const [currentTab, setCurrentTab] = useState<AppNavTab>('dashboard');
  const [currentUserRole, setCurrentUserRole] = useState<UserRole>(storageService.getUserRole());
  const [selectedBranchId, setSelectedBranchId] = useState<string>(storageService.getBranchFilter());
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & Notifications
  const [toast, setToast] = useState<ToastData | null>(null);
  const [selectedReceiptInvoice, setSelectedReceiptInvoice] = useState<InvoiceRecord | null>(null);
  const [showPWAInstallModal, setShowPWAInstallModal] = useState(false);
  const [showAuditModal, setShowAuditModal] = useState(false);

  const { isInstallable, isInstalled, isOnline, installApp } = usePWAInstall();

  // Toast Helper
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({
      id: `toast-${Date.now()}`,
      message,
      type
    });
  };

  // User Role Switcher
  const handleRoleChange = (role: UserRole) => {
    setCurrentUserRole(role);
    storageService.saveUserRole(role);
  };

  // Branch Filter Change
  const handleBranchFilterChange = (branchId: string) => {
    setSelectedBranchId(branchId);
    storageService.saveBranchFilter(branchId);
  };

  // Invoices Handlers
  const handleAddInvoice = (newInv: InvoiceRecord) => {
    const updated = [newInv, ...invoices];
    setInvoices(updated);
    storageService.saveInvoices(updated);

    // Record receipt voucher automatically if paid > 0
    if (newInv.paidYER > 0) {
      const newVoucher: ReceiptVoucher = {
        id: `rec-${Date.now()}`,
        voucherNumber: `RCV-2026-${Math.floor(100 + Math.random() * 900)}`,
        date: new Date().toISOString().slice(0, 10),
        type: 'قبض',
        partyName: newInv.customerName,
        amountYER: newInv.paidYER,
        category: newInv.isAudiologyOrder ? 'مبيعات سماعات' : 'مبيعات نظارات',
        referenceInvoiceId: newInv.invoiceNumber,
        branchName: newInv.branchName,
        receivedBy: 'أمين الصندوق - صدى الزبيري',
        notes: `دفعة عن فاتورة ${newInv.invoiceNumber}`
      };
      const updatedVouchers = [newVoucher, ...receipts];
      setReceipts(updatedVouchers);
      storageService.saveReceipts(updatedVouchers);
    }
  };

  const handleDeleteInvoice = (id: string) => {
    const updated = invoices.filter((i) => i.id !== id);
    setInvoices(updated);
    storageService.saveInvoices(updated);
  };

  const handleUpdateInvoiceStatus = (id: string, status: InvoiceRecord['status']) => {
    const updated = invoices.map((inv) => (inv.id === id ? { ...inv, status } : inv));
    setInvoices(updated);
    storageService.saveInvoices(updated);
  };

  // Customers Handlers
  const handleAddCustomer = (newCust: CustomerItem) => {
    const updated = [newCust, ...customers];
    setCustomers(updated);
    storageService.saveCustomers(updated);
  };

  // Exams Handlers
  const handleAddExam = (newExam: PatientExamRecord) => {
    const updated = [newExam, ...exams];
    setExams(updated);
    storageService.saveExams(updated);
  };

  // Suppliers Handlers
  const handleAddSupplier = (newSup: SupplierItem) => {
    const updated = [newSup, ...suppliers];
    setSuppliers(updated);
    storageService.saveSuppliers(updated);
  };

  const handleDeleteSupplier = (id: string) => {
    const updated = suppliers.filter((s) => s.id !== id);
    setSuppliers(updated);
    storageService.saveSuppliers(updated);
  };

  const handleRecordSupplierPayment = (id: string, amount: number) => {
    const updated = suppliers.map((s) => {
      if (s.id === id) {
        return {
          ...s,
          balanceDueYER: Math.max(0, s.balanceDueYER - amount)
        };
      }
      return s;
    });
    setSuppliers(updated);
    storageService.saveSuppliers(updated);
  };

  // Maintenance Handlers
  const handleAddMaintenance = (newTicket: MaintenanceTicket) => {
    const updated = [newTicket, ...tickets];
    setTickets(updated);
    storageService.saveMaintenance(updated);
  };

  const handleDeleteMaintenance = (id: string) => {
    const updated = tickets.filter((t) => t.id !== id);
    setTickets(updated);
    storageService.saveMaintenance(updated);
  };

  const handleUpdateMaintenanceStatus = (id: string, status: MaintenanceTicket['status']) => {
    const updated = tickets.map((t) => (t.id === id ? { ...t, status } : t));
    setTickets(updated);
    storageService.saveMaintenance(updated);
  };

  // Expenses Handlers
  const handleAddExpense = (newExp: ExpenseItem) => {
    const updated = [newExp, ...expenses];
    setExpenses(updated);
    storageService.saveExpenses(updated);
  };

  const handleDeleteExpense = (id: string) => {
    const updated = expenses.filter((e) => e.id !== id);
    setExpenses(updated);
    storageService.saveExpenses(updated);
  };

  // Branches Handlers
  const handleAddBranch = (newBranch: BranchItem) => {
    const updated = [...branches, newBranch];
    setBranches(updated);
    storageService.saveBranches(updated);
  };

  const handleUpdateBranch = (updatedB: BranchItem) => {
    const updated = branches.map((b) => (b.id === updatedB.id ? updatedB : b));
    setBranches(updated);
    storageService.saveBranches(updated);
  };

  const handleDeleteBranch = (id: string) => {
    const updated = branches.filter((b) => b.id !== id);
    setBranches(updated);
    storageService.saveBranches(updated);
  };

  // Cash Tills Handlers
  const handleAddCashTill = (newTill: CashTillItem) => {
    const updated = [...cashTills, newTill];
    setCashTills(updated);
    storageService.saveCashTills(updated);
  };

  const handleUpdateCashTill = (updatedT: CashTillItem) => {
    const updated = cashTills.map((t) => (t.id === updatedT.id ? updatedT : t));
    setCashTills(updated);
    storageService.saveCashTills(updated);
  };

  // Bank Accounts Handlers
  const handleAddBankAccount = (newAcc: BankAccountItem) => {
    const updated = [...bankAccounts, newAcc];
    setBankAccounts(updated);
    storageService.saveBankAccounts(updated);
  };

  const handleUpdateBankAccount = (updatedAcc: BankAccountItem) => {
    const updated = bankAccounts.map((a) => (a.id === updatedAcc.id ? updatedAcc : a));
    setBankAccounts(updated);
    storageService.saveBankAccounts(updated);
  };

  // Customer Groups
  const handleAddCustomerGroup = (newGrp: CustomerGroupItem) => {
    const updated = [...customerGroups, newGrp];
    setCustomerGroups(updated);
    storageService.saveCustomerGroups(updated);
  };

  // Staff Handlers
  const handleAddStaff = (newStaff: StaffMember) => {
    const updated = [...staff, newStaff];
    setStaff(updated);
    storageService.saveStaff(updated);
  };

  const handleUpdateStaff = (updatedStaff: StaffMember) => {
    const updated = staff.map((s) => (s.id === updatedStaff.id ? updatedStaff : s));
    setStaff(updated);
    storageService.saveStaff(updated);
  };

  // Attendance Handlers
  const handleUpdateAttendance = (rec: StaffAttendanceRecord) => {
    const updated = attendance.map((a) => (a.id === rec.id ? rec : a));
    setAttendance(updated);
    storageService.saveAttendance(updated);
  };

  const handleAddAttendance = (rec: StaffAttendanceRecord) => {
    const updated = [rec, ...attendance];
    setAttendance(updated);
    storageService.saveAttendance(updated);
  };

  // Advances & Personal Drawings Handlers
  const handleAddAdvance = (newAdv: StaffAdvanceRecord) => {
    const updatedAdvances = [newAdv, ...advances];
    setAdvances(updatedAdvances);
    storageService.saveAdvances(updatedAdvances);

    // Automatically update staff advance balance
    const updatedStaff = staff.map((s) => {
      if (s.id === newAdv.staffId) {
        return {
          ...s,
          currentAdvanceBalanceYER: (s.currentAdvanceBalanceYER || 0) + newAdv.amountYER
        };
      }
      return s;
    });
    setStaff(updatedStaff);
    storageService.saveStaff(updatedStaff);

    // Deduct cash from the chosen branch cash till
    const updatedTills = cashTills.map((till) => {
      if (till.id === newAdv.paidFromCashTillId) {
        return {
          ...till,
          currentBalanceYER: Math.max(0, till.currentBalanceYER - newAdv.amountYER)
        };
      }
      return till;
    });
    setCashTills(updatedTills);
    storageService.saveCashTills(updatedTills);
  };

  const handleDeductAdvanceInstallment = (advanceId: string) => {
    const targetAdv = advances.find((a) => a.id === advanceId);
    if (!targetAdv) return;

    const remaining = Math.max(0, targetAdv.amountYER - targetAdv.totalDeductedYER);
    const deduction = Math.min(remaining, targetAdv.monthlyDeductionYER);

    const updatedAdvances = advances.map((a) => {
      if (a.id === advanceId) {
        const newTotalDeducted = a.totalDeductedYER + deduction;
        const isDone = newTotalDeducted >= a.amountYER;
        return {
          ...a,
          totalDeductedYER: newTotalDeducted,
          repaymentStatus: isDone ? ('مخصوم بالكامل' as const) : ('قيد الخصم' as const)
        };
      }
      return a;
    });
    setAdvances(updatedAdvances);
    storageService.saveAdvances(updatedAdvances);

    // Decrease staff advance balance
    const updatedStaff = staff.map((s) => {
      if (s.id === targetAdv.staffId) {
        return {
          ...s,
          currentAdvanceBalanceYER: Math.max(0, (s.currentAdvanceBalanceYER || 0) - deduction)
        };
      }
      return s;
    });
    setStaff(updatedStaff);
    storageService.saveStaff(updatedStaff);

    showToast(`تم خصم قسط ${deduction.toLocaleString()} ر.ي من حساب ${targetAdv.staffName} بنجاح`, 'success');
  };

  const handleSettleAdvanceFull = (advanceId: string) => {
    const targetAdv = advances.find((a) => a.id === advanceId);
    if (!targetAdv) return;

    const remaining = Math.max(0, targetAdv.amountYER - targetAdv.totalDeductedYER);

    const updatedAdvances = advances.map((a) => {
      if (a.id === advanceId) {
        return {
          ...a,
          totalDeductedYER: a.amountYER,
          repaymentStatus: 'مسدد نقداً' as const
        };
      }
      return a;
    });
    setAdvances(updatedAdvances);
    storageService.saveAdvances(updatedAdvances);

    // Clear staff advance balance
    const updatedStaff = staff.map((s) => {
      if (s.id === targetAdv.staffId) {
        return {
          ...s,
          currentAdvanceBalanceYER: Math.max(0, (s.currentAdvanceBalanceYER || 0) - remaining)
        };
      }
      return s;
    });
    setStaff(updatedStaff);
    storageService.saveStaff(updatedStaff);

    showToast(`تم سداد سلفة ${targetAdv.staffName} بالكامل نقداً`, 'success');
  };

  // Bank Deposits Handlers
  const handleAddBankDeposit = (dep: BankDepositConfirmation) => {
    const updated = [dep, ...bankDeposits];
    setBankDeposits(updated);
    storageService.saveBankDeposits(updated);
  };

  const handleConfirmDeposit = (id: string) => {
    const target = bankDeposits.find((d) => d.id === id);
    if (!target) return;

    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const updatedDeposits = bankDeposits.map((d) =>
      d.id === id
        ? {
            ...d,
            status: 'مؤكد ومطابق' as const,
            confirmedBy: 'محسن السقاف (المحاسب المالي)',
            confirmedAt: now
          }
        : d
    );
    setBankDeposits(updatedDeposits);
    storageService.saveBankDeposits(updatedDeposits);

    // Increase target bank account balance
    const updatedAccounts = bankAccounts.map((acc) => {
      if (acc.id === target.bankAccountId) {
        return {
          ...acc,
          currentBalanceYER: acc.currentBalanceYER + target.amountYER
        };
      }
      return acc;
    });
    setBankAccounts(updatedAccounts);
    storageService.saveBankAccounts(updatedAccounts);

    // Resolve associated unconfirmed bank transfer alert if exists
    const updatedAlerts = auditAlerts.map((a) =>
      a.referenceId === target.referenceNumber ? { ...a, isResolved: true } : a
    );
    setAuditAlerts(updatedAlerts);
    storageService.saveAuditAlerts(updatedAlerts);

    showToast(`تم تأكيد ومطابقة الإيداع المصرفي بمبلغ ${target.amountYER.toLocaleString()} ر.ي`, 'success');
  };

  // Audit Alerts Handlers
  const handleResolveAlert = (id: string) => {
    const updated = auditAlerts.map((a) => (a.id === id ? { ...a, isResolved: true } : a));
    setAuditAlerts(updated);
    storageService.saveAuditAlerts(updated);
    showToast('تمت تسوية التنبيه الرقابي بنجاح', 'info');
  };

  const handleTriggerAuditAlert = (alert: AuditAlert) => {
    const updated = [alert, ...auditAlerts];
    setAuditAlerts(updated);
    storageService.saveAuditAlerts(updated);
  };

  const handleRegisterTillVariance = (tillName: string, expected: number, actual: number, note: string) => {
    const diff = actual - expected;
    const alert: AuditAlert = {
      id: `alert-${Date.now()}`,
      type: 'till_variance',
      title: `فارق صندوق نقدي: ${tillName}`,
      description: `تم رصد ${diff < 0 ? 'عجز' : 'فائض'} في جرد الصندوق بمقدار ${Math.abs(diff).toLocaleString()} ر.ي (الرصيد الدفتري: ${expected.toLocaleString()} ر.ي - الفعلي: ${actual.toLocaleString()} ر.ي). ${note}`,
      severity: diff < 0 ? 'critical' : 'warning',
      date: new Date().toISOString().slice(0, 10),
      isResolved: false
    };
    handleTriggerAuditAlert(alert);
  };

  const handleUpdateCenterInfo = (info: CenterInfo) => {
    setCenterInfo(info);
    storageService.saveCenterInfo(info);
  };

  // Reset to Defaults
  const handleResetDefaults = () => {
    storageService.resetToDefaults();
    setCenterInfo(storageService.getCenterInfo());
    setProducts(storageService.getProducts());
    setInvoices(storageService.getInvoices());
    setExams(storageService.getExams());
    setReceipts(storageService.getReceipts());
    setTickets(storageService.getMaintenance());
    setBranches(storageService.getBranches());
    setCashTills(storageService.getCashTills());
    setBankAccounts(storageService.getBankAccounts());
    setCustomerGroups(storageService.getCustomerGroups());
    setCustomers(storageService.getCustomers());
    setSuppliers(storageService.getSuppliers());
    setStaff(storageService.getStaff());
    setExpenses(storageService.getExpenses());
    setAttendance(storageService.getAttendance());
    setAdvances(storageService.getAdvances());
    setBankDeposits(storageService.getBankDeposits());
    setAuditAlerts(storageService.getAuditAlerts());
    setCurrentUserRole('admin');
    setSelectedBranchId('all');
    showToast('تمت استعادة إعدادات وبيانات المركز الافتراضية بنجاح', 'info');
  };

  // Dynamic Primary Action
  const getPrimaryActionConfig = () => {
    switch (currentTab) {
      case 'dashboard':
      case 'sales':
        return {
          label: 'فاتورة جديدة',
          handler: () => setCurrentTab('sales')
        };
      case 'customers':
        return {
          label: 'عميل جديد',
          handler: () => setCurrentTab('customers')
        };
      case 'suppliers':
        return {
          label: 'مورد جديد',
          handler: () => setCurrentTab('suppliers')
        };
      case 'expenses':
        return {
          label: 'صيانة / مصروف',
          handler: () => setCurrentTab('expenses')
        };
      case 'branches':
        return {
          label: 'إضافة فرع',
          handler: () => setCurrentTab('branches')
        };
      case 'staff':
        return {
          label: 'سلفة / مسحوب',
          handler: () => setCurrentTab('staff')
        };
      default:
        return undefined;
    }
  };

  const primaryAction = getPrimaryActionConfig();

  // Compute live active alerts count across the whole system
  const todayStr = new Date().toISOString().slice(0, 10);
  const overdueDebtCount = invoices.filter(
    (i) => i.remainingYER > 0 && i.paymentTerm !== 'نقداً' && i.dueDate && i.dueDate <= todayStr
  ).length;
  const unconfirmedDepositsCount = bankDeposits.filter((d) => d.status === 'بانتظار التأكيد').length;
  const unresolvedAlertsCount = auditAlerts.filter((a) => !a.isResolved).length;
  const totalActiveAlertsCount = overdueDebtCount + unconfirmedDepositsCount + unresolvedAlertsCount;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-row w-full font-sans antialiased text-right" dir="rtl">
      {/* 1. Collapsible Responsive Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        currentUserRole={currentUserRole}
        onChangeUserRole={handleRoleChange}
        center={centerInfo}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        isMobileOpen={isMobileDrawerOpen}
        onCloseMobile={() => setIsMobileDrawerOpen(false)}
        alertsCount={totalActiveAlertsCount}
        onOpenAuditModal={() => setShowAuditModal(true)}
      />

      {/* 2. Main Viewport Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden min-h-screen">
        {/* Top Header Bar */}
        <AppHeader
          currentTab={currentTab}
          center={centerInfo}
          branches={branches}
          selectedBranchId={selectedBranchId}
          onSelectBranch={handleBranchFilterChange}
          currentUserRole={currentUserRole}
          isOnline={isOnline}
          isInstallable={isInstallable}
          onOpenPWAInstall={() => setShowPWAInstallModal(true)}
          onOpenMobileMenu={() => setIsMobileDrawerOpen(true)}
          onPrimaryAction={primaryAction?.handler}
          primaryActionLabel={primaryAction?.label}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="بحث في الفواتير والعملاء والمرضى..."
          alertsCount={totalActiveAlertsCount}
          onOpenAuditModal={() => setShowAuditModal(true)}
        />

        {/* View Content Viewport */}
        <main className="flex-1 p-3 sm:p-6 max-w-7xl mx-auto w-full space-y-6 pb-20 sm:pb-8">
          {currentTab === 'dashboard' && (
            <DashboardView
              invoices={invoices}
              exams={exams}
              tickets={tickets}
              cashTills={cashTills}
              bankAccounts={bankAccounts}
              branches={branches}
              auditAlerts={auditAlerts}
              bankDeposits={bankDeposits}
              advances={advances}
              selectedBranchId={selectedBranchId}
              onNavigateTab={setCurrentTab}
              onOpenNewInvoice={() => setCurrentTab('sales')}
              onOpenNewCustomer={() => setCurrentTab('customers')}
              onOpenAuditModal={() => setShowAuditModal(true)}
              currentUserRole={currentUserRole}
            />
          )}

          {currentTab === 'sales' && (
            <SalesInvoicesView
              invoices={invoices}
              products={products}
              branches={branches}
              cashTills={cashTills}
              bankAccounts={bankAccounts}
              customerGroups={customerGroups}
              selectedBranchId={selectedBranchId}
              center={centerInfo}
              currentUserRole={currentUserRole}
              onAddInvoice={handleAddInvoice}
              onDeleteInvoice={handleDeleteInvoice}
              onUpdateInvoiceStatus={handleUpdateInvoiceStatus}
              onOpenReceipt={(inv) => setSelectedReceiptInvoice(inv)}
              onAddBranch={handleAddBranch}
              onAddCashTill={handleAddCashTill}
              onAddBankAccount={handleAddBankAccount}
              onAddCustomerGroup={handleAddCustomerGroup}
              onAddBankDeposit={handleAddBankDeposit}
              onShowToast={showToast}
            />
          )}

          {currentTab === 'customers' && (
            <CustomersView
              customers={customers}
              exams={exams}
              invoices={invoices}
              branches={branches}
              customerGroups={customerGroups}
              selectedBranchId={selectedBranchId}
              center={centerInfo}
              currentUserRole={currentUserRole}
              onAddCustomer={handleAddCustomer}
              onAddExam={handleAddExam}
              onShowToast={showToast}
            />
          )}

          {currentTab === 'suppliers' && (
            <SuppliersView
              suppliers={suppliers}
              center={centerInfo}
              currentUserRole={currentUserRole}
              onAddSupplier={handleAddSupplier}
              onDeleteSupplier={handleDeleteSupplier}
              onRecordSupplierPayment={handleRecordSupplierPayment}
              onShowToast={showToast}
            />
          )}

          {currentTab === 'expenses' && (
            <ExpensesWorkshopView
              tickets={tickets}
              expenses={expenses}
              branches={branches}
              cashTills={cashTills}
              bankAccounts={bankAccounts}
              selectedBranchId={selectedBranchId}
              center={centerInfo}
              currentUserRole={currentUserRole}
              onAddTicket={handleAddMaintenance}
              onDeleteTicket={handleDeleteMaintenance}
              onUpdateTicketStatus={handleUpdateMaintenanceStatus}
              onAddExpense={handleAddExpense}
              onDeleteExpense={handleDeleteExpense}
              onShowToast={showToast}
            />
          )}

          {currentTab === 'branches' && (
            <BranchesBanksView
              branches={branches}
              cashTills={cashTills}
              bankAccounts={bankAccounts}
              bankDeposits={bankDeposits}
              center={centerInfo}
              currentUserRole={currentUserRole}
              onAddBranch={handleAddBranch}
              onUpdateBranch={handleUpdateBranch}
              onDeleteBranch={handleDeleteBranch}
              onAddCashTill={handleAddCashTill}
              onUpdateCashTill={handleUpdateCashTill}
              onAddBankAccount={handleAddBankAccount}
              onUpdateBankAccount={handleUpdateBankAccount}
              onConfirmDeposit={handleConfirmDeposit}
              onAddBankDeposit={handleAddBankDeposit}
              onRegisterTillVariance={handleRegisterTillVariance}
              onShowToast={showToast}
            />
          )}

          {currentTab === 'staff' && (
            <StaffAttendanceAdvancesView
              staff={staff}
              attendance={attendance}
              advances={advances}
              branches={branches}
              cashTills={cashTills}
              center={centerInfo}
              currentUserRole={currentUserRole}
              onAddStaff={handleAddStaff}
              onUpdateStaff={handleUpdateStaff}
              onUpdateAttendance={handleUpdateAttendance}
              onAddAttendance={handleAddAttendance}
              onAddAdvance={handleAddAdvance}
              onDeductAdvanceInstallment={handleDeductAdvanceInstallment}
              onSettleAdvanceFull={handleSettleAdvanceFull}
              onTriggerAuditAlert={handleTriggerAuditAlert}
              onShowToast={showToast}
            />
          )}

          {currentTab === 'settings' && (
            <SettingsRolesView
              center={centerInfo}
              currentUserRole={currentUserRole}
              onChangeUserRole={handleRoleChange}
              onUpdateCenterInfo={handleUpdateCenterInfo}
              onResetDefaults={handleResetDefaults}
              onShowToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Smart Control & Audit Center Modal */}
      <AuditControlCenterModal
        isOpen={showAuditModal}
        onClose={() => setShowAuditModal(false)}
        alerts={auditAlerts}
        invoices={invoices}
        staff={staff}
        advances={advances}
        bankDeposits={bankDeposits}
        cashTills={cashTills}
        center={centerInfo}
        currentUserRole={currentUserRole}
        onResolveAlert={handleResolveAlert}
        onConfirmDeposit={handleConfirmDeposit}
        onShowToast={showToast}
      />

      {/* Global Modals: Thermal Receipt & PWA Install */}
      <ThermalReceiptModal
        isOpen={!!selectedReceiptInvoice}
        invoice={selectedReceiptInvoice}
        center={centerInfo}
        onClose={() => setSelectedReceiptInvoice(null)}
      />

      <PWAInstallModal
        isOpen={showPWAInstallModal}
        onClose={() => setShowPWAInstallModal(false)}
        onInstall={installApp}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
      />

      {/* Toast Notification Banner */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
