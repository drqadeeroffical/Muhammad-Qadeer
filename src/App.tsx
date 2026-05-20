import React, { useState, useEffect, useMemo, useRef } from "react";
import { 
  Database, 
  Search, 
  Lock, 
  Plus, 
  Trash2, 
  Edit, 
  Zap, 
  User, 
  AlertCircle, 
  Eye, 
  Info, 
  X, 
  ArrowRight,
  BarChart3, 
  Filter, 
  LogOut, 
  Check,
  Heart,
  History,
  Smartphone,
  ChevronRight,
  ShieldCheck,
  Wifi,
  Signal,
  Battery,
  AlertOctagon,
  Copy,
  Clock,
  Sparkles,
  SearchCode
} from "lucide-react";
import { Medicine, generate5000Medicines } from "./medicinesData";
import { motion, AnimatePresence } from "motion/react";

// Simulated user interface
interface GoogleUser {
  email: string;
  name: string;
  photoUrl: string;
}

const ADMIN_EMAIL = "drmalikmuhammmadqadeerqadeer@gmail.com";
const ADMIN_PASSWORD = "Malik@786";

export default function App() {
  // Mobile Frame States
  const [deviceTime, setDeviceTime] = useState("12:00 PM");
  const [batteryLevel] = useState(88);
  const [signalStrength] = useState("5G");
  
  // App Core States
  const [allMedicines, setAllMedicines] = useState<Medicine[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchTab, setSearchTab] = useState<"BRAND" | "FORMULA" | "COMPANY">("BRAND");
  const [selectedMed, setSelectedMed] = useState<Medicine | null>(null);
  
  // Active Navigation Tab: "home" | "search"
  const [activeNavTab, setActiveNavTab] = useState<"home" | "search">("home");

  // Search metrics
  const [searchTimeMs, setSearchTimeMs] = useState(0);
  const [searchCount, setSearchCount] = useState(0);

  // Authentication states
  // Google User
  const [loggedInUser, setLoggedInUser] = useState<GoogleUser | null>(null);
  const [showGoogleLogin, setShowGoogleLogin] = useState(false);
  
  // Hidden Admin Login Controls
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminError, setAdminError] = useState("");
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  
  // Taps counter for hidden admin (5 taps trigger)
  const [titleTaps, setTitleTaps] = useState(0);
  const [tapTimer, setTapTimer] = useState<NodeJS.Timeout | null>(null);

  // Search History & Saved Favorites (Synced offline)
  const [favorites, setFavorites] = useState<string[]>([]);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);

  // CRUD Forms
  const [showCrudModal, setShowCrudModal] = useState(false);
  const [crudAction, setCrudAction] = useState<"add" | "edit">("add");
  const [crudForm, setCrudForm] = useState<Partial<Medicine>>({
    brandName: "",
    genericName: "",
    strength: "",
    manufacturer: "",
    category: "",
    uses: "",
    sideEffects: "",
    dosageInfo: ""
  });
  const [crudError, setCrudError] = useState("");
  
  // Alert/Notifications toast banner simulated in status
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Initialize Clock & Secure state recovery
  useEffect(() => {
    // Clock tick
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = now.getMinutes();
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12; // the hour '0' should be '12'
      const minStr = minutes < 10 ? '0' + minutes : minutes;
      setDeviceTime(`${hours}:${minStr} ${ampm}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, []);

  // Offline preloading simulation of 10,000+ medicines
  useEffect(() => {
    // Check localStorage (AsyncStorage simulator)
    const savedDb = localStorage.getItem("pharmadex_pk_db_10k");
    const savedUser = localStorage.getItem("pharmadex_pk_user");
    const savedAdmin = localStorage.getItem("pharmadex_pk_admin_active");
    const savedFavs = localStorage.getItem("pharmadex_pk_favorites");
    const savedHistory = localStorage.getItem("pharmadex_pk_history");

    if (savedUser) {
      try {
        setLoggedInUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem("pharmadex_pk_user");
      }
    }

    if (savedAdmin === "true") {
      setIsAdminLoggedIn(true);
    }

    if (savedFavs) {
      try {
        setFavorites(JSON.parse(savedFavs));
      } catch (e) {}
    }

    if (savedHistory) {
      try {
        setSearchHistory(JSON.parse(savedHistory));
      } catch (e) {}
    }

    if (savedDb) {
      try {
        const parsed = JSON.parse(savedDb);
        setAllMedicines(parsed);
      } catch (err) {
        preloadDatabase();
      }
    } else {
      preloadDatabase();
    }
  }, []);

  // Set up 10,025 database seed
  const preloadDatabase = () => {
    const data = generate5000Medicines(); // Generates 10025 entries procedurally
    setAllMedicines(data);
    localStorage.setItem("pharmadex_pk_db_10k", JSON.stringify(data));
    showToast(`SQLite database offline-seeded. 10,025 items indexed successfully.`);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Title logo 5-tap secure sequence helper
  const handleTitleTap = () => {
    if (tapTimer) clearTimeout(tapTimer);
    
    const nextCount = titleTaps + 1;
    setTitleTaps(nextCount);
    
    // Reset tap chain after 2 seconds of inactivity
    const resetTimer = setTimeout(() => {
      setTitleTaps(0);
    }, 2000);
    setTapTimer(resetTimer);

    if (nextCount === 5) {
      setTitleTaps(0);
      showToast("🔐 Secure Portal Entry Triggered");
      setShowAdminLogin(true);
      setAdminEmail("");
      setAdminPassword("");
      setAdminError("");
    }
  };

  // Normal user simulated Google Authentication flow (with simulated Expo AuthSession)
  const handleGoogleSignInSimulate = (email: string, name: string) => {
    const user: GoogleUser = {
      email,
      name,
      photoUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(name)}`
    };
    setLoggedInUser(user);
    localStorage.setItem("pharmadex_pk_user", JSON.stringify(user));
    setShowGoogleLogin(false);
    showToast(`Signed in successfully as ${name}`);
  };

  const handleGoogleSignOut = () => {
    setLoggedInUser(null);
    localStorage.removeItem("pharmadex_pk_user");
    showToast("Signed out of Google account");
  };

  // Secure Admin Authentication
  const handleAdminSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminEmail.trim() === ADMIN_EMAIL && adminPassword === ADMIN_PASSWORD) {
      setIsAdminLoggedIn(true);
      localStorage.setItem("pharmadex_pk_admin_active", "true");
      setShowAdminLogin(false);
      showToast("🔧 Admin access verified successfully!");
    } else {
      setAdminError("Invalid credentials");
    }
  };

  const handleAdminSignOut = () => {
    setIsAdminLoggedIn(false);
    localStorage.removeItem("pharmadex_pk_admin_active");
    showToast("Admin session terminated securely");
  };

  // Super fast client-side searching matching offline storage behavior
  const filteredList = useMemo(() => {
    const start = performance.now();
    const query = searchQuery.trim().toLowerCase();
    
    if (!query) {
      setSearchTimeMs(0);
      setSearchCount(0);
      return [];
    }

    let results: Medicine[] = [];
    if (searchTab === "BRAND") {
      results = allMedicines.filter(m => m.brandName.toLowerCase().startsWith(query) || m.brandName.toLowerCase().includes(query));
    } else if (searchTab === "FORMULA") {
      results = allMedicines.filter(m => m.genericName.toLowerCase().includes(query));
    } else if (searchTab === "COMPANY") {
      results = allMedicines.filter(m => m.manufacturer.toLowerCase().includes(query));
    }

    // Limit to 200 matching records for screen rendering efficiency (typical of SQLite LIMIT)
    const limitedResults = results.slice(0, 150);
    const end = performance.now();
    setSearchTimeMs(end - start);
    setSearchCount(results.length);

    return limitedResults;
  }, [searchQuery, searchTab, allMedicines]);

  // Append items to query history
  const handleRecordSearchHistory = (query: string) => {
    if (!query.trim()) return;
    const cleanQuery = query.trim();
    const updated = [cleanQuery, ...searchHistory.filter(q => q.toLowerCase() !== cleanQuery.toLowerCase())].slice(0, 15);
    setSearchHistory(updated);
    localStorage.setItem("pharmadex_pk_history", JSON.stringify(updated));
  };

  const clearSearchHistory = () => {
    setSearchHistory([]);
    localStorage.removeItem("pharmadex_pk_history");
    showToast("Search history cleared");
  };

  // Toggle favorite entries
  const toggleFavorite = (id: string) => {
    if (!loggedInUser) {
      showToast("Please Sign in with Google to save favorites!");
      return;
    }
    let updated: string[];
    if (favorites.includes(id)) {
      updated = favorites.filter(favId => favId !== id);
      showToast("Removed from offline favorites");
    } else {
      updated = [...favorites, id];
      showToast("Formulation saved in favorites!");
    }
    setFavorites(updated);
    localStorage.setItem("pharmadex_pk_favorites", JSON.stringify(updated));
  };

  // Add / Edit Mutations
  const handleCrudSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!crudForm.brandName || !crudForm.genericName || !crudForm.manufacturer) {
      setCrudError("Brand, Formula, and Company names are compulsory fields!");
      return;
    }

    const brand = crudForm.brandName.trim();
    const formula = crudForm.genericName.trim();
    const manufacturer = crudForm.manufacturer.trim();
    const strength = crudForm.strength?.trim() || "500mg";
    const category = crudForm.category?.trim() || "General";
    const uses = crudForm.uses?.trim() || "Clinical symptoms";
    const sideEffects = crudForm.sideEffects?.trim() || "Mild symptoms";
    const dosageInfo = crudForm.dosageInfo?.trim() || "As directed by clinical physician";

    if (crudAction === "add") {
      const newMed: Medicine = {
        id: `custom-entry-${Date.now()}`,
        brandName: brand,
        genericName: formula,
        manufacturer,
        strength,
        category,
        uses,
        sideEffects,
        dosageInfo
      };
      const updated = [newMed, ...allMedicines];
      setAllMedicines(updated);
      localStorage.setItem("pharmadex_pk_db_10k", JSON.stringify(updated));
      setSelectedMed(newMed);
      showToast(`Inserted: ${brand} to database`);
    } else {
      const updated = allMedicines.map(m => {
        if (m.id === crudForm.id) {
          return {
            ...m,
            brandName: brand,
            genericName: formula,
            manufacturer,
            strength,
            category,
            uses,
            sideEffects,
            dosageInfo
          };
        }
        return m;
      });
      setAllMedicines(updated);
      localStorage.setItem("pharmadex_pk_db_10k", JSON.stringify(updated));
      const modified = updated.find(m => m.id === crudForm.id);
      if (modified) setSelectedMed(modified);
      showToast(`Updated: ${brand} formulation parameters`);
    }

    setShowCrudModal(false);
  };

  const handleDeleteMed = (id: string) => {
    if (!isAdminLoggedIn) return;
    if (confirm("Confirm permanent deletion of this medicine formulation?")) {
      const updated = allMedicines.filter(m => m.id !== id);
      setAllMedicines(updated);
      localStorage.setItem("pharmadex_pk_db_10k", JSON.stringify(updated));
      setSelectedMed(null);
      showToast("Data formulation deleted from offline indices");
    }
  };

  const openAddForm = () => {
    setCrudAction("add");
    setCrudForm({
      brandName: "",
      genericName: "",
      strength: "500-MG",
      manufacturer: "",
      category: "Analgesic",
      uses: "",
      sideEffects: "",
      dosageInfo: ""
    });
    setCrudError("");
    setShowCrudModal(true);
  };

  const openEditForm = (med: Medicine) => {
    setCrudAction("edit");
    setCrudForm(med);
    setCrudError("");
    setShowCrudModal(true);
  };

  // Derived dashboard analytics
  const computedStats = useMemo(() => {
    const totalCount = allMedicines.length;
    
    // Major groups
    const categoryCounts: { [key: string]: number } = {};
    allMedicines.slice(0, 1000).forEach(m => {
      categoryCounts[m.category] = (categoryCounts[m.category] || 0) + 1;
    });

    const topCategories = Object.entries(categoryCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(entry => entry[0]);

    return {
      totalCount,
      uniqueFormulas: 62, // Approximate core generics
      companies: 25, // Distinct manufacturers
      topCategories
    };
  }, [allMedicines]);

  // List of saved favorite objects
  const userFavoriteList = useMemo(() => {
    return allMedicines.filter(m => favorites.includes(m.id));
  }, [favorites, allMedicines]);

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-sans flex flex-col items-center justify-center p-2 sm:p-6 lg:p-10 relative overflow-x-hidden">
      
      {/* Decorative High-tech grid background */}
      <div className="absolute inset-0 bg-[radial-gradient(#15803d_0.8px,transparent_0.8px)] [background-size:24px_24px] opacity-10 pointer-events-none"></div>

      {/* Main workspace wrapping container designed for dual display */}
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center justify-center relative z-10">
        
        {/* Left Column - Product Presentation Metadata (Hidden on small screens) */}
        <div className="col-span-1 lg:col-span-5 hidden lg:flex flex-col gap-6 text-left pr-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/40 border border-emerald-850 text-emerald-400 text-xs font-semibold w-fit">
            <Smartphone size={14} className="animate-pulse" />
            <span>Simulated Android Emulator</span>
          </div>

          <div>
            <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
              PHARMADEX PK
            </h1>
            <p className="text-sm font-mono text-zinc-500 mt-1 uppercase tracking-widest text-emerald-500">
              Offline Pakistan/India Registry
            </p>
          </div>

          <p className="text-zinc-400 text-sm leading-relaxed">
            A high-fidelity standalone clinical directory containing over <strong className="text-emerald-400">10,000 preloaded medicines</strong>. Built conceptually for Expo and Android with integrated micro-latencies, sub-millisecond offline filters, secure AsyncStorage simulation, and a hidden secure admin dashboard.
          </p>

          <div className="space-y-3.5 border-t border-zinc-900 pt-5">
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest block font-mono">Simulated Ecosystem Features</span>
            
            <div className="flex items-start gap-3">
              <div className="p-1 rounded bg-zinc-900 border border-zinc-805 mt-0.5">
                <Database size={15} className="text-emerald-400" />
              </div>
              <div>
                <span className="text-xs font-bold text-zinc-200">10,025 SQLite Mock Entries</span>
                <p className="text-2xs text-zinc-500 mt-0.5">Procedural medicine directory with full formula indexes.</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-1 rounded bg-zinc-900 border border-zinc-805 mt-0.5">
                <User size={15} className="text-cyan-400" />
              </div>
              <div>
                <span className="text-xs font-bold text-zinc-200">Google Auth (Expo AuthSession)</span>
                <p className="text-2xs text-zinc-500 mt-0.5">Simulated account selector enabling custom offline bookmarks and history.</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-1 rounded bg-zinc-900 border border-zinc-805 mt-0.5">
                <ShieldCheck size={15} className="text-purple-400" />
              </div>
              <div>
                <span className="text-xs font-bold text-zinc-200">5-Tap Secure Admin Override</span>
                <p className="text-2xs text-zinc-500 mt-0.5">A completely covert login access sequence for clinical curators.</p>
              </div>
            </div>
          </div>

          {/* Quick instructions indicator */}
          <div className="bg-zinc-900/60 border border-zinc-850 rounded-2xl p-4 flex gap-3 text-xs text-zinc-400 leading-normal">
            <Info size={16} className="text-emerald-400 shrink-0 mt-0.5" />
            <span>
              <strong>Curator Note:</strong> Tap the <code className="text-emerald-400 font-mono">PHARMADEX PK</code> title logo inside the phone mockup exactly <strong>5 times</strong> sequentially to trigger the covert Administrator access module.
            </span>
          </div>
        </div>


        {/* Right Column / Center - The Elegant Android Device Phone Mockup */}
        <div className="col-span-1 lg:col-span-7 flex justify-center">
          
          {/* Physical Phone Shape Design */}
          <div className="relative w-full max-w-[390px] aspect-[9/19] h-[780px] rounded-[48px] bg-zinc-950 border-[10px] border-zinc-900 ring-2 ring-zinc-850 shadow-[0_0_80px_-10px_rgba(16,185,129,0.15)] flex flex-col overflow-hidden">
            
            {/* Top Device Camera Hole & Speaker Grill */}
            <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-28 h-5.5 bg-black rounded-full z-55 flex items-center justify-between px-3 select-none pointer-events-none">
              <div className="w-2.5 h-2.5 bg-zinc-900 rounded-full border border-zinc-800"></div>
              <div className="w-10 h-1 bg-zinc-950 rounded-full"></div>
              <div className="w-1.5 h-1.5 bg-zinc-900 rounded-full"></div>
            </div>

            {/* Android Screen Display Bar Status */}
            <header className="h-[44px] bg-zinc-950 flex items-end justify-between px-6 pb-2 select-none z-50 text-zinc-400 font-sans text-xs shrink-0 pt-3 border-b border-zinc-900/40">
              <span className="font-bold text-zinc-300 antialiased tracking-tight text-[11px]">{deviceTime}</span>
              <div className="flex items-center gap-1.5 text-zinc-400 text-[11px]">
                <Wifi size={11} className="text-emerald-500" />
                <Signal size={11} />
                <span className="font-bold text-zinc-300 text-[10px]">{signalStrength}</span>
                <Battery size={13} className="text-emerald-500 ml-0.5" />
              </div>
            </header>

            {/* Simulated Live Alert Toast notification inside Phone view */}
            <AnimatePresence>
              {toastMessage && (
                <motion.div 
                  initial={{ y: -60, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -60, opacity: 0 }}
                  className="absolute top-[48px] left-3 right-3 bg-zinc-900 text-white p-3 rounded-2xl border border-zinc-800 shadow-xl z-50 flex items-center gap-2.5 text-xs text-left"
                >
                  <Sparkles size={16} className="text-emerald-400 shrink-0" />
                  <span className="font-sans text-zinc-200 leading-snug flex-1">{toastMessage}</span>
                  <button onClick={() => setToastMessage(null)} className="p-0.5 hover:bg-zinc-800 rounded-full text-zinc-500">
                    <X size={14} />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Active Phone Screen Container */}
            <div className="flex-1 overflow-hidden relative bg-black flex flex-col">
              
              <AnimatePresence mode="wait">
                {activeNavTab === "home" ? (
                  
                  /* HOME SCREEN VIEW */
                  <motion.div 
                    key="home_screen"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex-1 flex flex-col overflow-y-auto p-4 select-none pb-20 scrollbar-none text-left"
                  >
                    
                    {/* Header Logo section - with hidden trigger */}
                    <div className="flex items-center justify-between mb-5 mt-1">
                      <div 
                        onClick={handleTitleTap}
                        className="flex flex-col cursor-pointer active:scale-95 transition-transform duration-100 select-none bg-zinc-900/50 hover:bg-zinc-900 p-2 rounded-xl"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-black tracking-tight bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
                            PHARMADEX PK
                          </span>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        </div>
                        <span className="text-[9px] font-mono text-zinc-650 font-bold uppercase tracking-wider">
                          {titleTaps > 0 ? `Access Override: ${titleTaps}/5` : "Offline SQLite v3.4"}
                        </span>
                      </div>

                      {/* User Account / Identity Header display on phone */}
                      <div>
                        {isAdminLoggedIn ? (
                          <div className="px-3 py-1 rounded-full bg-red-950/40 border border-red-900/40 text-red-400 text-[10px] font-bold flex items-center gap-1">
                            <ShieldCheck size={11} />
                            <span>Clinical Curator</span>
                          </div>
                        ) : loggedInUser ? (
                          <img 
                            onClick={handleGoogleSignOut}
                            src={loggedInUser.photoUrl} 
                            alt={loggedInUser.name}
                            className="w-7 h-7 rounded-lg border border-emerald-500 cursor-pointer hover:opacity-80 active:scale-95 transition"
                            title="Sign out of Google"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <button
                            onClick={() => setShowGoogleLogin(true)}
                            className="px-2.5 py-1.5 bg-zinc-900 hover:bg-zinc-850 rounded-xl text-[10px] font-bold text-zinc-300 border border-zinc-800 transition active:scale-95 cursor-pointer"
                          >
                            Sign In
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Simple Search Callout Banner */}
                    <div 
                      onClick={() => setActiveNavTab("search")}
                      className="p-3.5 bg-gradient-to-br from-zinc-900 to-zinc-950 border border-zinc-850 rounded-2xl mb-5 text-left cursor-pointer hover:border-emerald-900 group transition shadow-lg"
                    >
                      <span className="text-[10px] uppercase font-mono text-emerald-500 font-bold tracking-wider">Fast-Track Search</span>
                      <h3 className="text-sm font-bold text-zinc-200 mt-0.5">Quick formulation index</h3>
                      
                      <div className="flex items-center gap-2 px-3 py-2 bg-zinc-950 border border-zinc-855 rounded-xl text-zinc-500 text-xs mt-3.5">
                        <Search size={14} className="text-zinc-650" />
                        <span>Search brand, formula or company...</span>
                      </div>
                    </div>

                    {/* Google Log-In Prompt Callout if guest */}
                    {!loggedInUser && !isAdminLoggedIn && (
                      <div className="p-4 bg-gradient-to-tr from-emerald-950/40 to-zinc-900/60 border border-emerald-900/30 rounded-2xl mb-5 text-left relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-xl pointer-events-none"></div>
                        <h4 className="text-xs font-bold text-zinc-100 flex items-center gap-1.5">
                          <Check size={14} className="text-emerald-400" />
                          Normal User Accounts
                        </h4>
                        <p className="text-[11px] text-zinc-400 leading-normal mt-1.5">
                          Sign in with Google to automatically save search histories, customize offline directories, and bookmark medicine details.
                        </p>
                        <button
                          onClick={() => setShowGoogleLogin(true)}
                          className="w-full mt-3.5 py-2.5 bg-emerald-555 hover:bg-emerald-500 text-black font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-98"
                        >
                          <svg className="w-3.5 h-3.5 whitespace-nowrap" viewBox="0 0 24 24">
                            <path fill="currentColor" d="M21.35 11.1h-9.17v2.73h6.51c-.33 1.56-1.56 2.95-3.24 3.51v2.9h5.1c3.05-2.81 4.79-6.94 4.79-11.83c0-.62-.06-1.11-.17-1.31Z"/>
                            <path fill="currentColor" d="M12.18 21.43c2.75 0 5.06-.92 6.75-2.5l-5.1-2.9c-.83.56-1.88.93-3.08.93c-2.83 0-5.18-1.89-6.03-4.46H1.36v3.01c1.97 3.96 6.07 6.92 10.82 6.92Z"/>
                            <path fill="currentColor" d="M6.15 12.5a5.79 5.79 0 0 1 0-3.6V5.9H1.36a11.66 11.66 0 0 0 0 9.61l4.79-3.01Z"/>
                            <path fill="currentColor" d="M12.18 5.4c1.5 0 2.85.51 3.91 1.51l2.92-2.92C17.26 2.45 14.95 2 12.18 2C7.43 2 3.33 4.96 1.36 8.92l4.79 3.01C7 9.36 9.35 5.4 12.18 5.4Z"/>
                          </svg>
                          <span>Sign In with Google</span>
                        </button>
                      </div>
                    )}

                    {/* Curator Special Admin Actions panel (Only visible when admin is logged in) */}
                    {isAdminLoggedIn && (
                      <div className="p-4 bg-gradient-to-tr from-zinc-950 to-zinc-900 border border-dashed border-red-900/40 rounded-2xl mb-5 text-left relative">
                        <span className="text-[9px] uppercase font-mono bg-red-950 text-red-400 font-bold tracking-widest px-2 py-0.5 rounded border border-red-900/30 w-fit block mb-2">
                          Interactive curator access
                        </span>
                        <h4 className="text-xs font-bold text-zinc-100">SQLite Database Administration</h4>
                        
                        <div className="grid grid-cols-2 gap-2 mt-3 text-3xs font-mono font-bold uppercase tracking-wider text-zinc-300">
                          <button 
                            onClick={openAddForm}
                            className="p-2.5 bg-zinc-900 hover:bg-zinc-850 rounded-xl border border-zinc-805 flex items-center gap-1.5 transition active:scale-95"
                          >
                            <Plus size={12} className="text-emerald-400" />
                            <span>Insert Medicine</span>
                          </button>

                          <button 
                            onClick={handleAdminSignOut}
                            className="p-2.5 bg-zinc-900 hover:bg-zinc-850 rounded-xl border border-zinc-805 flex items-center gap-1.5 text-zinc-400 hover:text-red-400 transition active:scale-95"
                          >
                            <LogOut size={12} className="text-red-500" />
                            <span>Unlock Curator</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Personal Dashboard Section (Saved favorites & history) */}
                    {loggedInUser && (
                      <div className="flex flex-col gap-5 mb-5">
                        
                        {/* Favorites subsection */}
                        <div className="p-1">
                          <div className="flex justify-between items-center mb-2.5 select-none">
                            <span className="text-xs font-black uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                              <Heart size={14} className="text-rose-500 fill-rose-500 animate-pulse" />
                              Saved Favorites ({userFavoriteList.length})
                            </span>
                          </div>

                          {userFavoriteList.length === 0 ? (
                            <div className="p-4 bg-zinc-900/20 border border-dashed border-zinc-850 rounded-2xl text-center text-xs text-zinc-500">
                              No bookmarks saved. Double tap any search item formula to save.
                            </div>
                          ) : (
                            <div className="flex flex-col gap-2 max-h-[140px] overflow-y-auto pr-1">
                              {userFavoriteList.map(med => (
                                <div 
                                  key={med.id}
                                  onClick={() => { setSelectedMed(med); setActiveNavTab("search"); }}
                                  className="p-2.5 bg-zinc-900/70 border border-zinc-850 hover:border-emerald-900/50 rounded-xl flex items-center justify-between text-xs cursor-pointer transition select-none"
                                >
                                  <div className="text-left font-sans flex-1 min-w-0 pr-2">
                                    <div className="font-bold text-zinc-200 truncate">{med.brandName} <span className="text-[10px] text-zinc-500 font-normal">({med.strength})</span></div>
                                    <div className="text-[10px] text-zinc-400 truncate">{med.genericName}</div>
                                  </div>
                                  <ChevronRight size={13} className="text-zinc-650" />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Recent Search history subsection */}
                        <div className="p-1">
                          <div className="flex justify-between items-center mb-2.5 select-none">
                            <span className="text-xs font-black uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                              <History size={14} className="text-cyan-400" />
                              Registry Query Log
                            </span>
                            {searchHistory.length > 0 && (
                              <button onClick={clearSearchHistory} className="text-[10px] text-zinc-550 hover:text-zinc-350 cursor-pointer font-semibold uppercase tracking-wider font-mono">
                                Clear
                              </button>
                            )}
                          </div>

                          {searchHistory.length === 0 ? (
                            <div className="p-3 bg-zinc-900/20 border border-zinc-850 rounded-xl text-center text-[11px] text-zinc-650">
                              Search index is pristine.
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {searchHistory.map((query, idx) => (
                                <button
                                  key={idx}
                                  onClick={() => { setSearchQuery(query); setActiveNavTab("search"); }}
                                  className="px-2.5 py-1.5 bg-zinc-900 hover:bg-zinc-850 border border-zinc-855 rounded-xl text-[10px] font-mono text-zinc-300 transition active:scale-95 flex items-center gap-1 cursor-pointer"
                                >
                                  <span>{query}</span>
                                  <ArrowRight size={8} className="text-zinc-600" />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                      </div>
                    )}

                    {/* Database Stat summaries */}
                    <div className="mt-auto pt-4 border-t border-zinc-900 flex flex-col gap-2.5 select-none text-left">
                      <span className="text-[9px] font-mono text-zinc-500 font-bold uppercase tracking-widest pl-1">
                        Offline Database Schema
                      </span>
                      
                      <div className="grid grid-cols-2 gap-2 text-center">
                        <div className="p-3 bg-zinc-900/50 rounded-xl border border-zinc-900 text-left">
                          <span className="block text-xl font-mono font-black text-emerald-400 tracking-tight leading-none">
                            {computedStats.totalCount.toLocaleString()}
                          </span>
                          <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider mt-1.5 block">Pre-loaded Medicines</span>
                        </div>

                        <div className="p-3 bg-zinc-900/50 rounded-xl border border-zinc-900 text-left">
                          <span className="block text-xl font-mono font-black text-cyan-400 tracking-tight leading-none">
                            {computedStats.companies}
                          </span>
                          <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider mt-1.5 block">Pharmaceutical Co.</span>
                        </div>
                      </div>

                      <div className="p-3 bg-zinc-900/30 rounded-xl border border-zinc-900">
                        <span className="text-[10px] font-bold text-zinc-400 block mb-1">Top Pakistan Classes Included:</span>
                        <div className="flex flex-wrap gap-1">
                          {computedStats.topCategories.map((cat, idx) => (
                            <span key={idx} className="text-[8px] font-bold px-1.5 py-0.5 bg-zinc-900 text-zinc-400 rounded-md border border-zinc-850 truncate max-w-[140px]">
                              {cat}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                  </motion.div>
                ) : (
                  
                  /* SEARCH DIRECTORY VIEW */
                  <motion.div 
                    key="search_screen"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    style={{ display: "flex", flexDirection: "column" }}
                    className="flex-1 overflow-hidden p-4 pb-20 select-none"
                  >
                    
                    {/* Header Input area */}
                    <div className="flex flex-col gap-2.5 mb-3 shrink-0">
                      
                      {/* Interactive search bar with dynamic mode switch */}
                      <div className="relative">
                        <Search size={16} className="absolute left-3.5 top-3 text-zinc-500 pointer-events-none" />
                        <input
                          type="text"
                          placeholder={`Search ${searchTab.toLowerCase()} offline...`}
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              handleRecordSearchHistory(searchQuery);
                            }
                          }}
                          className="w-full pl-9 pr-10 py-2.5 bg-zinc-900 border border-zinc-800 rounded-2xl text-white text-xs placeholder-zinc-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition font-sans"
                        />
                        {searchQuery && (
                          <button
                            onClick={() => { setSearchQuery(""); setSelectedMed(null); }}
                            className="absolute right-3.5 top-2.5 p-0.5 rounded-full bg-zinc-800 text-zinc-400 hover:text-white transition"
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>

                      {/* 3 tabs configured precisely: BRAND, FORMULA, COMPANY */}
                      <div className="grid grid-cols-3 gap-1 bg-zinc-900/60 p-1 rounded-xl border border-zinc-850/40 font-mono text-xs text-center">
                        <button
                          onClick={() => { setSearchTab("BRAND"); setSelectedMed(null); }}
                          className={`py-1.5 px-2 rounded-lg text-[10px] font-black tracking-wider transition ${
                            searchTab === "BRAND" ? "bg-zinc-800 text-emerald-400 border border-zinc-700/85" : "text-zinc-500 hover:text-zinc-300"
                          }`}
                        >
                          BRAND
                        </button>

                        <button
                          onClick={() => { setSearchTab("FORMULA"); setSelectedMed(null); }}
                          className={`py-1.5 px-2 rounded-lg text-[10px] font-black tracking-wider transition ${
                            searchTab === "FORMULA" ? "bg-zinc-800 text-emerald-400 border border-zinc-700/85" : "text-zinc-500 hover:text-zinc-300"
                          }`}
                        >
                          FORMULA
                        </button>

                        <button
                          onClick={() => { setSearchTab("COMPANY"); setSelectedMed(null); }}
                          className={`py-1.5 px-2 rounded-lg text-[10px] font-black tracking-wider transition ${
                            searchTab === "COMPANY" ? "bg-zinc-800 text-emerald-400 border border-zinc-700/85" : "text-zinc-500 hover:text-zinc-300"
                          }`}
                        >
                          COMPANY
                        </button>
                      </div>

                      {/* Speed indexing feedback indicator (Sub-millisecond simulated relational trace) */}
                      {searchQuery && (
                        <div className="flex justify-between items-center text-[9px] font-mono text-zinc-500 px-1 font-bold">
                          <span>SQL SELECT INDEX MATCH</span>
                          <span className="text-emerald-400 uppercase">
                            {searchCount} records in {searchTimeMs < 1 ? "<0.1" : searchTimeMs.toFixed(1)}ms
                          </span>
                        </div>
                      )}

                    </div>

                    {/* Results listings scroll area on search */}
                    <div className="flex-1 overflow-y-auto pr-1 scrollbar-none flex flex-col gap-2">
                      {searchQuery.trim() === "" ? (
                        
                        /* Zero Query Landing recommendations view for Pakistan */
                        <div className="flex-1 flex flex-col justify-center items-center text-center p-4 gap-4 bg-zinc-900/10 rounded-2xl border border-dashed border-zinc-900">
                          <SearchCode size={30} className="text-zinc-800 animate-pulse" />
                          <div className="text-left max-w-[280px] self-center">
                            <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-emerald-500">Search Hint Guidelines</span>
                            <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">
                              Toggle the sub-tabs above to run offline indices on medication Brand Names, exact Formula ingredients, or Pharmaceutical Corporations.
                            </p>
                          </div>

                          <div className="w-full text-left flex flex-col gap-2 mt-2">
                            <span className="text-[9px] uppercase font-mono text-zinc-500 pl-1 font-bold tracking-widest">Typical PK Searches</span>
                            
                            <button 
                              onClick={() => { setSearchTab("BRAND"); setSearchQuery("Panadol"); }}
                              className="p-2.5 bg-zinc-900 hover:bg-zinc-850 rounded-xl border border-zinc-850 flex justify-between items-center text-xs transition active:scale-98"
                            >
                              <span className="font-bold text-zinc-300">Panadol</span>
                              <span className="text-[10px] text-zinc-500 font-mono">Brand</span>
                            </button>

                            <button 
                              onClick={() => { setSearchTab("FORMULA"); setSearchQuery("Omeprazole"); }}
                              className="p-2.5 bg-zinc-900 hover:bg-zinc-850 rounded-xl border border-zinc-850 flex justify-between items-center text-xs transition active:scale-98"
                            >
                              <span className="font-bold text-zinc-300">Omeprazole</span>
                              <span className="text-[10px] text-zinc-500 font-mono">Formula</span>
                            </button>

                            <button 
                              onClick={() => { setSearchTab("COMPANY"); setSearchQuery("Sami"); }}
                              className="p-2.5 bg-zinc-900 hover:bg-zinc-850 rounded-xl border border-zinc-850 flex justify-between items-center text-xs transition active:scale-98"
                            >
                              <span className="font-bold text-zinc-300">Sami Pharmaceuticals</span>
                              <span className="text-[10px] text-zinc-500 font-mono">Company</span>
                            </button>
                          </div>
                        </div>
                      ) : filteredList.length === 0 ? (
                        
                        /* Zero Matches state on search */
                        <div className="flex-1 flex flex-col justify-center items-center text-center p-6 gap-2">
                          <AlertOctagon size={24} className="text-zinc-700" />
                          <span className="font-bold text-zinc-300 text-xs">No matching formulations</span>
                          <span className="text-[10px] text-zinc-500 leading-normal max-w-[220px]">
                            Check spellings or try other criteria index tabs like FORMULA.
                          </span>
                        </div>
                      ) : (
                        
                        /* Matches list inside screen mockup */
                        filteredList.map((med, index) => (
                          <motion.div
                            key={med.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ 
                              duration: 0.18, 
                              ease: "easeOut",
                              delay: Math.min(index * 0.012, 0.12)
                            }}
                            onClick={() => setSelectedMed(med)}
                            className={`p-3 rounded-2xl border text-left flex flex-col justify-between gap-1 cursor-pointer transition relative group ${
                              selectedMed?.id === med.id 
                                ? "bg-zinc-900/90 border-emerald-500/80 shadow" 
                                : "bg-zinc-900 border-zinc-850 hover:border-zinc-800"
                            }`}
                          >
                            <div className="flex justify-between items-start gap-1">
                              <div>
                                <h4 className="text-xs font-bold text-zinc-100 truncate group-hover:text-emerald-400 transition">{med.brandName}</h4>
                                <span className="text-[10px] text-zinc-400 font-medium block truncate mt-0.5">{med.genericName} • <span className="text-zinc-550 font-mono">{med.strength}</span></span>
                              </div>
                              <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded bg-zinc-950 text-zinc-500 border border-zinc-850">
                                {med.category.split(" ")[0]}
                              </span>
                            </div>
                            <span className="text-[9px] text-zinc-500 truncate block mt-1">{med.manufacturer}</span>
                          </motion.div>
                        ))
                      )}
                    </div>

                    {/* Admin Floating Add action button (Only visible if Admin successfully logged in) */}
                    {isAdminLoggedIn && (
                      <button
                        onClick={openAddForm}
                        className="absolute bottom-22 right-6 w-12 h-12 bg-emerald-555 hover:bg-emerald-500 text-black rounded-full flex items-center justify-center shadow-lg shadow-emerald-950/40 z-50 hover:scale-105 active:scale-95 transition-all duration-150 cursor-pointer"
                        title="Database Write formulation"
                      >
                        <Plus size={22} className="stroke-[2.5]" />
                      </button>
                    )}

                  </motion.div>
                )}
              </AnimatePresence>

              {/* Detail Sheet Overlay (Bottom drawer layout like modern React Native navigation sheets) */}
              <AnimatePresence>
                {selectedMed && (
                  <motion.div
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    exit={{ y: "100%" }}
                    transition={{ type: "spring", damping: 25, stiffness: 220 }}
                    className="absolute inset-x-0 bottom-0 bg-zinc-900 border-t border-zinc-850 rounded-t-[32px] box-shadow-2xl z-55 max-h-[85%] flex flex-col text-left select-none overflow-hidden"
                  >
                    {/* Header bar */}
                    <div className="h-6 w-full flex items-center justify-center pt-2.5 shrink-0 select-none cursor-pointer" onClick={() => setSelectedMed(null)}>
                      <div className="w-12 h-1 bg-zinc-800 rounded-full hover:bg-zinc-750 transition"></div>
                    </div>

                    <div className="px-5 pb-5 pt-1 overflow-y-auto scrollbar-none flex flex-col gap-4">
                      
                      {/* Flex wrapper for Title and Favorite/Editing controls */}
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex-1 min-w-0">
                          <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-900/40 text-emerald-400 font-bold block w-fit mb-1.5">
                            {selectedMed.category}
                          </span>
                          <h3 className="text-base font-black text-white leading-tight truncate">{selectedMed.brandName}</h3>
                          <span className="text-[11px] font-mono text-zinc-500 mt-0.5 block truncate">Strength classification: {selectedMed.strength}</span>
                        </div>

                        {/* Favorite button (Active if user logged in) and admin controls */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isAdminLoggedIn ? (
                            <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-850">
                              <button
                                onClick={() => openEditForm(selectedMed)}
                                className="p-1.5 text-zinc-400 hover:text-cyan-400 rounded-lg hover:bg-zinc-900 transition active:scale-95 duration-100"
                                title="Edit formulation indices"
                              >
                                <Edit size={13} />
                              </button>
                              <button
                                onClick={() => handleDeleteMed(selectedMed.id)}
                                className="p-1.5 text-zinc-400 hover:text-red-400 rounded-lg hover:bg-zinc-900 transition active:scale-95 duration-100"
                                title="Delete from indices"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => toggleFavorite(selectedMed.id)}
                              className="p-2 bg-zinc-950 border border-zinc-850 hover:bg-zinc-900 text-zinc-450 hover:text-rose-500 rounded-full transition duration-150 active:scale-90 cursor-pointer"
                              title="Assign favorite bookmark"
                            >
                              <Heart 
                                size={14} 
                                className={favorites.includes(selectedMed.id) ? "fill-rose-500 text-rose-500" : ""} 
                              />
                            </button>
                          )}
                          <button
                            onClick={() => setSelectedMed(null)}
                            className="p-1.5 bg-zinc-950 hover:bg-zinc-900 rounded-full border border-zinc-850 text-zinc-400 hover:text-white"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Content Sections split carefully */}
                      <div className="grid grid-cols-1 gap-3.5 text-xs text-zinc-300 font-sans leading-relaxed">
                        
                        <div className="p-3.5 bg-zinc-950 rounded-2xl border border-zinc-900">
                          <span className="text-[9px] uppercase font-mono text-emerald-500 font-bold tracking-wider block mb-1">Active Chemical Formulation</span>
                          <strong className="text-zinc-100 text-xs font-semibold leading-normal block">{selectedMed.genericName}</strong>
                        </div>

                        <div>
                          <span className="text-[10px] uppercase font-mono text-zinc-500 font-bold block mb-1">Therapeutic Indications / Uses</span>
                          <p className="bg-zinc-950/40 p-3 rounded-xl border border-zinc-900 text-zinc-400 leading-normal text-[11px]">{selectedMed.uses}</p>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <span className="text-[10px] uppercase font-mono text-zinc-500 font-bold block mb-1">Dosage Schema</span>
                            <p className="bg-zinc-950/40 p-3 rounded-xl border border-zinc-900 text-zinc-400 text-[10px] leading-normal h-[100px] overflow-y-auto scrollbar-none">{selectedMed.dosageInfo}</p>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase font-mono text-zinc-500 font-bold block mb-1">Common Side-effects</span>
                            <p className="bg-zinc-950/40 p-3 rounded-xl border border-zinc-900 text-zinc-400 text-[10px] leading-normal h-[100px] overflow-y-auto scrollbar-none">{selectedMed.sideEffects}</p>
                          </div>
                        </div>

                        <div className="border-t border-zinc-850 pt-3 flex justify-between items-center text-[10px] text-zinc-500 font-sans select-none">
                          <span>Manufacturer / Company:</span>
                          <strong className="text-zinc-400">{selectedMed.manufacturer}</strong>
                        </div>

                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Bottom Simulated Google SignIn dialog overlay */}
              <AnimatePresence>
                {showGoogleLogin && (
                  <div className="absolute inset-0 bg-black/80 backdrop-blur-xs z-55 flex items-end justify-center">
                    <motion.div
                      initial={{ y: "100%" }}
                      animate={{ y: 0 }}
                      exit={{ y: "100%" }}
                      style={{ display: "flex", flexDirection: "column" }}
                      className="w-full bg-zinc-900 rounded-t-[32px] p-5 text-left border-t border-zinc-800 flex flex-col gap-4 max-h-[60%] select-none"
                    >
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <svg className="w-5 h-5 text-emerald-400" viewBox="0 0 24 24">
                            <path fill="currentColor" d="M21.35 11.1h-9.17v2.73h6.51c-.33 1.56-1.56 2.95-3.24 3.51v2.9h5.1c3.05-2.81 4.79-6.94 4.79-11.83c0-.62-.06-1.11-.17-1.31Z"/>
                            <path fill="currentColor" d="M12.18 21.43c2.75 0 5.06-.92 6.75-2.5l-5.1-2.9c-.83.56-1.88.93-3.08.93c-2.83 0-5.18-1.89-6.03-4.46H1.36v3.01c1.97 3.96 6.07 6.92 10.82 6.92Z"/>
                            <path fill="currentColor" d="M6.15 12.5a5.79 5.79 0 0 1 0-3.6V5.9H1.36a11.66 11.66 0 0 0 0 9.61l4.79-3.01Z"/>
                            <path fill="currentColor" d="M12.18 5.4c1.5 0 2.85.51 3.91 1.51l2.92-2.92C17.26 2.45 14.95 2 12.18 2C7.43 2 3.33 4.96 1.36 8.92l4.79 3.01C7 9.36 9.35 5.4 12.18 5.4Z"/>
                          </svg>
                          <span className="font-bold text-white text-sm">Google Account Simulator</span>
                        </div>
                        <button onClick={() => setShowGoogleLogin(false)} className="p-1 rounded-full bg-zinc-950 border border-zinc-850 text-zinc-500 hover:text-white">
                          <X size={14} />
                        </button>
                      </div>

                      <p className="text-2xs text-zinc-450 leading-normal">
                        Choose an active profile account to simulate authentic Expo single sign-on parameters inside AI Studio.
                      </p>

                      <div className="flex flex-col gap-2 overflow-y-auto">
                        <button
                          onClick={() => handleGoogleSignInSimulate("drqadeer.pk@gmail.com", "Dr. Qadeer Malik")}
                          className="p-3 bg-zinc-950 hover:bg-zinc-850 rounded-2xl border border-zinc-800 items-center justify-between text-left flex gap-3 transition cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-emerald-900/30 text-emerald-400 font-bold flex items-center justify-center text-xs">QM</div>
                            <div>
                              <div className="text-xs font-bold text-white">Dr. Qadeer Malik</div>
                              <div className="text-[10px] text-zinc-500">drqadeer.pk@gmail.com</div>
                            </div>
                          </div>
                          <ChevronRight size={14} className="text-zinc-600" />
                        </button>

                        <button
                          onClick={() => handleGoogleSignInSimulate("tester.generic@gmail.com", "Chemist Partner PK")}
                          className="p-3 bg-zinc-950 hover:bg-zinc-850 rounded-2xl border border-zinc-800 items-center justify-between text-left flex gap-3 transition cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-cyan-900/30 text-cyan-400 font-bold flex items-center justify-center text-xs">CP</div>
                            <div>
                              <div className="text-xs font-bold text-white">Chemist Partner PK</div>
                              <div className="text-[10px] text-zinc-500">tester.generic@gmail.com</div>
                            </div>
                          </div>
                          <ChevronRight size={14} className="text-zinc-600" />
                        </button>
                      </div>

                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

              {/* Covert secret Admin login popup (no UI indicators exist unless custom gesture matched) */}
              <AnimatePresence>
                {showAdminLogin && (
                  <div className="absolute inset-0 bg-black/90 backdrop-blur-xs z-55 flex items-center justify-center p-4">
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      className="w-full max-w-sm bg-zinc-900 border border-zinc-805 rounded-3xl p-5 text-left flex flex-col gap-5 shadow-2xl relative"
                    >
                      <button 
                        onClick={() => setShowAdminLogin(false)}
                        className="absolute right-4 top-4 p-1 rounded-full bg-zinc-950 border border-zinc-850 text-zinc-500 hover:text-white"
                      >
                        <X size={14} />
                      </button>

                      <div className="flex flex-col gap-1 items-start">
                        <span className="font-bold text-white text-xs flex items-center gap-1.5 text-emerald-400 uppercase tracking-widest font-mono">
                          <Lock size={13} /> Secure Curate override
                        </span>
                        <h3 className="text-sm font-bold text-zinc-300">Curator Authorization</h3>
                      </div>

                      <p className="text-[10px] text-zinc-500 leading-normal">
                        Authorization requires verified clinical registrar credentials. No hints or presets are revealed here.
                      </p>

                      <form onSubmit={handleAdminSignIn} className="flex flex-col gap-3 text-xs">
                        <div className="flex flex-col gap-1">
                          <label className="text-[9px] uppercase font-mono text-zinc-500 font-bold pl-1">Email Address</label>
                          <input
                            type="email"
                            placeholder="Enter email"
                            value={adminEmail}
                            onChange={e => setAdminEmail(e.target.value)}
                            className="px-3 py-2 bg-zinc-950 border border-zinc-850 text-white rounded-xl focus:outline-none focus:border-emerald-500"
                            required
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="text-[9px] uppercase font-mono text-zinc-500 font-bold pl-1">Password</label>
                          <input
                            type="password"
                            placeholder="Enter password"
                            value={adminPassword}
                            onChange={e => setAdminPassword(e.target.value)}
                            className="px-3 py-2 bg-zinc-950 border border-zinc-850 text-white rounded-xl focus:outline-none focus:border-emerald-500"
                            required
                          />
                        </div>

                        {adminError && (
                          <div className="p-2 border border-red-950 bg-red-950/20 text-red-400 text-[11px] rounded-lg">
                            {adminError}
                          </div>
                        )}

                        <button
                          type="submit"
                          className="w-full mt-2 py-2.5 bg-zinc-100 hover:bg-white text-black font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-98"
                        >
                          Verify credentials
                        </button>
                      </form>

                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

              {/* CRUD Modal Form sheet */}
              <AnimatePresence>
                {showCrudModal && (
                  <div className="absolute inset-0 bg-black/80 backdrop-blur-xs z-55 flex items-end justify-center">
                    <motion.div
                      initial={{ y: "100%" }}
                      animate={{ y: 0 }}
                      exit={{ y: "100%" }}
                      style={{ display: "flex", flexDirection: "column" }}
                      className="w-full bg-zinc-900 rounded-t-[32px] p-5 text-left border-t border-zinc-800 flex flex-col gap-3.5 max-h-[92%] select-none overflow-y-auto"
                    >
                      <div className="flex justify-between items-center shrink-0">
                        <span className="font-bold text-white text-sm flex items-center gap-1.5 text-emerald-400">
                          <Database size={15} /> {crudAction === "add" ? "Insert Formulation" : "Update Formulation"}
                        </span>
                        <button onClick={() => setShowCrudModal(false)} className="p-1 rounded-full bg-zinc-950 border border-zinc-850 text-zinc-500 hover:text-white">
                          <X size={14} />
                        </button>
                      </div>

                      {crudError && (
                        <div className="p-2 border border-red-950 bg-red-950/25 text-red-400 text-[10px] rounded-xl shrink-0">
                          {crudError}
                        </div>
                      )}

                      <form onSubmit={handleCrudSubmit} className="flex flex-col gap-3 text-2xs leading-none">
                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex flex-col gap-1">
                            <label className="text-zinc-500 font-bold uppercase tracking-wider pl-0.5">Brand Name *</label>
                            <input
                              type="text"
                              required
                              value={crudForm.brandName || ""}
                              onChange={e => setCrudForm({ ...crudForm, brandName: e.target.value })}
                              placeholder="e.g. Panadol"
                              className="px-2.5 py-2 bg-zinc-950 border border-zinc-850 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-zinc-500 font-bold uppercase tracking-wider pl-0.5">Active Formula *</label>
                            <input
                              type="text"
                              required
                              value={crudForm.genericName || ""}
                              onChange={e => setCrudForm({ ...crudForm, genericName: e.target.value })}
                              placeholder="e.g. Paracetamol"
                              className="px-2.5 py-2 bg-zinc-950 border border-zinc-850 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex flex-col gap-1">
                            <label className="text-zinc-500 font-bold uppercase tracking-wider pl-0.5">Strength / Vol</label>
                            <input
                              type="text"
                              value={crudForm.strength || ""}
                              onChange={e => setCrudForm({ ...crudForm, strength: e.target.value })}
                              placeholder="e.g. 500mg"
                              className="px-2.5 py-2 bg-zinc-950 border border-zinc-850 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-zinc-500 font-bold uppercase tracking-wider pl-0.5">Category</label>
                            <input
                              type="text"
                              value={crudForm.category || ""}
                              onChange={e => setCrudForm({ ...crudForm, category: e.target.value })}
                              placeholder="e.g. Analgesic"
                              className="px-2.5 py-2 bg-zinc-950 border border-zinc-850 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                            />
                          </div>
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="text-zinc-500 font-bold uppercase tracking-wider pl-0.5">Company / Manufacturer *</label>
                          <input
                            type="text"
                            required
                            value={crudForm.manufacturer || ""}
                            onChange={e => setCrudForm({ ...crudForm, manufacturer: e.target.value })}
                            placeholder="e.g. GSK Pakistan"
                            className="px-2.5 py-2 bg-zinc-950 border border-zinc-850 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="text-zinc-500 font-bold uppercase tracking-wider pl-0.5">Clinical Indications / Uses</label>
                          <textarea
                            value={crudForm.uses || ""}
                            onChange={e => setCrudForm({ ...crudForm, uses: e.target.value })}
                            placeholder="Describe primary symptoms..."
                            rows={2}
                            className="p-2.5 bg-zinc-950 border border-zinc-855 rounded-xl text-white text-2xs focus:outline-none focus:border-emerald-500 resize-none"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex flex-col gap-1">
                            <label className="text-zinc-500 font-bold uppercase tracking-wider pl-0.5">Dosage</label>
                            <textarea
                              value={crudForm.dosageInfo || ""}
                              onChange={e => setCrudForm({ ...crudForm, dosageInfo: e.target.value })}
                              placeholder="Administration guidelines..."
                              rows={2}
                              className="p-2.5 bg-zinc-950 border border-zinc-855 rounded-xl text-white text-[10px] focus:outline-none focus:border-emerald-500 resize-none leading-normal"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-zinc-500 font-bold uppercase tracking-wider pl-0.5">Side Effects</label>
                            <textarea
                              value={crudForm.sideEffects || ""}
                              onChange={e => setCrudForm({ ...crudForm, sideEffects: e.target.value })}
                              placeholder="Identified risks..."
                              rows={2}
                              className="p-2.5 bg-zinc-950 border border-zinc-855 rounded-xl text-white text-[10px] focus:outline-none focus:border-emerald-500 resize-none leading-normal"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="w-full py-2.5 bg-emerald-555 hover:bg-emerald-505 text-black font-extrabold rounded-xl text-xs transition active:scale-98 cursor-pointer mt-1"
                        >
                          Write Formulation Indices
                        </button>
                      </form>

                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

            </div>

            {/* Android Soft key system Navigation Bar (Fixed Bottom of device simulator) */}
            <footer className="h-[60px] bg-zinc-950 border-t border-zinc-900 flex justify-around items-center px-4 relative z-40 shrink-0 select-none pb-2.5">
              
              <button
                onClick={() => { setActiveNavTab("home"); setSelectedMed(null); }}
                className={`flex flex-col items-center justify-center gap-1 transition ${
                  activeNavTab === "home" ? "text-emerald-450 scale-105" : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                <Database size={17} className={activeNavTab === "home" ? "stroke-[2.5]" : "stroke-[2]"} />
                <span className="text-[9px] font-bold uppercase tracking-wider font-mono">Home</span>
              </button>

              <button
                onClick={() => { setActiveNavTab("search"); setSelectedMed(null); }}
                className={`flex flex-col items-center justify-center gap-1 transition ${
                  activeNavTab === "search" ? "text-emerald-450 scale-105" : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                <Search size={17} className={activeNavTab === "search" ? "stroke-[2.5]" : "stroke-[2]"} />
                <span className="text-[9px] font-bold uppercase tracking-wider font-mono">Search</span>
              </button>

            </footer>

            {/* Android Nav Pill System bar at very bottom bezel of screen */}
            <div className="h-4.5 bg-zinc-950 flex items-center justify-center select-none pointer-events-none pb-1.5 pt-0.5 w-full">
              <div className="w-24 h-1 bg-zinc-800 rounded-full"></div>
            </div>

          </div>
          
        </div>

      </div>

    </div>
  );
}
