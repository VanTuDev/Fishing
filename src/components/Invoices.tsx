import React, { useState } from 'react';
import { Invoice } from '../types';
import { printThermalReceipt } from '../utils/printReceipt';
import {
  Search,
  Filter,
  Download,
  FileSpreadsheet,
  ArrowLeft,
  Printer,
  Calendar,
  Layers,
  CheckCircle2,
  XCircle,
  HelpCircle,
  QrCode,
  Tag,
  DollarSign,
  Briefcase,
  Users
} from 'lucide-react';

interface InvoicesProps {
  invoices: Invoice[];
  onSelectInvoice: (invoiceId: string) => void;
  selectedInvoiceId: string | null;
  onClearSelectedInvoice: () => void;
  currency: 'VND' | 'USD';
}

export default function Invoices({
  invoices,
  onSelectInvoice,
  selectedInvoiceId,
  onClearSelectedInvoice,
  currency
}: InvoicesProps) {

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDateFilter, setSelectedDateFilter] = useState<'today' | 'all'>('today');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'all' | 'paid' | 'unpaid'>('all');

  const formatPrice = (amount: number) => {
    if (currency === 'USD') {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount / 25000);
    }
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount) + ' đ';
  };

  const selectedInvoice = invoices.find(inv => inv.id === selectedInvoiceId);

  // Filter logic
  const filteredInvoices = invoices.filter(invoice => {
    const matchesSearch =
      invoice.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      invoice.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      invoice.customerPhone.includes(searchQuery) ||
      (invoice.packageName ? invoice.packageName.toLowerCase().includes(searchQuery.toLowerCase()) : false);

    const today = new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
    const matchesDate = selectedDateFilter === 'all' || invoice.createdAt.startsWith(today);

    const matchesStatus = selectedStatusFilter === 'all' ||
      invoice.status === selectedStatusFilter;

    return matchesSearch && matchesDate && matchesStatus;
  });

  // Calculate stats from list
  const totalPaidRevenue = invoices
    .filter(inv => inv.status === 'paid')
    .reduce((sum, inv) => sum + inv.totalAmount, 0);

  const activeFishingSessionsCount = invoices.filter(inv => inv.status === 'unpaid').length;

  const averageInvoiceValue = invoices.length > 0
    ? totalPaidRevenue / invoices.filter(inv => inv.status === 'paid').length
    : 0;

  const handleExportCSV = () => {
    alert('Bắt đầu tải xuất dữ liệu dạng CSV (Excel)...\nĐã mã hóa dữ liệu thành công.');
  };

  const handleExportPDF = () => {
    alert('Khởi tạo file báo cáo PDF doanh thu quầy vé...\nĐang kết nối cổng in.');
  };

  return (
    <div id="invoices-reports-module" className="space-y-6">

      {selectedInvoice ? (
        /* Detailed Receipt Viewer "Chi tiết Hóa đơn" */
        <div className="max-w-xl mx-auto space-y-6" id="invoice-details-card">

          {/* Detailed Header */}
          <div className="flex items-center gap-3 bg-[#003f87] text-white p-4.5 rounded-2xl shadow-md border border-white/5">
            <button
              id="btn-back-to-list"
              onClick={onClearSelectedInvoice}
              className="p-1.5 hover:bg-white/10 rounded-lg transition-all"
            >
              <ArrowLeft size={18} />
            </button>
            <h1 className="text-sm font-black tracking-wider uppercase">Chi tiết hóa đơn dịch vụ</h1>
          </div>

          <div className="bg-white border border-slate-150 rounded-3xl overflow-hidden shadow-xl">

            {/* Coupon Tear-off Representation */}
            <div className="p-6 border-b border-dashed border-slate-205 relative bg-slate-50/15">
              <div className="absolute -bottom-3 -left-3 h-6 w-6 rounded-full bg-[#f8f9fa] border border-slate-200"></div>
              <div className="absolute -bottom-3 -right-3 h-6 w-6 rounded-full bg-[#f8f9fa] border border-slate-200"></div>

              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold tracking-wider uppercase">Mã phiếu POS</span>
                  <h2 className="text-3xl font-black text-[#003f87] tracking-tight mt-1">#{selectedInvoice.id}</h2>
                </div>
                <span className={`inline-flex items-center gap-1 px-3 py-1 text-[10px] font-bold rounded-full ${selectedInvoice.status === 'paid'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                  : 'bg-amber-50 text-amber-700 border border-amber-100'
                  }`}>
                  {selectedInvoice.status === 'paid' ? (
                    <>
                      <CheckCircle2 size={12} strokeWidth={2.5} className="text-emerald-500" />
                      ĐÃ THANH TOÁN
                    </>
                  ) : (
                    <>
                      <HelpCircle size={12} strokeWidth={2.5} className="text-amber-500" />
                      ĐANG CHẠY CÂU
                    </>
                  )}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-6">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Khách Hàng</span>
                  <span className="text-sm font-extrabold text-slate-800 block mt-1">{selectedInvoice.customerName}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Số Điện Thoại</span>
                  <span className="text-xs font-semibold text-slate-600 block mt-1">{selectedInvoice.customerPhone}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-100">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Bắt đầu câu</span>
                  <span className="text-xs font-medium text-slate-600 block mt-1">{selectedInvoice.startsAt}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Kết thúc dự kiến</span>
                  <span className="text-xs font-medium text-slate-600 block mt-1">{selectedInvoice.endsAt}</span>
                </div>
              </div>
            </div>

            {/* Bill items table */}
            <div className="p-6 space-y-6 bg-white">
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-3">Xem chi tiết doanh số</h3>

                <div className="space-y-3">
                  {/* Primary Package Entry - Rendered ONLY if customer purchased fishing package hours */}
                  {selectedInvoice.packageName ? (
                    <div className="flex justify-between items-center text-xs">
                      <div className="flex-1">
                        <p className="font-extrabold text-slate-800">{selectedInvoice.packageName}</p>
                        <span className="text-[9px] bg-sky-50 text-[#003f87] px-1.5 py-0.5 rounded font-black mt-1 inline-block uppercase">
                          Gói {selectedInvoice.packageCode} ({selectedInvoice.duration} giờ)
                        </span>
                      </div>
                      <span className="font-semibold text-slate-500 w-12 text-center">x{selectedInvoice.quantity || 1}</span>
                      <span className="font-black text-slate-800 w-24 text-right">
                        {formatPrice(selectedInvoice.totalAmount - selectedInvoice.additionalItems.reduce((s, i) => s + (i.price * i.quantity), 0))}
                      </span>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400 font-light italic pb-1">
                      (Không bao gồm gói giờ câu - chỉ mua thêm dịch vụ mồi & nước)
                    </div>
                  )}

                  {/* Additional Items listed here */}
                  {selectedInvoice.additionalItems.length > 0 && (
                    <div className="space-y-2.5 pt-2 border-t border-slate-100/80">
                      {selectedInvoice.additionalItems.map((item, index) => (
                        <div key={index} className="flex justify-between items-center text-xs">
                          <div className="flex-1">
                            <p className="font-bold text-slate-700">{item.name}</p>
                            <p className="text-[9px] text-slate-401 font-mono font-bold mt-0.5">{formatPrice(item.price)}</p>
                          </div>
                          <span className="font-semibold text-slate-500 w-12 text-center">x{item.quantity}</span>
                          <span className="font-black text-slate-800 w-24 text-right">
                            {formatPrice(item.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Grand Total panel */}
              <div className="flex justify-between items-center bg-slate-50 border border-slate-100 p-4 rounded-xl">
                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">Số tiền chốt bill</span>
                  <p className="text-[10px] text-slate-400 mt-1">Sát cá rực rỡ • Đã bao gồm thuế</p>
                </div>
                <span className="text-2xl font-black text-[#003f87] tracking-tight">
                  {formatPrice(selectedInvoice.totalAmount)}
                </span>
              </div>

              {/* Simulated QR Code representing scan lookup from invoice receipt in Image 7 */}
              <div className="flex flex-col items-center justify-center p-4 border border-dashed border-slate-205 rounded-xl space-y-2 bg-slate-50/20 text-center">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Quét mã kiểm phiếu online</p>

                {/* Visual vector QR code */}
                <div className="h-28 w-28 bg-white border border-slate-150 rounded p-2 flex items-center justify-center relative shadow-sm">
                  <QrCode size={96} className="text-[#003f87]" />
                  <div className="absolute bg-white p-1 rounded-sm border border-slate-150 h-6 w-6 flex items-center justify-center">
                    <span className="text-[7px] font-black text-[#003f87]">Ticket</span>
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 font-mono mt-1">
                  Mã phiếu: <span className="font-bold text-slate-700">#{selectedInvoice.id}</span>
                </p>
              </div>

            </div>
          </div>

          {/* Action buttons mirroring bottom of Image 7 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-8">
            <button
              id="btn-invoice-close-details"
              onClick={onClearSelectedInvoice}
              className="w-full bg-white border border-slate-200 py-3 rounded-lg font-bold hover:bg-slate-50 transition-all flex items-center justify-center gap-2 text-sm text-slate-600 shadow-sm"
            >
              <ArrowLeft size={16} />
              Quay lại danh sách
            </button>
            <button
              id="btn-print-reprint"
              onClick={() => printThermalReceipt(selectedInvoice, currency)}
              className="w-full bg-[#003f87] hover:bg-[#002f66] text-white py-3 rounded-lg font-bold transition-all flex items-center justify-center gap-2 text-sm shadow-sm"
            >
              <Printer size={16} />
              In trực tiếp hoá đơn
            </button>
          </div>

        </div>
      ) : (
        /* "Lịch sử & Thống kê" Main List of Invoices and Reports */
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">Sổ Hóa Đơn & Doanh Số</h1>
              <p className="text-xs text-slate-405 mt-1">Tra soát toàn bộ dữ liệu quầy vé, doanh số bán đồ ăn kèm.</p>
            </div>

            {/* Quick Export action triggers */}
            <div className="flex items-center gap-2 w-full md:w-auto">
              <button
                id="btn-export-csv"
                onClick={handleExportCSV}
                className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 py-2.5 px-4 rounded-xl text-xs font-bold border border-slate-200 transition-all"
              >
                <FileSpreadsheet size={14} />
                <span>Xuất Excel</span>
              </button>

              <button
                id="btn-export-pdf"
                onClick={handleExportPDF}
                className="flex items-center gap-1.5 bg-[#003f87] hover:bg-[#002f66] text-white py-2.5 px-4 rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                <Download size={14} />
                <span>In Báo Cáo PDF</span>
              </button>
            </div>
          </div>

          {/* Core Invoice statistics cubes */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-105 shadow-sm">
              <span className="text-[10px] text-slate-400 font-bold block uppercase leading-none">Doanh Số (Hôm Nay)</span>
              <span id="stat-overview-revenue" className="text-xl font-black text-slate-900 tracking-tight block mt-2">
                {formatPrice(totalPaidRevenue || 0)}
              </span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-105 shadow-sm">
              <span className="text-[10px] text-slate-400 font-bold block uppercase leading-none">Phiếu Đã Thiết Lập</span>
              <span id="stat-overview-invoice-count" className="text-xl font-black text-slate-900 block mt-2">
                {filteredInvoices.length} vé
              </span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-105 shadow-sm">
              <span className="text-[10px] text-slate-400 font-bold block uppercase leading-none">Khách Đang Câu</span>
              <span id="stat-overview-active-sessions" className="text-xl font-black text-slate-905 block mt-2 flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                {activeFishingSessionsCount} cần thủ
              </span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-105 shadow-sm">
              <span className="text-[10px] text-slate-400 font-bold block uppercase leading-none">Chi Tiêu Trung bình</span>
              <span id="stat-overview-avg-value" className="text-xl font-black text-slate-900 tracking-tight block mt-2">
                {formatPrice(averageInvoiceValue || 0)}
              </span>
            </div>
          </div>

          {/* Filtering operations bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">

              {/* Search label search input */}
              <div className="relative">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="invoice-search-filter"
                  type="text"
                  placeholder="Tìm theo tênkhách, SĐT hoặc gói vé..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs py-2.5 pl-9 pr-4 bg-slate-50 border border-slate-205 rounded-xl focus:outline-none"
                />
              </div>

              {/* Date Filter — toggle */}
              <div className="flex rounded-xl border border-slate-200 overflow-hidden bg-slate-50 text-xs font-bold">
                {(['today', 'all'] as const).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setSelectedDateFilter(val)}
                    className={`flex-1 py-2.5 px-3 transition-colors ${
                      selectedDateFilter === val
                        ? 'bg-[#003f87] text-white'
                        : 'text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    {val === 'today' ? `Hôm nay` : 'Tất cả'}
                  </button>
                ))}
              </div>

              {/* Status Filter — toggle */}
              <div className="flex rounded-xl border border-slate-200 overflow-hidden bg-slate-50 text-xs font-bold">
                {(['all', 'paid', 'unpaid'] as const).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setSelectedStatusFilter(val)}
                    className={`flex-1 py-2.5 px-2 transition-colors ${
                      selectedStatusFilter === val
                        ? 'bg-[#003f87] text-white'
                        : 'text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    {val === 'all' ? 'Tất cả' : val === 'paid' ? 'Hoàn thành' : 'Đang chạy'}
                  </button>
                ))}
              </div>

            </div>
          </div>

          {/* List of transaction invoices */}
          <div className="space-y-3">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">Danh sách hoá đơn ({filteredInvoices.length})</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredInvoices.length > 0 ? (
                filteredInvoices.map((invoice) => (
                  <div
                    key={invoice.id}
                    onClick={() => onSelectInvoice(invoice.id)}
                    className="bg-white p-5 rounded-2xl border border-slate-200/80 hover:border-slate-300 transition-all cursor-pointer shadow-sm hover:shadow-md flex flex-col justify-between space-y-4"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-mono font-black text-slate-800 text-sm">#{invoice.id}</span>
                        <div className="mt-2 text-xs space-y-1 text-slate-650">
                          <p><span className="font-bold text-slate-400">Khách hàng:</span> {invoice.customerName}</p>
                          {invoice.packageName && (
                            <p className="font-semibold text-slate-800"><span className="font-bold text-slate-400">Gói mua:</span> {invoice.packageName}</p>
                          )}
                          <p><span className="font-bold text-slate-400">Chốt thu:</span> {invoice.startsAt.split(' - ')[0]}</p>
                        </div>
                      </div>

                      <div className="text-right flex flex-col items-end">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider mb-2 ${invoice.status === 'paid'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                          : 'bg-amber-50 text-amber-700 border border-amber-100'
                          }`}>
                          {invoice.status === 'paid' ? 'Hoàn thành' : 'Đang chạy'}
                        </span>

                        <p className="text-base font-black text-[#003f87] mt-3 tracking-tight">
                          {invoice.totalAmount > 0 ? formatPrice(invoice.totalAmount) : '--'}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-2 text-center py-10 bg-white border border-dashed rounded-xl border-slate-200 text-slate-400 p-5">
                  <HelpCircle size={24} className="mx-auto text-slate-300 mb-2" />
                  <p className="text-xs font-light">Không tìm thấy tài liệu hóa đơn nào phù hợp bộ lọc.</p>
                </div>
              )}
            </div>

            {/* Simulated Pagination footer mimicking bottom block "Đang tải thêm..." from image 5/6 */}
            <div className="text-center pt-4 text-xs text-slate-400 space-y-1 pb-6">
              <p className="italic flex items-center justify-center gap-1.5 font-medium">
                <span className="block h-1 w-1 rounded-full bg-slate-300 animate-bounce"></span>
                Đã đồng bộ thời gian trực tuyến hoàn tất
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
