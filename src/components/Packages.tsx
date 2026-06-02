import React, { useState } from 'react';
import { Package, AddonProduct } from '../types';
import { 
  Plus, 
  Edit2, 
  Check, 
  X, 
  Trash, 
  ToggleLeft, 
  ToggleRight, 
  FileText, 
  Compass, 
  Info,
  DollarSign,
  Layers,
  Sparkles,
  Coffee,
  ShoppingBag,
  Anchor,
  Tag
} from 'lucide-react';

interface PackagesProps {
  packages: Package[];
  onAddPackage: (newPkg: Package) => void;
  onUpdatePackage: (pkg: Package) => void;
  onDeletePackage: (pkgId: string) => void;
  
  // Brand new support for managing custom Bán Thêm services
  addons: AddonProduct[];
  onAddAddon: (newAddon: AddonProduct) => void;
  onUpdateAddon: (updatedAddon: AddonProduct) => void;
  onDeleteAddon: (addonId: string) => void;

  currency: 'VND' | 'USD';
}

export default function Packages({ 
  packages, 
  onAddPackage, 
  onUpdatePackage, 
  onDeletePackage,
  addons = [],
  onAddAddon,
  onUpdateAddon,
  onDeleteAddon,
  currency
}: PackagesProps) {

  // Primary Segment Switch: Gói cước vs Dịch vụ bán thêm
  const [managementSegment, setManagementSegment] = useState<'packages' | 'addons'>('packages');

  const [activeTab, setActiveTab] = useState<'active' | 'inactive'>('active');
  const [isAdding, setIsAdding] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  // ----------------------------------------------------
  // GÓI CƯỚC FORM STATES
  // ----------------------------------------------------
  const [addCode, setAddCode] = useState('');
  const [addName, setAddName] = useState('');
  const [addDuration, setAddDuration] = useState<number>(1);
  const [addPrice, setAddPrice] = useState<number>(100000);
  const [addDesc, setAddDesc] = useState('');

  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editDuration, setEditDuration] = useState<number>(1);
  const [editPrice, setEditPrice] = useState<number>(100000);
  const [editDesc, setEditDesc] = useState('');

  // ----------------------------------------------------
  // BÁN THÊM (ADDON) FORM STATES
  // ----------------------------------------------------
  const [addAddonName, setAddAddonName] = useState('');
  const [addAddonPrice, setAddAddonPrice] = useState<number>(15000);
  const [addAddonCategory, setAddAddonCategory] = useState<'bait' | 'drink' | 'other'>('bait');
  const [addAddonDesc, setAddAddonDesc] = useState('');

  const [editAddonName, setEditAddonName] = useState('');
  const [editAddonPrice, setEditAddonPrice] = useState<number>(15000);
  const [editAddonCategory, setEditAddonCategory] = useState<'bait' | 'drink' | 'other'>('bait');
  const [editAddonDesc, setEditAddonDesc] = useState('');


  const formatPrice = (amount: number) => {
    if (currency === 'USD') {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount / 25000);
    }
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount) + ' đ';
  };

  // ----------------------------------------------------
  // HOURLY PACKAGE TRIGGERS
  // ----------------------------------------------------
  const handleEditClick = (pkg: Package) => {
    setEditingItemId(pkg.id);
    setEditName(pkg.name);
    setEditCode(pkg.code);
    setEditDuration(pkg.duration);
    setEditPrice(pkg.price);
    setEditDesc(pkg.description || '');
  };

  const handleSaveEdit = (pkgId: string) => {
    const existingPkg = packages.find(p => p.id === pkgId);
    if (!existingPkg) return;

    if (!editName.trim() || !editCode.trim()) {
      alert('Vui lòng nhập đầy đủ thông tin tên và ký hiệu gói!');
      return;
    }

    onUpdatePackage({
      ...existingPkg,
      name: editName,
      code: editCode.toUpperCase(),
      duration: Number(editDuration),
      price: Number(editPrice),
      description: editDesc
    });

    setEditingItemId(null);
  };

  const handleToggleStatus = (pkg: Package) => {
    onUpdatePackage({
      ...pkg,
      status: pkg.status === 'active' ? 'inactive' : 'active'
    });
  };

  const handleCreatePackage = (e: React.FormEvent) => {
    e.preventDefault();

    if (!addName.trim() || !addCode.trim()) {
      alert('Vui lòng nhập tên và ký hiệu gói!');
      return;
    }

    const newPkg: Package = {
      id: `pkg-${Date.now()}`,
      code: addCode.toUpperCase(),
      name: addName,
      duration: Number(addDuration),
      price: Number(addPrice),
      status: activeTab,
      description: addDesc
    };

    onAddPackage(newPkg);

    // Reset fields
    setIsAdding(false);
    setAddCode('');
    setAddName('');
    setAddDuration(1);
    setAddPrice(100000);
    setAddDesc('');
  };

  // ----------------------------------------------------
  // BÁN THÊM ADDON TRIGGERS
  // ----------------------------------------------------
  const handleEditAddonClick = (addon: AddonProduct) => {
    setEditingItemId(addon.id);
    setEditAddonName(addon.name);
    setEditAddonPrice(addon.price);
    setEditAddonCategory(addon.category);
    setEditAddonDesc(addon.description || '');
  };

  const handleSaveAddonEdit = (addonId: string) => {
    const existingAddon = addons.find(a => a.id === addonId);
    if (!existingAddon) return;

    if (!editAddonName.trim()) {
      alert('Vui lòng điền tên của sản phẩm dịch vụ!');
      return;
    }

    onUpdateAddon({
      ...existingAddon,
      name: editAddonName,
      price: Number(editAddonPrice),
      category: editAddonCategory,
      description: editAddonDesc
    });

    setEditingItemId(null);
  };

  const handleToggleAddonStatus = (addon: AddonProduct) => {
    onUpdateAddon({
      ...addon,
      status: addon.status === 'active' ? 'inactive' : 'active'
    });
  };

  const handleCreateAddon = (e: React.FormEvent) => {
    e.preventDefault();

    if (!addAddonName.trim()) {
      alert('Vui lòng điền tên sản phẩm dịch vụ bán thêm!');
      return;
    }

    const newAddon: AddonProduct = {
      id: `addon-${Date.now()}`,
      name: addAddonName,
      price: Number(addAddonPrice),
      category: addAddonCategory,
      status: activeTab,
      description: addAddonDesc
    };

    onAddAddon(newAddon);

    // Reset fields
    setIsAdding(false);
    setAddAddonName('');
    setAddAddonPrice(15000);
    setAddAddonDesc('');
  };

  // ----------------------------------------------------
  // filters
  // ----------------------------------------------------
  const filteredPackages = packages.filter(p => p.status === activeTab);
  const filteredAddons = addons.filter(a => a.status === activeTab);

  const getCategoryBadge = (cat: 'bait' | 'drink' | 'other') => {
    switch (cat) {
      case 'bait':
        return <span className="bg-amber-50 text-amber-700 px-2.5 py-0.5 rounded text-[9px] font-bold">MỒI CÂU</span>;
      case 'drink':
        return <span className="bg-sky-50 text-[#003f87] px-2.5 py-0.5 rounded text-[9px] font-bold">NƯỚC UỐNG</span>;
      default:
        return <span className="bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded text-[9px] font-bold">BÁN KÈM KHÁC</span>;
    }
  };

  return (
    <div id="packages-and-addons-management" className="space-y-6">
      
      {/* Universal Config Header Panel */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 border border-slate-100 text-[10px] font-black text-[#003f87] mb-1 uppercase tracking-widest">
              <Sparkles size={11} /> Cài đặt bảng giá
            </div>
            
            <h1 className="text-xl font-extrabold text-slate-905 tracking-tight">Quản Lý Giá Cả & Sản Phẩm</h1>
            <p className="text-xs text-slate-400">Thiết lập thời gian và đồ uống, mồi đài nhạy cho cần thủ tại cơ sở.</p>
          </div>
          
          <button
            id="btn-add-new-config-item"
            onClick={() => setIsAdding(!isAdding)}
            className="flex items-center gap-2 bg-[#003f87] hover:bg-[#002f66] text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm"
          >
            {isAdding ? <X size={14} /> : <Plus size={14} />}
            <span>{isAdding ? 'Hủy' : `Thêm ${managementSegment === 'packages' ? 'gói giờ mới' : 'đồ bán thêm'}`}</span>
          </button>
        </div>

        {/* Central Segment switches */}
        <div className="flex flex-col sm:flex-row justify-between gap-4 pt-2 border-t border-slate-100">
          <div className="flex gap-1.5 bg-slate-150/50 p-1 rounded-xl w-fit">
            <button
              onClick={() => {
                setManagementSegment('packages');
                setIsAdding(false);
                setEditingItemId(null);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                managementSegment === 'packages' 
                  ? 'bg-[#003f87] text-white shadow-sm' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Gói Cước Giờ Câu
            </button>
            <button
              onClick={() => {
                setManagementSegment('addons');
                setIsAdding(false);
                setEditingItemId(null);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                managementSegment === 'addons' 
                  ? 'bg-[#003f87] text-white shadow-sm' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Dịch Vụ Bán Thêm / Khác
            </button>
          </div>

          {/* Tab active switches */}
          <div className="flex gap-4 self-end">
            <button
              onClick={() => setActiveTab('active')}
              className={`pb-1 text-xs font-bold relative transition-all ${
                activeTab === 'active' 
                  ? 'text-[#003f87] border-b-2 border-[#003f87]' 
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              Đang kinh doanh ({managementSegment === 'packages' ? packages.filter(p => p.status === 'active').length : addons.filter(p => p.status === 'active').length})
            </button>
            <button
              onClick={() => setActiveTab('inactive')}
              className={`pb-1 text-xs font-bold relative transition-all ${
                activeTab === 'inactive' 
                  ? 'text-[#003f87] border-b-2 border-[#003f87]' 
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              Tạm ngừng ({managementSegment === 'packages' ? packages.filter(p => p.status === 'inactive').length : addons.filter(p => p.status === 'inactive').length})
            </button>
          </div>
        </div>
      </div>

      {/* CREATOR BOX FOR PRIMARY HOURLY PACKAGES */}
      {isAdding && managementSegment === 'packages' && (
        <form onSubmit={handleCreatePackage} className="bg-white p-5 rounded-2xl border border-sky-600/35 shadow-md space-y-4">
          <h3 className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5 label uppercase">
            <Anchor size={14} className="text-[#003f87]" />
            Thêm gói giờ câu cá mới
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label htmlFor="package-code" className="text-[10px] font-bold text-slate-400">KÝ HIỆU (VÍ DỤ: K6, VIP)</label>
              <input
                id="package-code"
                type="text"
                placeholder="Ký hiệu viết tắt"
                value={addCode}
                onChange={e => setAddCode(e.target.value)}
                required
                className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="package-name" className="text-[10px] font-bold text-slate-400">TÊN HIỂN THỊ ĐẦY ĐỦ</label>
              <input
                id="package-name"
                type="text"
                placeholder="Ví dụ: Gói K6 (6 Giờ)"
                value={addName}
                onChange={e => setAddName(e.target.value)}
                required
                className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="package-duration" className="text-[10px] font-bold text-slate-400">THỜI LƯỢNG (GIỜ COI)</label>
              <input
                id="package-duration"
                type="number"
                min="0.5"
                step="0.5"
                value={addDuration}
                onChange={e => setAddDuration(parseFloat(e.target.value) || 1)}
                required
                className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="package-price" className="text-[10px] font-bold text-slate-400">ĐƠN GIÁ (VND)</label>
              <input
                id="package-price"
                type="number"
                min="0"
                step="10000"
                value={addPrice}
                onChange={e => setAddPrice(parseInt(e.target.value) || 0)}
                required
                className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
              />
            </div>

            <div className="md:col-span-4 space-y-1">
              <label htmlFor="package-desc" className="text-[10px] font-bold text-slate-400">MÔ TẢ CHI TIẾT GÓI</label>
              <input
                id="package-desc"
                type="text"
                placeholder="Ví dụ: Miễn phí mồi tép tươi và 1 chai nước lọc ướp lạnh..."
                value={addDesc}
                onChange={e => setAddDesc(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-400 hover:bg-slate-100 rounded-xl"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="bg-[#003f87] text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-[#002f66]"
            >
              Khởi tạo ngay
            </button>
          </div>
        </form>
      )}

      {/* CREATOR BOX FOR ADDON SALES SERVICES */}
      {isAdding && managementSegment === 'addons' && (
        <form onSubmit={handleCreateAddon} className="bg-white p-5 rounded-2xl border border-sky-600/35 shadow-md space-y-4">
          <h3 className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5 label uppercase">
            <Coffee size={14} className="text-[#003f87]" />
            Thêm sản phẩm, mồi uống hoặc giá thuê cần câu mới
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label htmlFor="addon-name" className="text-[10px] font-bold text-slate-400">TÊN SẢN PHẨM/DỊCH VỤ *</label>
              <input
                id="addon-name"
                type="text"
                placeholder="Ví dụ: Mồi ốc sên đặc biệt, Cốc Sting đỏ..."
                value={addAddonName}
                onChange={e => setAddAddonName(e.target.value)}
                required
                className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="addon-price" className="text-[10px] font-bold text-slate-400">ĐƠN GIÁ BÁN LẺ (VNĐ) *</label>
              <input
                id="addon-price"
                type="number"
                min="0"
                step="1000"
                value={addAddonPrice}
                onChange={e => setAddAddonPrice(parseInt(e.target.value) || 0)}
                required
                className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400">PHÂN LOẠI DANH MỤC</label>
              <div className="flex rounded-xl border border-slate-200 overflow-hidden bg-slate-50 text-xs font-bold">
                {(['bait', 'drink', 'other'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setAddAddonCategory(cat)}
                    className={`flex-1 py-2.5 px-2 transition-colors ${
                      addAddonCategory === cat
                        ? 'bg-[#003f87] text-white'
                        : 'text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    {cat === 'bait' ? 'Mồi câu' : cat === 'drink' ? 'Nước uống' : 'Bán kèm'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-400 hover:bg-slate-100 rounded-xl"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="bg-[#003f87] text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-[#002f66]"
            >
              Thêm vào quầy
            </button>
          </div>
        </form>
      )}

      {/* GRID DISPLAY FOR HOURLY PACKAGES */}
      {managementSegment === 'packages' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPackages.length > 0 ? (
            filteredPackages.map(pkg => {
              const isEditing = editingItemId === pkg.id;
              return (
                <div 
                  key={pkg.id}
                  className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:border-slate-300 transition-all relative overflow-hidden"
                >
                  <div className="absolute right-0 top-0 w-24 h-24 bg-sky-50/45 rounded-full translate-x-8 -translate-y-8 -z-10"></div>
                  
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        <input
                          title="Sửa ký hiệu"
                          type="text"
                          value={editCode}
                          onChange={e => setEditCode(e.target.value)}
                          className="w-16 text-xs p-2 border border-slate-200 rounded-lg font-bold"
                        />
                        <input
                          title="Sửa tên gói"
                          type="text"
                          value={editName}
                          onChange={e => setEditName(e.target.value)}
                          className="flex-1 text-xs p-2 border border-slate-200 rounded-lg font-semibold"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[9px] text-slate-400 block font-bold mb-0.5">SỐ GIỜ</label>
                          <input
                            title="Sửa số giờ"
                            type="number"
                            min="0.5"
                            step="0.5"
                            value={editDuration}
                            onChange={e => setEditDuration(parseFloat(e.target.value) || 1)}
                            className="w-full text-xs p-2 border border-slate-200 rounded-lg font-semibold"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] text-slate-400 block font-bold mb-0.5">GIÁ VIỆT NAM (VNĐ)</label>
                          <input
                            title="Sửa đơn giá"
                            type="number"
                            min="0"
                            step="1000"
                            value={editPrice}
                            onChange={e => setEditPrice(parseInt(e.target.value) || 0)}
                            className="w-full text-xs p-2 border border-slate-200 rounded-lg font-bold text-[#003f87]"
                          />
                        </div>
                      </div>

                      <input
                        title="Sửa mô tả"
                        type="text"
                        value={editDesc}
                        onChange={e => setEditDesc(e.target.value)}
                        placeholder="Mô tả bổ sung về gói cước..."
                        className="w-full text-xs p-2 border border-slate-200 rounded-lg text-slate-500 font-light"
                      />

                      <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                        <button
                          onClick={() => setEditingItemId(null)}
                          className="p-1 px-3 text-[10px] font-bold text-slate-400 hover:bg-slate-50 rounded"
                        >
                          Hủy
                </button>
                        <button
                          onClick={() => handleSaveEdit(pkg.id)}
                          className="p-1.5 px-3 bg-[#003f87] text-white text-[10px] font-bold rounded flex items-center gap-1"
                        >
                          Lưu
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between items-start">
                        <div className="flex items-start gap-3">
                          <div className="h-10 w-10 rounded-xl bg-sky-50 text-[#003f87] font-black text-xs flex items-center justify-center shrink-0 border border-sky-100/60 font-mono shadow-inner">
                            {pkg.code}
                          </div>
                          <div>
                            <h3 className="font-extrabold text-slate-800 text-sm">{pkg.name}</h3>
                            <span className="inline-block text-[9px] bg-[#003f87]/5 text-[#003f87] px-2 py-0.5 rounded font-bold uppercase tracking-wider mt-1.5 border border-[#003f87]/10">
                              MÃ: {pkg.code}
                            </span>
                          </div>
                    </div>

                        <div className="flex gap-1">
                          <button
                            onClick={() => handleEditClick(pkg)}
                            className="p-1.5 text-slate-400 hover:text-[#003f87] hover:bg-slate-50 rounded-full transition-all"
                            title="Điều chỉnh"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => handleToggleStatus(pkg)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-50 rounded-full transition-all"
                            title="Đổi trạng thái"
                          >
                            {pkg.status === 'active' ? (
                              <ToggleRight size={18} className="text-[#003f87]" />
                            ) : (
                              <ToggleLeft size={18} />
                            )}
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Chắc chắn muốn xóa gói ${pkg.name}?`)) {
                                onDeletePackage(pkg.id);
                              }
                            }}
                            className="p-1.5 text-slate-350 hover:text-red-500 hover:bg-slate-50 rounded-full transition-all"
                            title="Xóa vĩnh viễn"
                          >
                            <Trash size={13} />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2 mt-4 pt-3 border-t border-slate-100/80">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-400 font-light flex items-center gap-1">
                            <Compass size={13} /> Thời lượng mặc định
                          </span>
                          <span className="font-extrabold text-slate-700">{pkg.duration} Giờ</span>
                        </div>
                        <div className="flex justify-between items-end text-xs">
                          <span className="text-slate-400 font-light flex items-center gap-1 pb-1">
                            <DollarSign size={13} /> Giá niêm yết
                          </span>
                          <span className="font-black text-[#003f87] text-xl tracking-tight">
                            {formatPrice(pkg.price)}
                          </span>
                        </div>
                      </div>

                      {pkg.description && (
                        <div className="mt-3 text-[10px] text-slate-400 font-light p-2 bg-slate-50 border border-slate-100/50 rounded-lg flex items-start gap-1">
                          <Info size={11} className="shrink-0 mt-0.5 text-slate-400" />
                          <p>{pkg.description}</p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })
          ) : (
            <p className="col-span-2 text-center text-slate-400 text-xs py-10 italic">
              Không có gói câu cước nào trong danh mục này.
            </p>
          )}
        </div>
      )}

      {/* GRID DISPLAY FOR ADDON SALES SERVICES */}
      {managementSegment === 'addons' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredAddons.length > 0 ? (
            filteredAddons.map(addon => {
              const isEditing = editingItemId === addon.id;
              return (
                <div 
                  key={addon.id}
                  className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:border-slate-300 transition-all relative overflow-hidden"
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div>
                        <label className="text-[9px] text-slate-400 block font-bold mb-0.5">TÊN DỊCH VỤ / MỒI UỐNG</label>
                        <input
                          title="Sửa tên sản phẩm"
                          type="text"
                          value={editAddonName}
                          onChange={e => setEditAddonName(e.target.value)}
                          className="w-full text-xs p-2.5 border border-slate-200 rounded-lg font-semibold"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[9px] text-slate-400 block font-bold mb-0.5">PHÂN LOẠI</label>
                          <div className="flex rounded-lg border border-slate-200 overflow-hidden text-[10px] font-bold">
                            {(['bait', 'drink', 'other'] as const).map((cat) => (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setEditAddonCategory(cat)}
                                className={`flex-1 py-1.5 transition-colors ${
                                  editAddonCategory === cat
                                    ? 'bg-[#003f87] text-white'
                                    : 'text-slate-500 hover:bg-slate-100'
                                }`}
                              >
                                {cat === 'bait' ? 'Mồi' : cat === 'drink' ? 'Nước' : 'Khác'}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="text-[9px] text-slate-400 block font-bold mb-0.5">ĐƠN GIÁ VNĐ</label>
                          <input
                            title="Sửa đơn giá bán thêm"
                            type="number"
                            min="0"
                            step="1000"
                            value={editAddonPrice}
                            onChange={e => setEditAddonPrice(parseInt(e.target.value) || 0)}
                            className="w-full text-xs p-2 border border-slate-200 rounded-lg font-bold text-[#003f87]"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                        <button
                          onClick={() => setEditingItemId(null)}
                          className="p-1 px-3 text-[10px] font-bold text-slate-400 hover:bg-slate-50 rounded"
                        >
                          Hủy
                        </button>
                        <button
                          onClick={() => handleSaveAddonEdit(addon.id)}
                          className="p-1.5 px-3 bg-[#003f87] text-white text-[10px] font-bold rounded flex items-center gap-1"
                        >
                          Lưu lại
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between items-start">
                        <div className="flex items-start gap-2.5">
                          {/* Categorized icon visualization representing bait/drink */}
                          <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 border shadow-inner ${
                            addon.category === 'bait' ? 'bg-amber-50 border-amber-100 text-amber-600' :
                            addon.category === 'drink' ? 'bg-sky-50 border-sky-100 text-[#003f87]' :
                            'bg-slate-50 border-slate-150 text-slate-500'
                          }`}>
                            {addon.category === 'bait' ? <Tag size={15} /> :
                             addon.category === 'drink' ? <Coffee size={15} /> :
                             <ShoppingBag size={15} />}
                          </div>
                          
                          <div>
                            <h3 className="font-extrabold text-slate-805 text-sm">{addon.name}</h3>
                            <div className="flex gap-1.5 items-center mt-1.5 flex-wrap">
                              {getCategoryBadge(addon.category)}
                              <span className="text-[8px] bg-slate-100 text-slate-500 px-1.5 rounded tracking-wider uppercase font-bold">POS</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-1">
                          <button
                            onClick={() => handleEditAddonClick(addon)}
                            className="p-1.5 text-slate-400 hover:text-[#003f87] hover:bg-slate-50 rounded-full transition-all"
                            title="Điều chỉnh"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => handleToggleAddonStatus(addon)}
                            className="p-1.5 text-slate-400 hover:text-indigo-605 hover:bg-slate-50 rounded-full transition-all"
                            title="Tạm ngưng"
                          >
                            {addon.status === 'active' ? (
                              <ToggleRight size={18} className="text-[#003f87]" />
                            ) : (
                              <ToggleLeft size={18} />
                            )}
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Chắc chắn muốn xóa dịch vụ ${addon.name} khỏi quầy?`)) {
                                onDeleteAddon(addon.id);
                              }
                            }}
                            className="p-1.5 text-slate-350 hover:text-red-500 hover:bg-slate-50 rounded-full transition-all"
                            title="Xóa vĩnh viễn"
                          >
                            <Trash size={13} />
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100/80 flex justify-between items-center text-xs">
                        <span className="text-slate-400 font-light">Thực đơn đơn giá:</span>
                        <span className="font-black text-[#003f87] text-lg tracking-tight">
                          {formatPrice(addon.price)}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          ) : (
            <p className="col-span-2 text-center text-slate-400 text-xs py-10 italic">
              Không tìm thấy dịch vụ bán thêm nào trong danh mục này.
            </p>
          )}
        </div>
      )}

    </div>
  );
}
