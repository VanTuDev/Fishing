import { Invoice } from '../types';

function fmt(amount: number, currency: 'VND' | 'USD'): string {
  if (currency === 'USD') {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount / 25000);
  }
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

function row(label: string, value: string, bold = false): string {
  return `<tr><td>${label}</td><td align="right">${bold ? `<b>${value}</b>` : value}</td></tr>`;
}

function divider(): string {
  return `<tr><td colspan="2"><hr></td></tr>`;
}

function buildReceiptHtml(invoice: Invoice, currency: 'VND' | 'USD'): string {
  const addonTotal = invoice.additionalItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const pkgAmount = invoice.packageName ? invoice.totalAmount - addonTotal : 0;
  const isCheckout = !invoice.isFishingActive && invoice.status === 'paid';
  const billType = isCheckout ? 'HOA DON THANH TOAN' : 'PHIEU VAO HO - TT TRUOC';
  const statusLabel = invoice.status === 'paid' ? 'DA THANH TOAN' : 'CHUA THANH TOAN';

  const pkgRows = invoice.packageName
    ? row(`${invoice.packageName} (${invoice.packageCode})`, fmt(pkgAmount, currency), true)
      + `<tr><td style="font-size:9px;color:#555">  ${invoice.duration} gio x ${invoice.quantity ?? 1} ve</td><td></td></tr>`
    : '';

  const addonRows = invoice.additionalItems.length > 0
    ? divider()
      + `<tr><td colspan="2"><b>VAT TU / MON THEM</b></td></tr>`
      + invoice.additionalItems.map(i =>
          row(`${i.name} x${i.quantity}`, fmt(i.price * i.quantity, currency), true)
        ).join('')
    : '';

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width">
<title>Bill ${invoice.id}</title>
<style>
body { font-family: monospace; font-size: 11px; margin: 0; padding: 4px; }
table { width: 100%; border-collapse: collapse; }
td { padding: 1px 2px; vertical-align: top; }
hr { border: none; border-top: 1px dashed #000; margin: 3px 0; }
@media print { @page { size: 80mm auto; margin: 3mm; } }
</style>
</head>
<body>
<table>
  <tr><td colspan="2" align="center"><b>HO CAU FISHING TIME</b></td></tr>
  <tr><td colspan="2" align="center">${billType}</td></tr>
  <tr><td colspan="2" align="center">Hotline: 0399604816</td></tr>
  ${divider()}
  ${row('MA PHIEU:', '#' + invoice.id, true)}
  ${row('NGAY:', invoice.startsAt.split(' - ')[1] ?? '')}
  ${row('GIO:', invoice.startsAt.split(' - ')[0] ?? '')}
  ${row('TRANG THAI:', statusLabel, true)}
  ${divider()}
  ${row('KHACH:', invoice.customerName.toUpperCase(), true)}
  ${row('SDT:', invoice.customerPhone)}
  ${divider()}
  <tr><td colspan="2"><b>CHI TIET DICH VU</b></td></tr>
  ${pkgRows}
  ${addonRows}
  ${divider()}
  ${row('BAT DAU:', invoice.startsAt, true)}
  ${row('KET THUC:', invoice.endsAt, true)}
  ${divider()}
  <tr><td><b>TONG TIEN:</b></td><td align="right"><b>${fmt(invoice.totalAmount, currency)}</b></td></tr>
  ${divider()}
  <tr><td colspan="2" align="center">Cam on quy khach!</td></tr>
  <tr><td colspan="2" align="center">Chuc giat ca thanh cong!</td></tr>
  <tr><td colspan="2" align="center">Ho tro: 0399604816</td></tr>
</table>
</body>
</html>`;
}

export function printThermalReceipt(invoice: Invoice, currency: 'VND' | 'USD' = 'VND') {
  const html = buildReceiptHtml(invoice, currency);

  // Sunmi JS Bridge
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  if (w.SunmiPrinter) {
    try { w.SunmiPrinter.printText(html); w.SunmiPrinter.printPaper?.(); return; }
    catch (_) { /* fall through */ }
  }

  // Android WebView bridge
  if (w.Android?.print) {
    try { w.Android.print(html); return; }
    catch (_) { /* fall through */ }
  }

  // Hidden iframe — tránh popup blocker trên Chrome mobile
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:300px;height:500px;border:none';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    alert('Không thể tạo khung in. Vui lòng thử lại.');
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch (_) {
      alert('Trình duyệt không hỗ trợ in. Vui lòng dùng Chrome.');
    }
    setTimeout(() => document.body.removeChild(iframe), 2000);
  }, 500);
}
