import React, { useState } from 'react';
import { User, ShieldCheck, Lock, Save, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { authApi, AuthUser, saveAuthData } from '../services/api';

interface UserProfileProps {
  currentUser: AuthUser;
  onUserUpdated: (user: AuthUser) => void;
}

export default function UserProfile({ currentUser, onUserUpdated }: UserProfileProps) {
  const [name, setName] = useState(currentUser.name);
  const [nameSaving, setNameSaving] = useState(false);
  const [nameMsg, setNameMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || name.trim() === currentUser.name) return;
    setNameSaving(true);
    setNameMsg(null);
    try {
      const { user } = await authApi.updateProfile(name.trim());
      const token = localStorage.getItem('pos_token') ?? '';
      saveAuthData(token, user);
      onUserUpdated(user);
      setNameMsg({ ok: true, text: 'Đã cập nhật tên thành công!' });
    } catch (err) {
      setNameMsg({ ok: false, text: err instanceof Error ? err.message : 'Lỗi cập nhật' });
    } finally {
      setNameSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) return;
    setPwSaving(true);
    setPwMsg(null);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      setPwMsg({ ok: true, text: 'Đổi mật khẩu thành công!' });
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwMsg({ ok: false, text: err instanceof Error ? err.message : 'Lỗi đổi mật khẩu' });
    } finally {
      setPwSaving(false);
    }
  };

  const isAdmin = currentUser.role === 'admin';

  return (
    <div className="max-w-lg mx-auto space-y-6">

      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-4">
          <div className={`h-14 w-14 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-md ${isAdmin ? 'bg-amber-500' : 'bg-[#003f87]'}`}>
            {currentUser.name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">{currentUser.name}</h2>
            <p className="text-xs text-slate-400">{currentUser.email}</p>
            <span className={`inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full mt-1 ${isAdmin ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}`}>
              {isAdmin ? <ShieldCheck size={10} /> : <User size={10} />}
              {isAdmin ? 'Quản trị viên' : 'Nhân viên'}
            </span>
          </div>
        </div>
      </div>

      {/* Cập nhật tên */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <User size={15} className="text-[#003f87]" />
          <h3 className="text-sm font-black text-slate-900">Thông tin cá nhân</h3>
        </div>

        <form onSubmit={handleSaveName} className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase">Tên hiển thị</label>
            <input
              type="text"
              value={name}
              onChange={e => { setName(e.target.value); setNameMsg(null); }}
              className="w-full text-sm py-2.5 px-4 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003f87]/30 font-medium"
              placeholder="Nhập tên hiển thị..."
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase">Email (không thể thay đổi)</label>
            <input
              type="text"
              value={currentUser.email}
              disabled
              className="w-full text-sm py-2.5 px-4 border border-slate-100 rounded-xl bg-slate-50 text-slate-400 cursor-not-allowed"
            />
          </div>

          {nameMsg && (
            <p className={`text-xs font-bold flex items-center gap-1.5 ${nameMsg.ok ? 'text-emerald-600' : 'text-red-500'}`}>
              {nameMsg.ok && <CheckCircle2 size={13} />}
              {nameMsg.text}
            </p>
          )}

          <button
            type="submit"
            disabled={nameSaving || !name.trim() || name.trim() === currentUser.name}
            className="w-full bg-[#003f87] hover:bg-[#002f66] disabled:opacity-50 disabled:cursor-not-allowed text-white py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-colors"
          >
            <Save size={13} />
            {nameSaving ? 'Đang lưu...' : 'Lưu tên'}
          </button>
        </form>
      </div>

      {/* Đổi mật khẩu */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <Lock size={15} className="text-[#003f87]" />
          <h3 className="text-sm font-black text-slate-900">Đổi mật khẩu</h3>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase">Mật khẩu hiện tại</label>
            <div className="relative">
              <input
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={e => { setCurrentPassword(e.target.value); setPwMsg(null); }}
                className="w-full text-sm py-2.5 px-4 pr-10 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003f87]/30"
                placeholder="Nhập mật khẩu hiện tại..."
              />
              <button type="button" onClick={() => setShowCurrent(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                {showCurrent ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase">Mật khẩu mới (tối thiểu 6 ký tự)</label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={e => { setNewPassword(e.target.value); setPwMsg(null); }}
                className="w-full text-sm py-2.5 px-4 pr-10 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#003f87]/30"
                placeholder="Nhập mật khẩu mới..."
              />
              <button type="button" onClick={() => setShowNew(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {pwMsg && (
            <p className={`text-xs font-bold flex items-center gap-1.5 ${pwMsg.ok ? 'text-emerald-600' : 'text-red-500'}`}>
              {pwMsg.ok && <CheckCircle2 size={13} />}
              {pwMsg.text}
            </p>
          )}

          <button
            type="submit"
            disabled={pwSaving || !currentPassword || newPassword.length < 6}
            className="w-full bg-slate-800 hover:bg-slate-900 disabled:opacity-50 disabled:cursor-not-allowed text-white py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-colors"
          >
            <Lock size={13} />
            {pwSaving ? 'Đang đổi...' : 'Đổi mật khẩu'}
          </button>
        </form>
      </div>

    </div>
  );
}
