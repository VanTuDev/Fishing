export interface Package {
  id: string;
  name: string;
  duration: number; // in hours
  price: number; // in VND
  status: 'active' | 'inactive'; // 'active' for HOẠT ĐỘNG, 'inactive' for NGỪNG
  description?: string;
  code: string; // e.g., "K1", "K3", "K5", "VIP"
}

export interface AddonProduct {
  id: string;
  name: string;
  price: number;
  status: 'active' | 'inactive';
  category: 'bait' | 'drink' | 'other'; // mồi câu, nước uống, khác (ko có thuê cần)
  description?: string;
}

export interface AdditionalItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Invoice {
  id: string; // e.g. #BL-2039 or #B-4092
  customerName: string;
  customerPhone: string;
  packageName?: string;
  packageCode?: string;
  duration?: number; // hours
  quantity?: number;
  additionalItems: AdditionalItem[];
  totalAmount: number;
  status: 'paid' | 'unpaid'; // Đã thanh toán (Hoàn thành) | Chưa thanh toán (Đang chạy)
  createdAt: string; // ISO string
  startsAt: string; // "14:00 - 24/10/2023"
  endsAt: string; // "18:00 - 24/10/2023" or "Đang chạy"
  isFishingActive?: boolean; // true nếu cần thủ đang câu tại hồ (đối với thanh toán trước)
}
