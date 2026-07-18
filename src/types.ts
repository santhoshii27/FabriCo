/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum GarmentTemplate {
  SHIRT = "shirt",
  PANT = "pant",
  SUIT = "suit",
  KURTA = "kurta",
  BLOUSE = "blouse",
  SHERWANI = "sherwani",
  KIDS_WEAR = "kids_wear",
  CUSTOM = "custom"
}

export enum ProductionStage {
  ORDER_CREATED = "Order Created",
  FABRIC_PENDING = "Fabric Pending",
  FABRIC_RECEIVED = "Fabric Received",
  MEASUREMENT_CONFIRMED = "Measurement Confirmed",
  PATTERN_MAKING = "Pattern Making",
  FABRIC_CUT = "Fabric Cut",
  EMBROIDERY = "Embroidery",
  STITCHING = "Stitching",
  TRIAL = "Trial",
  ALTERATION = "Alteration",
  IRONING = "Ironing",
  QUALITY_CHECK = "Quality Check",
  PACKED = "Packed",
  READY = "Ready",
  DELIVERED = "Delivered"
}

export const PRODUCTION_STAGES_ORDER: ProductionStage[] = [
  ProductionStage.ORDER_CREATED,
  ProductionStage.FABRIC_PENDING,
  ProductionStage.FABRIC_RECEIVED,
  ProductionStage.MEASUREMENT_CONFIRMED,
  ProductionStage.PATTERN_MAKING,
  ProductionStage.FABRIC_CUT,
  ProductionStage.EMBROIDERY,
  ProductionStage.STITCHING,
  ProductionStage.TRIAL,
  ProductionStage.ALTERATION,
  ProductionStage.IRONING,
  ProductionStage.QUALITY_CHECK,
  ProductionStage.PACKED,
  ProductionStage.READY,
  ProductionStage.DELIVERED
];

export enum PaymentStatus {
  UNPAID = "Unpaid",
  PARTIAL = "Partial",
  PAID = "Paid"
}

export enum OrderPriority {
  LOW = "Low",
  MEDIUM = "Medium",
  HIGH = "High"
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  birthday: string;
  customerSince: string;
  favoriteStyle: string;
  favoriteFabric: string;
  preferredFit: string;
  notes: string;
  tags: string[];
  photo?: string;
  lifetimeSpending: number;
  password?: string;
}

export interface MeasurementValue {
  label: string;
  value: string; // e.g., "38.5" or "15" (usually inches)
  unit: string;  // e.g., "inches"
}

export interface MeasurementVersion {
  timestamp: string;
  updatedBy: string;
  template: GarmentTemplate;
  values: Record<string, string>;
  notes?: string;
}

export interface Measurement {
  id: string;
  customerId: string;
  template: GarmentTemplate;
  values: Record<string, string>; // key -> value (e.g., chest -> "40")
  lastUpdated: string;
  updatedBy: string;
  history: MeasurementVersion[];
  notes?: string;
}

export interface OrderStatusLog {
  stage: ProductionStage;
  timestamp: string;
  updatedBy: string;
  note?: string;
}

export interface Order {
  id: string;
  customerId: string;
  orderNumber: string;
  priority: OrderPriority;
  status: ProductionStage;
  trialDate: string;
  deliveryDate: string;
  assignedTailorId: string;
  fabricPhoto?: string;
  referencePhoto?: string;
  notes: string;
  totalAmount: number;
  advancePaid: number;
  paymentStatus: PaymentStatus;
  qrCode: string; // Dynamic identifier for scanning
  timeline: OrderStatusLog[];
  undoStack: ProductionStage[]; // Tracks status transitions for Revert action
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  avatar: string;
  attendanceStatus: "Present" | "Absent" | "On Leave";
  currentWorkload: number;
  performanceScore: number; // 0 - 100
  todayTasks: string[];
  phone?: string;
  rating?: number;
  status?: string;
  activeOrders?: number;
  completedOrders?: number;
}

export interface Notification {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  orderId?: string;
  category: "status" | "payment" | "trial" | "system";
  emailTemplate?: {
    subject: string;
    body: string;
  };
  whatsappTemplate?: {
    body: string;
  };
}

export interface Payment {
  id: string;
  orderId: string;
  customerId: string;
  amount: number;
  type: "Advance" | "Pending" | "Refund" | "Full";
  method: "UPI" | "Cash" | "Card" | "QR";
  date: string;
  invoiceNumber: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  date: string;
  dueDate: string;
  orderId: string;
  customerId: string;
  subtotal: number;
  tax: number;
  total: number;
  paid: number;
  balance: number;
  status: "Paid" | "Unpaid" | "Partial" | "Overdue";
}

export interface UserSession {
  isAuthenticated: boolean;
  user: {
    name: string;
    email: string;
    businessName: string;
    ownerName?: string;
    logoUrl?: string;
    phone?: string;
    address?: string;
    workingHours?: string;
    role?: string;
    customerId?: string;
  } | null;
}
