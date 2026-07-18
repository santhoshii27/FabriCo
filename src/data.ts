/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Customer,
  Measurement,
  Order,
  Employee,
  Notification,
  Payment,
  Invoice,
  UserSession,
  GarmentTemplate,
  ProductionStage,
  OrderPriority,
  PaymentStatus,
  PRODUCTION_STAGES_ORDER,
  OrderStatusLog
} from "./types";

export interface AppDatabase {
  customers: Customer[];
  measurements: Measurement[];
  orders: Order[];
  employees: Employee[];
  notifications: Notification[];
  payments: Payment[];
  invoices: Invoice[];
  session: UserSession;
}

// Lists for realistic Indian context data generation
const FIRST_NAMES = [
  "Rahul", "Priya", "Amit", "Ananya", "Rajesh", "Kavita", "Sanjay", "Deepika", "Vikram", "Sneha",
  "Alok", "Pooja", "Arun", "Meera", "Vijay", "Neha", "Rohan", "Shalini", "Sunil", "Aishwarya",
  "Karan", "Tanvi", "Abhishek", "Jyoti", "Aditya", "Ritu", "Manoj", "Divya", "Harish", "Preeti",
  "Nikhil", "Shweta", "Pranav", "Kiran", "Varun", "Rashi", "Gaurav", "Nisha", "Sandeep", "Kriti",
  "Vivek", "Payal", "Ashish", "Anjali", "Sameer", "Aditi", "Tarun", "Nidhi", "Yash", "Rhea"
];

const LAST_NAMES = [
  "Sharma", "Verma", "Gupta", "Patel", "Mehta", "Singh", "Joshi", "Iyer", "Nair", "Reddy",
  "Rao", "Choudhury", "Das", "Sen", "Chatterjee", "Banerjee", "Saxena", "Kapoor", "Malhotra", "Khanna",
  "Trivedi", "Mishra", "Pandey", "Dubey", "Dwivedi", "Yadav", "Prasad", "Grover", "Bhasin", "Sodhi"
];

const FABRICS = ["Linen", "Egyptian Cotton", "Italian Merino Wool", "Banarasi Silk", "Velvet", "Khadi", "Cashmere Blend", "Jacquard", "Chiffon", "Satin", "Georgette", "Brocade"];
const STYLES = ["Classic Fit Blazer", "Slim Fit Double-Breasted Suit", "Traditional Bandhgala", "Indo-Western Sherwani", "Royal Kurta Pyjama", "Casual Linen Shirt", "Designer Saree Blouse", "Chino Pant", "Tuxedo Jacket"];
const FITS = ["Slim Fit", "Regular Fit", "Relaxed Fit", "Tailored Fit", "Skinny Fit", "Comfort Fit"];
const DESIGN_REFS = [
  "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=300", // Suit
  "https://images.unsplash.com/photo-1598033129183-c4d50c736f10?auto=format&fit=crop&q=80&w=300", // Shirt
  "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&q=80&w=300", // Kurta
  "https://images.unsplash.com/photo-1593030103066-0093718efeb9?auto=format&fit=crop&q=80&w=300"  // Pattern
];

const MEASUREMENT_KEYS: Record<GarmentTemplate, string[]> = {
  [GarmentTemplate.SHIRT]: ["Collar", "Chest", "Waist", "Hip", "Sleeve Length", "Cuff", "Shirt Length", "Shoulder Width"],
  [GarmentTemplate.PANT]: ["Waist", "Hip", "Thigh", "Knee", "Bottom opening", "Inseam", "Outseam", "Rise"],
  [GarmentTemplate.SUIT]: ["Chest", "Waist", "Hip", "Shoulder", "Sleeve Length", "Jacket Length", "Collar", "Back Width"],
  [GarmentTemplate.KURTA]: ["Chest", "Waist", "Hip", "Shoulder", "Sleeve Length", "Kurta Length", "Collar", "Arm Hole"],
  [GarmentTemplate.BLOUSE]: ["Bust", "Underbust", "Shoulder", "Arm Hole", "Sleeve Length", "Blouse Length", "Front Neck Depth", "Back Neck Depth"],
  [GarmentTemplate.SHERWANI]: ["Chest", "Waist", "Hip", "Shoulder", "Sleeve Length", "Sherwani Length", "Collar", "Chest Height"],
  [GarmentTemplate.KIDS_WEAR]: ["Chest", "Waist", "Length", "Sleeve Length", "Shoulder"],
  [GarmentTemplate.CUSTOM]: ["Chest", "Waist", "Hip", "Length", "Shoulder", "Arm Hole", "Sleeve", "Neck"]
};

// Initial static employees
const EMPLOYEES: Employee[] = [
  { id: "e1", name: "Master Ram Singh", role: "Master Cutter & Tailor", avatar: "👨🏽‍🦳", attendanceStatus: "Present", currentWorkload: 0, performanceScore: 98, todayTasks: ["Cut pattern for Sharma Suit", "Inspect Banarasi Sherwani"] },
  { id: "e2", name: "Sham Lal", role: "Stitching Expert", avatar: "👨🏽‍💼", attendanceStatus: "Present", currentWorkload: 0, performanceScore: 94, todayTasks: ["Stitch 3 Linen Shirts", "Alter Pant #2301"] },
  { id: "e3", name: "Ramesh Ji", role: "Embroidery Artist", avatar: "👨🏼‍🎨", attendanceStatus: "Present", currentWorkload: 0, performanceScore: 96, todayTasks: ["Zardozi embroidery on Blouse #2312"] },
  { id: "e4", name: "Suresh Kumar", role: "Junior Tailor & Ironing", avatar: "👦🏽", attendanceStatus: "Present", currentWorkload: 0, performanceScore: 91, todayTasks: ["Steam iron 10 completed suits", "Pack order #2299"] },
  { id: "e5", name: "Kiran Patil", role: "Quality Inspector", avatar: "👩🏽‍💼", attendanceStatus: "Present", currentWorkload: 0, performanceScore: 99, todayTasks: ["QC check of Sharma Suit", "Double check measurements for #2311"] }
];

// Helper to get random item
const randomItem = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
// Helper for random number in range
const randomRange = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
// Helper for formatted dates
const formatDate = (date: Date): string => date.toISOString().split("T")[0];

export function generateInitialDatabase(): AppDatabase {
  const customers: Customer[] = [];
  const measurements: Measurement[] = [];
  const orders: Order[] = [];
  const payments: Payment[] = [];
  const invoices: Invoice[] = [];
  const notifications: Notification[] = [];

  // 1. Generate 105 Customers
  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - 12);

  for (let i = 1; i <= 105; i++) {
    const fName = randomItem(FIRST_NAMES);
    const lName = randomItem(LAST_NAMES);
    const name = `${fName} ${lName}`;
    const email = `${fName.toLowerCase()}.${lName.toLowerCase()}@gmail.com`;
    const phone = `+91 ${randomRange(70000, 99999)} ${randomRange(10000, 99999)}`;
    const address = `${randomRange(10, 500)}, High Street Market, Sector ${randomRange(1, 40)}, New Delhi, India`;
    
    const birthdayDate = new Date();
    birthdayDate.setFullYear(birthdayDate.getFullYear() - randomRange(18, 65));
    birthdayDate.setMonth(randomRange(0, 11));
    birthdayDate.setDate(randomRange(1, 28));
    const birthday = formatDate(birthdayDate);

    const sinceDate = new Date(startDate.getTime() + Math.random() * (new Date().getTime() - startDate.getTime()));
    const customerSince = formatDate(sinceDate);

    const customerTags = ["VIP", "Regular", "New", "Wedding", "Festival", "Corporate", "Alteration Only", "Kids"];
    const tags = i % 5 === 0 ? ["VIP"] : i % 8 === 0 ? ["Wedding"] : [randomItem(customerTags)];
    
    const notes = `Prefers traditional styles and soft premium linings. Has skin sensitivity to raw wool, always use silk lining under collars.`;

    const c: Customer = {
      id: `c_${i}`,
      name,
      phone,
      email,
      address,
      birthday,
      customerSince,
      favoriteStyle: randomItem(STYLES),
      favoriteFabric: randomItem(FABRICS),
      preferredFit: randomItem(FITS),
      notes,
      tags,
      lifetimeSpending: 0 // Will accumulate later
    };

    customers.push(c);

    // 2. Generate 1-2 Measurement Templates for each customer
    const templates = [GarmentTemplate.SHIRT, GarmentTemplate.PANT, GarmentTemplate.SUIT, GarmentTemplate.KURTA];
    const preferredTemplates = [randomItem(templates)];
    if (Math.random() > 0.5) {
      preferredTemplates.push(randomItem(templates.filter(t => t !== preferredTemplates[0])));
    }

    preferredTemplates.forEach((tpl, idx) => {
      const keys = MEASUREMENT_KEYS[tpl];
      const values: Record<string, string> = {};
      
      keys.forEach(k => {
        // Normal Indian sizing is around 14 to 48 inches
        values[k] = (randomRange(28, 46) + (Math.random() > 0.5 ? 0.5 : 0)).toString();
      });

      const mId = `m_${i}_${idx}`;
      const lastUpdatedDate = new Date(sinceDate.getTime() + Math.random() * (new Date().getTime() - sinceDate.getTime()));
      
      const m: Measurement = {
        id: mId,
        customerId: c.id,
        template: tpl,
        values,
        lastUpdated: formatDate(lastUpdatedDate),
        updatedBy: "Master Ram Singh",
        notes: `Checked during Trial Session on ${formatDate(lastUpdatedDate)}. Good draping.`,
        history: [
          {
            timestamp: formatDate(sinceDate),
            updatedBy: "System Setup",
            template: tpl,
            values: { ...values, [keys[0]]: (parseFloat(values[keys[0]]) - 1).toString() },
            notes: "Initial scanning from physical register"
          }
        ]
      };
      measurements.push(m);
    });
  }

  // 3. Generate 210 Orders spread over the last 6 months
  const orderStartDate = new Date();
  orderStartDate.setMonth(orderStartDate.getMonth() - 6);

  let employeeWorkloads: Record<string, number> = { e1: 0, e2: 0, e3: 0, e4: 0, e5: 0 };

  for (let j = 1; j <= 210; j++) {
    const orderNum = `TOS-${2300 - j}`;
    const customer = randomItem(customers);
    
    // Distribute stages reasonably
    let status = ProductionStage.DELIVERED;
    if (j <= 15) {
      status = randomItem([ProductionStage.ORDER_CREATED, ProductionStage.FABRIC_PENDING, ProductionStage.FABRIC_RECEIVED]);
    } else if (j <= 40) {
      status = randomItem([ProductionStage.MEASUREMENT_CONFIRMED, ProductionStage.PATTERN_MAKING, ProductionStage.FABRIC_CUT]);
    } else if (j <= 70) {
      status = randomItem([ProductionStage.EMBROIDERY, ProductionStage.STITCHING, ProductionStage.TRIAL]);
    } else if (j <= 95) {
      status = randomItem([ProductionStage.ALTERATION, ProductionStage.IRONING, ProductionStage.QUALITY_CHECK, ProductionStage.PACKED, ProductionStage.READY]);
    }

    const priority = randomItem([OrderPriority.LOW, OrderPriority.MEDIUM, OrderPriority.HIGH]);
    const emp = randomItem(EMPLOYEES);

    if (status !== ProductionStage.DELIVERED) {
      employeeWorkloads[emp.id] = (employeeWorkloads[emp.id] || 0) + 1;
    }

    // Amount: Suit is 12,000 to 45,000, Shirt is 1,800 to 5,000, Pant is 2,000 to 6,000
    let totalAmount = randomRange(1800, 4800);
    if (j % 3 === 0) totalAmount = randomRange(12000, 38000); // Suit / Sherwani
    else if (j % 5 === 0) totalAmount = randomRange(5000, 15000); // Kurta Pyjama Set

    let advancePaid = totalAmount;
    let paymentStatus = PaymentStatus.PAID;
    
    if (status !== ProductionStage.DELIVERED) {
      const pMode = randomRange(1, 3);
      if (pMode === 1) {
        advancePaid = 0;
        paymentStatus = PaymentStatus.UNPAID;
      } else if (pMode === 2) {
        advancePaid = Math.floor(totalAmount * 0.5);
        paymentStatus = PaymentStatus.PARTIAL;
      } else {
        advancePaid = totalAmount;
        paymentStatus = PaymentStatus.PAID;
      }
    }

    // Dates
    const orderDate = new Date(orderStartDate.getTime() + Math.random() * (new Date().getTime() - orderStartDate.getTime()));
    const trialDate = new Date(orderDate.getTime());
    trialDate.setDate(trialDate.getDate() + randomRange(7, 12));
    
    const deliveryDate = new Date(orderDate.getTime());
    deliveryDate.setDate(deliveryDate.getDate() + randomRange(12, 20));

    // Compile timeline logs
    const timelineLogs: OrderStatusLog[] = [
      { stage: ProductionStage.ORDER_CREATED, timestamp: formatDate(orderDate), updatedBy: "Front Desk Admin" }
    ];

    const targetStageIndex = PRODUCTION_STAGES_ORDER.indexOf(status);
    for (let k = 1; k <= targetStageIndex; k++) {
      const stepDate = new Date(orderDate.getTime());
      stepDate.setDate(stepDate.getDate() + randomRange(1, k + 1));
      if (stepDate < new Date()) {
        timelineLogs.push({
          stage: PRODUCTION_STAGES_ORDER[k],
          timestamp: formatDate(stepDate),
          updatedBy: k <= 5 ? "Master Ram Singh" : "Sham Lal"
        });
      }
    }

    const orderId = `o_${j}`;
    const o: Order = {
      id: orderId,
      customerId: customer.id,
      orderNumber: orderNum,
      priority,
      status,
      trialDate: formatDate(trialDate),
      deliveryDate: formatDate(deliveryDate),
      assignedTailorId: emp.id,
      notes: `Using premium lining. Extra margins inside seams for future alterations. Thread color code: 310B.`,
      totalAmount,
      advancePaid,
      paymentStatus,
      qrCode: `QR-ORD-${orderId}-${orderNum}`,
      timeline: timelineLogs,
      undoStack: []
    };

    if (Math.random() > 0.4) {
      o.referencePhoto = randomItem(DESIGN_REFS);
    }

    orders.push(o);

    // Update customer lifetime spending
    customer.lifetimeSpending += totalAmount;

    // 4. Payments Logging
    if (advancePaid > 0) {
      payments.push({
        id: `p_adv_${j}`,
        orderId: o.id,
        customerId: customer.id,
        amount: advancePaid,
        type: "Advance",
        method: randomItem(["UPI", "Cash", "Card", "QR"]),
        date: formatDate(orderDate),
        invoiceNumber: `INV-${3000 + j}`
      });
    }

    if (paymentStatus === PaymentStatus.PAID && status === ProductionStage.DELIVERED) {
      const remaining = totalAmount - advancePaid;
      if (remaining > 0) {
        payments.push({
          id: `p_final_${j}`,
          orderId: o.id,
          customerId: customer.id,
          amount: remaining,
          type: "Pending",
          method: randomItem(["UPI", "Cash", "Card", "QR"]),
          date: formatDate(deliveryDate),
          invoiceNumber: `INV-${3000 + j}`
        });
      }
    }

    // 5. Invoices Logging
    const subtotal = Math.floor(totalAmount / 1.18);
    const tax = totalAmount - subtotal;
    const inv: Invoice = {
      id: `inv_${j}`,
      invoiceNumber: `INV-${3000 + j}`,
      date: formatDate(orderDate),
      dueDate: o.deliveryDate,
      orderId: o.id,
      customerId: customer.id,
      subtotal,
      tax,
      total: totalAmount,
      paid: paymentStatus === PaymentStatus.PAID ? totalAmount : advancePaid,
      balance: paymentStatus === PaymentStatus.PAID ? 0 : totalAmount - advancePaid,
      status: paymentStatus === PaymentStatus.PAID ? "Paid" : paymentStatus === PaymentStatus.PARTIAL ? "Partial" : "Unpaid"
    };
    invoices.push(inv);

    // 6. Push some Status change Notifications for active orders
    if (status !== ProductionStage.DELIVERED && j <= 12) {
      const n: Notification = {
        id: `n_${j}`,
        title: `Stage Update: Order ${orderNum}`,
        description: `Order ${orderNum} for ${customer.name} is now in "${status}" stage.`,
        timestamp: formatDate(new Date()),
        read: false,
        category: "status",
        orderId: o.id,
        emailTemplate: {
          subject: `Your Custom Garment Update: ${status}`,
          body: `Dear ${customer.name},\n\nWe are delighted to share that your custom garment under order ${orderNum} has advanced to the status: "${status}".\nOur master tailor is working to ensure the finest craftsmanship for you.\n\nThank you for choosing FabriCo.\nWarm regards,\nFabriCo Boutique Team`
        },
        whatsappTemplate: {
          body: `Hi ${customer.name}! 👋 Your order *${orderNum}* has successfully advanced to the *${status}* stage. We are working to ensure the finest premium craftsmanship. Standard trial policies apply.`
        }
      };
      notifications.push(n);
    }
  }

  // Link Workloads back to Employees
  const hydratedEmployees = EMPLOYEES.map(emp => ({
    ...emp,
    currentWorkload: employeeWorkloads[emp.id] || 0
  }));

  // Initial demo user session
  const session: UserSession = {
    isAuthenticated: false,
    user: null
  };

  return {
    customers,
    measurements,
    orders,
    employees: hydratedEmployees,
    notifications,
    payments,
    invoices,
    session
  };
}

export function getDatabase(): AppDatabase {
  const data = localStorage.getItem("tailoros_database");
  if (!data) {
    const freshDb = generateInitialDatabase();
    saveDatabase(freshDb);
    return freshDb;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    const freshDb = generateInitialDatabase();
    saveDatabase(freshDb);
    return freshDb;
  }
}

export function saveDatabase(db: AppDatabase): void {
  localStorage.setItem("tailoros_database", JSON.stringify(db));
}

export function resetDatabase(): AppDatabase {
  localStorage.removeItem("tailoros_database");
  const freshDb = generateInitialDatabase();
  saveDatabase(freshDb);
  return freshDb;
}
