import React, { useState, useEffect } from 'react';
import { Package, Invoice } from '../types';
import { printThermalReceipt } from '../utils/printReceipt';
import { 
  Plus, 
  Minus, 
  Printer, 
  Clock, 
  User, 
  Phone, 
  Check,
  AlertCircle,
  CheckCircle2,
  Ticket,
  Calendar,
  Zap,
  X,
  Smartphone,
  ShieldCheck
} from 'lucide-react';

interface TicketCreatorProps {
  packages: Package[];
  invoices: Invoice[];
  onStartSession: (newInvoice: Invoice) => void;
  currency: 'VND' | 'USD';
}

export default function TicketCreator({ 
  packages, 
  invoices, 
  onStartSession, 
  currency
}: TicketCreatorProps) {

  // Form states - Name and Phone are fully optional
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [selectedPackage, setSelectedPackage] = useState<Package>(
    packages.find(p => p.status === 'active') || packages[0]
  );
  const [packageQty, setPackageQty] = useState<number>(1);

  // Print Preview Modal state
  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);
  const [pendingInvoice, setPendingInvoice] = useState<Invoice | null>(null);
  const [printing, setPrinting] = useState<boolean>(false);
  const [showSuccessModal, setShowSuccessModal] = useState<boolean>(false);
  const [successBillId, setSuccessBillId] = useState<string>('');

  // Time ticker
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 10000);
    return () => clearInterval(timer);
  }, []);

  // Format Helper
  const formatMoney = (amount: number) => {
    if (currency === 'USD') {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount / 25000);
    }
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const formatTimeHHMM = (date: Date) => {
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false });
  };

  const formatDateDDMMYYYY = (date: Date) => {
    const d = date.getDate().toString().padStart(2, '0');
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const y = date.getFullYear();
    return `${d}/${m}/${y}`;
  };

  // Date strings for builder
  const startsAtStr = `${formatTimeHHMM(currentTime)} - ${formatDateDDMMYYYY(currentTime)}`;
  const packageTotalHours = selectedPackage ? (selectedPackage.duration * packageQty) : 0;
  const projectedEndTime = new Date(currentTime.getTime() + packageTotalHours * 60 * 60 * 1000);
  const endsAtStr = selectedPackage ? `${formatTimeHHMM(projectedEndTime)} - ${formatDateDDMMYYYY(projectedEndTime)}` : 'Đang chạy';

  const grandTotal = selectedPackage ? (selectedPackage.price * packageQty) : 0;

  // Generate unique receipt ID
  const generateReceiptId = () => {
    return `BL-${Math.floor(2040 + Math.random() * 7950)}`;
  };

  // Triggers print preview modal instead of autosaving
  const handleOpenPreview = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedPackage) {
      alert('Vui lòng chọn một gói cước giờ câu!');
      return;
    }

    // Prepare Invoice blueprint object
    const prepared: Invoice = {
      id: generateReceiptId(),
      customerName: customerName.trim() ? customerName : 'Khách vãng lai',
      customerPhone: customerPhone.trim() ? customerPhone : 'Trống',
      packageName: selectedPackage.name,
      packageCode: selectedPackage.code,
      duration: packageTotalHours,
      quantity: packageQty,
      additionalItems: [],
      totalAmount: grandTotal,
      status: 'paid', // Pre-paid,
      createdAt: new Date().toISOString(),
      startsAt: startsAtStr,
      endsAt: endsAtStr,
      isFishingActive: true
    };

    setPendingInvoice(prepared);
    setShowPrintModal(true);
  };

  const handleConfirmAndPrint = () => {
    if (!pendingInvoice || printing) return;

    setPrinting(true);
    const billId = pendingInvoice.id;
    onStartSession(pendingInvoice);
    printThermalReceipt(pendingInvoice, currency);
    setShowPrintModal(false);
    setPendingInvoice(null);
    setCustomerName('');
    setCustomerPhone('');
    setPackageQty(1);
    setPrinting(false);
    setSuccessBillId(billId);
    setShowSuccessModal(true);
  };

  return (
    <div className="max-w-3xl mx-auto" id="ticket-creator-flow">
      
      {/* Form Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6">
        
        {/* Header */}
        <div className="border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-[#003f87]/10 text-[#003f87] rounded-xl shrink-0">
              <Printer size={20} className="animate-pulse" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">Lập Phiếu Đăng Ký & Thu Tiền</h2>
              <p className="text-xs text-slate-400">Tạo phiếu câu cá thanh toán trước, xem hóa đơn & in bill lập tức.</p>
            </div>
          </div>
        </div>

        {/* Informative Help Box */}
        <div className="bg-blue-50/60 border border-blue-100 p-4 rounded-xl flex items-start gap-3">
          <ShieldCheck size={18} className="text-[#003f87] shrink-0 mt-0.5" />
          <div className="text-xs text-[#003f87] leading-relaxed">
            <p className="font-bold">Luật hồ câu - Thu tiền trước:</p>
            <p className="font-light">Cần thủ thanh toán vé trước khi vào chỗ thả cần. Tên và Số điện thoại là tuỳ chọn (không bắt buộc). Sau khi tạo phiếu, hệ thống sẽ mở Bản xem trước hóa đơn để đối soát và ra lệnh in.</p>
          </div>
        </div>

        {/* Customer Input Forms */}
        <form onSubmit={handleOpenPreview} className="space-y-4">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-205/60 space-y-4">
            <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5 uppercase tracking-wider">
              <User size={13} /> Khách Đăng Ký (Không bắt buộc)
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="ticket-client-name" className="text-[10px] font-bold text-slate-400 block uppercase">Tên Cần Thủ (Có thể trống)</label>
                <div className="relative">
                  <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="ticket-client-name"
                    type="text"
                    placeholder="Nhập tên khách (hoặc để trống)..."
                    value={customerName}
                    onChange={e => setCustomerName(e.target.value)}
                    className="w-full text-xs py-2.5 pl-9 pr-4 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003f87]/40 text-slate-800 font-medium"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ticket-client-phone" className="text-[10px] font-bold text-slate-400 block uppercase">Số Điện Thoại (Có thể trống)</label>
                <div className="relative">
                  <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="ticket-client-phone"
                    type="text"
                    placeholder="Nhập SĐT đại diện..."
                    value={customerPhone}
                    onChange={e => setCustomerPhone(e.target.value)}
                    className="w-full text-xs py-2.5 pl-9 pr-4 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003f87]/40 text-slate-800 font-medium"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Package Select Grid */}
          <div className="space-y-3">
            <span className="text-xs font-bold text-slate-550 block uppercase tracking-wider">
              Chọn Gói Cước Chơi Câu Cá
            </span>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {packages.filter(p => p.status === 'active').map(pkg => {
                const isSelected = selectedPackage?.id === pkg.id;
                return (
                  <div
                    key={pkg.id}
                    onClick={() => {
                      setSelectedPackage(pkg);
                      setPackageQty(1);
                    }}
                    className={`p-4 rounded-xl border-2 transition-all cursor-pointer relative flex flex-col justify-between h-28 ${
                      isSelected 
                        ? 'border-[#003f87] bg-blue-50/20 shadow-sm' 
                        : 'border-slate-100 hover:border-slate-200 bg-slate-50/10'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-black text-slate-900 text-sm tracking-tight">{pkg.code}</span>
                        <p className="text-[10px] text-slate-400 font-light mt-0.5">{pkg.name}</p>
                      </div>
                      {isSelected && (
                        <span className="h-4.5 w-4.5 rounded-full bg-[#003f87] text-white flex items-center justify-center text-[10px] font-bold">
                          ✓
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex justify-between items-end">
                      <span className="text-[#003f87] font-black text-xs sm:text-sm">{formatMoney(pkg.price)}</span>
                      
                      {isSelected && (
                        <div className="flex items-center gap-1 bg-white p-1 rounded border border-slate-150" onClick={e => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => setPackageQty(q => Math.max(1, q - 1))}
                            className="h-5 w-5 rounded bg-slate-100 flex items-center justify-center hover:bg-slate-200 text-slate-650 text-xs font-bold"
                          >
                            -
                          </button>
                          <span className="text-xs font-mono font-bold w-4 text-center">{packageQty}</span>
                          <button
                            type="button"
                            onClick={() => setPackageQty(q => q + 1)}
                            className="h-5 w-5 rounded bg-slate-100 flex items-center justify-center hover:bg-slate-200 text-slate-650 text-xs font-bold"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Ticket Cost Overview Bar */}
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 font-medium">Gói cước đã kết nối:</span>
                <span className="font-bold text-slate-800">
                  {selectedPackage ? `${selectedPackage.name} ` : ''} 
                  {packageQty > 1 ? `x ${packageQty}` : ''}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 font-medium">Thời lượng:</span>
                <span className="font-bold text-slate-805">
                  {packageTotalHours} giờ ({startsAtStr.split(' - ')[0]} → {endsAtStr.split(' - ')[0]})
                </span>
              </div>

              <div className="h-[1px] bg-slate-200 my-1"></div>

              <div className="flex justify-between items-center">
                <div>
                  <span className="text-xs font-black text-slate-800">TỔNG THU TRỰC TIẾP:</span>
                  <span className="text-[10px] text-slate-400 block font-light">Thanh toán vé hồ để xuất vé</span>
                </div>
                <span className="text-xl font-black text-[#003f87] tracking-tight">
                  {formatMoney(grandTotal)} đ
                </span>
              </div>
            </div>

            {/* Click to display popup receipt */}
            <button
              type="submit"
              className="w-full bg-[#003f87] hover:bg-[#002f66] text-white py-3.5 rounded-xl font-extrabold text-xs transition-all flex items-center justify-center gap-2 shadow-md active:scale-98"
            >
              <Printer size={15} />
              <span>Xác Nhận & Xem Bill Trước Khi In</span>
            </button>
          </div>
        </form>

      </div>

      {/* RETAIL BILL PRINT PREVIEW DIALOG MODAL */}
      {showPrintModal && pendingInvoice && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-start sm:items-center justify-center overflow-y-auto">

          <div className="bg-white rounded-b-2xl sm:rounded-2xl max-w-sm w-full border border-slate-100 shadow-2xl flex flex-col max-h-screen sm:max-h-[90vh]">

            {/* Modal Header — title + action buttons always visible */}
            <div className="px-3 py-2 border-b border-slate-100 flex items-center gap-2 bg-slate-50 rounded-t-2xl shrink-0">
              {/* Close / back */}
              <button
                type="button"
                onClick={() => { setShowPrintModal(false); setPendingInvoice(null); }}
                className="flex items-center justify-center gap-1 px-2 py-1.5 bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 font-bold rounded-lg text-[11px] transition-colors shrink-0"
                title="Quay lại sửa"
              >
                <X size={14} />
                <span className="[.pos-xs_&]:hidden" style={{ display: 'var(--label-display, inline)' }}>Sửa</span>
              </button>

              {/* Title — fills remaining space */}
              <div className="flex items-center gap-1 flex-1 min-w-0">
                <Printer size={13} className="text-[#003f87] shrink-0" />
                <span className="text-[10px] font-black text-slate-800 uppercase tracking-wide truncate">XÁC NHẬN ĐƠN & XEM HÓA ĐƠN IN</span>
              </div>

              {/* Print button */}
              <button
                type="button"
                onClick={handleConfirmAndPrint}
                disabled={printing}
                className="flex items-center justify-center gap-1 px-2 py-1.5 bg-[#003f87] hover:bg-[#002f66] disabled:opacity-60 disabled:cursor-not-allowed text-white font-extrabold rounded-lg text-[11px] flex-shrink-0 shadow-sm active:scale-95 transition-all"
                title="In & Vào Hồ"
              >
                <Printer size={14} />
                {/* On screens ≥375px show label; narrower → icon only */}
                <span className="hidden min-[375px]:inline whitespace-nowrap">
                  {printing ? 'Đang in...' : 'In & Vào Hồ'}
                </span>
              </button>
            </div>

            {/* Thermal receipt preview — scrollable */}
            <div className="px-3 py-2 overflow-y-auto bg-slate-100 flex-1">
              <div
                className="bg-white px-3 py-2 rounded shadow-sm text-black font-mono text-[10px] text-left border border-slate-300"
                style={{ fontFamily: 'monospace, "Courier New"' }}
              >
                <div className="text-center pb-2 border-b border-dashed border-slate-400">
                  <p className="text-[12px] font-black">HỒ CÂU FISHING TIME</p>
                  <p className="text-[9px]">Thanh Toán Trước Vào Hồ</p>
                  <p className="text-[9px]">Hotline: <span className="font-bold underline">0399604816</span></p>
                </div>

                <div className="py-2 space-y-1 border-b border-dashed border-slate-400">
                  <div className="flex justify-between"><span>MÃ ĐƠN:</span><span className="font-bold">#{pendingInvoice.id}</span></div>
                  <div className="flex justify-between"><span>NGÀY:</span><span>{pendingInvoice.startsAt.split(' - ')[1]}</span></div>
                  <div className="flex justify-between"><span>GIỜ:</span><span>{pendingInvoice.startsAt.split(' - ')[0]}</span></div>
                  <div className="flex justify-between"><span>T.THÁI:</span><span className="font-bold bg-neutral-100 px-1">ĐÃ THU TIỀN</span></div>
                </div>

                <div className="py-2 space-y-1 border-b border-dashed border-slate-400">
                  <div className="flex justify-between"><span>KHÁCH:</span><span className="font-bold uppercase">{pendingInvoice.customerName}</span></div>
                  <div className="flex justify-between"><span>GÓI:</span><span className="font-bold">{pendingInvoice.packageCode} – {pendingInvoice.duration}h</span></div>
                </div>

                <div className="py-2 space-y-1 border-b border-dashed border-slate-400">
                  <div className="flex justify-between"><span>BĐ:</span><span className="font-bold">{pendingInvoice.startsAt}</span></div>
                  <div className="flex justify-between"><span>KT:</span><span className="font-bold text-[#003f87]">{pendingInvoice.endsAt}</span></div>
                </div>

                <div className="pt-2 space-y-1">
                  <div className="flex justify-between font-bold text-[11px]">
                    <span>TỔNG TIỀN:</span>
                    <span className="text-[#003f87]">{formatMoney(pendingInvoice.totalAmount)}</span>
                  </div>
                  <p className="text-[8px] text-slate-500 italic text-center pt-1">
                    Chúc quý cần thủ giật cá thành công!
                  </p>
                </div>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* SUCCESS MODAL */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setShowSuccessModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-slate-100 overflow-hidden text-center">
            <div className="bg-emerald-50 px-6 pt-8 pb-4">
              <div className="h-16 w-16 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-200">
                <CheckCircle2 size={32} strokeWidth={2.5} />
              </div>
              <h3 className="text-lg font-black text-emerald-800 mt-4">Tạo phiếu thành công!</h3>
              <p className="text-xs text-emerald-700 font-mono mt-1">#{successBillId}</p>
            </div>
            <div className="px-6 py-5 space-y-3">
              <p className="text-sm font-bold text-slate-700">
                Vui lòng đưa vé câu cho cần thủ
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Hóa đơn đã được in và phiên câu đã bắt đầu. Cần thủ có thể vào hồ ngay bây giờ.
              </p>
              <button
                onClick={() => setShowSuccessModal(false)}
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-black py-3 rounded-xl text-sm transition-colors mt-2"
              >
                Đã hiểu, tiếp tục
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
