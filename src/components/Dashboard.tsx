import React from 'react';
import { Invoice } from '../types';
import { 
  TrendingUp, 
  FileText, 
  Users, 
  Anchor, 
  ChevronRight, 
  Calendar,
  DollarSign,
  Activity,
  ArrowUpRight,
  Sparkles,
  Zap
} from 'lucide-react';

interface DashboardProps {
  invoices: Invoice[];
  activeAnglers: number;
  onViewInvoice: (invoiceId: string) => void;
  onNavigateToTab: (tab: 'dashboard' | 'pos' | 'packages' | 'history') => void;
  currency: 'VND' | 'USD';
  toggleCurrency: () => void;
}

export default function Dashboard({ 
  invoices, 
  activeAnglers, 
  onViewInvoice, 
  onNavigateToTab,
  currency,
  toggleCurrency
}: DashboardProps) {

  const formatPrice = (amount: number) => {
    if (currency === 'USD') {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount / 25000);
    }
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);

  const todayInvoices = invoices.filter(inv => inv.createdAt.startsWith(todayStr));
  const todayRevenue = todayInvoices
    .filter(inv => inv.status === 'paid')
    .reduce((sum, inv) => sum + inv.totalAmount, 0);

  // Weekly revenue from real invoices (Mon–Sun of current week)
  const DAY_LABELS = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const startOfWeek = new Date(today);
  const dayOfWeek = today.getDay(); // 0=Sun
  startOfWeek.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1)); // Mon
  startOfWeek.setHours(0, 0, 0, 0);

  const weeklyData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    const dStr = d.toISOString().slice(0, 10);
    const value = invoices
      .filter(inv => inv.status === 'paid' && inv.createdAt.startsWith(dStr))
      .reduce((sum, inv) => sum + inv.totalAmount, 0);
    const jsDay = d.getDay();
    return {
      day: DAY_LABELS[jsDay],
      value,
      isToday: dStr === todayStr,
    };
  });

  const maxVal = Math.max(...weeklyData.map(d => d.value), 1);

  return (
    <div id="dashboard-container" className="space-y-6">
      
      {/* 1. Header Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 p-6 md:p-8 rounded-2xl shadow-xl text-white">
        {/* Abstract background graphics */}
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute top-1/2 left-1/3 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl pointer-events-none"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-[#82b1ff] border border-white/5">
              <Sparkles size={12} className="animate-pulse" />
              <span>Hệ Thống Quản Lý Câu Cá Toàn Diện & Sát Cá</span>
            </div>
            
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-slate-200">
              Fishing Time POS
            </h1>
            <p className="text-sm text-slate-300 max-w-xl font-light">
              Doanh thu thực tế, lập phiếu câu rực rỡ, quản lý đồ ăn mồi câu độc quyền. Thiết kế tối ưu hiển thị ngoài trời cực sắc nét.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Currency switcher bar */}
            <button
              id="dashboard-currency-toggle"
              onClick={toggleCurrency}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/10 text-xs font-bold transition-all"
            >
              <span className="text-slate-400">Đơn vị:</span>
              <span className="text-amber-400">{currency}</span>
            </button>

            <button
              onClick={() => onNavigateToTab('pos')}
              className="flex items-center gap-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-lg shadow-blue-500/20 active:scale-95 transition-all"
            >
              <Zap size={14} />
              <span>Bán vé & Đồ ăn ngay</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Premium Bento Grid Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Metric 1 - Revenue Today */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-300 relative group">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#003f87] to-blue-500 rounded-t-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">Hôm nay</span>
            <div className="p-2 rounded-xl bg-blue-50 text-[#003f87]">
              <DollarSign size={18} />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-2xl font-black text-slate-805 tracking-tight">
              {todayRevenue > 0 ? formatPrice(todayRevenue) : <span className="text-slate-300">N/A</span>}
            </p>
            <p className="text-xs text-slate-400 mt-1 font-light">
              {todayInvoices.filter(i => i.status === 'paid').length} hóa đơn hôm nay
            </p>
          </div>
        </div>

        {/* Metric 2 - Active Anglers */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-300 relative group">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 to-amber-500 rounded-t-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">Khách đang câu</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Anchor size={18} />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black text-slate-805 tracking-tight">
                {activeAnglers}
              </p>
              <span className="text-xs font-semibold text-slate-400">cần thủ</span>
            </div>
            <p className="text-xs text-slate-500 mt-1 font-semibold flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-slate-500 font-light">Đang thả cần tại hồ câu</span>
            </p>
          </div>
        </div>

        {/* Metric 3 - Invoices Generated */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-300 relative group">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-t-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">Phiếu xuất xưởng</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <FileText size={18} />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-2xl font-black text-slate-850 tracking-tight">
              {invoices.length}
            </p>
            <p className="text-xs text-slate-500 mt-1 font-light">
              Mã kiểm tra trực tuyến sẵn sàng
            </p>
          </div>
        </div>

        {/* Metric 4 - Total Active Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-300 relative group">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-t-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">Sắp thu (Unpaid)</span>
            <div className="p-2 rounded-xl bg-purple-50 text-indigo-600">
              <Activity size={18} />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-2xl font-black text-indigo-950 tracking-tight">
              {formatPrice(invoices.filter(i => i.status === 'unpaid').reduce((sum, i) => sum + i.totalAmount, 0))}
            </p>
            <p className="text-xs text-slate-500 mt-1 font-light">
              Thanh toán khi khách đối cần
            </p>
          </div>
        </div>
      </div>

      {/* 3. Main Chart & Service Spotlights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Weekly Revenue Columns - Super beautiful */}
        <div className="bg-white p-6 rounded-2xl border border-slate-150 shadow-sm lg:col-span-2 space-y-4">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">Xu Hướng Doanh Thu Tuần</h2>
              <p className="text-xs text-slate-405 font-light">Doanh số kỷ lục được thống kê chi tiết theo ngày</p>
            </div>
            
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-100 text-xs font-semibold text-slate-505">
              <Calendar size={14} className="text-slate-450" />
              <span>Tuần này</span>
            </div>
          </div>

          <div className="relative h-64 mt-4 pt-4">
            {/* Grid background markers — dynamic based on maxVal */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none text-[10px] text-slate-400 font-mono pb-8">
              {[1, 0.67, 0.33].map((ratio) => (
                <div key={ratio} className="border-b border-dashed border-slate-100 w-full pb-1">
                  <span>{maxVal > 1 ? formatPrice(Math.round(maxVal * ratio)) : '—'}</span>
                </div>
              ))}
              <div></div>
            </div>

            {/* Custom Responsive SVG Bars */}
            <div className="absolute inset-x-0 bottom-0 top-2 flex justify-between items-end pb-8 px-2">
              {weeklyData.map((data, index) => {
                const percentageHeight = (data.value / maxVal) * 85; 
                const isSelected = data.isToday; 
                
                return (
                  <div key={index} className="flex flex-col items-center flex-1 h-full max-w-[56px] justify-end group cursor-pointer relative">
                    
                    {/* Floating pill tooltips */}
                    <div className="opacity-0 group-hover:opacity-100 absolute bottom-full mb-1 bg-slate-900 text-white rounded-lg text-[10px] font-bold py-1 px-2 pointer-events-none transition-all duration-250 z-20 whitespace-nowrap shadow-xl">
                      {formatPrice(data.value)}
                    </div>
                    
                    {/* Bar visual with gradient styling */}
                    <div 
                      style={{ height: `${percentageHeight}%` }}
                      className={`w-10 rounded-t-lg transition-all duration-300 relative overflow-hidden ${
                        isSelected 
                          ? 'bg-gradient-to-b from-[#003f87] to-indigo-800 shadow-md ring-2 ring-blue-200' 
                          : 'bg-gradient-to-b from-slate-200 to-slate-100 hover:from-blue-100 hover:to-blue-50'
                      }`}
                    >
                      {/* Active status pulse internally */}
                      {isSelected && (
                        <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                      )}
                    </div>
                    
                    {/* Label below */}
                    <span className={`text-[11px] mt-2.5 font-bold tracking-tight whitespace-nowrap ${isSelected ? 'text-[#003f87]' : 'text-slate-500'}`}>
                      {data.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Spotlights panel */}
        <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-lg relative overflow-hidden flex flex-col justify-between">
          {/* Neon blob */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/35 rounded-full blur-3xl pointer-events-none"></div>
          
          <div className="space-y-4">
            <span className="inline-block bg-blue-500/20 text-blue-300 text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-widest border border-blue-500/30">
              Công cụ quản trị
            </span>
            <h3 className="text-xl font-bold tracking-tight leading-snug">
              Bắt Đầu Tạo Phiếu & Thiết Lập Bảng Giá
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed font-light">
              Giao diện không còn phụ thuộc vào số hồ câu chật hẹp. Giờ đây bạn có thể trực tiếp đón vô số nhà câu sành sỏi, bán thêm đủ loại mồi chất lượng cao nước suối lạnh.
            </p>
          </div>

          <div className="space-y-2 mt-8 z-10">
            <button 
              id="sidebar-nav-pos-btn"
              onClick={() => onNavigateToTab('pos')} 
              className="w-full flex items-center justify-between bg-white text-slate-900 font-extrabold px-4.5 py-3 rounded-xl text-xs hover:bg-slate-50 active:scale-98 transition-all shadow-md"
            >
              <span className="flex items-center gap-2">
                <Users size={15} />
                Làm vé & Bán kem, mồi ngay
              </span>
              <ArrowUpRight size={15} />
            </button>
            
            <button 
              id="sidebar-nav-p-btn"
              onClick={() => onNavigateToTab('packages')} 
              className="w-full flex items-center justify-between bg-[#191c1d]/30 hover:bg-[#191c1d]/50 text-slate-200 font-bold px-4.5 py-3 rounded-xl text-xs transition-all border border-white/10"
            >
              <span>Xem bảng giá & Sửa sản phẩm</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* 4. Dynamic Billing Logs (Today's activities) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-150 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Hóa Đơn Mới Hôm Nay</h2>
            <p className="text-xs text-slate-400">Xem và click in tức thời cho từng cần thủ</p>
          </div>
          
          <button
            onClick={() => onNavigateToTab('history')}
            className="text-xs font-bold text-[#003f87] hover:text-[#002f66] flex items-center gap-1.5 transition-all group"
          >
            <span>Quản lý lịch sử chi tiết</span>
            <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>

        {invoices.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {invoices.slice(0, 5).map((invoice) => (
              <div 
                key={invoice.id}
                onClick={() => onViewInvoice(invoice.id)}
                className="flex items-center justify-between py-4 hover:bg-slate-50/70 p-2.5 rounded-xl transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  {/* Initials circle */}
                  <div className={`h-10 w-10 rounded-full font-bold text-xs flex items-center justify-center shrink-0 ${
                    invoice.status === 'paid' ? 'bg-[#003f87]/10 text-[#003f87]' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {invoice.customerName.slice(0, 2).toUpperCase()}
                  </div>
                  
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-slate-950">#{invoice.id}</span>
                      <span className="text-xs font-bold text-slate-800">
                        {invoice.customerName}
                      </span>
                      {invoice.packageName ? (
                        <span className="text-[10px] bg-sky-50 text-sky-700 px-2 py-0.5 rounded-md font-semibold">
                          Gói: {invoice.packageName}
                        </span>
                      ) : (
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-semibold">
                          Chỉ mua đồ bán thêm
                        </span>
                      )}
                    </div>
                    
                    <p className="text-[10px] text-slate-400 font-light mt-1 uppercase tracking-wider font-mono">
                      Yêu cầu: {invoice.startsAt.split(' - ')[0]} • SĐT: {invoice.customerPhone}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-sm font-black text-slate-805 block">
                    {formatPrice(invoice.totalAmount)}
                  </span>
                  
                  <span className={`inline-block py-0.5 px-2 text-[9px] font-bold rounded-full mt-1.5 tracking-wide ${
                    invoice.status === 'paid' 
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                      : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                  }`}>
                    {invoice.status === 'paid' ? 'Hoàn thành' : 'Đang thả cần'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-slate-400 text-xs italic">
            Chưa có hóa đơn nào được lập hôm nay.
          </div>
        )}
      </div>

    </div>
  );
}
