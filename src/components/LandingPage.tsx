/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { motion } from "motion/react";
import { 
  Scissors, 
  Sparkles, 
  QrCode, 
  CheckCircle, 
  TrendingUp, 
  Users, 
  MessageSquare, 
  ArrowRight, 
  Zap, 
  ShieldCheck, 
  Layers,
  ChevronDown,
  Coins,
  Activity,
  Clock,
  Shirt,
  Calendar,
  X
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from "recharts";

interface LandingPageProps {
  onSignIn?: () => void;
  onSignUp?: () => void;
  onLaunchDemo?: () => void;
}

// Interactive premium mockup datasets for graphs/stats
const mockRevenueData = [
  { name: "Jan", revenue: 85000, orders: 72 },
  { name: "Feb", revenue: 110000, orders: 94 },
  { name: "Mar", revenue: 145000, orders: 118 },
  { name: "Apr", revenue: 135000, orders: 112 },
  { name: "May", revenue: 195000, orders: 156 },
  { name: "Jun", revenue: 230000, orders: 184 },
  { name: "Jul", revenue: 284000, orders: 228 }
];

const mockWorkloadData = [
  { name: "Mon", activeTasks: 18, readyTrials: 32 },
  { name: "Tue", activeTasks: 24, readyTrials: 45 },
  { name: "Wed", activeTasks: 15, readyTrials: 38 },
  { name: "Thu", activeTasks: 29, readyTrials: 51 },
  { name: "Fri", activeTasks: 35, readyTrials: 58 },
  { name: "Sat", activeTasks: 12, readyTrials: 29 }
];

export default function LandingPage({ onSignIn, onSignUp, onLaunchDemo }: LandingPageProps) {
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [activePreviewTab, setActivePreviewTab] = useState<"revenue" | "workload" | "orders">("revenue");

  const features = [
    {
      icon: <Sparkles className="w-6 h-6 text-indigo-500" />,
      title: "AI-Powered Automation",
      description: "Auto-suggest measurements, generate tailored WhatsApp status updates, and predict delays using Gemini AI."
    },
    {
      icon: <Scissors className="w-6 h-6 text-blue-500" />,
      title: "Digital Measurement Passport",
      description: "Store 8 distinct garment profiles forever with auto-save, comparison viewports, and version histories."
    },
    {
      icon: <QrCode className="w-6 h-6 text-teal-500" />,
      title: "QR Tracking Infrastructure",
      description: "Instantly print order tags and customer tokens. Scan to retrieve active stages, measurements, and outstanding bills."
    },
    {
      icon: <Layers className="w-6 h-6 text-violet-500" />,
      title: "15-Stage Production Kanban",
      description: "Track patterns, cutting, stitching, and trial steps. Keep production streamlined with a reversible workflow tracker."
    },
    {
      icon: <MessageSquare className="w-6 h-6 text-pink-500" />,
      title: "Automatic WhatsApp Reminders",
      description: "Automate outstanding balance reminders and fitting trial ready alerts directly to customers on WhatsApp."
    },
    {
      icon: <Users className="w-6 h-6 text-amber-500" />,
      title: "Team & Workload Balancer",
      description: "Track Master Cutter attendance and seamstress output. Let AI balance workloads to avoid missed trial dates."
    }
  ];



  const faqs = [
    {
      q: "What is a Digital Measurement Passport?",
      a: "It is a permanent digital blueprint of a customer's fit profile. Instead of searching paper registers, you can store 8 standard styles (Shirts, Pants, Suits, Sherwanis, etc.). It saves version histories so you can revert or compare measurements over years."
    },
    {
      q: "How does the AI reduce manual tracking?",
      a: "FabriCo AI automates updates. It reads cloth types and delivery dates to predict delay risks. Its conversational core lets you speak commands like 'Move TOS-2300 to stitching' or ask 'Where is Rahul's suit?' to get instant answers without looking up files."
    },
    {
      q: "How do QR codes work on receipt tags?",
      a: "Every order gets a unique QR code on the printed invoice and garment tag. When you or your tailors scan it using any tablet or smartphone camera, it instantly loads that order's exact measurements, stage history, and fabric reference photos."
    },
    {
      q: "Can I customize the WhatsApp message templates?",
      a: "Yes! The communication engine allows full template customization under Atelier Settings. You can define exact blueprints for trial ready notifications, pickup reminders, and balance reminders using smart dynamic variables."
    }
  ];

  return (
    <div className="bg-slate-50 min-h-screen font-sans text-slate-900 selection:bg-indigo-500 selection:text-white overflow-x-hidden" id="landing-container">
      {/* Premium Sticky Header */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-100">
            <Scissors className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight text-slate-900">FabriCo</span>
            <span className="ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-600 tracking-wider uppercase border border-blue-100">AI Core</span>
          </div>
        </div>
        <div className="hidden md:flex items-center space-x-8 text-sm font-medium text-slate-600">
          <a href="#features-section" className="hover:text-blue-600 transition-colors">Features</a>
          <a href="#faq-section" className="hover:text-blue-600 transition-colors">FAQs</a>
          <span className="px-3 py-1 rounded-md text-xs bg-emerald-50 text-emerald-700 font-semibold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            Version 2.5 Live
          </span>
        </div>
        <div className="flex items-center space-x-3">
          {onLaunchDemo ? (
            <button 
              id="demo-return-btn"
              onClick={onLaunchDemo} 
              className="px-5 py-2.5 text-sm font-semibold bg-indigo-600 text-white rounded-xl shadow-md shadow-indigo-100 hover:bg-indigo-700 transition flex items-center space-x-1.5 cursor-pointer"
            >
              <span>Return to Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <>
              <button 
                id="demo-login-btn"
                onClick={() => onSignIn?.()} 
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-blue-600 hover:bg-slate-50 rounded-xl transition"
              >
                Sign In
              </button>
              <button 
                id="demo-launch-btn"
                onClick={() => onSignUp?.()} 
                className="px-5 py-2 text-sm font-semibold bg-blue-600 text-white rounded-xl shadow-md shadow-blue-100 hover:bg-blue-700 transition flex items-center space-x-1.5"
              >
                <span>Launch Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-16 pb-24 px-6 max-w-7xl mx-auto flex flex-col items-center text-center">
        {/* Glow Effects */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-blue-400/5 rounded-full blur-3xl pointer-events-none"></div>

        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-100/60 mb-8"
        >
          <Sparkles className="w-4 h-4 text-blue-600 animate-pulse" />
          <span className="text-xs font-semibold text-blue-700 tracking-wide">THE OPERATING SYSTEM FOR Bespoke Tailors</span>
        </motion.div>

        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-4xl sm:text-6xl font-bold tracking-tight text-slate-900 max-w-4xl leading-[1.1] mb-6 font-sans"
        >
          The Modern Standard for <span className="bg-gradient-to-r from-slate-900 via-blue-600 to-blue-800 bg-clip-text text-transparent">Bespoke Craftsmanship</span>
        </motion.h1>

        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-lg sm:text-xl text-slate-500 max-w-2xl mb-10 leading-relaxed"
        >
          Eliminate lost paper registers, forgotten trial dates, and manual calculations. Store passports forever, scan garment QR tags, and let Gemini AI automate your workflow.
        </motion.p>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center gap-4 z-10"
        >
          {onLaunchDemo ? (
            <button 
              id="workspace-primary-btn"
              onClick={onLaunchDemo} 
              className="w-full sm:w-auto px-8 py-4 bg-indigo-650 hover:bg-indigo-700 text-white font-semibold rounded-2xl shadow-lg shadow-indigo-100 transition flex items-center justify-center space-x-2 text-base cursor-pointer"
            >
              <span>Return to Active Workspace</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <button 
                id="workspace-primary-btn"
                onClick={() => onSignIn?.()} 
                className="w-full sm:w-auto px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-2xl shadow-lg shadow-blue-100 transition flex items-center justify-center space-x-2 text-base"
              >
                <span>Enter Live Workspace</span>
                <ArrowRight className="w-5 h-5" />
              </button>
              <div className="text-[10px] text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                username: owner@tailoros.ai | password: owner@123
              </div>
            </div>
          )}
        </motion.div>

        {/* Mock Product Preview Frame */}
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="w-full mt-16 rounded-3xl border border-slate-200/90 bg-white shadow-2xl p-4 sm:p-6 overflow-hidden relative text-left"
        >
          {/* Windows / Mac Header Controls */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-rose-400"></div>
              <div className="w-3 h-3 rounded-full bg-amber-400"></div>
              <div className="w-3 h-3 rounded-full bg-emerald-400"></div>
              <span className="text-xs text-slate-400 font-mono ml-4 hidden sm:inline">https://app.tailoros.ai/royal-heritage/analytics</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Simulated Atelier Live Workspace</span>
            </div>
          </div>

          {/* Interactive Simulation Dashboard Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            
            {/* Left Nav Controls inside the Mockup */}
            <div className="lg:col-span-1 space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block px-2.5 mb-2">Workspace Navigation</span>
              
              <button
                type="button"
                onClick={() => setActivePreviewTab("revenue")}
                className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activePreviewTab === "revenue"
                    ? "bg-indigo-650 text-white shadow-md shadow-indigo-100"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Coins className="w-4 h-4" />
                <span>Revenue Performance</span>
              </button>

              <button
                type="button"
                onClick={() => setActivePreviewTab("workload")}
                className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activePreviewTab === "workload"
                    ? "bg-indigo-650 text-white shadow-md shadow-indigo-100"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Activity className="w-4 h-4" />
                <span>Artisan Workloads</span>
              </button>

              <button
                type="button"
                onClick={() => setActivePreviewTab("orders")}
                className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activePreviewTab === "orders"
                    ? "bg-indigo-650 text-white shadow-md shadow-indigo-100"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>Live Fitting Queue</span>
              </button>

              <div className="pt-4 border-t border-slate-100 mt-4">
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-left">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Quick Hint</span>
                  <p className="text-[11px] text-slate-500 mt-1 leading-normal">
                    Click the navigation buttons to dynamically switch charts and experience FabriCo analytics responsiveness.
                  </p>
                </div>
              </div>
            </div>

            {/* Central Chart/Content Block */}
            <div className="lg:col-span-3 space-y-6">
              
              {/* Header Summary Cards inside Mockup */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center space-x-3">
                  <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                    <Coins className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Live Month Sales</span>
                    <span className="text-lg font-extrabold text-slate-800">₹2,84,000</span>
                    <span className="text-[10px] text-emerald-600 block font-medium">↑ +34.2% YoY</span>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center space-x-3">
                  <div className="p-2.5 bg-teal-50 text-teal-600 rounded-xl">
                    <CheckCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Fitting On-Time</span>
                    <span className="text-lg font-extrabold text-slate-800">99.1%</span>
                    <span className="text-[10px] text-emerald-600 block font-medium">Auto-balanced via AI</span>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center space-x-3">
                  <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Fit Passports</span>
                    <span className="text-lg font-extrabold text-slate-800">31 Patrons</span>
                    <span className="text-[10px] text-indigo-600 block font-medium">With version history</span>
                  </div>
                </div>
              </div>

              {/* Chart Showcase Container */}
              <div className="bg-slate-50/55 border border-slate-100 rounded-2xl p-4 sm:p-5 relative min-h-[280px]">
                
                {activePreviewTab === "revenue" && (
                  <div className="space-y-4 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-sm text-slate-800">Atelier Monthly Revenue Growth</h4>
                        <p className="text-[11px] text-slate-500">Continuous feed of bespoke sales volume and invoice status.</p>
                      </div>
                      <span className="px-2 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-bold rounded-lg border border-indigo-100">
                        Updated Real-Time
                      </span>
                    </div>

                    <div className="w-full h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={mockRevenueData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25}/>
                              <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.00}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                          <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: "11px", boxShadow: "0 10px 15px -3px rgba(0,0,0,0.05)" }}
                            formatter={(value: any) => [`₹${value.toLocaleString()}`, "Revenue"]}
                          />
                          <Area type="monotone" dataKey="revenue" stroke="#4f46e5" strokeWidth={2.5} fillOpacity={1} fill="url(#revenueGrad)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {activePreviewTab === "workload" && (
                  <div className="space-y-4 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-sm text-slate-800">Artisan Master Load Balancing</h4>
                        <p className="text-[11px] text-slate-500">Ratio of active tailoring tasks vs completed trial garments per day.</p>
                      </div>
                      <span className="px-2 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-lg border border-emerald-100">
                        Operational Flow
                      </span>
                    </div>

                    <div className="w-full h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={mockWorkloadData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="taskGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.25}/>
                              <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.00}/>
                            </linearGradient>
                            <linearGradient id="readyGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                              <stop offset="95%" stopColor="#10b981" stopOpacity={0.00}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                          <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                          <Tooltip contentStyle={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: "11px" }} />
                          <Area type="monotone" name="Active Tailoring" dataKey="activeTasks" stroke="#0ea5e9" strokeWidth={2.5} fillOpacity={1} fill="url(#taskGrad)" />
                          <Area type="monotone" name="Ready for Trial" dataKey="readyTrials" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#readyGrad)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {activePreviewTab === "orders" && (
                  <div className="space-y-4 animate-in fade-in duration-150">
                    <div>
                      <h4 className="font-bold text-sm text-slate-800">Live Client Fitting Queue</h4>
                      <p className="text-[11px] text-slate-500">Live status feed of active couture fabric orders transitioning to styling.</p>
                    </div>

                    <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                      {[
                        { id: "TOS-2491", client: "Aditya Vardhan", garment: "Wedding Sherwani", progress: 92, state: "Fittings Ready", date: "Today", stateColor: "bg-emerald-50 text-emerald-700 border-emerald-100" },
                        { id: "TOS-2492", client: "Radhika Sen", garment: "Anarkali Gown", progress: 65, state: "Stitching Stage", date: "Tomorrow", stateColor: "bg-amber-50 text-amber-700 border-amber-100" },
                        { id: "TOS-2493", client: "Vikram Malhotra", garment: "Classic Italian Tuxedo", progress: 30, state: "Cutting Stage", date: "July 19", stateColor: "bg-blue-50 text-blue-700 border-blue-100" },
                        { id: "TOS-2494", client: "Zoya Akhtar", garment: "Bespoke Silk Saree", progress: 100, state: "Trial Completed", date: "Delivered", stateColor: "bg-purple-50 text-purple-700 border-purple-100" }
                      ].map((order, oIdx) => (
                        <div key={oIdx} className="bg-white p-3 rounded-xl border border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
                          <div className="flex items-center space-x-3">
                            <div className="p-2 bg-slate-50 rounded-lg text-slate-500 font-mono text-[10px] font-bold">
                              {order.id}
                            </div>
                            <div>
                              <span className="font-bold text-xs text-slate-800 block">{order.client}</span>
                              <span className="text-[10px] text-slate-400 block mt-0.5">{order.garment}</span>
                            </div>
                          </div>

                          <div className="flex items-center space-x-4 w-full sm:w-auto justify-between sm:justify-end">
                            {/* Progress bar */}
                            <div className="w-24 bg-slate-100 rounded-full h-1.5 hidden sm:block">
                              <div className="bg-indigo-650 h-1.5 rounded-full transition-all" style={{ width: `${order.progress}%` }}></div>
                            </div>
                            
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${order.stateColor}`}>
                              {order.state}
                            </span>
                            
                            <span className="text-[10px] text-slate-400 font-medium">
                              {order.date}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            </div>

          </div>
        </motion.div>
      </section>

      {/* Feature Section */}
      <section id="features-section" className="bg-white border-y border-slate-200 py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-4">Every Premium Tool Built in One Platform</h2>
            <p className="text-slate-500">Traditional tailoring combined with modern SaaS infrastructure. No spreadsheets, no lost papers, no manual errors.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feat, idx) => (
              <div key={idx} className="p-6 rounded-2xl border border-slate-100 hover:border-slate-200 hover:shadow-xl hover:shadow-slate-100/50 transition duration-300">
                <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center mb-6">
                  {feat.icon}
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">{feat.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{feat.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 flex flex-col justify-center">
            <span className="text-xs font-semibold text-indigo-600 tracking-wider uppercase block mb-2">LOVED BY MASTERS</span>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-6">Built in collaboration with legendary ateliers</h2>
            <p className="text-slate-500 leading-relaxed mb-8">We spent 800+ hours inside tailoring boutiques to design the ultimate platform that requires absolutely zero learning curves.</p>
          </div>
          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-8 rounded-2xl bg-white border border-slate-200/60 shadow-sm flex flex-col justify-between">
              <p className="text-slate-600 italic leading-relaxed mb-6">
                "We transitioned from 4 paper logs to FabriCo. Our clients are amazed that they can track their suits live. We saved ₹45,000 in missed deadlines in month one."
              </p>
              <div>
                <span className="font-semibold text-slate-900 block text-sm">Gurbaksh Singh</span>
                <span className="text-xs text-slate-400">Chief Designer, Royal Heritage Tailors</span>
              </div>
            </div>
            <div className="p-8 rounded-2xl bg-white border border-slate-200/60 shadow-sm flex flex-col justify-between">
              <p className="text-slate-600 italic leading-relaxed mb-6">
                "Having the Digital Passport has been a life saver. A VIP customer phoned us from London requesting three more shirts, and I generated them from his saved passport in 10 seconds."
              </p>
              <div>
                <span className="font-semibold text-slate-900 block text-sm">Meera Singhania</span>
                <span className="text-xs text-slate-400">Creative Director, Singhania Couture</span>
              </div>
            </div>
          </div>
        </div>
      </section>



      {/* FAQ Section */}
      <section id="faq-section" className="bg-white border-y border-slate-200 py-24 px-6">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-4">Frequently Asked Questions</h2>
            <p className="text-slate-500">Everything you need to know about setting up FabriCo AI in your atelier.</p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div 
                key={idx} 
                className="border border-slate-200 rounded-2xl overflow-hidden transition"
              >
                <button 
                  onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                  className="w-full px-6 py-5 text-left font-semibold text-slate-900 flex items-center justify-between hover:bg-slate-50 transition"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${activeFaq === idx ? "rotate-180" : ""}`} />
                </button>
                {activeFaq === idx && (
                  <div className="px-6 pb-5 text-sm text-slate-500 leading-relaxed bg-slate-50/50">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-indigo-600 text-white py-20 px-6 text-center relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-white/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="max-w-3xl mx-auto relative z-10">
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight mb-6">Upgrade Your Bespoke Atelier Today</h2>
          <p className="text-indigo-100 text-lg sm:text-xl mb-10 max-w-xl mx-auto">
            Take 10 seconds to launch the fully working demo workspace. No credit card required.
          </p>
          <button 
            id="launch-workspace-cta-btn"
            onClick={onLaunchDemo || (() => onSignUp?.())} 
            className="px-8 py-4 bg-white text-indigo-600 font-bold rounded-2xl shadow-xl hover:bg-slate-50 transition inline-flex items-center space-x-2 text-base cursor-pointer"
          >
            <span>{onLaunchDemo ? "Enter Your Live Workspace" : "Launch Free Demo Workspace"}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-500 py-12 px-6 text-center text-xs border-t border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 rounded bg-indigo-600 flex items-center justify-center">
              <Scissors className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-semibold text-white tracking-tight">FabriCo AI</span>
          </div>
          <div className="flex items-center space-x-6">
            <a href="#features-section" className="hover:text-white transition">Privacy Policy</a>
            <a href="#features-section" className="hover:text-white transition">Terms of Service</a>
            <a href="#features-section" className="hover:text-white transition">Contact</a>
          </div>
          <p>© 2026 FabriCo AI. Created as a production-quality enterprise dashboard.</p>
        </div>
      </footer>
    </div>
  );
}
