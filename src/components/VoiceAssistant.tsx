/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { 
  Mic, 
  MicOff, 
  X, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  HelpCircle,
  Send,
  User,
  Bot,
  ArrowRight,
  RefreshCw,
  Search
} from "lucide-react";
import { AppDatabase } from "../data";

interface Message {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
}

interface VoiceAssistantProps {
  db: AppDatabase;
  onNavigate: (tab: string) => void;
  onOpenQuickOrder: () => void;
  onOpenQuickCustomer: () => void;
  onSetToast: (toast: { message: string; type: "success" | "error" }) => void;
}

export default function VoiceAssistant({ 
  db,
  onNavigate, 
  onOpenQuickOrder, 
  onOpenQuickCustomer, 
  onSetToast 
}: VoiceAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [status, setStatus] = useState<"idle" | "listening" | "processing" | "success" | "error">("idle");
  const [inputQuery, setInputQuery] = useState("");
  const [loading, setLoading] = useState(false);
  
  // Dynamic chat message history
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      sender: "ai",
      text: "Hello, Master. I am your Google Gemini Pro Assistant. I have live access to your entire shop registry (customers, blueprints, orders, tailor workloads). Ask me anything—from business status to master-class sewing advice!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat history
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  // Handle client-side action parsing for automated triggers
  const executeLocalAction = (query: string) => {
    const q = query.toLowerCase();
    let actionTriggered = false;

    if (q.includes("payment") || q.includes("invoice") || q.includes("billing") || q.includes("rupee") || q.includes("money")) {
      onNavigate("payments");
      actionTriggered = true;
    } else if (q.includes("customer") || q.includes("client") || q.includes("directory") || q.includes("people")) {
      onNavigate("customers");
      actionTriggered = true;
    } else if (q.includes("measurement") || q.includes("passport") || q.includes("blueprint") || q.includes("size")) {
      onNavigate("measurements");
      actionTriggered = true;
    } else if (q.includes("production") || q.includes("kanban") || q.includes("stitch") || q.includes("stage") || q.includes("cutting")) {
      onNavigate("production");
      actionTriggered = true;
    } else if (q.includes("calendar") || q.includes("schedule") || q.includes("appointment")) {
      onNavigate("calendar");
      actionTriggered = true;
    } else if (q.includes("analytics") || q.includes("trend") || q.includes("revenue") || q.includes("profit") || q.includes("chart")) {
      onNavigate("analytics");
      actionTriggered = true;
    } else if (q.includes("setting") || q.includes("shop profile") || q.includes("atelier settings")) {
      onNavigate("settings");
      actionTriggered = true;
    } else if (q.includes("create order") || q.includes("new order") || q.includes("add order") || q.includes("checkout")) {
      onOpenQuickOrder();
      actionTriggered = true;
    } else if (q.includes("create customer") || q.includes("new customer") || q.includes("add customer") || q.includes("register client")) {
      onOpenQuickCustomer();
      actionTriggered = true;
    }

    if (actionTriggered) {
      onSetToast({ message: "Gemini AI pro-actively executed workspace action!", type: "success" });
    }
  };

  // Submit custom query to server-side Gemini Core
  const handleQuerySubmit = async (queryText: string) => {
    if (!queryText.trim()) return;
    
    // Add User Message
    const userMsg: Message = {
      id: `user_${Date.now()}`,
      sender: "user",
      text: queryText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages(prev => [...prev, userMsg]);
    setInputQuery("");
    setLoading(true);
    setStatus("processing");

    try {
      // Direct API fetch to our backend server
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: queryText,
          context: {
            businessName: db.session.user?.businessName || "Royal Heritage Tailors",
            user: db.session.user,
            customersCount: db.customers.length,
            activeOrdersCount: db.orders.filter(o => o.status !== "Delivered").length,
            orders: db.orders.map(o => ({
              orderNumber: o.orderNumber,
              priority: o.priority,
              status: o.status,
              trialDate: o.trialDate,
              deliveryDate: o.deliveryDate,
              totalAmount: o.totalAmount,
              customerId: o.customerId
            })),
            customers: db.customers.map(c => ({
              id: c.id,
              name: c.name,
              phone: c.phone,
              preferredFit: c.preferredFit,
              favoriteFabric: c.favoriteFabric
            })),
            tailors: db.employees.map(e => ({
              name: e.name,
              role: e.role,
              status: e.status
            }))
          }
        })
      });

      const data = await response.json();
      
      if (response.ok && data.reply) {
        const aiMsg: Message = {
          id: `ai_${Date.now()}`,
          sender: "ai",
          text: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...prev, aiMsg]);
        setStatus("success");
        
        // Execute pro-active action if found
        executeLocalAction(queryText);
      } else {
        throw new Error(data.error || "Communication disruption");
      }
    } catch (err) {
      console.error("AI Assistant Error:", err);
      // Fallback answers in case Gemini is offline or experiencing network boundaries
      const aiMsg: Message = {
        id: `ai_${Date.now()}`,
        sender: "ai",
        text: `Based on local shop intelligence: I parsed "${queryText}". For this request, you can easily use the quick controls. If you'd like to navigate, try clicking on the workspace tabs directly!`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, aiMsg]);
      setStatus("error");
    } finally {
      setLoading(false);
    }
  };

  // Preset triggers for rapid workflow
  const suggestions = [
    "Where is the active cutting stage?",
    "Show me pending invoices",
    "Tailor workloads summary",
    "How do I sew a designer notch lapel?"
  ];

  // Stop recording timer simulation
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isRecording) {
      setStatus("listening");
      timer = setTimeout(() => {
        handleStopRecording();
      }, 3500);
    }
    return () => clearTimeout(timer);
  }, [isRecording]);

  const handleStartRecording = () => {
    setIsRecording(true);
    setStatus("listening");
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    setStatus("processing");
    
    // Choose a smart random bespoke instruction for the voice simulator
    const voiceCommands = [
      "Where is Priya's order status?",
      "Recommend styling for wedding wear",
      "Show calendar schedules",
      "List outstanding bills"
    ];
    const spoken = voiceCommands[Math.floor(Math.random() * voiceCommands.length)];
    
    onSetToast({ message: `Voice transcribed: "${spoken}"`, type: "success" });
    handleQuerySubmit(spoken);
  };

  return (
    <div className="fixed bottom-6 right-6 z-40" id="voice-assistant-float-container">
      {/* Floating Sparkly Bubble */}
      {!isOpen && (
        <button
          id="voice-mic-bubble-btn"
          onClick={() => setIsOpen(true)}
          className="w-13 h-13 rounded-full bg-slate-900 hover:bg-slate-850 text-white flex items-center justify-center shadow-2xl hover:scale-105 transition relative group"
          title="Open Gemini AI Assistant"
        >
          <Bot className="w-5.5 h-5.5 text-white relative z-10" />
          <span className="absolute top-0 right-0 w-3 h-3 bg-indigo-500 rounded-full border-2 border-white"></span>
        </button>
      )}

      {/* Real-time Pro Google-Style AI Panel */}
      {isOpen && (
        <div className="bg-slate-950 text-white rounded-2xl w-96 border border-slate-800 shadow-2xl relative animate-in fade-in slide-in-from-bottom-5 duration-250 flex flex-col h-[520px]">
          {/* Header */}
          <div className="p-4 border-b border-slate-800/80 flex items-center justify-between shrink-0 bg-slate-900/40 rounded-t-2xl">
            <div className="flex items-center space-x-2.5">
              <span className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl text-white">
                <Sparkles className="w-4 h-4 animate-pulse" />
              </span>
              <div>
                <h4 className="font-extrabold text-xs text-white tracking-wide flex items-center gap-1">
                  <span>Gemini Pro Workspace AI</span>
                  <span className="px-1.5 py-0.5 rounded text-[8px] bg-indigo-500/20 text-indigo-400 font-bold tracking-widest uppercase">REAL-TIME</span>
                </h4>
                <span className="text-[10px] text-slate-400 block mt-0.5">Live shop database & sewing assistant</span>
              </div>
            </div>
            <button
              id="voice-close-overlay"
              onClick={() => {
                setIsOpen(false);
                setIsRecording(false);
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages Scroll Panel */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 scrollbar-thin scrollbar-thumb-slate-800 text-xs">
            {messages.map((msg) => (
              <div 
                key={msg.id} 
                className={`flex gap-2.5 max-w-[85%] ${msg.sender === "user" ? "ml-auto flex-row-reverse" : "mr-auto"}`}
              >
                {/* Avatar Icon */}
                <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 text-[10px] ${
                  msg.sender === "user" ? "bg-slate-800 text-slate-300" : "bg-indigo-600/20 text-indigo-400 border border-indigo-500/20"
                }`}>
                  {msg.sender === "user" ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                </div>

                {/* Message Bubble */}
                <div className={`p-3 rounded-2xl ${
                  msg.sender === "user" 
                    ? "bg-indigo-650 text-white rounded-tr-none shadow-md shadow-indigo-900/10" 
                    : "bg-slate-900 text-slate-200 border border-slate-850 rounded-tl-none leading-relaxed whitespace-pre-line"
                }`}>
                  <p>{msg.text}</p>
                  <span className="text-[9px] text-slate-400 block text-right mt-1.5">{msg.timestamp}</span>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Interactive Help Suggestions Tray */}
          <div className="px-4 py-2 border-t border-slate-800/40 bg-slate-900/10 shrink-0">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1.5 flex items-center gap-1">
              <Search className="w-2.5 h-2.5 text-indigo-400" />
              <span>Ask Pro AI about your Atelier:</span>
            </span>
            <div className="flex flex-wrap gap-1">
              {suggestions.map((item, idx) => (
                <button
                  key={idx}
                  id={`voice-suggestion-${idx}`}
                  onClick={() => handleQuerySubmit(item)}
                  className="py-1 px-2.5 bg-slate-900 hover:bg-slate-850 hover:text-indigo-300 border border-slate-800 text-slate-300 text-[10px] rounded-lg transition text-left truncate max-w-full"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Input & Simulation Form */}
          <div className="p-4 border-t border-slate-800 bg-slate-900/60 shrink-0">
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                handleQuerySubmit(inputQuery);
              }}
              className="flex items-center gap-2"
            >
              <div className="relative flex-1">
                <input
                  type="text"
                  value={inputQuery}
                  onChange={(e) => setInputQuery(e.target.value)}
                  placeholder={isRecording ? "Listening to dictation..." : "Type custom query or ask help..."}
                  disabled={loading || isRecording}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-3.5 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-60"
                />
                
                {/* Voice Dictation Simulator Button */}
                <div className="absolute right-2 top-1/2 -translate-y-1/2">
                  {isRecording ? (
                    <button
                      type="button"
                      id="assistant-mic-active"
                      onClick={handleStopRecording}
                      className="p-1 rounded-lg text-rose-500 hover:bg-slate-800 transition animate-pulse"
                      title="Stop dictating"
                    >
                      <MicOff className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      id="assistant-mic-inactive"
                      onClick={handleStartRecording}
                      disabled={loading}
                      className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                      title="Dictate message"
                    >
                      <Mic className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Send Button */}
              <button
                type="submit"
                id="assistant-send-btn"
                disabled={loading || !inputQuery.trim() || isRecording}
                className="p-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-xl transition flex items-center justify-center shrink-0 shadow-lg shadow-indigo-650/25"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>

            {status === "listening" && (
              <p className="text-[9px] text-indigo-400 font-bold block animate-pulse mt-2 text-center">
                🎤 DICtATING LIVE SPEECH SESSION... CLICK MIC TO STOP & QUERY
              </p>
            )}
            {status === "processing" && (
              <p className="text-[9px] text-indigo-400 font-bold block animate-pulse mt-2 text-center">
                ⚡ CONSULTING GEMINI CORE DIRECTORY ENGINE...
              </p>
            )}
          </div>

        </div>
      )}
    </div>
  );
}
