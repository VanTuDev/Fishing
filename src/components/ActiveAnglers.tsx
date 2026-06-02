import React, { useState, useEffect } from 'react';
import { Invoice } from '../types';
import {
  Anchor,
  Clock,
  Search,
  User,
  Phone,
  CheckCircle2,
  Calendar,
  TrendingUp,
  Inbox,
  Sparkles,
  AlertTriangle,
  History,
  CalendarDays,
  Check,
  X
} from 'lucide-react';
import ConfirmDialog from './ConfirmDialog';

interface ActiveAnglersProps {
  invoices: Invoice[];
  onCheckoutSession: (invoiceId: string) => void;
  currency: 'VND' | 'USD';
}

export default function ActiveAnglers({
  invoices,
  onCheckoutSession,
  currency
}: ActiveAnglersProps) {
  const [subTab, setSubTab] = useState<'today' | 'history'>('today');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Checkout confirm dialog state
  const [checkoutTarget, setCheckoutTarget] = useState<Invoice | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  const handleCheckout = (session: Invoice) => {
    setCheckoutTarget(session);
  };

  const handleCheckoutConfirm = () => {
    if (!checkoutTarget) return;
    setCheckoutLoading(true);
    onCheckoutSession(checkoutTarget.id);
    setCheckoutLoading(false);
    setCheckoutTarget(null);
  };

  // Local quick-tick to refresh progress times on current screen
  const [tick, setTick] = useState<number>(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setTick(t => t + 1);
    }, 5000); // refresh time calculation every 5 seconds
    return () => clearInterval(interval);
  }, []);

  // Format Helpers
  const formatMoney = (amount: number) => {
    if (currency === 'USD') {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount / 25000);
    }
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const formatDateLabel = (date: Date) => {
    const today = new Date();

    const isToday = date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();

    const d = date.getDate().toString().padStart(2, '0');
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const y = date.getFullYear();

    return `${d}/${m}/${y}${isToday ? ' (Hôm nay)' : ''}`;
  };

  // Check if two dates are on the same calendar day
  const isSameCalendarDay = (d1: Date, d2: Date) => {
    return d1.getDate() === d2.getDate() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getFullYear() === d2.getFullYear();
  };

  // Convert invoice creation string to Date safely
  const getInvoiceDate = (createdAtIso: string) => {
    try {
      return new Date(createdAtIso);
    } catch (e) {
      return new Date();
    }
  };

  // Generate sequence of the last 30 calendar days
  const last30Days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return d;
  });

  // 1. Filter TODAY'S fishing package invoices ("cứ mỗi ngày nó sẽ reset lại trang đó trống")
  const todayInvoices = invoices.filter(inv => {
    if (!inv.packageCode) return false;
    const invoiceDate = getInvoiceDate(inv.createdAt);
    return isSameCalendarDay(invoiceDate, new Date());
  });

  // Calculate elapsed time, progress percentage, and check if expired
  const getElapsedAndPercentage = (createdAtIso: string, durationHours?: number) => {
    if (!durationHours) return { percent: 0, elapsedText: 'Tính tự do', isExpired: false };

    try {
      const createdTime = new Date(createdAtIso).getTime();
      const nowTime = new Date().getTime();
      const elapsedMs = nowTime - createdTime;
      const elapsedHours = elapsedMs / (1000 * 60 * 60);

      const percent = Math.min(100, Math.max(0, (elapsedHours / durationHours) * 100));
      const hoursPassed = Math.floor(elapsedHours);
      const minsPassed = Math.floor((elapsedHours % 1) * 60);

      const isExpired = elapsedHours >= durationHours;

      let elapsedText = `${hoursPassed}h ${minsPassed}m đã trôi qua`;
      if (isExpired) {
        elapsedText = `Hết giờ (+${Math.floor(elapsedHours - durationHours)}h ${Math.floor(((elapsedHours - durationHours) % 1) * 60)}m)`;
      }

      return {
        percent: Math.round(percent),
        elapsedText,
        isExpired
      };
    } catch (err) {
      return { percent: 15, elapsedText: 'Đang câu...', isExpired: false };
    }
  };

  // State to switch high-level sub-tab for today: Active vs Finished
  const [todaySubTab, setTodaySubTab] = useState<'fishing' | 'finished'>('fishing');

  // Filter clients actively fishing (isFishingActive is true AND time is not expired)
  const activeFishingSessionsToday = todayInvoices.filter(inv => {
    const isFishingActive = inv.isFishingActive ?? (inv.status === 'unpaid');
    if (!isFishingActive) return false;

    const { isExpired } = getElapsedAndPercentage(inv.createdAt, inv.duration);
    return !isExpired;
  });

  // Filter clients finished fishing (isFishingActive is false OR time has expired)
  const completedFishingSessionsToday = todayInvoices.filter(inv => {
    const isFishingActive = inv.isFishingActive ?? (inv.status === 'unpaid');
    if (!isFishingActive) return true; // Checked-out is finished

    const { isExpired } = getElapsedAndPercentage(inv.createdAt, inv.duration);
    return isExpired; // Expired is also in the finished category
  });

  // Filter list by search terms
  const filteredActiveSessions = activeFishingSessionsToday.filter(inv => {
    const term = searchTerm.toLowerCase();
    return (
      inv.customerName.toLowerCase().includes(term) ||
      inv.customerPhone.toLowerCase().includes(term) ||
      (inv.packageCode && inv.packageCode.toLowerCase().includes(term))
    );
  });

  const filteredCompletedSessions = completedFishingSessionsToday.filter(inv => {
    const term = searchTerm.toLowerCase();
    return (
      inv.customerName.toLowerCase().includes(term) ||
      inv.customerPhone.toLowerCase().includes(term) ||
      (inv.packageCode && inv.packageCode.toLowerCase().includes(term))
    );
  });

  // 2. Filter historical sessions for selected date & search term
  const historicalSessionsForDate = invoices.filter(inv => {
    if (!inv.packageCode) return false; // must be a fishing package
    const invoiceDate = getInvoiceDate(inv.createdAt);
    return isSameCalendarDay(invoiceDate, selectedDate);
  }).filter(inv => {
    const term = searchTerm.toLowerCase();
    return (
      inv.customerName.toLowerCase().includes(term) ||
      inv.customerPhone.toLowerCase().includes(term) ||
      (inv.packageCode && inv.packageCode.toLowerCase().includes(term))
    );
  });

  // Quick stats calculations
  const totalAnglersActiveToday = activeFishingSessionsToday.length;
  const totalAnglersCompletedToday = completedFishingSessionsToday.length;

  return (
    <>
    <div className="space-y-6" id="active-anglers-viewport">

      {/* Top Navigation Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-[#003f87]/10 text-[#003f87] rounded-xl flex items-center justify-center">
            <Anchor size={20} className="animate-spin" style={{ animationDuration: '6s' }} />
          </div>
          <div>
            <h1 className="text-base font-black text-slate-900 tracking-tight">Khu Vực Quản Lý Cần Thủ</h1>
            <p className="text-xs text-slate-400 font-light">Giám sát cần thủ thả cần và tra cứu lịch sử 30 ngày qua.</p>
          </div>
        </div>

        {/* View Switch Tab Buttons */}
        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-205/60 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setSubTab('today')}
            className={`flex-1 sm:flex-none text-xs font-black px-4 py-2 rounded-lg transition-all flex items-center justify-center gap-2 ${subTab === 'today'
              ? 'bg-white text-[#003f87] shadow-sm'
              : 'text-slate-500 hover:text-slate-800'
              }`}
          >
            <Clock size={14} />
            <span>Hồ Câu Hôm Nay ({totalAnglersActiveToday})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`flex-1 sm:flex-none text-xs font-black px-4 py-2 rounded-lg transition-all flex items-center justify-center gap-2 ${subTab === 'history'
              ? 'bg-white text-[#003f87] shadow-sm'
              : 'text-slate-500 hover:text-slate-800'
              }`}
          >
            <History size={14} />
            <span>Tra Cứu Lịch Sử (30 ngày)</span>
          </button>
        </div>
      </div>

      {subTab === 'today' ? (
        <div className="space-y-6">
          {/* Today Stats Ribbon */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gradient-to-r from-sky-800 to-[#003f87] p-5 rounded-2xl text-white shadow-sm flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[10px] font-extrabold text-sky-200 uppercase tracking-widest block">Đang Ở Trong Hồ (Thực câu)</span>
                <span className="text-3xl font-black block tracking-tight">{totalAnglersActiveToday} cần thủ</span>
                <span className="text-[10px] text-sky-100 font-light block">Hệ thống reset trống tự động khi sang ngày mới</span>
              </div>

            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">Trạng Thái Hồ Hôm Nay</span>
                <div className="flex items-center gap-1.5 pt-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="text-xs font-bold text-slate-705">Quầy kiểm soát đang mở</span>
                </div>
                <span className="text-[10px] text-slate-450 block font-light">Tự động giám sát khung giờ của từng cần thủ</span>
              </div>
              <div className="h-10 w-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
                <Sparkles size={18} />
              </div>
            </div>
          </div>

          {/* Active Grid Control Box */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <h2 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                  <Anchor size={18} className="text-[#003f87]" />
                  Danh Sách Cần Thủ Thả Cần Hôm Nay
                </h2>
                <p className="text-xs text-slate-400 font-light">
                  Khi hết giờ quy định hoặc khi nhấn thu cần, khách sẽ chuyển ngay sang bộ phận lưu trữ đã câu xong.
                </p>
              </div>

              {/* Subtabs to separate "Khách đang câu" from "Khách đã câu xong" */}
              <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 self-start">
                <button
                  type="button"
                  onClick={() => setTodaySubTab('fishing')}
                  className={`text-xs font-black px-4.5 px-4 py-2 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${todaySubTab === 'fishing'
                    ? 'bg-[#003f87] text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                  <span> Đang câu ({totalAnglersActiveToday})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTodaySubTab('finished')}
                  className={`text-xs font-black px-4.5 px-4 py-2 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${todaySubTab === 'finished'
                    ? 'bg-[#003f87] text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                  <span> Đã câu xong ({totalAnglersCompletedToday})</span>
                </button>
              </div>

              <div className="relative w-full lg:w-72">
                <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Tìm theo tên bãi, SĐT, mã..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full text-xs pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003f87]/40 text-slate-800"
                />
              </div>
            </div>

            {/* Display list based on currently active sub-tab */}
            {todaySubTab === 'fishing' ? (
              filteredActiveSessions.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 animate-fadeIn">
                  {filteredActiveSessions.map(session => {
                    const { percent, elapsedText, isExpired } = getElapsedAndPercentage(session.createdAt, session.duration);

                    return (
                      <div
                        key={session.id}
                        className="bg-slate-50/70 border border-slate-200/85 rounded-xl p-5 space-y-4 transition-all flex flex-col justify-between hover:border-slate-300 shadow-sm"
                      >
                        <div className="space-y-3">
                          <div className="flex justify-between items-start gap-2">
                            <div className="space-y-0.5">
                              <h4 className="font-extrabold text-slate-900 text-sm tracking-tight">{session.customerName}</h4>
                              <p className="text-[10px] text-slate-450 font-mono">SĐT: {session.customerPhone}</p>
                            </div>

                            <span className="text-[9px] bg-sky-100 text-[#003f87] border border-sky-200 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider font-mono">
                              Đang Câu
                            </span>
                          </div>

                          {/* Progress display */}
                          {session.duration && (
                            <div className="space-y-1.5 p-3 rounded-xl border border-slate-150 bg-white shadow-inner">
                              <div className="flex justify-between text-[10px] text-slate-500 font-bold font-mono">
                                <span>⏱ {session.startsAt.split(' - ')[0]}</span>
                                <span className="text-[9px] px-1.5 py-0.5 rounded font-black bg-blue-50 text-[#003f87]">
                                  {elapsedText}
                                </span>
                                <span>{session.endsAt.split(' - ')[0]}</span>
                              </div>

                              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                <div
                                  style={{ width: `${percent}%` }}
                                  className="h-full rounded-full transition-all duration-300 bg-[#003f87]"
                                ></div>
                              </div>

                              <div className="flex justify-between items-center text-[9px] text-slate-400 font-mono font-light">
                                <span>Thả từ: {session.startsAt.split(' - ')[0]}</span>
                                <span className="font-bold text-slate-600">Gói đăng ký: {session.duration}h</span>
                              </div>
                            </div>
                          )}

                          <div className="rounded-xl p-3 space-y-1.5 text-xs bg-slate-200/20 text-slate-650">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-400">Gói thả cần:</span>
                              <span className="font-bold text-slate-800">{session.packageName} ({session.packageCode})</span>
                            </div>

                            <div className="flex justify-between text-[11px] font-bold text-slate-800 pt-1.5 border-t border-slate-200/70">
                              <span className="text-slate-400">Tổng phí (Đã thu):</span>
                              <span className="text-sm text-[#003f87]">{formatMoney(session.totalAmount)} đ</span>
                            </div>
                          </div>
                        </div>

                        {/* Active Checkout Button */}
                        <button
                          type="button"
                          onClick={() => handleCheckout(session)}
                          className="w-full font-black text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-98 mt-3 border bg-white hover:bg-slate-100 text-[#003f87] border-slate-250"
                        >
                          <Clock size={14} />
                          <span>Thu Cần & Đóng Ca</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-16 border-2 border-dashed rounded-2xl border-slate-200 space-y-3 bg-slate-50/50">
                  <div className="p-3 bg-slate-100 rounded-full inline-block text-slate-400">
                    <Inbox size={28} className="mx-auto" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-700">Chưa có cần thủ nào đang thả cần hôm nay</p>
                    <p className="text-xs text-slate-400 font-light">
                      Lập phiếu câu mới tại quầy dịch vụ để hiển thị danh sách thả cần ở đây.
                    </p>
                  </div>
                </div>
              )
            ) : (
              /* TAB FOR COMPLETED / EXPIRED ANGLERS */
              filteredCompletedSessions.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 animate-fadeIn">
                  {filteredCompletedSessions.map(session => {
                    const { percent, elapsedText, isExpired } = getElapsedAndPercentage(session.createdAt, session.duration);

                    // Check if they are officially checked out OR just expired in-situ
                    const isOfficiallyCheckedOut = !(session.isFishingActive ?? (session.status === 'unpaid'));

                    return (
                      <div
                        key={session.id}
                        className={`border rounded-xl p-5 space-y-4 transition-all flex flex-col justify-between ${isOfficiallyCheckedOut
                          ? 'bg-emerald-50/20 border-emerald-150/70'
                          : 'bg-rose-50/40 border-rose-200/70 shadow-sm'
                          }`}
                      >
                        <div className="space-y-3">
                          <div className="flex justify-between items-start gap-2">
                            <div className="space-y-0.5">
                              <h4 className="font-extrabold text-slate-900 text-sm tracking-tight">{session.customerName}</h4>
                              <p className="text-[10px] text-slate-450 font-mono">SĐT: {session.customerPhone}</p>
                            </div>

                            {isOfficiallyCheckedOut ? (
                              <span className="text-[9px] bg-emerald-100 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider font-mono">
                                Đã Đóng Ca
                              </span>
                            ) : (
                              <span className="text-[9px] bg-rose-100 text-rose-800 border border-rose-250 px-2.5 py-1 rounded-full font-black uppercase tracking-wider font-mono flex items-center gap-1 animate-pulse">
                                <AlertTriangle size={10} /> Hết Giờ
                              </span>
                            )}
                          </div>

                          {/* Time display */}
                          <div className="space-y-1.5 p-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/50">
                            <div className="flex justify-between text-[10px] text-slate-500 font-bold font-mono">
                              <span>⏱ Thả: {session.startsAt.split(' - ')[0]}</span>
                              <span className="text-[9px] text-[#003f87] font-bold">
                                {isOfficiallyCheckedOut ? 'Đã thu cần' : elapsedText}
                              </span>
                              <span>⏱ Thu: {session.endsAt.split(' - ')[0]}</span>
                            </div>

                            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                              <div
                                style={{ width: '100%' }}
                                className={`h-full rounded-full ${isOfficiallyCheckedOut ? 'bg-emerald-505 bg-emerald-500' : 'bg-neutral-400'}`}
                              ></div>
                            </div>

                            <div className="flex justify-between items-center text-[9px] text-slate-400 font-mono">
                              <span>Đăng ký: {session.duration}h</span>
                              {isOfficiallyCheckedOut && <span className="text-emerald-700 font-bold">✓ Hoàn thành lúc {session.endsAt.split(' - ')[0]}</span>}
                            </div>
                          </div>

                          <div className="rounded-xl p-3 space-y-1.5 text-xs bg-slate-100/80 text-slate-650">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-400">Gói đã dùng:</span>
                              <span className="font-bold text-slate-800">{session.packageName} ({session.packageCode})</span>
                            </div>

                            <div className="flex justify-between text-[11px] font-bold text-slate-800 pt-1.5 border-t border-slate-200">
                              <span className="text-slate-400">Thu trước:</span>
                              <span className="text-sm text-[#003f87]">{formatMoney(session.totalAmount)} đ</span>
                            </div>
                          </div>
                        </div>

                        {/* Action display */}
                        {!isOfficiallyCheckedOut ? (
                          <button
                            type="button"
                            onClick={() => handleCheckout(session)}
                            className="w-full font-black text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-98 mt-3 border bg-rose-600 hover:bg-rose-700 text-white border-rose-550"
                          >
                            <Clock size={14} />
                            <span>Xác Nhận Thu Cần & Đóng Ca</span>
                          </button>
                        ) : (
                          <div className="text-center py-2.5 bg-emerald-50/50 border border-emerald-150 rounded-xl text-emerald-800 text-xs font-bold mt-3">
                            ✓ Đã giải phóng vị trí câu
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-16 border-2 border-dashed rounded-2xl border-slate-200 space-y-3 bg-slate-50/50">
                  <div className="p-3 bg-slate-100 rounded-full inline-block text-slate-400">
                    <CheckCircle2 size={28} className="mx-auto text-slate-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-700">Chưa có khách nào câu xong hôm nay</p>
                    <p className="text-xs text-slate-400 font-light">
                      Khi cần thủ hết giờ hoặc được nhân viên bấm kết thúc ca, thông tin lưu trữ sẽ xuất hiện tại đây.
                    </p>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      ) : (
        /* 30-Day Historical View Screen */
        <div className="space-y-6">

          {/* History Selection Control Panel */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-5">

            <div className="border-b border-slate-105 pb-4">
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <CalendarDays size={18} className="text-[#003f87]" />
                Tra Cứu Lịch Sử Hoạt Động (Tối Đa 30 Ngày)
              </h2>
              <p className="text-xs text-slate-400 font-light mt-0.5">
                Chọn một ngày cụ thể bên dưới để kiểm soát thời gian thả cần thực tế của từng khách từ mấy giờ đến mấy giờ.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

              {/* Date picker input */}
              <div className="space-y-1.5 md:col-span-1">
                <label className="text-[10px] font-extrabold text-slate-400 block uppercase tracking-wider">Chọn ngày hoạt động</label>
                <div className="relative">
                  <Calendar size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                  <input
                    type="date"
                    value={selectedDate.toISOString().slice(0, 10)}
                    max={new Date().toISOString().slice(0, 10)}
                    onChange={e => {
                      const d = new Date(e.target.value);
                      if (!isNaN(d.getTime())) setSelectedDate(d);
                    }}
                    className="w-full text-xs pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003f87]/40 text-slate-700 font-bold"
                  />
                </div>
              </div>

              {/* Dynamic Filter Input */}
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-[10px] font-extrabold text-slate-400 block uppercase tracking-wider">Tìm kiếm nhanh</label>
                <div className="relative">
                  <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Tìm theo tên cần thủ, SĐT, gói câu..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full text-xs pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-205 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003f87]/40 text-slate-800"
                  />
                </div>
              </div>

            </div>

            {/* Scrolling Quick-Date Toggles (Last 7 Days Horizontal Slider) */}
            <div className="space-y-2">
              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block">Xem nhanh 7 ngày gần nhất</span>
              <div className="flex gap-2 overflow-x-auto pb-1.5 scrollbar-thin">
                {last30Days.slice(0, 7).map((date, i) => {
                  const isSelected = isSameCalendarDay(date, selectedDate);
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSelectedDate(date)}
                      className={`whitespace-nowrap text-xs px-3.5 py-1.8 py-2 rounded-xl transition-all border font-bold flex items-center gap-1.5 shrink-0 ${isSelected
                        ? 'bg-[#003f87] border-[#003f87] text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-850 hover:bg-slate-100'
                        }`}
                    >
                      <Calendar size={12} />
                      {formatDateLabel(date).replace(' (Hôm nay)', '')}
                      {i === 0 && <span className="text-[9px] bg-red-500 text-white rounded px-1 shrink-0 font-light">Nay</span>}
                    </button>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Historical Session List */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">

            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 tracking-tight">
                  Số Liệu Hoạt Động Ngày {formatDateLabel(selectedDate).replace(' (Hôm nay)', '')}
                </h3>
                <p className="text-[11px] text-slate-400 font-light">
                  Hiển thị chi tiết thời gian bắt đầu và kết thúc của mỗi cần thủ tại khu vực hồ câu.
                </p>
              </div>
              <span className="text-xs bg-slate-100 text-slate-600 font-mono font-bold px-3 py-1 rounded-lg">
                Tìm thấy {historicalSessionsForDate.length} dòng
              </span>
            </div>

            {historicalSessionsForDate.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {historicalSessionsForDate.map(session => {
                  // Grab startsAt and endsAt values
                  const startTime = session.startsAt.split(' - ')[0];
                  const endTime = session.endsAt.split(' - ')[0];
                  const invoiceDateLabel = session.startsAt.split(' - ')[1] || formatDateLabel(selectedDate);

                  // Check status
                  const isActive = session.isFishingActive ?? (session.status === 'unpaid');

                  return (
                    <div
                      key={session.id}
                      className="bg-slate-50/50 border border-slate-200/80 rounded-xl p-4.5 p-5 space-y-3.5 flex flex-col justify-between"
                    >
                      <div className="space-y-3">

                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <span className="text-[10px] font-mono text-slate-400">#MÃ {session.id}</span>
                            <h4 className="font-extrabold text-slate-900 text-sm tracking-tight capitalize mt-0.5">{session.customerName}</h4>
                            <p className="text-[10px] text-slate-500 font-mono">☎ SĐT: {session.customerPhone}</p>
                          </div>

                          <div className="text-right">
                            {isActive ? (
                              <span className="text-[9px] bg-sky-100 text-[#003f87] border border-sky-250 px-2 py-0.5 rounded font-black uppercase tracking-wider">
                                Đang Câu
                              </span>
                            ) : (
                              <span className="text-[9px] bg-emerald-100 text-emerald-800 border border-emerald-250 px-2 py-0.5 rounded font-black uppercase tracking-wider">
                                Đã Hoàn Thành
                              </span>
                            )}
                          </div>
                        </div>

                        {/* HIGHLIGHTED TIMES AT LAKE REQUIRED BY USER */}
                        <div className="bg-white p-3 rounded-xl border border-slate-150 space-y-2">
                          <span className="text-[9px] font-bold text-[#003f87] block uppercase tracking-wider">⏰ Thời gian thực tế ở tại hồ:</span>

                          <div className="grid grid-cols-2 gap-2 text-center">
                            <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                              <span className="text-[9px] text-slate-400 block uppercase">Thả Cần TỪ</span>
                              <span className="text-xs font-black text-slate-800 font-mono block">{startTime}</span>
                              <span className="text-[8px] text-slate-400 block font-light">{invoiceDateLabel}</span>
                            </div>

                            <div className="bg-slate-200/30 p-2 rounded-lg border border-slate-200/50">
                              <span className="text-[9px] text-slate-400 block uppercase">Thu Cần ĐẾN</span>
                              <span className="text-xs font-black text-[#003f87] font-mono block">{endTime}</span>
                              <span className="text-[8px] text-slate-400 block font-light">{session.endsAt.split(' - ')[1] || invoiceDateLabel}</span>
                            </div>
                          </div>

                          <div className="text-center pt-1">
                            <span className="text-[10px] font-semibold text-slate-500">
                              Tổng cộng lịch đăng ký cắm: <strong className="text-[#003f87]">{session.duration} giờ</strong>
                            </span>
                          </div>

                        </div>

                        {/* Package and summary */}
                        <div className="bg-slate-100/60 rounded-lg p-3 text-xs text-slate-600 flex justify-between items-center">
                          <div>
                            <span className="text-slate-400 block text-[9px] uppercase font-bold">Gói cước đăng ký</span>
                            <span className="font-bold text-slate-800">{session.packageName} ({session.packageCode})</span>
                          </div>
                          <div className="text-right">
                            <span className="text-slate-400 block text-[9px] uppercase font-bold">Tổng thu trước</span>
                            <span className="font-black text-slate-900">{formatMoney(session.totalAmount)} đ</span>
                          </div>
                        </div>

                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-16 border-2 border-dashed rounded-2xl border-slate-205 space-y-3 bg-slate-50/50">
                <div className="p-3 bg-slate-100 rounded-full inline-block text-slate-400">
                  <CalendarDays size={28} className="mx-auto" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-700">Không có dữ liệu trong ngày này</p>
                  <p className="text-xs text-slate-400 font-light">
                    Hãy truy cập tab "Lập Phiếu Câu" để tạo danh sách đăng ký cho ngày hoạt động này.
                  </p>
                </div>
              </div>
            )}

          </div>

        </div>
      )}

    </div>

    <ConfirmDialog
      open={!!checkoutTarget}
      title="Kết thúc ca câu"
      message={checkoutTarget ? `Xác nhận thu hồi cần câu của ${checkoutTarget.customerName} và đóng ca câu?` : ''}
      confirmLabel="Xác nhận đóng ca"
      cancelLabel="Huỷ"
      loading={checkoutLoading}
      onConfirm={handleCheckoutConfirm}
      onCancel={() => setCheckoutTarget(null)}
    />
    </>
  );
}
