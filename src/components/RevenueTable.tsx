import React, { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp, TrendingDown, Plus, Pencil, Trash2,
  ChevronLeft, ChevronRight, X, Check, AlertCircle,
} from 'lucide-react';
import { revenueApi, ApiRevenueNote, ApiPosByDay } from '../services/api';

interface Props {
  isAdmin: boolean;
  currency: 'VND' | 'USD';
}

const RATE = 25000;

function fmt(amount: number, currency: 'VND' | 'USD') {
  if (currency === 'USD') {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(amount / RATE);
  }
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

function toDisplayDate(yyyy_mm_dd: string) {
  const [y, m, d] = yyyy_mm_dd.split('-');
  return `${d}/${m}/${y}`;
}

function currentYearMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(ym: string) {
  const [y, m] = ym.split('-');
  return `Tháng ${parseInt(m)}/${y}`;
}

// ─── Inline edit form (row) ───────────────────────────────────────────────────

interface EditRowProps {
  initial?: { date: string; label: string; amount: number; note: string };
  onSave: (data: { date: string; label: string; amount: number; note: string }) => void;
  onCancel: () => void;
  saving: boolean;
}

function EditRow({ initial, onSave, onCancel, saving }: EditRowProps) {
  const [date, setDate] = useState(initial?.date ?? new Date().toISOString().split('T')[0]);
  const [label, setLabel] = useState(initial?.label ?? '');
  const [amount, setAmount] = useState(initial?.amount != null ? String(initial.amount) : '');
  const [note, setNote] = useState(initial?.note ?? '');

  const valid = date && label.trim() && amount !== '' && !isNaN(Number(amount));

  return (
    <tr className="bg-amber-50 border-b border-amber-100">
      <td className="px-3 py-2">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-blue-400"
        />
      </td>
      <td className="px-3 py-2">
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="VD: Thu tiền mặt ngoài hệ thống"
          className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-blue-400"
        />
      </td>
      <td className="px-3 py-2">
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0 (âm = chi)"
          className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-blue-400"
        />
      </td>
      <td className="px-3 py-2 col-span-1">
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Lý do, ghi chú..."
          className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-blue-400"
        />
      </td>
      <td className="px-3 py-2 text-center">—</td>
      <td className="px-3 py-2">
        <div className="flex gap-1.5 justify-center">
          <button
            onClick={() => valid && onSave({ date, label: label.trim(), amount: Number(amount), note: note.trim() })}
            disabled={!valid || saving}
            className="h-7 w-7 flex items-center justify-center bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-white rounded-lg transition-colors"
          >
            {saving ? <span className="w-3 h-3 border border-white/40 border-t-white rounded-full animate-spin" /> : <Check size={13} />}
          </button>
          <button
            onClick={onCancel}
            className="h-7 w-7 flex items-center justify-center bg-slate-200 hover:bg-slate-300 text-slate-600 rounded-lg transition-colors"
          >
            <X size={13} />
          </button>
        </div>
      </td>
    </tr>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function RevenueTable({ isAdmin, currency }: Props) {
  const [month, setMonth] = useState(currentYearMonth());
  const [notes, setNotes] = useState<ApiRevenueNote[]>([]);
  const [posByDay, setPosByDay] = useState<ApiPosByDay[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [addingNew, setAddingNew] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await revenueApi.getAll({ month });
      setNotes(data.manualNotes);
      setPosByDay(data.posByDay);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Lỗi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => { load(); }, [load]);

  // Build merged table rows sorted by date
  type Row =
    | { kind: 'pos'; date: string; total: number; count: number }
    | { kind: 'manual'; note: ApiRevenueNote };

  const allDates = Array.from(
    new Set([
      ...posByDay.map((p) => p.date),
      ...notes.map((n) => n.date),
    ])
  ).sort();

  const rows: Row[] = [];
  for (const date of allDates) {
    const pos = posByDay.find((p) => p.date === date);
    if (pos) rows.push({ kind: 'pos', date, total: pos.total, count: pos.count });
    for (const n of notes.filter((n) => n.date === date)) {
      rows.push({ kind: 'manual', note: n });
    }
  }

  // Summary
  const posTotal = posByDay.reduce((s, p) => s + p.total, 0);
  const manualTotal = notes.reduce((s, n) => s + n.amount, 0);
  const grandTotal = posTotal + manualTotal;

  // Month nav
  const prevMonth = () => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 2, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };
  const nextMonth = () => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const handleAdd = async (data: { date: string; label: string; amount: number; note: string }) => {
    setSavingId('new');
    try {
      const created = await revenueApi.create(data);
      setNotes((prev) => [...prev, created].sort((a, b) => a.date.localeCompare(b.date)));
      setAddingNew(false);
    } catch (e) {
      alert('Lỗi thêm: ' + (e instanceof Error ? e.message : ''));
    } finally {
      setSavingId(null);
    }
  };

  const handleEdit = async (id: string, data: { date: string; label: string; amount: number; note: string }) => {
    setSavingId(id);
    try {
      const updated = await revenueApi.update(id, data);
      setNotes((prev) => prev.map((n) => (n._id === id ? updated : n)));
      setEditingId(null);
    } catch (e) {
      alert('Lỗi cập nhật: ' + (e instanceof Error ? e.message : ''));
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Xóa mục doanh số này?')) return;
    setDeletingId(id);
    try {
      await revenueApi.delete(id);
      setNotes((prev) => prev.filter((n) => n._id !== id));
    } catch (e) {
      alert('Lỗi xóa: ' + (e instanceof Error ? e.message : ''));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-slate-800">Bảng Doanh Số</h2>
          <p className="text-xs text-slate-500 mt-0.5">Doanh thu POS + điều chỉnh thủ công</p>
        </div>

        {/* Month picker */}
        <div className="flex items-center gap-2">
          <button onClick={prevMonth} className="h-8 w-8 flex items-center justify-center border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
            <ChevronLeft size={14} />
          </button>
          <span className="text-sm font-black text-slate-700 min-w-[110px] text-center">{monthLabel(month)}</span>
          <button onClick={nextMonth} className="h-8 w-8 flex items-center justify-center border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">POS</p>
          <p className="text-lg font-black text-emerald-600">{fmt(posTotal, currency)}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">{posByDay.reduce((s, p) => s + p.count, 0)} hóa đơn</p>
        </div>
        <div className={`bg-white border rounded-2xl p-4 shadow-sm ${manualTotal >= 0 ? 'border-sky-200' : 'border-rose-200'}`}>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Điều chỉnh</p>
          <p className={`text-lg font-black ${manualTotal >= 0 ? 'text-sky-600' : 'text-rose-600'}`}>{fmt(manualTotal, currency)}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">{notes.length} mục thủ công</p>
        </div>
        <div className="bg-gradient-to-br from-[#003f87] to-blue-700 rounded-2xl p-4 shadow-sm col-span-2 sm:col-span-1">
          <p className="text-[10px] font-black text-blue-200 uppercase tracking-wider mb-1">Tổng cộng</p>
          <p className="text-lg font-black text-white">{fmt(grandTotal, currency)}</p>
          <p className="text-[10px] text-blue-300 mt-0.5">{monthLabel(month)}</p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-600">
          <AlertCircle size={14} />
          <span>{error}</span>
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 className="text-sm font-black text-slate-700">Chi tiết</h3>
          {isAdmin && !addingNew && (
            <button
              onClick={() => { setAddingNew(true); setEditingId(null); }}
              className="flex items-center gap-1.5 bg-[#003f87] hover:bg-blue-700 text-white text-xs font-bold px-3 py-2 rounded-xl transition-colors"
            >
              <Plus size={13} />
              Thêm mục
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-4 py-3 font-black text-slate-500 uppercase tracking-wider whitespace-nowrap">Ngày</th>
                <th className="text-left px-4 py-3 font-black text-slate-500 uppercase tracking-wider">Mô tả</th>
                <th className="text-right px-4 py-3 font-black text-slate-500 uppercase tracking-wider whitespace-nowrap">Số tiền</th>
                <th className="text-left px-4 py-3 font-black text-slate-500 uppercase tracking-wider">Ghi chú / Lý do</th>
                <th className="text-center px-4 py-3 font-black text-slate-500 uppercase tracking-wider whitespace-nowrap">Nguồn</th>
                {isAdmin && <th className="text-center px-4 py-3 font-black text-slate-500 uppercase tracking-wider">Thao tác</th>}
              </tr>
            </thead>
            <tbody>
              {/* Add new row */}
              {addingNew && (
                <EditRow
                  onSave={handleAdd}
                  onCancel={() => setAddingNew(false)}
                  saving={savingId === 'new'}
                />
              )}

              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="text-center py-12 text-slate-400">
                    <div className="inline-block w-5 h-5 border-2 border-slate-200 border-t-blue-500 rounded-full animate-spin mb-2" />
                    <p>Đang tải...</p>
                  </td>
                </tr>
              ) : rows.length === 0 && !addingNew ? (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="text-center py-12 text-slate-400">
                    Không có dữ liệu trong {monthLabel(month)}
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => {
                  if (row.kind === 'pos') {
                    return (
                      <tr key={`pos-${row.date}`} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">{toDisplayDate(row.date)}</td>
                        <td className="px-4 py-3 font-semibold text-slate-700">
                          Doanh thu POS
                          <span className="ml-2 text-[10px] text-slate-400 font-normal">({row.count} hóa đơn)</span>
                        </td>
                        <td className="px-4 py-3 text-right font-black text-emerald-600 whitespace-nowrap">
                          {fmt(row.total, currency)}
                        </td>
                        <td className="px-4 py-3 text-slate-400 italic text-[11px]">Tự động từ hệ thống</td>
                        <td className="px-4 py-3 text-center">
                          <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                            <TrendingUp size={10} />
                            POS
                          </span>
                        </td>
                        {isAdmin && <td className="px-4 py-3" />}
                      </tr>
                    );
                  }

                  const note = row.note;
                  if (editingId === note._id) {
                    return (
                      <EditRow
                        key={note._id}
                        initial={{ date: note.date, label: note.label, amount: note.amount, note: note.note }}
                        onSave={(data) => handleEdit(note._id, data)}
                        onCancel={() => setEditingId(null)}
                        saving={savingId === note._id}
                      />
                    );
                  }

                  const isPositive = note.amount >= 0;
                  return (
                    <tr key={note._id} className="border-b border-slate-50 hover:bg-amber-50/40 transition-colors">
                      <td className="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">{toDisplayDate(note.date)}</td>
                      <td className="px-4 py-3 font-semibold text-slate-700">{note.label}</td>
                      <td className={`px-4 py-3 text-right font-black whitespace-nowrap ${isPositive ? 'text-sky-600' : 'text-rose-600'}`}>
                        {isPositive ? '+' : ''}{fmt(note.amount, currency)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{note.note || <span className="text-slate-300 italic">—</span>}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isPositive ? 'bg-sky-100 text-sky-700' : 'bg-rose-100 text-rose-700'
                        }`}>
                          {isPositive ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                          Thủ công
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3">
                          <div className="flex gap-1.5 justify-center">
                            <button
                              onClick={() => { setEditingId(note._id); setAddingNew(false); }}
                              className="h-7 w-7 flex items-center justify-center bg-amber-100 hover:bg-amber-200 text-amber-700 rounded-lg transition-colors"
                              title="Sửa"
                            >
                              <Pencil size={12} />
                            </button>
                            <button
                              onClick={() => handleDelete(note._id)}
                              disabled={deletingId === note._id}
                              className="h-7 w-7 flex items-center justify-center bg-rose-100 hover:bg-rose-200 text-rose-600 disabled:opacity-40 rounded-lg transition-colors"
                              title="Xóa"
                            >
                              {deletingId === note._id
                                ? <span className="w-3 h-3 border border-rose-300 border-t-rose-600 rounded-full animate-spin" />
                                : <Trash2 size={12} />
                              }
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}

              {/* Total row */}
              {rows.length > 0 && !loading && (
                <tr className="bg-slate-50 border-t-2 border-slate-200">
                  <td className="px-4 py-3 font-black text-slate-700" colSpan={2}>Tổng {monthLabel(month)}</td>
                  <td className="px-4 py-3 text-right font-black text-slate-800 text-sm whitespace-nowrap">
                    {fmt(grandTotal, currency)}
                  </td>
                  <td colSpan={isAdmin ? 3 : 2} />
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
