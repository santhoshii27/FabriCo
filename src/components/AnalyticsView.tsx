/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  LineChart,
  Line
} from "recharts";
import { AppDatabase } from "../data";
import { 
  TrendingUp, 
  IndianRupee, 
  Sparkles, 
  Users, 
  Scissors, 
  Activity, 
  Calendar,
  Layers,
  Percent,
  Sliders,
  DollarSign,
  ChevronRight,
  TrendingDown,
  Info
} from "lucide-react";
import { formatCurrency } from "./DashboardView";

interface AnalyticsViewProps {
  db: AppDatabase;
  onSetToast: (toast: { message: string; type: "success" | "error" }) => void;
}

export default function AnalyticsView({ db, onSetToast }: AnalyticsViewProps) {
  // Simulator State
  const [volumeMultiplier, setVolumeMultiplier] = useState(35); // +35% order volume
  const [pricePremium, setPricePremium] = useState(15); // +15% pricing increase
  const [materialCostInflation, setMaterialCostInflation] = useState(10); // +10% fabric cost rise

  // Margin Calculator State
  const [selectedTemplate, setSelectedTemplate] = useState("Sherwani");
  const [fabricCost, setFabricCost] = useState(3500);
  const [stitchingLabor, setStitchingLabor] = useState(2200);
  const [embroideryLabor, setEmbroideryLabor] = useState(1500);
  const [retailPrice, setRetailPrice] = useState(12000);

  // AI Forecaster state
  const [forecastText, setForecastText] = useState("");
  const [forecasting, setForecasting] = useState(false);

  // Computations & Datasets
  // Average Lead Times for distinct garments
  const leadTimesData = [
    { name: "Sherwanis", "Avg Days": 14, "Min Days": 10, "Embroidery Hours": 18 },
    { name: "Bespoke Suits", "Avg Days": 10, "Min Days": 7, "Embroidery Hours": 4 },
    { name: "Kurtas", "Avg Days": 5, "Min Days": 3, "Embroidery Hours": 1 },
    { name: "Shirts", "Avg Days": 4, "Min Days": 2, "Embroidery Hours": 0 },
    { name: "Blouses", "Avg Days": 7, "Min Days": 4, "Embroidery Hours": 12 }
  ];

  // Revenue Streams Comparing Online vs Offline
  const monthlyStreams = [
    { name: "Jan", "Digital UPI": 95000, "Cash Register": 45000 },
    { name: "Feb", "Digital UPI": 110000, "Cash Register": 65000 },
    { name: "Mar", "Digital UPI": 135000, "Cash Register": 75000 },
    { name: "Apr", "Digital UPI": 155000, "Cash Register": 80000 },
    { name: "May", "Digital UPI": 185000, "Cash Register": 95000 },
    { name: "Jun", "Digital UPI": 195000, "Cash Register": 115000 },
    { name: "Jul", "Digital UPI": 220000, "Cash Register": 140000 }
  ];

  // Workload distributions
  const employeeCapacity = useMemo(() => {
    return db.employees.map((emp, idx) => {
      const activeJobs = db.orders.filter(o => o.assignedTailorId === emp.id).length;
      return {
        name: emp.name.split(" ")[0],
        "Active Jobs": activeJobs,
        "Capacity Limit": 6,
        "Efficiency %": 88 + idx * 2.5
      };
    });
  }, [db]);

  // Compute Real-Time Season Info based on actual calendar month
  const realSeasonInfo = useMemo(() => {
    const date = new Date();
    const months = [
      "January", "February", "March", "April", "May", "June", 
      "July", "August", "September", "October", "November", "December"
    ];
    const currentMonthName = months[date.getMonth()];
    const currentMonthNum = date.getMonth() + 1; // 1-indexed

    let seasonName = "";
    let seasonDescription = "";
    let baseMultiplier = 1.0;
    let basePremium = 1.0;
    let baseInflation = 1.0;

    if (currentMonthNum >= 6 && currentMonthNum <= 8) {
      seasonName = "Monsoon Off-Season";
      seasonDescription = "Monsoon period baseline activity; lower standard volumes and higher fabric transit times.";
      baseMultiplier = 0.85; 
      basePremium = 0.95;
      baseInflation = 1.0;
    } else if (currentMonthNum >= 9 && currentMonthNum <= 10) {
      seasonName = "Autumn Festive Season";
      seasonDescription = "Pre-diwali and festival rush, high volume of custom ethnic wear and kurtas.";
      baseMultiplier = 1.25;
      basePremium = 1.10;
      baseInflation = 1.08;
    } else if (currentMonthNum === 11 || currentMonthNum === 12 || currentMonthNum === 1) {
      seasonName = "Winter Wedding Season";
      seasonDescription = "Peak bespoke wedding suits and sherwani bookings; highest luxury pricing margins.";
      baseMultiplier = 1.50;
      basePremium = 1.25;
      baseInflation = 1.15;
    } else {
      seasonName = "Spring / Summer Festive Season";
      seasonDescription = "Light cottons, linens and pastel formalwear orders.";
      baseMultiplier = 1.10;
      basePremium = 1.05;
      baseInflation = 1.02;
    }

    return {
      month: currentMonthName,
      seasonName,
      seasonDescription,
      baseMultiplier,
      basePremium,
      baseInflation
    };
  }, []);

  // Compute live simulator results based on real season
  const simulatedResults = useMemo(() => {
    const baseRevenue = 450000 * realSeasonInfo.baseMultiplier;
    const baseMaterialExpenses = 150000 * realSeasonInfo.baseInflation;
    const baseLaborExpenses = 120000 * realSeasonInfo.baseMultiplier;

    // Simulation math
    const multiplier = 1 + (volumeMultiplier / 100);
    const premium = 1 + (pricePremium / 100);
    const inflation = 1 + (materialCostInflation / 100);

    const projectedRevenue = baseRevenue * multiplier * premium;
    const projectedMaterials = baseMaterialExpenses * multiplier * inflation;
    const projectedLabor = baseLaborExpenses * multiplier; // scales with volume

    const baseProfit = baseRevenue - baseMaterialExpenses - baseLaborExpenses;
    const projectedProfit = projectedRevenue - projectedMaterials - projectedLabor;
    const marginPercent = (projectedProfit / projectedRevenue) * 100;

    // Resource calculations
    const activeTailors = db.employees.length;
    const expectedOrders = Math.round(db.orders.length * multiplier * realSeasonInfo.baseMultiplier);
    const tailorDeficit = Math.max(0, Math.ceil(expectedOrders / 5) - activeTailors);

    return {
      projectedRevenue,
      projectedProfit,
      marginPercent,
      tailorDeficit,
      expectedOrders,
      profitGrowth: ((projectedProfit - baseProfit) / Math.max(1, baseProfit)) * 100
    };
  }, [volumeMultiplier, pricePremium, materialCostInflation, db.employees.length, db.orders.length, realSeasonInfo]);

  // Live ROI Calculation
  const marginCalculation = useMemo(() => {
    const totalCost = fabricCost + stitchingLabor + embroideryLabor;
    const rawProfit = retailPrice - totalCost;
    const profitMargin = (rawProfit / retailPrice) * 100;

    return {
      totalCost,
      rawProfit,
      profitMargin
    };
  }, [fabricCost, stitchingLabor, embroideryLabor, retailPrice]);

  // Handle AI Predictive Forecaster via Server
  const getAiForecaster = async () => {
    setForecasting(true);
    try {
      const res = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `Analyze bespoke garments and write a predictive business forecast for the current real season: ${realSeasonInfo.seasonName} (Current Month: ${realSeasonInfo.month}). Point out expected margins on relevant garments for this season, and specify 3 actionable tips.`,
          context: {
            currentMonth: realSeasonInfo.month,
            realSeason: realSeasonInfo.seasonName,
            totalTailors: db.employees.length,
            simulatedVolumeIncrease: `${volumeMultiplier}%`,
            simulatedPriceIncrease: `${pricePremium}%`
          }
        })
      });
      const data = await res.json();
      setForecastText(data.reply);
      onSetToast({ message: `${realSeasonInfo.seasonName} projection generated by Gemini!`, type: "success" });
    } catch (e) {
      setForecastText(`${realSeasonInfo.seasonName} projection model failed to compile. Please verify network API credentials in settings.`);
    } finally {
      setForecasting(false);
    }
  };

  return (
    <div className="space-y-6" id="analytics-view-container">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Atelier Analytics Engine</h1>
          <p className="text-xs text-slate-500 mt-1">Simulate festive surges, analyze tailoring unit economics, and inspect workshop throughput lead times.</p>
        </div>
      </div>

      {/* SECTION 1: INTERACTIVESurge Forecast SIMULATOR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Sliders Input Panel */}
        <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center space-x-2 border-b border-slate-100 pb-2.5">
            <Sliders className="w-4 h-4 text-indigo-600" />
            <h3 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider">Surge Simulator Controls</h3>
          </div>

          <div className="space-y-4">
            {/* 1 */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-700">Order Surge surcharges</span>
                <span className="font-black text-indigo-600">+{volumeMultiplier}%</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="100" 
                value={volumeMultiplier}
                onChange={(e) => setVolumeMultiplier(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
              <span className="text-[10px] text-slate-400 block">Peak wedding & festive season order growth</span>
            </div>

            {/* 2 */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-700">Premium Pricing Lift</span>
                <span className="font-black text-indigo-600">+{pricePremium}%</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="50" 
                value={pricePremium}
                onChange={(e) => setPricePremium(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
              <span className="text-[10px] text-slate-400 block">Rush orders or custom fit premium markups</span>
            </div>

            {/* 3 */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-700">Material Cost Inflation</span>
                <span className="font-black text-amber-600">+{materialCostInflation}%</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="30" 
                value={materialCostInflation}
                onChange={(e) => setMaterialCostInflation(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-amber-600"
              />
              <span className="text-[10px] text-slate-400 block">Seasonal silk, cotton & embroidery thread price rises</span>
            </div>
          </div>
        </div>

        {/* Dynamic Simulated Outputs Panel */}
        <div className="lg:col-span-8 bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span className="font-bold text-xs tracking-tight text-slate-200 uppercase">Simulated Surges Projections</span>
              </div>
              <span className="text-[10px] bg-indigo-900/60 text-indigo-200 px-2 py-0.5 rounded border border-indigo-800" title={realSeasonInfo.seasonDescription}>
                Real Season: {realSeasonInfo.seasonName} ({realSeasonInfo.month})
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-850">
                <span className="text-[10px] text-slate-450 uppercase block font-bold">Projected Revenue</span>
                <span className="text-lg font-black text-indigo-400 block mt-1">{formatCurrency(simulatedResults.projectedRevenue)}</span>
              </div>

              <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-850">
                <span className="text-[10px] text-slate-450 uppercase block font-bold">Simulated Profits</span>
                <span className="text-lg font-black text-emerald-400 block mt-1">{formatCurrency(simulatedResults.projectedProfit)}</span>
              </div>

              <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-850">
                <span className="text-[10px] text-slate-450 uppercase block font-bold">Net Profit Margin</span>
                <span className="text-lg font-black text-blue-400 block mt-1">{simulatedResults.marginPercent.toFixed(1)}%</span>
              </div>

              <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-850">
                <span className="text-[10px] text-slate-450 uppercase block font-bold">Tailor Capacity Gap</span>
                <span className={`text-lg font-black block mt-1 ${simulatedResults.tailorDeficit > 0 ? "text-rose-400 animate-pulse" : "text-emerald-400"}`}>
                  {simulatedResults.tailorDeficit > 0 ? `-${simulatedResults.tailorDeficit} Tailors` : "Fully Staffed"}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-1">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span className="text-slate-300">Profits grow by <strong className="text-white font-extrabold">+{simulatedResults.profitGrowth.toFixed(1)}%</strong> compared to standard {realSeasonInfo.seasonName} baseline</span>
            </div>

            <button 
              onClick={getAiForecaster}
              disabled={forecasting}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg font-bold transition flex items-center space-x-1"
            >
              <span>{forecasting ? "Compiling..." : "Compile AI Surge Advice"}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>

      {/* AI SUGGESTION FEED */}
      {forecastText && (
        <div className="bg-blue-50/50 border border-blue-100 p-4.5 rounded-2xl">
          <div className="flex items-center space-x-2.5 text-blue-900 font-extrabold text-xs uppercase tracking-wider mb-2">
            <Sparkles className="w-4 h-4 text-indigo-650" />
            <span>{realSeasonInfo.seasonName} Surge Action Items</span>
          </div>
          <p className="text-xs text-blue-900 leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
            {forecastText}
          </p>
        </div>
      )}

      {/* SECTION 2: THE BUSINESS ECONOMICS & UNIT MARGIN CALCULATOR */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Calculator inputs */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-100 pb-2.5">
            <Percent className="w-4 h-4 text-blue-600" />
            <h3 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider">Bespoke Margin Estimator</h3>
          </div>

          <div className="space-y-3.5 text-xs">
            {/* select template preset */}
            <div className="space-y-1">
              <label className="text-[10px] text-slate-450 font-bold uppercase block">Garment Presets</label>
              <select 
                value={selectedTemplate}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedTemplate(val);
                  if (val === "Sherwani") {
                    setFabricCost(3500); setStitchingLabor(2200); setEmbroideryLabor(1800); setRetailPrice(12000);
                  } else if (val === "Bespoke Suit") {
                    setFabricCost(4000); setStitchingLabor(3000); setEmbroideryLabor(200); setRetailPrice(15000);
                  } else if (val === "Designer Blouse") {
                    setFabricCost(1200); setStitchingLabor(1500); setEmbroideryLabor(1400); setRetailPrice(6500);
                  } else if (val === "Kurta") {
                    setFabricCost(1000); setStitchingLabor(800); setEmbroideryLabor(100); setRetailPrice(3200);
                  }
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Sherwani">Royal Indo-Western Sherwani</option>
                <option value="Bespoke Suit">Italian Merino Wool Suit</option>
                <option value="Designer Blouse">Zardozi Bridal Blouse</option>
                <option value="Kurta">Classic Silk Kurta</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-450 font-bold uppercase block">Fabric & Material Costs (₹)</label>
              <input 
                type="number" 
                value={fabricCost}
                onChange={(e) => setFabricCost(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-450 font-bold uppercase block">Tailoring & Stitching Labor (₹)</label>
              <input 
                type="number" 
                value={stitchingLabor}
                onChange={(e) => setStitchingLabor(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-450 font-bold uppercase block">Embroidery / Zardozi Crafting (₹)</label>
              <input 
                type="number" 
                value={embroideryLabor}
                onChange={(e) => setEmbroideryLabor(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-450 font-bold uppercase block">Proposed Retail Selling Price (₹)</label>
              <input 
                type="number" 
                value={retailPrice}
                onChange={(e) => setRetailPrice(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Output metrics & optimization */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h4 className="font-extrabold text-xs text-slate-900 border-b border-slate-100 pb-2 uppercase tracking-wider">Garment Unit Margins</h4>
            
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Combined Production Costs</span>
                <span className="font-bold text-slate-800">{formatCurrency(marginCalculation.totalCost)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Gross Profit on Unit</span>
                <span className="font-bold text-emerald-600">{formatCurrency(marginCalculation.rawProfit)}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Gross Margin Percent</span>
                <span className={`font-black ${marginCalculation.profitMargin >= 40 ? "text-emerald-600" : "text-amber-600"}`}>
                  {marginCalculation.profitMargin.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>

          <div className="p-3.5 bg-blue-50/50 rounded-xl border border-blue-100/50 text-xs text-blue-900 leading-relaxed">
            <div className="flex items-center gap-1.5 font-bold mb-1">
              <Info className="w-4 h-4 text-blue-600" />
              <span>Operational Advice</span>
            </div>
            <span>
              {marginCalculation.profitMargin >= 50 
                ? "Excellent profit profiles. Push zardozi customization options to clients to capitalize on wedding season demands."
                : "Margins are tight. Consider purchasing Banarasi silks or linen in bulk rolls instead of custom cut-lengths to lower material expenses."
              }
            </span>
          </div>
        </div>

        {/* Lead Times & Operations Graph */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div>
            <h3 className="font-bold text-sm text-slate-900">Garment Crafting Cycle Times</h3>
            <span className="text-[10px] text-slate-450 block">Average lead days from fabric cut to ready-for-pickup</span>
          </div>

          <div className="h-52 text-[10px] font-mono">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leadTimesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="name" stroke="#94A3B8" tickLine={false} />
                <YAxis stroke="#94A3B8" tickLine={false} label={{ value: 'Days', angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Bar dataKey="Avg Days" fill="#3B82F6" radius={[4, 4, 0, 0]} name="Lead Days" />
                <Bar dataKey="Embroidery Hours" fill="#7C3AED" radius={[4, 4, 0, 0]} name="Labor Hours" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* SECTION 3: VISUAL REVENUE CHANNELS COMPARISON */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Chart comparing digital invoice channels against offline Cash counters */}
        <div className="lg:col-span-8 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="mb-4">
            <h3 className="font-bold text-sm text-slate-900">Revenue Growth Channels</h3>
            <span className="text-[11px] text-slate-400">Comparing Digital UPI / QR-code in-app invoices against offline registers</span>
          </div>

          <div className="h-64 text-xs font-mono">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyStreams}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="name" stroke="#94A3B8" tickLine={false} />
                <YAxis stroke="#94A3B8" tickLine={false} tickFormatter={(v) => `₹${v/1000}k`} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="Digital UPI" stroke="#4F46E5" strokeWidth={2.5} activeDot={{ r: 8 }} />
                <Line type="monotone" dataKey="Cash Register" stroke="#10B981" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Capacity overview */}
        <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-bold text-sm text-slate-900">Tailor Utilization Queue Capacity</h3>
          
          <div className="space-y-3">
            {employeeCapacity.map((item, index) => {
              const perc = Math.min((item["Active Jobs"] / item["Capacity Limit"]) * 100, 100);
              return (
                <div key={index} className="space-y-1 text-xs">
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="font-bold text-slate-700">{item.name}</span>
                    <span className="text-slate-400 font-mono">{item["Active Jobs"]} / {item["Capacity Limit"]} active jobs</span>
                  </div>
                  
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-300 ${perc >= 80 ? "bg-rose-500" : "bg-blue-600"}`}
                      style={{ width: `${perc}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

    </div>
  );
}
