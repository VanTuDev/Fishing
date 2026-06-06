import React, { useState, useEffect, useCallback } from 'react';
import { Package, AddonProduct, AdditionalItem, Invoice } from './types';
import {
  authApi, packagesApi, addonsApi, invoicesApi,
  ApiPackage, ApiAddon, ApiInvoice,
  AuthUser, saveAuthData, clearAuthData, getSavedUser,
} from './services/api';
import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';
import TicketCreator from './components/TicketCreator';
import RetailCounter from './components/RetailCounter';
import ActiveAnglers from './components/ActiveAnglers';
import Packages from './components/Packages';
import Invoices from './components/Invoices';
import RevenueTable from './components/RevenueTable';
import UserProfile from './components/UserProfile';
import {
  LayoutGrid,
  Calculator,
  Layers,
  Receipt,
  RefreshCw,
  Utensils,
  Anchor,
  LogOut,
  ShieldCheck,
  User,
  BarChart2,
  UserCog,
  ArrowLeft,
} from 'lucide-react';

// ─── Mappers: API types → FE types ───────────────────────────────────────────

function toPackage(ap: ApiPackage): Package {
  return {
    id: ap._id,
    code: ap.code,
    name: ap.name,
    duration: ap.duration,
    price: ap.price,
    status: ap.status,
    description: ap.description,
  };
}

function toAddon(aa: ApiAddon): AddonProduct {
  return {
    id: aa._id,
    name: aa.name,
    price: aa.price,
    status: aa.status,
    category: aa.category,
    description: aa.description,
  };
}

function toInvoice(ai: ApiInvoice): Invoice {
  return {
    id: ai.billId,
    customerName: ai.customerName,
    customerPhone: ai.customerPhone,
    packageName: ai.packageName,
    packageCode: ai.packageCode,
    duration: ai.duration,
    quantity: ai.quantity,
    additionalItems: ai.additionalItems.map((item) => ({
      id: item.addonId,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
    })),
    totalAmount: ai.totalAmount,
    status: ai.status,
    createdAt: ai.createdAt,
    startsAt: ai.startsAt,
    endsAt: ai.endsAt,
    isFishingActive: ai.isFishingActive,
  };
}

// ─── App ─────────────────────────────────────────────────────────────────────

export default function App() {
  // Auth
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => getSavedUser());
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Data
  const [packages, setPackages] = useState<Package[]>([]);
  const [addons, setAddons] = useState<AddonProduct[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  // UI
  const [activeTab, setActiveTab] = useState<'dashboard' | 'ticket' | 'anglers' | 'retail' | 'packages' | 'history' | 'revenue' | 'profile'>('dashboard');
  const [currency, setCurrency] = useState<'VND' | 'USD'>('VND');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);

  const isAdmin = currentUser?.role === 'admin';

  // ── Load data from API ──────────────────────────────────────────────────────

  const loadData = useCallback(async () => {
    setDataLoading(true);
    try {
      const [pkgs, ads, invRes] = await Promise.all([
        packagesApi.getAll(),
        addonsApi.getAll(),
        invoicesApi.getAll({ limit: 200 }),
      ]);
      setPackages(pkgs.map(toPackage));
      setAddons(ads.map(toAddon));
      setInvoices(invRes.invoices.map(toInvoice));
    } catch {
      // silent — lỗi mạng sẽ thể hiện qua UI trống
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser) loadData();
  }, [currentUser, loadData]);

  // ── Auth handlers ───────────────────────────────────────────────────────────

  const handleLogin = async (email: string, password: string) => {
    setLoginLoading(true);
    setLoginError('');
    try {
      const res = await authApi.login(email, password);
      saveAuthData(res.token, res.user);
      setCurrentUser(res.user);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Đăng nhập thất bại');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    clearAuthData();
    setCurrentUser(null);
    setPackages([]);
    setAddons([]);
    setInvoices([]);
    setActiveTab('dashboard');
    setLoginError('');
  };

  // ── Show login page ─────────────────────────────────────────────────────────

  if (!currentUser) {
    return <LoginPage onLogin={handleLogin} error={loginError} loading={loginLoading} />;
  }

  // ── Computed ────────────────────────────────────────────────────────────────

  const activeAnglersCount = invoices.filter(
    (inv) => inv.packageCode && (inv.isFishingActive ?? inv.status === 'unpaid')
  ).length;

  // ── Invoice handlers ────────────────────────────────────────────────────────

  const handleStartSession = async (newInvoice: Invoice) => {
    try {
      const created = await invoicesApi.create({
        customerName: newInvoice.customerName || 'Khách lẻ',
        customerPhone: newInvoice.customerPhone || '',
        packageName: newInvoice.packageName,
        packageCode: newInvoice.packageCode,
        duration: newInvoice.duration,
        quantity: newInvoice.quantity,
        additionalItems: newInvoice.additionalItems.map((item) => ({
          addonId: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
        })),
        totalAmount: newInvoice.totalAmount,
        status: newInvoice.status,
        isFishingActive: newInvoice.isFishingActive,
        startsAt: newInvoice.startsAt,
        endsAt: newInvoice.endsAt,
      });
      const feInvoice = toInvoice(created);
      setInvoices((prev) => [feInvoice, ...prev]);
      if (feInvoice.status === 'paid' && !feInvoice.packageCode) {
        setSelectedInvoiceId(feInvoice.id);
        setActiveTab('history');
      }
    } catch (err) {
      alert('Lỗi tạo phiếu: ' + (err instanceof Error ? err.message : 'Vui lòng thử lại'));
    }
  };

  const handleUpdateSessionAddons = async (invoiceId: string, updatedItems: AdditionalItem[]) => {
    try {
      const invoice = invoices.find((inv) => inv.id === invoiceId);
      if (!invoice) return;
      const pkg = packages.find((p) => p.name === invoice.packageName);
      const baseCost = pkg ? pkg.price * (invoice.quantity || 1) : 0;
      const addonTotal = updatedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

      const updated = await invoicesApi.updateAddons(
        invoiceId,
        updatedItems.map((item) => ({ addonId: item.id, name: item.name, price: item.price, quantity: item.quantity })),
        baseCost + addonTotal
      );
      const feInvoice = toInvoice(updated);
      setInvoices((prev) => prev.map((inv) => (inv.id === invoiceId ? feInvoice : inv)));
    } catch (err) {
      alert('Lỗi cập nhật vật tư: ' + (err instanceof Error ? err.message : 'Vui lòng thử lại'));
    }
  };

  const handleCheckoutSession = async (invoiceId: string) => {
    try {
      const now = new Date();
      const hhmm = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false });
      const ddmmyyyy = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
      const endsAt = `${hhmm} - ${ddmmyyyy}`;

      const updated = await invoicesApi.checkout(invoiceId, endsAt);
      const feInvoice = toInvoice(updated);
      setInvoices((prev) => prev.map((inv) => (inv.id === invoiceId ? feInvoice : inv)));
      setSelectedInvoiceId(invoiceId);
      setActiveTab('history');
    } catch (err) {
      alert('Lỗi checkout: ' + (err instanceof Error ? err.message : 'Vui lòng thử lại'));
    }
  };

  // ── Package CRUD (admin only) ────────────────────────────────────────────────

  const handleAddPackage = async (newPkg: Package) => {
    if (!isAdmin) { alert('Chỉ Admin mới có quyền này'); return; }
    try {
      const created = await packagesApi.create({ code: newPkg.code, name: newPkg.name, duration: newPkg.duration, price: newPkg.price, status: newPkg.status, description: newPkg.description });
      setPackages((prev) => [...prev, toPackage(created)]);
    } catch (err) {
      alert('Lỗi thêm gói: ' + (err instanceof Error ? err.message : 'Vui lòng thử lại'));
    }
  };

  const handleUpdatePackage = async (updatedPkg: Package) => {
    if (!isAdmin) { alert('Chỉ Admin mới có quyền này'); return; }
    try {
      const updated = await packagesApi.update(updatedPkg.id, { code: updatedPkg.code, name: updatedPkg.name, duration: updatedPkg.duration, price: updatedPkg.price, status: updatedPkg.status, description: updatedPkg.description });
      setPackages((prev) => prev.map((p) => (p.id === updatedPkg.id ? toPackage(updated) : p)));
    } catch (err) {
      alert('Lỗi cập nhật gói: ' + (err instanceof Error ? err.message : 'Vui lòng thử lại'));
    }
  };

  const handleDeletePackage = async (pkgId: string) => {
    if (!isAdmin) { alert('Chỉ Admin mới có quyền này'); return; }
    try {
      await packagesApi.delete(pkgId);
      setPackages((prev) => prev.filter((p) => p.id !== pkgId));
    } catch (err) {
      alert('Lỗi xóa gói: ' + (err instanceof Error ? err.message : 'Vui lòng thử lại'));
    }
  };

  // ── Addon CRUD (admin only) ─────────────────────────────────────────────────

  const handleAddAddon = async (newAddon: AddonProduct) => {
    if (!isAdmin) { alert('Chỉ Admin mới có quyền này'); return; }
    try {
      const created = await addonsApi.create({ name: newAddon.name, price: newAddon.price, status: newAddon.status, category: newAddon.category, description: newAddon.description });
      setAddons((prev) => [...prev, toAddon(created)]);
    } catch (err) {
      alert('Lỗi thêm sản phẩm: ' + (err instanceof Error ? err.message : 'Vui lòng thử lại'));
    }
  };

  const handleUpdateAddon = async (updatedAddon: AddonProduct) => {
    if (!isAdmin) { alert('Chỉ Admin mới có quyền này'); return; }
    try {
      const updated = await addonsApi.update(updatedAddon.id, { name: updatedAddon.name, price: updatedAddon.price, status: updatedAddon.status, category: updatedAddon.category, description: updatedAddon.description });
      setAddons((prev) => prev.map((a) => (a.id === updatedAddon.id ? toAddon(updated) : a)));
    } catch (err) {
      alert('Lỗi cập nhật sản phẩm: ' + (err instanceof Error ? err.message : 'Vui lòng thử lại'));
    }
  };

  const handleDeleteAddon = async (addonId: string) => {
    if (!isAdmin) { alert('Chỉ Admin mới có quyền này'); return; }
    try {
      await addonsApi.delete(addonId);
      setAddons((prev) => prev.filter((a) => a.id !== addonId));
    } catch (err) {
      alert('Lỗi xóa sản phẩm: ' + (err instanceof Error ? err.message : 'Vui lòng thử lại'));
    }
  };

  // ── Loading screen ──────────────────────────────────────────────────────────

  if (dataLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4 animate-bounce">🐟</div>
          <p className="text-slate-300 font-bold text-sm">Đang tải dữ liệu...</p>
        </div>
      </div>
    );
  }

  // ── Main layout ─────────────────────────────────────────────────────────────

  const navItems = [
    { id: 'dashboard', label: 'Tổng Quan Hồ', shortLabel: 'Tổng quan', icon: LayoutGrid },
    { id: 'ticket', label: 'Lập Phiếu Câu (Trả trước)', shortLabel: 'Phiếu câu', icon: Calculator },
    { id: 'anglers', label: 'Cần Thủ Đang Câu', shortLabel: 'Đang câu', icon: Anchor, badge: activeAnglersCount },
    { id: 'retail', label: 'Bán Nước & Mồi', shortLabel: 'Bán đồ', icon: Utensils },
    { id: 'packages', label: 'Giá Gói & Vật Tư Thêm', shortLabel: 'Gói câu', icon: Layers },
    { id: 'history', label: 'Hóa Đơn & Báo Cáo', shortLabel: 'Hóa đơn', icon: Receipt },
    { id: 'revenue', label: 'Doanh Số', shortLabel: 'Doanh số', icon: BarChart2 },
    { id: 'profile', label: 'Tài Khoản', shortLabel: 'Tài khoản', icon: UserCog },
  ] as const;

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-[#191c1d] flex flex-col font-sans" id="app-root-container">

      <div className="absolute top-0 left-0 w-full h-80 bg-gradient-to-b from-sky-50 to-transparent pointer-events-none -z-15" />

      {/* Header */}
      <header className="sticky top-0 bg-slate-900 border-b border-white/5 text-white z-40 shadow-sm backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-[#003f87] text-white rounded-xl flex items-center justify-center font-bold shadow-md shadow-[#003f87]/20 border border-blue-500/15">
              🐟
            </div>
            <div>
              <span className="text-base font-black tracking-tight block">FISHING TIME</span>
              <span className="text-[9px] text-[#bbd0ff] uppercase tracking-widest font-mono font-extrabold block">Bảng Giá & Bán Vé Bán Thêm</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Active anglers info */}
            <div className="hidden md:flex flex-col text-right text-[10px] text-blue-200 font-mono leading-tight">
              <span>Cần thủ đang câu: {activeAnglersCount}</span>
              <span>Hệ thống POS thông minh</span>
            </div>

            {/* Reload */}
            <button
              onClick={loadData}
              className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 text-xs px-3 py-2 rounded-xl transition-all text-slate-300 border border-white/10"
              title="Tải lại dữ liệu"
            >
              <RefreshCw size={12} />
              <span className="hidden sm:inline">Tải lại</span>
            </button>

            {/* User info + logout */}
            <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
              <div className="flex items-center gap-1.5">
                {isAdmin
                  ? <ShieldCheck size={13} className="text-amber-400" />
                  : <User size={13} className="text-blue-300" />
                }
                <span className="text-xs font-bold text-white hidden sm:inline">{currentUser.name}</span>
                <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full hidden sm:inline ${isAdmin ? 'bg-amber-500/20 text-amber-300' : 'bg-blue-500/20 text-blue-300'}`}>
                  {isAdmin ? 'Admin' : 'Staff'}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="ml-1 text-slate-400 hover:text-red-400 transition-colors"
                title="Đăng xuất"
              >
                <LogOut size={14} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile sub-header: tên tab hiện tại + nút back nếu có detail view */}
      <div className="md:hidden sticky top-[57px] z-30 bg-white border-b border-slate-100 px-4 py-2.5 flex items-center gap-3 shadow-sm">
        {selectedInvoiceId ? (
          <button onClick={() => setSelectedInvoiceId(null)} className="p-1.5 rounded-lg bg-slate-100 text-slate-600">
            <ArrowLeft size={16} />
          </button>
        ) : null}
        <span className="text-xs font-black text-slate-800 uppercase tracking-wide">
          {selectedInvoiceId
            ? 'Chi tiết hóa đơn'
            : navItems.find(n => n.id === activeTab)?.label ?? ''}
        </span>
      </div>

      {/* Main */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-6 pb-24 md:pb-8 flex flex-col md:flex-row gap-6">

        {/* Sidebar */}
        <aside className="hidden md:block w-64 shrink-0 bg-white border border-slate-150 p-4 rounded-2xl shadow-sm h-fit space-y-2 sticky top-[100px] self-start max-h-[calc(100vh-120px)] overflow-y-auto">
          <p className="text-[10px] font-black text-slate-400 uppercase px-2 tracking-wider mb-4">Mục lục chính</p>

          {navItems.map(({ id, label, icon: Icon, badge }) => (
            <button
              key={id}
              onClick={() => { setActiveTab(id); setSelectedInvoiceId(null); }}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-black transition-all ${
                activeTab === id ? 'bg-[#003f87] text-white shadow-md shadow-blue-900/10' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon size={16} />
              <div className="flex justify-between items-center w-full">
                <span>{label}</span>
                {badge && badge > 0 && (
                  <span className="bg-emerald-500 text-white text-[9px] font-bold h-4 w-4 rounded-full flex items-center justify-center animate-pulse">
                    {badge}
                  </span>
                )}
              </div>
            </button>
          ))}

          <div className="pt-6 border-t border-slate-100 mt-4 px-2">
            <span className="text-[9px] font-black text-slate-400 block uppercase mb-2">Trạng thái quầy</span>
            <div className="flex items-center gap-2 text-[10px] font-bold text-slate-600">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Đang trực tuyến</span>
            </div>
            <p className="text-[9px] text-slate-400 mt-1 font-mono">
              {new Date().toLocaleDateString('vi-VN')}
            </p>
          </div>
        </aside>

        {/* Content */}
        <section className="flex-1 min-w-0">
          {activeTab === 'dashboard' && (
            <Dashboard
              invoices={invoices}
              activeAnglers={activeAnglersCount}
              onViewInvoice={(id) => { setSelectedInvoiceId(id); setActiveTab('history'); }}
              onNavigateToTab={(tab) => {
                if (tab === 'pos') setActiveTab('ticket');
                else if (tab === 'dashboard' || tab === 'packages' || tab === 'history') setActiveTab(tab);
                setSelectedInvoiceId(null);
              }}
              currency={currency}
              toggleCurrency={() => setCurrency((p) => (p === 'VND' ? 'USD' : 'VND'))}
            />
          )}

          {activeTab === 'ticket' && (
            <TicketCreator
              packages={packages}
              invoices={invoices}
              onStartSession={handleStartSession}
              currency={currency}
            />
          )}

          {activeTab === 'anglers' && (
            <ActiveAnglers
              invoices={invoices}
              onCheckoutSession={handleCheckoutSession}
              currency={currency}
            />
          )}

          {activeTab === 'retail' && (
            <RetailCounter
              addons={addons}
              invoices={invoices}
              onStartSession={handleStartSession}
              onUpdateSessionAddons={handleUpdateSessionAddons}
              currency={currency}
            />
          )}

          {activeTab === 'packages' && (
            <Packages
              packages={packages}
              onAddPackage={handleAddPackage}
              onUpdatePackage={handleUpdatePackage}
              onDeletePackage={handleDeletePackage}
              addons={addons}
              onAddAddon={handleAddAddon}
              onUpdateAddon={handleUpdateAddon}
              onDeleteAddon={handleDeleteAddon}
              currency={currency}
            />
          )}

          {activeTab === 'history' && (
            <Invoices
              invoices={invoices}
              selectedInvoiceId={selectedInvoiceId}
              onSelectInvoice={setSelectedInvoiceId}
              onClearSelectedInvoice={() => setSelectedInvoiceId(null)}
              currency={currency}
            />
          )}

          {activeTab === 'revenue' && (
            <RevenueTable isAdmin={isAdmin} currency={currency} />
          )}

          {activeTab === 'profile' && (
            <UserProfile
              currentUser={currentUser}
              onUserUpdated={(user) => setCurrentUser(user)}
            />
          )}
        </section>
      </main>

      {/* Mobile bottom nav */}
      <footer className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-150 py-2.5 px-1 z-50 flex justify-around items-center shadow-lg rounded-t-2xl">
        {navItems.map(({ id, shortLabel, icon: Icon, badge }) => (
          <button
            key={id}
            onClick={() => { setActiveTab(id); setSelectedInvoiceId(null); }}
            className={`flex flex-col items-center gap-1 text-[9px] font-black flex-1 transition-all relative ${
              activeTab === id ? 'text-[#003f87]' : 'text-slate-400'
            }`}
          >
            <Icon size={17} />
            <span className="hidden min-[375px]:inline">{shortLabel}</span>
            {badge && badge > 0 && (
              <span className="absolute -top-0.5 right-2 bg-emerald-500 text-white text-[8px] font-bold h-3.5 w-3.5 rounded-full flex items-center justify-center">
                {badge}
              </span>
            )}
          </button>
        ))}
      </footer>
    </div>
  );
}
