import { Invoice } from '../types';

function formatMoney(amount: number, currency: 'VND' | 'USD'): string {
  if (currency === 'USD') {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount / 25000);
  }
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

export function printThermalReceipt(invoice: Invoice, currency: 'VND' | 'USD' = 'VND') {
  const packageSubtotal = invoice.additionalItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const packageAmount = invoice.packageName
    ? invoice.totalAmount - packageSubtotal
    : 0;

  const packageLine = invoice.packageName
    ? `
  <div class="row">
    <span>${invoice.packageName} (${invoice.packageCode})</span>
    <span class="bold">${formatMoney(packageAmount, currency)}</span>
  </div>
  <div class="row sub">
    <span>↳ ${invoice.duration} giờ × ${invoice.quantity ?? 1} vé</span>
    <span></span>
  </div>`
    : '';

  const addonsLines = invoice.additionalItems.length > 0
    ? `
  <div class="divider"></div>
  <div class="row label-row"><span class="bold">VẬT TƯ / MÓN THÊM</span></div>
  ${invoice.additionalItems.map(item => `
  <div class="row">
    <span>${item.name} ×${item.quantity}</span>
    <span class="bold">${formatMoney(item.price * item.quantity, currency)}</span>
  </div>`).join('')}`
    : '';

  const statusLabel = invoice.status === 'paid' ? 'ĐÃ THANH TOÁN' : 'CHƯA THANH TOÁN';
  const isCheckout = !invoice.isFishingActive && invoice.status === 'paid';

  const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <title>Hóa Đơn ${invoice.id}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      background: #fff;
      width: 100%;
    }
    body {
      font-family: 'Courier New', Courier, monospace;
      font-size: 11px;
      color: #000;
      display: flex;
      justify-content: center;
    }
    .receipt {
      width: 72mm;
      max-width: 72mm;
      padding: 0;
    }
    .center { text-align: center; }
    .bold { font-weight: bold; }
    .divider { border-top: 1px dashed #555; margin: 5px 0; }
    .row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin: 2px 0;
      line-height: 1.45;
      gap: 6px;
    }
    .row span:first-child { white-space: nowrap; }
    .row span:last-child { text-align: right; white-space: nowrap; }
    .row.sub { font-size: 9px; color: #555; }
    .row.label-row { font-size: 9px; color: #555; margin-top: 2px; }
    .shop-name { font-size: 15px; font-weight: 900; letter-spacing: 0.5px; }
    .bill-type { font-size: 10px; font-weight: bold; margin-top: 2px; }
    .total-row { font-size: 13px; font-weight: 900; margin-top: 3px; }
    .status-badge {
      display: inline-block;
      font-size: 9px;
      font-weight: bold;
      border: 1px solid #000;
      padding: 1px 5px;
    }
    .footer { font-size: 9px; font-style: italic; margin-top: 5px; line-height: 1.6; }
    .hotline { font-size: 9px; font-weight: bold; margin-top: 4px; padding-top: 4px; border-top: 1px solid #ccc; }
    @media print {
      html, body { background: #fff; }
      @page {
        size: A5 portrait;
        margin: 0;
      }
      .receipt {
        padding: 10mm 5mm 8mm;
      }
    }
  </style>
</head>
<body>
<div class="receipt">
  <div class="center shop-name">HỒ CÂU FISHING TIME</div>
  <div class="center bill-type">${isCheckout ? 'HÓA ĐƠN THANH TOÁN' : 'PHIẾU VÀO HỒ - THANH TOÁN TRƯỚC'}</div>
  <div class="center" style="font-size:9px;margin-top:1px;">Hotline: <u>0399604816</u></div>

  <div class="divider"></div>

  <div class="row"><span>MÃ PHIẾU:</span><span class="bold">#${invoice.id}</span></div>
  <div class="row"><span>NGÀY LẬP:</span><span>${invoice.startsAt.split(' - ')[1] ?? ''}</span></div>
  <div class="row"><span>GIỜ LẬP:</span><span>${invoice.startsAt.split(' - ')[0] ?? ''}</span></div>
  <div class="row"><span>TRẠNG THÁI:</span><span><span class="status-badge">${statusLabel}</span></span></div>

  <div class="divider"></div>

  <div class="row"><span>KHÁCH HÀNG:</span><span class="bold">${invoice.customerName.toUpperCase()}</span></div>
  <div class="row"><span>SĐT:</span><span>${invoice.customerPhone}</span></div>

  <div class="divider"></div>

  <div class="row label-row"><span class="bold">CHI TIẾT DỊCH VỤ</span></div>
  ${packageLine}
  ${addonsLines}

  <div class="divider"></div>

  <div class="row"><span>BẮT ĐẦU:</span><span class="bold">${invoice.startsAt}</span></div>
  <div class="row"><span>KẾT THÚC:</span><span class="bold">${invoice.endsAt}</span></div>

  <div class="divider"></div>

  <div class="row total-row">
    <span>TỔNG TIỀN:</span>
    <span>${formatMoney(invoice.totalAmount, currency)}</span>
  </div>

  <div class="divider"></div>

  <div class="center footer">
    Cảm ơn quý khách đã đến Hồ Câu Fishing Time!<br>
    Chúc quý cần thủ giật cá thành công rực rỡ!
  </div>
  <div class="center hotline">Hỗ trợ khẩn cấp: 0399604816</div>
</div>
</body>
</html>`;

  const pw = window.open('', '_blank', 'width=400,height=700,toolbar=0,menubar=0,scrollbars=1');
  if (!pw) {
    alert('Trình duyệt đã chặn popup. Vui lòng cho phép popup để in bill.');
    return;
  }
  pw.document.write(html);
  pw.document.close();
  pw.focus();
  setTimeout(() => {
    pw.print();
    pw.close();
  }, 400);
}
