import React, { useState, useEffect } from "react";
import { 
  Activity, 
  Bell, 
  Utensils, 
  Trash2, 
  Plus, 
  X, 
  AlertTriangle, 
  Check, 
  Heart, 
  Sparkles, 
  TrendingUp, 
  History, 
  Volume2, 
  VolumeX, 
  Search, 
  Sliders, 
  PlusCircle,
  Clock,
  ExternalLink
} from "lucide-react";
import { BloodSugarReading, ReadingType, AlarmConfig, AdvisorResponse } from "./types";
import { startMedicalAlarm, stopMedicalAlarm, playSoftChime } from "./utils/audio";
import GlucoseTrendChart from "./components/GlucoseTrendChart";

// Default/Initial mock data for patients to have an immediate visual showcase
const CURRENT_DATE_TIME = "2026-06-16T03:00:00-07:00";
const INITIAL_READINGS: BloodSugarReading[] = [
  {
    id: "log-1",
    value: 120,
    type: "fasting",
    timestamp: "2026-06-15T08:30:00",
    notes: "Woke up feeling fresh"
  },
  {
    id: "log-2",
    value: 194,
    type: "after_meal",
    timestamp: "2026-06-15T14:15:00",
    notes: "Had spicy Biryani and soft drink"
  },
  {
    id: "log-3",
    value: 112,
    type: "before_meal",
    timestamp: "2026-06-15T20:00:00",
    notes: "Before light lentil dinner"
  },
  {
    id: "log-4",
    value: 135,
    type: "random",
    timestamp: "2026-06-16T10:30:00",
    notes: "After morning short walk"
  }
];

export default function App() {
  // --- Persistent Local States ---
  const [readings, setReadings] = useState<BloodSugarReading[]>(() => {
    const saved = localStorage.getItem("diabetic_readings");
    return saved ? JSON.parse(saved) : INITIAL_READINGS;
  });

  const [patientName, setPatientName] = useState(() => {
    return localStorage.getItem("diabetic_patient_name") || "Ahmed Khan";
  });

  const [diabetesType, setDiabetesType] = useState(() => {
    return localStorage.getItem("diabetic_patient_type") || "Type 2 Diabetic";
  });

  const [alarmConfig, setAlarmConfig] = useState<AlarmConfig>(() => {
    const saved = localStorage.getItem("diabetic_alarm_cfg");
    return saved ? JSON.parse(saved) : {
      enabled: true,
      highThreshold: 180,
      type: "pulse",
      volume: 0.5
    };
  });

  // Target ranges state
  const [targetMin, setTargetMin] = useState(80);
  const [targetMax, setTargetMax] = useState(140);

  // --- App Action States ---
  const [newValue, setNewValue] = useState<string>("120");
  const [newType, setNewType] = useState<ReadingType>("before_meal");
  const [newNotes, setNewNotes] = useState<string>("");
  const [newTimestamp, setNewTimestamp] = useState<string>("2026-06-16T11:00");
  const [isAddingLog, setIsAddingLog] = useState<boolean>(false);
  const [isEditingProfile, setIsEditingProfile] = useState<boolean>(false);

  // --- Alarm Playback State ---
  const [isAlarmActive, setIsAlarmActive] = useState<boolean>(false);
  const [recentCheckedReading, setRecentCheckedReading] = useState<BloodSugarReading | null>(null);

  // --- Diet Search & Advisor Response state ---
  const [mealQuery, setMealQuery] = useState<string>("");
  const [isQueryingAI, setIsQueryingAI] = useState<boolean>(false);
  const [aiResponse, setAiResponse] = useState<AdvisorResponse | null>({
    status: "warning",
    summary: "Sehatmand khany sugar level ko normal rakhney mein madad kartay hain. Chawal aur maiday wali cheezon sy parhez karein aur hari sabziyon ka istamal barhayein.",
    summaryEnglish: "Eating healthy foods helps stabilize blood glucose. Cut down on white carbohydrates and integrate high-fiber green leafy vegetables regularly.",
    dos: [
      "Karelay aur tori ki sabzi khayein (Eat bitter gourd and squash)",
      "Rozana subah 30 mint walk lazmi karein (Aim for 30 minutes morning walks)",
      "Ziada paani piyain (Drink plenty of clean safe water)"
    ],
    donts: [
      "Cola drinks, meethay aur jam se mukammal parhez (Avoid processed juices, sugars, jams)",
      "Sufaid maida aur paratha (Avoid parathas and white flour items)"
    ],
    analysis: "Meetha aur high carbs khane se jism mein insulene par bojh barhta hai aur sugar fauran upar chali jati hai.",
    glycemicIndexImpact: "High",
    suggestedAlternatives: [
      "Chana chaat baghair meethi chatni ke (Chickpea salad without sweet chutney)",
      "Multigrain aata roti with spinach (Multigrain roti with spinach/palak)"
    ]
  });

  // Sync state modifications with LocalStorage
  useEffect(() => {
    localStorage.setItem("diabetic_readings", JSON.stringify(readings));
  }, [readings]);

  useEffect(() => {
    localStorage.setItem("diabetic_patient_name", patientName);
  }, [patientName]);

  useEffect(() => {
    localStorage.setItem("diabetic_patient_type", diabetesType);
  }, [diabetesType]);

  useEffect(() => {
    localStorage.setItem("diabetic_alarm_cfg", JSON.stringify(alarmConfig));
  }, [alarmConfig]);

  // Check the latest reading and auto-sound the alarm if it's high and alarms are enabled
  useEffect(() => {
    if (readings.length === 0) return;
    
    // Sort chronological to find the absolute newest logged reading
    const sorted = [...readings].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    const newest = sorted[0];

    // Trigger Alarm if newest value >= threshold AND alarm is globally enabled
    if (alarmConfig.enabled && newest.value >= alarmConfig.highThreshold) {
      if (!isAlarmActive || recentCheckedReading?.id !== newest.id) {
        setIsAlarmActive(true);
        setRecentCheckedReading(newest);
        startMedicalAlarm(alarmConfig.type, alarmConfig.volume);
      }
    } else {
      // If latest reading falls below, allow auto stop or keep silent
      if (isAlarmActive && (!alarmConfig.enabled || newest.value < alarmConfig.highThreshold)) {
        handleStopAlarm();
      }
    }
  }, [readings, alarmConfig]);

  // Handle addition of a new Glucose Log
  const handleAddReading = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(newValue);
    if (!val || isNaN(val) || val <= 0) {
      alert("Baraye maharbani sahi sugar level likhein (Please enter a valid sugar level)!");
      return;
    }

    const newReading: BloodSugarReading = {
      id: "log-" + Date.now(),
      value: val,
      type: newType,
      timestamp: new Date(newTimestamp).toISOString() || new Date().toISOString(),
      notes: newNotes.trim() || undefined
    };

    const updatedReadings = [newReading, ...readings];
    setReadings(updatedReadings);
    
    // Reset inputs
    setNewValue("120");
    setNewNotes("");
    setIsAddingLog(false);

    // Play visual & sound cues
    playSoftChime();

    // Check instantly for immediate alarm trigger feedback
    if (alarmConfig.enabled && val >= alarmConfig.highThreshold) {
      setIsAlarmActive(true);
      setRecentCheckedReading(newReading);
      startMedicalAlarm(alarmConfig.type, alarmConfig.volume);
    }
  };

  // Delete reading log
  const handleDeleteReading = (id: string) => {
    const isLatest = readings.find(r => r.id === id);
    setReadings(readings.filter(r => r.id !== id));
    if (isAlarmActive && recentCheckedReading?.id === id) {
      handleStopAlarm();
    }
  };

  // Stop the screaming buzzer
  const handleStopAlarm = () => {
    setIsAlarmActive(false);
    stopMedicalAlarm();
  };

  // Perform temporary manually triggered Audio Tests
  const handleToggleTestAlarm = () => {
    if (isAlarmActive) {
      handleStopAlarm();
    } else {
      setIsAlarmActive(true);
      startMedicalAlarm(alarmConfig.type, alarmConfig.volume);
    }
  };

  // Request high-quality custom nutritional support from Gemini Proxy Endpoint
  const getDietSuggestions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealQuery.trim()) {
      alert("Sawal likhein ya koi khana darj karein (Please input a query or a food item)!");
      return;
    }

    setIsQueryingAI(true);
    try {
      const response = await fetch("/api/suggestions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recentReadings: readings.slice(0, 5),
          mealDetailsToAnalyze: mealQuery,
          dailySugarGoal: { min: targetMin, max: targetMax }
        }),
      });

      if (!response.ok) {
        throw new Error("Proxy response failed");
      }

      const data = await response.json();
      setAiResponse(data);
    } catch (err: any) {
      console.error(err);
      // Construct a safe, localized diagnostic failure response gracefully
      setAiResponse({
        status: "warning",
        summary: "Mausam ya server me khata ki wajah se AI mashwara nahi de saka, braye meharbani thora intezar ke baad dobarah check farmayen.",
        summaryEnglish: "Could not request live advice from the server at this time. Please retry shortly.",
        dos: ["Keera, karela, gobhi jesi sabziyon ka salad khayen", "Pani zyada piyen"],
        donts: ["Mithaas aur fast food se mukammal parhez"],
        analysis: "Server connection low. Direct diabetic guidelines are active.",
        glycemicIndexImpact: "Medium",
        suggestedAlternatives: ["Multigrain Roti", "Lemon water without sweetener"]
      });
    } finally {
      setIsQueryingAI(false);
    }
  };

  // Quick stats computed
  const averageGlucose = readings.length > 0
    ? Math.round(readings.reduce((acc, r) => acc + r.value, 0) / readings.length)
    : 0;

  // Find the absolute highest reading logged
  const peakReading = readings.length > 0
    ? Math.max(...readings.map(r => r.value))
    : 0;

  // Evaluate the health status of active elements
  const newestReading = readings.length > 0 
    ? [...readings].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0]
    : null;

  const currentStatus = newestReading 
    ? newestReading.value >= alarmConfig.highThreshold 
      ? "HIGH ALERT" 
      : newestReading.value < targetMin 
        ? "LOW SUGAR" 
        : "NORMAL"
    : "NO LOGS";

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col font-sans text-slate-800" id="main-applet-root">
      
      {/* Visual Hazard Overlay for Alarms */}
      {isAlarmActive && (
        <div className="bg-rose-600 text-white font-sans px-4 py-3 flex items-center justify-between text-sm animate-pulse sticky top-0 z-50 shadow-md">
          <div className="flex items-center gap-3">
            <span className="p-1 px-2.5 bg-white/20 text-white rounded-full font-bold text-xs uppercase animate-bounce">
              ALARM ON!
            </span>
            <p className="font-semibold text-xs md:text-sm">
              🚨 <span className="font-bold underline">WARNING</span>: Blood sugar level is elevated above safe system parameters! ({newestReading?.value} mg/dL). Take insulin, drink water, or speak with doctors.
            </p>
          </div>
          <button 
            id="stop-alarm-alert"
            onClick={handleStopAlarm}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-white text-rose-700 hover:bg-rose-50 rounded-full font-bold transition transform active:scale-95 shadow-inner"
          >
            <VolumeX className="w-4 h-4" /> Stop Alarm 
          </button>
        </div>
      )}

      {/* Top Header Grid Area */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-8 flex-shrink-0" id="header-navbar">
        <div className="flex items-center gap-2 md:gap-3">
          <div className="w-10 h-10 bg-rose-500 rounded-2xl flex items-center justify-center text-white font-bold text-xl tracking-wider shadow-sm transition-transform hover:scale-105">
            S
          </div>
          <div className="flex flex-col">
            <span className="text-sm md:text-lg font-black tracking-tight text-slate-800 uppercase flex items-center gap-1.5">
              SugarTrack <span className="text-rose-500 font-bold">Pro</span>
            </span>
            <span className="text-[9px] text-slate-400 font-bold tracking-wider -mt-1 block">BENTO PATIENT HUB</span>
          </div>
        </div>

        {/* Dynamic Patient Information Edit Option */}
        <div className="flex items-center gap-3">
          {isEditingProfile ? (
            <form 
              onSubmit={(e) => { e.preventDefault(); setIsEditingProfile(false); }} 
              className="flex items-center gap-2 bg-slate-100 p-1 px-2 rounded-xl border border-slate-200"
            >
              <input 
                type="text" 
                value={patientName} 
                onChange={(e) => setPatientName(e.target.value)} 
                placeholder="Patient Name"
                className="bg-white border-0 text-xs px-2 py-1 rounded w-24 md:w-32 font-semibold text-slate-800 focus:ring-1 focus:ring-rose-500" 
              />
              <select 
                value={diabetesType} 
                onChange={(e) => setDiabetesType(e.target.value)}
                className="bg-white border-0 text-[10px] p-1 rounded font-medium text-slate-600 focus:ring-1 focus:ring-rose-500"
              >
                <option value="Type 2 Diabetic">Type 2 Diabetic</option>
                <option value="Type 1 Diabetic">Type 1 Diabetic</option>
                <option value="Gestational Patient">Gestational</option>
                <option value="Pre-Diabetic">Pre-Diabetic</option>
              </select>
              <button 
                type="submit" 
                className="bg-emerald-500 text-white rounded-md p-1 hover:bg-emerald-600 transition"
                title="Save Info"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-end cursor-pointer group" onClick={() => setIsEditingProfile(true)} title="Tap to Edit Profile Info">
                <span className="text-xs md:text-sm font-semibold text-slate-800 group-hover:text-rose-500 group-hover:underline transition duration-150">
                  {patientName} 📝
                </span>
                <span className="text-[10px] text-slate-500 font-medium">
                  {diabetesType}
                </span>
              </div>
              <div 
                onClick={() => setIsEditingProfile(true)}
                className="w-9 h-9 bg-slate-200/80 hover:bg-slate-300 rounded-full border-2 border-white shadow-sm flex items-center justify-center font-bold text-slate-700 text-xs cursor-pointer transition"
              >
                {patientName.charAt(0).toUpperCase()}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Beautifully Arranged Bento Grid Dashboard layout */}
      <main className="flex-grow p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6" id="bento-grid-dashboard">
        
        {/* BENTO CARD 1: Current State & Medical Level Meter */}
        <section className="md:col-span-4 bg-white border border-slate-200 rounded-[2rem] p-6 shadow-sm flex flex-col justify-between transition duration-200 hover:shadow-md hover:border-slate-300" id="current-sugar-meter-card">
          <div className="flex justify-between items-start mb-2">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Current Glucose State</span>
              <span className="text-xs text-slate-500">Aakhri bar logged value</span>
            </div>
            
            <span className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide shadow-xs ${
              currentStatus === "HIGH ALERT" 
                ? "bg-rose-50 text-rose-600 animate-pulse border border-rose-100" 
                : currentStatus === "LOW SUGAR"
                  ? "bg-amber-100 text-amber-700 border border-amber-200"
                  : currentStatus === "NORMAL"
                    ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                    : "bg-slate-100 text-slate-500"
            }`}>
              {currentStatus === "HIGH ALERT" ? "⚠️ HIGH ALERT" : currentStatus}
            </span>
          </div>

          <div className="flex-grow flex flex-col items-center justify-center py-6">
            <div className="text-7xl md:text-8xl font-black text-slate-800 tracking-tighter flex items-baseline">
              {newestReading ? newestReading.value : "--"}
              <span className="text-lg text-slate-400 font-semibold ml-1">mg/dL</span>
            </div>
            <div className="text-xs text-slate-400 mt-1 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {newestReading ? (
                <span>
                  Logged {new Date(newestReading.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({newestReading.type.replace("_", " ")})
                </span>
              ) : (
                "Koi value darj nahi hai"
              )}
            </div>
          </div>

          <div className="mt-2 text-xs">
            {newestReading && newestReading.value >= alarmConfig.highThreshold ? (
              <div className="p-3.5 bg-rose-50 text-rose-700 rounded-2xl border border-rose-100 font-medium">
                <div className="flex gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse mt-0.5 flex-shrink-0"></div>
                  <p className="leading-relaxed">
                    Sufaid roti, chawal aur sugar sy door rahain. Paani peeyain, halqi walk karain aur mualij sy madad baraye maharbani jald lein.
                  </p>
                </div>
              </div>
            ) : newestReading && newestReading.value < targetMin ? (
              <div className="p-3.5 bg-amber-50 text-amber-700 rounded-2xl border border-amber-100 font-medium">
                <div className="flex gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse mt-0.5 flex-shrink-0"></div>
                  <p className="leading-relaxed">
                    Sugar levels kam hain. Koi meethi cheez ya khajoor khayein aur sugar level dobara check karein.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3.5 bg-emerald-50 text-emerald-700 rounded-2xl border border-emerald-100 font-medium">
                <div className="flex gap-2">
                  <span className="text-emerald-500">✨</span>
                  <p className="leading-relaxed">
                    Aap ki sugar filhal normal lag rahi hai. Sehatmand khorak aur walk jariya rakhein sahi nayej k liye.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* BENTO CARD 2: Interactive Statistics Trend Chart */}
        <section className="md:col-span-8 bg-white border border-slate-200 rounded-[2rem] p-6 shadow-sm transition duration-200 hover:shadow-md" id="trend-analysis-bento">
          <GlucoseTrendChart 
            readings={readings} 
            highThreshold={alarmConfig.highThreshold} 
          />
        </section>

        {/* BENTO CARD 3: Professional High Alarm Config Settings */}
        <section className="md:col-span-4 bg-slate-900 rounded-[2rem] p-6 shadow-lg text-white flex flex-col justify-between transition duration-200 hover:scale-[1.01]" id="alarm-hub-settings-card">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">🚨 EMERGENCY ALARM SYSTEM</span>
              <span className={`h-2.5 w-2.5 rounded-full ${alarmConfig.enabled ? "bg-rose-500 animate-ping" : "bg-slate-600"}`}></span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-5">
              Agar aapki sugar level tay kardah limit se upar jati hai, to khudkaar alarm baj kr aapko alert karega.
            </p>

            {/* Threshold limit setting */}
            <div className="bg-white/5 p-4 rounded-2xl mb-4 border border-white/10">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wide mb-1">
                Trigger limit (mg/dL) - Iske bad alarm baje:
              </label>
              <div className="flex items-center justify-between">
                <input 
                  type="number" 
                  value={alarmConfig.highThreshold}
                  onChange={(e) => setAlarmConfig({
                    ...alarmConfig,
                    highThreshold: parseInt(e.target.value) || 180
                  })}
                  className="bg-transparent text-2xl font-black text-rose-400 border-0 p-0 focus:outline-none focus:ring-0 max-w-24"
                />
                <span className="text-xs text-slate-400 font-semibold bg-white/10 p-1 px-2.5 rounded-lg">
                  Standard Level: 180
                </span>
              </div>
            </div>

            {/* Sound profile customization */}
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                  Alarm Voice Theme (Siren Sound Type)
                </label>
                <select
                  value={alarmConfig.type}
                  onChange={(e) => setAlarmConfig({
                    ...alarmConfig,
                    type: e.target.value as any
                  })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl text-xs p-2 text-white font-medium focus:ring-1 focus:ring-rose-500 focus:outline-none focus:border-rose-500"
                >
                  <option value="pulse" className="text-slate-900">Rhythmic Clinical Pulse (Siren)</option>
                  <option value="beep" className="text-slate-900">Short Cardiac Beep</option>
                  <option value="vintage" className="text-slate-900">Sawtooth Vintage Alert</option>
                  <option value="synthesizer" className="text-slate-900">Sine Wave Synthesizer Chime</option>
                </select>
              </div>

              {/* Volume scale bar */}
              <div>
                <div className="flex justify-between text-[10px] text-slate-400 font-bold uppercase mb-1">
                  <span>Volume: {Math.round(alarmConfig.volume * 100)}%</span>
                  <span>Safety Chime</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="1" 
                  step="0.1" 
                  value={alarmConfig.volume}
                  onChange={(e) => setAlarmConfig({
                    ...alarmConfig,
                    volume: parseFloat(e.target.value)
                  })}
                  className="w-full accent-rose-500 bg-white/20 h-1.5 rounded-lg cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-2">
            <div className="flex items-center justify-between bg-white/5 p-3 rounded-2xl border border-white/5">
              <span className="text-xs font-bold text-slate-200">System Alert Active</span>
              <button
                onClick={() => setAlarmConfig({ ...alarmConfig, enabled: !alarmConfig.enabled })}
                className={`w-12 h-6 rounded-full flex items-center transition-colors duration-250 p-0.5 focus:outline-none ${
                  alarmConfig.enabled ? "bg-rose-500 justify-end" : "bg-slate-700 justify-start"
                }`}
              >
                <div className="w-5 h-5 bg-white rounded-full shadow-md"></div>
              </button>
            </div>

            {/* Quick Demo Audios Button */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleToggleTestAlarm}
                className="w-full bg-white/10 hover:bg-white/15 text-white py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95"
              >
                {isAlarmActive ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-rose-400" /> Stop Test
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-rose-400 animate-pulse" /> Test Alarm Sound
                  </>
                )}
              </button>

              <button
                onClick={playSoftChime}
                className="w-full bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1 transition active:scale-95 border border-white/5"
              >
                🔔 Gentle Chime
              </button>
            </div>
          </div>
        </section>

        {/* BENTO CARD 4: Live AI Nutrition & Specialized Diet Advisor */}
        <section className="md:col-span-8 bg-white border border-slate-200 rounded-[2rem] p-6 shadow-sm overflow-hidden flex flex-col justify-between transition duration-200 hover:shadow-md" id="ai-nutrition-advisor-card">
          
          <div>
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-4 gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-emerald-600 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">
                    AI Diabetic Nutritionist <span className="text-slate-400 font-normal">| Diet Plan & Foods</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Ask Gemini what to eat or log a potential meal to test Glycemic Index safety impact instantly.
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-1.5 self-start">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase">GLYCEMIC LOAD:</span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                  aiResponse?.glycemicIndexImpact === "High" 
                    ? "bg-rose-50 text-rose-600 border-rose-100" 
                    : aiResponse?.glycemicIndexImpact === "Medium"
                      ? "bg-amber-50 text-amber-600 border-amber-150"
                      : "bg-emerald-50 text-emerald-600 border-emerald-100"
                }`}>
                  {aiResponse?.glycemicIndexImpact || "Low"}
                </span>
              </div>
            </div>

            {/* Input Form to query the Gemini Advisor */}
            <form onSubmit={getDietSuggestions} className="mb-5">
              <div className="relative flex items-center">
                <input 
                  type="text"
                  placeholder="Apna khana likhein, maslan: 'Sufaid chawal aur karelay ke salan ka kaisa asar hoga?' or 'Paratha option'..."
                  value={mealQuery}
                  onChange={(e) => setMealQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 hover:border-slate-300 focus:border-slate-400 rounded-2xl py-3 pl-4 pr-32 text-xs md:text-sm text-slate-800 outline-none focus:ring-0 placeholder:text-slate-400 transition"
                  id="meal-query-input"
                />
                <button
                  type="submit"
                  disabled={isQueryingAI || !mealQuery.trim()}
                  className="absolute right-2 px-4 py-1.5 bg-emerald-555 bg-slate-900 border border-transparent text-white font-bold text-xs rounded-xl hover:bg-slate-800 transition transform active:scale-98 disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isQueryingAI ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Soch raha hai...
                    </>
                  ) : (
                    <>
                      <Utensils className="w-3.5 h-3.5" /> Analyze Meal
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Bento Inner response results */}
            {aiResponse && (
              <div className="space-y-4">
                
                {/* Visual side-by-side Bento recommendation tiles */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Dos / Recommended */}
                  <div className="bg-emerald-50/50 rounded-2xl p-4 border border-emerald-100/60 hover:bg-emerald-50/70 transition">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xl">🥗</span>
                      <h4 className="font-extrabold text-xs text-emerald-800 uppercase tracking-wider">Kya Khaen (Recommended/Dos):</h4>
                    </div>
                    <ul className="space-y-1.5">
                      {aiResponse.dos.map((item, idx) => (
                        <li key={idx} className="text-xs text-slate-700 flex items-start gap-1.5">
                          <span className="text-emerald-500 font-bold mt-0.5">✓</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Donts / Avoid */}
                  <div className="bg-rose-50/40 rounded-2xl p-4 border border-rose-100/50 hover:bg-rose-50/60 transition">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xl">🍰</span>
                      <h4 className="font-extrabold text-xs text-rose-800 uppercase tracking-wider">Kisse Perhez Karein (Avoid Today/Donts):</h4>
                    </div>
                    <ul className="space-y-1.5">
                      {aiResponse.donts.map((item, idx) => (
                        <li key={idx} className="text-xs text-slate-700 flex items-start gap-1.5">
                          <span className="text-rose-400 font-bold mt-0.5">✕</span>
                          <span className="underline decoration-rose-100 decoration-2 font-medium">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Narrative clinical advisory statement */}
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                  <h4 className="text-[10px] uppercase font-extrabold text-slate-400 mb-1 tracking-wider">Clinical Guidance Summary (Roman Urdu / English)</h4>
                  <p className="text-xs text-slate-700 font-semibold leading-relaxed mb-1.5 italic">
                    "{aiResponse.summary}"
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed border-t border-slate-200/50 pt-1.5">
                    {aiResponse.summaryEnglish}
                  </p>
                  {aiResponse.analysis && (
                    <div className="mt-2.5 text-[11px] text-slate-600 bg-white p-2.5 rounded-xl border border-slate-200/80">
                      <span className="font-bold text-slate-800 text-xs">Ahem Nuqta (Analysis): </span>{aiResponse.analysis}
                    </div>
                  )}
                </div>

                {/* Recommended healthy swap suggestions block */}
                <div>
                  <h4 className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider mb-2">
                    Diabetes Safe Food Swaps (Behtareen Badbaal)
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {aiResponse.suggestedAlternatives.map((alt, idx) => (
                      <span 
                        key={idx} 
                        className="bg-sky-50 text-sky-800 hover:bg-sky-100 font-medium text-xs px-3 py-1 rounded-full border border-sky-100/60 transition cursor-default flex items-center gap-1"
                      >
                        🌾 {alt}
                      </span>
                    ))}
                  </div>
                </div>

              </div>
            )}
          </div>
          
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span>💡 Quick tip: Subah khaali pait check karain or log karain.</span>
            <span className="hidden sm:inline">Made with Google Gemini Flash AI</span>
          </div>
        </section>

        {/* BENTO CARD 5: 24h Stats and Quick Controls Card */}
        <section className="md:col-span-4 bg-emerald-500 rounded-[2rem] p-6 text-white flex flex-col justify-between shadow-md relative overflow-hidden transition duration-200 hover:shadow-lg hover:scale-[1.01]" id="quick-stats-card-widget">
          {/* Decorative background visual blob */}
          <div className="absolute -right-10 -bottom-10 w-32 h-32 bg-emerald-400/30 rounded-full blur-2xl"></div>
          
          <div>
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-extrabold opacity-90 uppercase tracking-widest">Average (24h)</span>
              <Activity className="w-4 h-4 opacity-75 animate-bounce" />
            </div>
            
            <div className="my-4">
              <div className="text-6xl font-black">{averageGlucose || "--"}</div>
              <p className="text-xs opacity-90 font-medium mt-1">
                mg/dL ({averageGlucose >= 80 && averageGlucose <= 140 ? "Shukar hai normal hai" : averageGlucose > 140 ? "Limit se thori upar hai" : "Logs create karein"})
              </p>
            </div>
          </div>

          <div className="space-y-4 z-10">
            <div className="bg-white/10 p-3 rounded-2xl text-xs border border-white/5 space-y-1">
              <div className="flex justify-between">
                <span className="opacity-80">Total logs:</span>
                <span className="font-bold">{readings.length} entries</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-80">Peak highest:</span>
                <span className="font-bold text-rose-200">{peakReading} mg/dL</span>
              </div>
            </div>

            <button 
              onClick={() => setIsAddingLog(!isAddingLog)}
              className="w-full bg-white text-emerald-600 hover:bg-emerald-50 py-3 rounded-2xl font-black text-xs md:text-sm tracking-wide shadow-md transition transform active:scale-95 flex items-center justify-center gap-1.5"
            >
              {isAddingLog ? (
                <>
                  <X className="w-4 h-4" /> Close Form
                </>
              ) : (
                <>
                  <PlusCircle className="w-4 h-4" /> Add Sugar Log (+)
                </>
              )}
            </button>
          </div>
        </section>

      </main>

      {/* Slide-out or Dropdown Interactive Log Entry Sheet */}
      {isAddingLog && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4" id="add-reading-modal">
          <div className="bg-white rounded-[2rem] max-w-md w-full p-6 md:p-8 shadow-2xl relative border border-slate-100 transition duration-300">
            
            <button 
              onClick={() => setIsAddingLog(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1.5 bg-slate-50 hover:bg-slate-150 rounded-full transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-5 flex items-center gap-2">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 flex items-center justify-center">
                <Activity className="w-6 h-6 text-rose-500" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-slate-800">Log New Sugar Reading</h3>
                <p className="text-xs text-slate-400">Apni sugar level baraye meharbani darj karein</p>
              </div>
            </div>

            <form onSubmit={handleAddReading} className="space-y-4">
              
              {/* Glucose Input */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Sugar Value Level (mg/dL):
                </label>
                <div className="relative flex items-center">
                  <input 
                    type="number"
                    required
                    min="10"
                    max="600"
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    placeholder="120"
                    className="w-full bg-slate-50 border border-slate-200 focus:border-rose-400 rounded-xl p-3 text-lg font-black text-slate-800 outline-none"
                    autofocus
                  />
                  <span className="absolute right-4 text-xs font-bold text-slate-400 uppercase tracking-widest">
                    mg/dL
                  </span>
                </div>
              </div>

              {/* Time category options selectors */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Kab check kiya? (Reading Context / Type):
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: "fasting", label: "Nihar Mu / Fasting (Khaali Pait)" },
                    { value: "before_meal", label: "Khane Se Pehle (Before Meal)" },
                    { value: "after_meal", label: "Khane Se Baad (After Meal)" },
                    { value: "random", label: "Random (Kisi bhi waqt)" }
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setNewType(opt.value as ReadingType)}
                      className={`p-2.5 text-left rounded-xl border text-[11px] font-bold transition flex flex-col justify-between ${
                        newType === opt.value 
                          ? "bg-rose-50 border-rose-400 text-rose-800" 
                          : "bg-white border-slate-200 hover:bg-slate-50 text-slate-600"
                      }`}
                    >
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Timestamp value */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Date and Time:
                </label>
                <input 
                  type="datetime-local"
                  required
                  value={newTimestamp}
                  onChange={(e) => setNewTimestamp(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-rose-400 rounded-xl p-2.5 text-xs text-slate-700 font-medium"
                />
              </div>

              {/* General meal notes details */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Sawal ya Notes (Khane me kya khaya, medicines etc.):
                </label>
                <textarea 
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="e.g. Aaj dawat thi ya insulin 10 units li thi..."
                  rows={2}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-rose-400 rounded-xl p-3 text-xs text-slate-700 outline-none"
                />
              </div>

              {/* Action Submit */}
              <button
                type="submit"
                className="w-full bg-rose-500 hover:bg-rose-600 text-white font-bold py-3 rounded-xl transition shadow-lg shadow-rose-700/10 text-xs md:text-sm tracking-wide uppercase mt-2 active:scale-[0.99]"
              >
                Log Glucose Reading & Check Warnings
              </button>

            </form>
          </div>
        </div>
      )}

      {/* Historical Logs List Container */}
      <section className="max-w-7xl w-full mx-auto p-4 md:p-6 lg:p-8 pt-0" id="historical-logs-section">
        <div className="bg-white border border-slate-200 rounded-[2.5rem] p-6 md:p-8 shadow-xs">
          
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-3">
            <div>
              <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                <History className="w-5 h-5 text-rose-550" />
                Blood Sugar Logs History <span className="text-slate-400 font-normal">| Sugar Ka Record</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage, audit, and track records logged in your dynamic device browser cache storage.
              </p>
            </div>

            <div className="flex gap-2">
              <button 
                onClick={() => {
                  if (confirm("Kya aap tamam data saaf krna chahte hain? (Clear all logs?)")) {
                    setReadings([]);
                    handleStopAlarm();
                  }
                }}
                className="text-xs font-bold text-rose-600 bg-rose-50/50 hover:bg-rose-50 px-3.5 py-2 rounded-xl transition flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear All Record
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            {readings.length === 0 ? (
              <div className="text-center py-12 text-slate-400 border border-dashed border-slate-100 rounded-2xl bg-slate-50/50">
                <p className="text-sm font-medium">Koi sugar history record nahi mila.</p>
                <p className="text-xs mt-1">Naya record uper diye gaye green button "Add Sugar Log" se shuru karein.</p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse font-sans text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Date & Time</th>
                    <th className="py-3 px-4">Glucose Level (mg/dL)</th>
                    <th className="py-3 px-4">Context Type</th>
                    <th className="py-3 px-4">Status & Alarms</th>
                    <th className="py-3 px-4">Patient Meal / Activity Notes</th>
                    <th className="py-3 px-4 text-right">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-slate-700">
                  {readings.map((reading) => {
                    const isHigh = reading.value >= alarmConfig.highThreshold;
                    const dateObj = new Date(reading.timestamp);
                    const isLow = reading.value < targetMin;

                    return (
                      <tr 
                        key={reading.id} 
                        className={`hover:bg-slate-50/80 transition duration-150 ${
                          isHigh ? "bg-rose-50/20" : isLow ? "bg-amber-50/20" : ""
                        }`}
                      >
                        <td className="py-3.5 px-4 font-semibold text-slate-600 whitespace-nowrap">
                          {isNaN(dateObj.getTime()) 
                            ? "Unknown" 
                            : dateObj.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) +
                              " - " +
                              dateObj.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
                          }
                        </td>
                        <td className="py-3.5 px-4 font-black text-slate-800 text-sm">
                          <span className={`inline-block px-2.5 py-1 rounded-lg ${
                            isHigh 
                              ? "bg-rose-100 text-rose-700 font-bold" 
                              : isLow 
                                ? "bg-amber-100 text-amber-700 font-bold" 
                                : "text-slate-800"
                          }`}>
                            {reading.value} <span className="text-[10px] font-normal">mg/dL</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-500 capitalize">
                          {reading.type.replace("_", " ")}
                        </td>
                        <td className="py-3.5 px-4">
                          {isHigh ? (
                            <span className="inline-flex items-center gap-1 text-[10px] bg-rose-50 text-rose-600 font-bold px-2 py-0.5 rounded-full border border-rose-100">
                              🚨 Suffer Alarm Alert
                            </span>
                          ) : isLow ? (
                            <span className="inline-flex items-center gap-1 text-[10px] bg-amber-55 bg-amber-50 text-amber-700 font-bold px-2 py-0.5 rounded-full border border-amber-100">
                              ⚠️ Low Sugar Limit
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-600 font-bold px-2 py-0.5 rounded-full border border-emerald-100">
                              ✓ Safe Normal
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 font-medium italic truncate max-w-xs" title={reading.notes}>
                          {reading.notes ? `"${reading.notes}"` : "--"}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => handleDeleteReading(reading.id)}
                            className="bg-slate-100 text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-2 rounded-lg transition"
                            title="Delete Reading"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </section>

      {/* Footer bar */}
      <footer className="py-6 mt-auto bg-white border-t border-slate-200 text-center text-xs text-slate-400">
        <p className="font-semibold text-slate-500">🇵🇰 Diabetic Blood Sugar Tracker & advisor Assistant</p>
        <p className="text-[10px] mt-1 text-slate-400 font-medium">
          Note: This program is an assistant advisor and does not substitute medical opinions of qualified doctors.
        </p>
      </footer>

    </div>
  );
}
