import React, { useState, useEffect } from 'react';
import { AddonProduct, AdditionalItem, Invoice } from '../types';
import { 
  Plus, 
  Minus, 
  Search, 
  ShoppingCart, 
  CheckCircle2, 
  User, 
  Phone, 
  Tag, 
  Coffee, 
  ShoppingBag,
  Clock,
  ArrowRight
} from 'lucide-react';

interface RetailCounterProps {
  addons: AddonProduct[];
  invoices: Invoice[];
  onStartSession: (newInvoice: Invoice) => void;
  onUpdateSessionAddons: (invoiceId: string, items: AdditionalItem[]) => void;
  currency: 'VND' | 'USD';
}

export default function RetailCounter({
  addons,
  invoices,
  onStartSession,
  onUpdateSessionAddons,
  currency
}: RetailCounterProps) {

  // Catalog States
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'bait' | 'drink' | 'other'>('all');
  
  // Cart: item ID -> quantity map
  const [cartItems, setCartItems] = useState<{ [id: string]: number }>({});
  
  // Checkout States:
  // customerType: 'retail' (Khách vãng lai) | 'active_angler' (Táp vào cần thủ hồ)
  const [customerType, setCustomerType] = useState<'retail' | 'active_angler'>('retail');
  const [retailCustomerName, setRetailCustomerName] = useState<string>('Khách vãng lai');
  const [selectedActiveAnglerId, setSelectedActiveAnglerId] = useState<string>('');

  // Format Helper
  const formatMoney = (amount: number) => {
    if (currency === 'USD') {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount / 25000);
    }
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  // Filter Catalog
  const activeProducts = addons.filter(item => item.status === 'active' && item.category !== 'rental' as any);
  const filteredProducts = activeProducts.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Calculate Cart Cost
  const cartEntries = Object.entries(cartItems) as [string, number][];
  const cartValues = Object.values(cartItems) as number[];

  const totalAmount = cartEntries.reduce((sum, [addonId, qty]) => {
    const addon = addons.find(a => a.id === addonId);
    return sum + (addon ? addon.price * qty : 0);
  }, 0);

  const cartCount = cartValues.reduce((sum, q) => sum + q, 0);

  // Cart Qty Operations
  const handleQtyChange = (addonId: string, delta: number) => {
    setCartItems(prev => {
      const current = prev[addonId] || 0;
      const next = Math.max(0, current + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[addonId];
        return copy;
      }
      return { ...prev, [addonId]: next };
    });
  };

  // Filter active fishing sessions
  const activeFishingSessions = invoices.filter(inv => 
    inv.packageCode && (inv.isFishingActive ?? (inv.status === 'unpaid'))
  );

  // Default select first angler if available and type changes
  useEffect(() => {
    if (customerType === 'active_angler' && activeFishingSessions.length > 0 && !selectedActiveAnglerId) {
      setSelectedActiveAnglerId(activeFishingSessions[0].id);
    }
  }, [customerType, activeFishingSessions, selectedActiveAnglerId]);

  // Handle Checkout
  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();

    if (cartCount === 0) {
      alert('Vui lòng chọn ít nhất một mặt hàng để thanh toán!');
      return;
    }

    // Convert cartItems to list of AdditionalItem
    const selectedList: AdditionalItem[] = (Object.entries(cartItems) as [string, number][]).map(([addonId, qty]) => {
      const originalAddon = addons.find(a => a.id === addonId)!;
      return {
        id: addonId,
        name: originalAddon.name,
        price: originalAddon.price,
        quantity: qty
      };
    });

    if (customerType === 'retail') {
      // 1. Walk-in customer -> direct instant invoice
      const directInvoiceId = `R-${Math.floor(5000 + Math.random() * 4999)}`;
      const timeStr = `${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false })} - ${new Date().getDate().toString().padStart(2, '0')}/${(new Date().getMonth() + 1).toString().padStart(2, '0')}/${new Date().getFullYear()}`;

      const newInvoice: Invoice = {
        id: directInvoiceId,
        customerName: retailCustomerName.trim() || 'Khách vãng lai',
        customerPhone: 'Khách lẻ mua tại quầy',
        additionalItems: selectedList,
        totalAmount: totalAmount,
        status: 'paid', // Retail sales are paid immediately
        createdAt: new Date().toISOString(),
        startsAt: timeStr,
        endsAt: timeStr,
        isFishingActive: false
      };

      onStartSession(newInvoice);
      alert(`Đã hoàn tất thanh toán trực tiếp cho khách lẻ!\nSố tiền đã thu: ${formatMoney(totalAmount)} đ.\nHóa đơn #${directInvoiceId} xuất hoàn thành.`);

      // Reset
      setCartItems({});
      setRetailCustomerName('Khách vãng lai');

    } else {
      // 2. Attach and append to currently fishing session
      const targetSession = invoices.find(inv => inv.id === selectedActiveAnglerId);
      if (!targetSession) {
        alert('Không tìm thấy cần thủ đã chọn. Hãy kiểm tra lại!');
        return;
      }

      // Merge current list into existing list of the angler session
      const existingItems = [...targetSession.additionalItems];
      selectedList.forEach(newItem => {
        const existingIdx = existingItems.findIndex(e => e.id === newItem.id);
        if (existingIdx > -1) {
          existingItems[existingIdx].quantity += newItem.quantity;
        } else {
          existingItems.push(newItem);
        }
      });

      onUpdateSessionAddons(targetSession.id, existingItems);
      alert(`Đã bán và tính thành công thêm đồ ăn/nước uống cho cần thủ ${targetSession.customerName}!\nHóa đơn câu cá của họ đã được cập nhật thêm ${formatMoney(totalAmount)} đ.`);

      // Reset
      setCartItems({});
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6" id="retail-counter-flow">
      
      {/* LEFT: Product Catalog Grid (7 columns) */}
      <div className="xl:col-span-7 bg-white p-5 rounded-2xl border border-slate-105 shadow-sm space-y-4">
        
        {/* Title */}
        <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
              <ShoppingCart size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">Quầy Bán Nước, Đồ Ăn & Mồi Câu</h2>
              <p className="text-[11px] text-slate-400 font-light">Bán trực tiếp cho khách mua vãng lai hoặc cộng thêm vào cần thủ đang câu.</p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm nhanh mồi cá, nước tăng lực, đồ ăn..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full text-xs py-2 pl-9 pr-4 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start text-[10px] font-bold text-slate-500 overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                selectedCategory === 'all' ? 'bg-white text-emerald-600 shadow-sm' : 'hover:text-slate-800'
              }`}
            >
              Mọi thứ
            </button>
            <button
              type="button"
              onClick={() => setSelectedCategory('bait')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                selectedCategory === 'bait' ? 'bg-white text-emerald-600 shadow-sm' : 'hover:text-slate-805'
              }`}
            >
              Mồi Câu
            </button>
            <button
              type="button"
              onClick={() => setSelectedCategory('drink')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                selectedCategory === 'drink' ? 'bg-white text-emerald-600 shadow-sm' : 'hover:text-slate-805'
              }`}
            >
              Nước Uống
            </button>
            <button
              type="button"
              onClick={() => setSelectedCategory('other')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                selectedCategory === 'other' ? 'bg-white text-emerald-600 shadow-sm' : 'hover:text-slate-805'
              }`}
            >
              Đồ Ăn/Khác
            </button>
          </div>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[500px] overflow-y-auto pr-1">
          {filteredProducts.length > 0 ? (
            filteredProducts.map(item => {
              const qty = cartItems[item.id] || 0;
              return (
                <div 
                  key={item.id}
                  className={`p-3.5 bg-white border rounded-xl flex items-center justify-between transition-all ${
                    qty > 0 ? 'border-emerald-300 bg-emerald-50/10' : 'border-slate-100 hover:border-slate-200'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`h-1.5 w-1.5 rounded-full ${
                        item.category === 'bait' ? 'bg-amber-400' :
                        item.category === 'drink' ? 'bg-sky-400' : 'bg-slate-400'
                      }`}></span>
                      <h4 className="text-xs font-bold text-slate-805">{item.name}</h4>
                    </div>
                    <p className="text-[10px] text-emerald-600 font-bold font-mono">
                      {formatMoney(item.price)} đ
                    </p>
                    {item.description && (
                      <p className="text-[10px] text-slate-400 font-light truncate max-w-[170px]">{item.description}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {qty > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleQtyChange(item.id, -1)}
                          className="h-6 w-6 rounded bg-slate-100 flex items-center justify-center hover:bg-slate-200 text-slate-650 font-bold text-xs"
                        >
                          -
                        </button>
                        <span className="text-xs font-mono font-black w-4 text-center">{qty}</span>
                      </>
                    )}
                    
                    <button
                      type="button"
                      onClick={() => handleQtyChange(item.id, 1)}
                      className="h-6 w-6 rounded bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center font-bold text-xs"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="col-span-2 text-center text-slate-400 text-xs italic py-8">
              Không tìm thấy sản phẩm nước hoặc mồi câu phù hợp.
            </p>
          )}
        </div>

      </div>

      {/* RIGHT: Cart and Checkout (5 columns) */}
      <div className="xl:col-span-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-5 flex flex-col justify-between">
        
        <div className="space-y-4">
          <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
            <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
              🎨 Giỏ hàng hóa ({cartCount})
            </h3>
            {cartCount > 0 && (
              <button 
                onClick={() => setCartItems({})}
                className="text-[10px] font-bold text-red-500 hover:underline"
              >
                Xóa tất cả
              </button>
            )}
          </div>

          {/* Cart Stream */}
          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {Object.keys(cartItems).length > 0 ? (
              Object.entries(cartItems).map(([addonId, qty]) => {
                const product = addons.find(a => a.id === addonId)!;
                if (!product) return null;
                return (
                  <div key={addonId} className="flex justify-between items-center text-xs p-2 bg-slate-50 rounded-lg">
                    <div className="font-semibold text-slate-800">
                      <p>{product.name}</p>
                      <span className="text-[10px] text-slate-450 font-mono font-normal">
                        {formatMoney(product.price)}đ × {qty}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleQtyChange(addonId, -1)}
                        className="h-5 w-5 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 flex items-center justify-center text-[10px] font-extrabold"
                      >
                        -
                      </button>
                      <span className="font-mono font-bold text-xs min-w-4 text-center">{qty}</span>
                      <button
                        onClick={() => handleQtyChange(addonId, 1)}
                        className="h-5 w-5 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 flex items-center justify-center text-[10px] font-extrabold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-center py-10 text-slate-400 text-xs italic font-light">
                Giỏ hàng trống. Nhấp dấu (+) bên sản phẩm để bán thêm.
              </p>
            )}
          </div>

          <div className="border-t border-slate-100 pt-3 space-y-4">
            
            {/* Customer Type Choice */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 block uppercase">Đối tượng người mua</label>
              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-1 rounded-xl border border-slate-150">
                <button
                  type="button"
                  onClick={() => setCustomerType('retail')}
                  className={`py-1.5 px-2 text-center rounded-lg text-[11px] font-bold transition-all ${
                    customerType === 'retail' 
                      ? 'bg-emerald-600 text-white shadow-sm' 
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Khách vãng lai
                </button>
                <button
                  type="button"
                  disabled={activeFishingSessions.length === 0}
                  onClick={() => setCustomerType('active_angler')}
                  className={`py-1.5 px-2 text-center rounded-lg text-[11px] font-bold transition-all ${
                    activeFishingSessions.length === 0
                      ? 'opacity-40 cursor-not-allowed'
                      : customerType === 'active_angler'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title={activeFishingSessions.length === 0 ? 'Hiện tại không có cần thủ nào đang câu' : ''}
                >
                  Cần thủ tại hồ ({activeFishingSessions.length})
                </button>
              </div>
            </div>

            {/* Dynamic Inputs depending on type */}
            {customerType === 'retail' ? (
              <div className="space-y-1.5">
                <label htmlFor="retail-buyer" className="text-[10px] font-bold text-slate-400 block uppercase">Ghi chú tên khách (Tự chọn)</label>
                <div className="relative">
                  <User size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="retail-buyer"
                    type="text"
                    placeholder="Mặc định: Khách vãng lai"
                    value={retailCustomerName}
                    onChange={e => setRetailCustomerName(e.target.value)}
                    className="w-full text-xs py-2 pl-8 pr-4 bg-white border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 block uppercase">Chọn Cần Thủ Hiện Có Trong Hồ</label>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {activeFishingSessions.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-2 text-center">Chưa có cần thủ đang câu</p>
                  ) : activeFishingSessions.map(session => (
                    <button
                      key={session.id}
                      type="button"
                      onClick={() => setSelectedActiveAnglerId(session.id)}
                      className={`w-full text-left px-3 py-2 rounded-xl border text-xs transition-colors ${
                        selectedActiveAnglerId === session.id
                          ? 'border-[#003f87] bg-blue-50 text-[#003f87] font-bold'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="font-bold">{session.customerName}</span>
                      <span className="text-slate-400 font-normal"> · {session.packageName} · #{session.id}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Grand Total & Button Action */}
        <div className="space-y-3 pt-3 border-t border-slate-100">
          <div className="flex justify-between items-baseline">
            <span className="text-[11px] font-bold text-slate-500">TỔNG THU:</span>
            <span className="text-xl font-black text-emerald-700 tracking-tight">
              {formatMoney(totalAmount)} đ
            </span>
          </div>

          <button
            onClick={handleCheckout}
            disabled={cartCount === 0}
            className={`w-full py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm ${
              cartCount === 0 
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200' 
                : 'bg-emerald-600 hover:bg-emerald-700 text-white active:scale-98'
            }`}
          >
            <CheckCircle2 size={15} />
            <span>
              {customerType === 'retail' 
                ? 'Thanh Toán & In Luôn' 
                : 'Tính Cộng Thêm Vào Phiên Câu'}
            </span>
          </button>
        </div>

      </div>

    </div>
  );
}
