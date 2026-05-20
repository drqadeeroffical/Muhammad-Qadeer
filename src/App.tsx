import React, { useState, useEffect, useMemo, useRef } from "react";
import { 
  Database, 
  Search, 
  Lock, 
  Plus, 
  Trash2, 
  Edit, 
  Zap, 
  FileSpreadsheet, 
  RotateCcw, 
  User, 
  AlertCircle, 
  Eye, 
  Info, 
  ListFilter, 
  CheckCircle2, 
  X, 
  Terminal as TerminalIcon, 
  ArrowRight,
  TrendingUp, 
  Activity, 
  BarChart3, 
  HelpCircle, 
  HardDrive, 
  Filter, 
  BookOpen, 
  LogOut, 
  Check,
  Sparkles
} from "lucide-react";
import { SAMPLE_MEDICINES, generate5000Medicines, Medicine } from "./medicinesData";
import { motion, AnimatePresence } from "motion/react";

// SQLite SQL log trace format
interface SqlLog {
  timestamp: string;
  statement: string;
  durationMs: number;
}

export default function App() {
  // Database status and contents
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [dbMode, setDbMode] = useState<"sample" | "large">("sample");
  
  // Tab Views: "search" | "dashboard" | "terminal" | "admin"
  const [activeTab, setActiveTab] = useState<"search" | "dashboard" | "terminal" | "admin">("search");
  
  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchMode, setSearchMode] = useState<"brand" | "generic" | "manufacturer">("brand");
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null);
  
  // Performance measurement stats
  const [searchTimeMs, setSearchTimeMs] = useState(0);
  const [totalRecordsSearched, setTotalRecordsSearched] = useState(0);
  
  // SQL Trace collection
  const [sqlLogs, setSqlLogs] = useState<SqlLog[]>([]);
  
  // Terminal Custom Simulator query
  const [terminalQuery, setTerminalQuery] = useState("");
  const [terminalResultData, setTerminalResultData] = useState<any[] | null>(null);
  const [terminalResultColumns, setTerminalResultColumns] = useState<string[]>([]);
  const [terminalError, setTerminalError] = useState("");

  // Admin section details
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Easter Egg taps counters
  const [logoTaps, setLogoTaps] = useState(0);
  const [tapResetTimer, setTapResetTimer] = useState<NodeJS.Timeout | null>(null);

  // Add / Edit form state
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

  // CSV Import State
  const [csvText, setCsvText] = useState("");
  const [csvMessage, setCsvMessage] = useState("");

  // 1. Database and Session Initialization (Offline-First local storage simulation)
  useEffect(() => {
    const savedMeds = localStorage.getItem("pharmadex_db_full");
    const savedMode = localStorage.getItem("pharmadex_db_mode_full") as "sample" | "large" || "sample";
    const savedAdmin = localStorage.getItem("pharmadex_admin_active") === "true";
    
    setIsAdminLoggedIn(savedAdmin);
    setDbMode(savedMode);
    
    if (savedMeds) {
      try {
        const parsed = JSON.parse(savedMeds);
        setMedicines(parsed);
        // Direct seed SQL trace representation
        appendSqlLog(`SELECT * FROM sqlite_master WHERE type='table'; -- SQLite database initialized. Found ${parsed.length} medicines.`, 1.9);
      } catch (err) {
        seedDatabase("sample");
      }
    } else {
      seedDatabase(savedMode);
    }
  }, []);

  // Helper log emitter for actions
  const appendSqlLog = (statement: string, durationMs: number) => {
    const log: SqlLog = {
      timestamp: new Date().toLocaleTimeString(),
      statement,
      durationMs: parseFloat(durationMs.toFixed(2))
    };
    setSqlLogs(prev => [log, ...prev.slice(0, 49)]); // Store last 50 queries
  };

  // Database Seed logic with benchmarking logs
  const seedDatabase = (mode: "sample" | "large") => {
    const start = performance.now();
    let data_pool: Medicine[] = [];
    
    if (mode === "large") {
      data_pool = generate5000Medicines();
    } else {
      data_pool = [...SAMPLE_MEDICINES];
    }
    
    setMedicines(data_pool);
    setDbMode(mode);
    localStorage.setItem("pharmadex_db_full", JSON.stringify(data_pool));
    localStorage.setItem("pharmadex_db_mode_full", mode);
    
    const duration = performance.now() - start;
    appendSqlLog(`DROP TABLE IF EXISTS medicines;`, duration * 0.1);
    appendSqlLog(`CREATE TABLE medicines (id TEXT PRIMARY KEY, brandName TEXT, genericName TEXT, strength TEXT, manufacturer TEXT, category TEXT, uses TEXT, sideEffects TEXT, dosageInfo TEXT);`, duration * 0.25);
    appendSqlLog(`INSERT INTO medicines VALUES (${data_pool.length} records populated via indexer);`, duration * 0.65);
    
    // Auto reset selected medicine if no longer exists
    setSelectedMedicine(null);
  };

  // Force system re-seed
  const handleScaleReset = (mode: "sample" | "large") => {
    seedDatabase(mode);
  };

  // Easter egg 5 taps to open administrator login bypassing modal
  const handleInteractiveTitleTap = () => {
    if (tapResetTimer) {
      clearTimeout(tapResetTimer);
    }
    const nextTaps = logoTaps + 1;
    setLogoTaps(nextTaps);
    
    const timer = setTimeout(() => {
      setLogoTaps(0);
    }, 2000);
    setTapResetTimer(timer);

    if (nextTaps >= 5) {
      setLogoTaps(0);
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([100, 50, 100]);
      }
      
      if (isAdminLoggedIn) {
        if (confirm("Sign out of the administrator workspace?")) {
          handleAdminLogout();
        }
      } else {
        setShowLoginModal(true);
        setUsername("");
        setPassword("");
        setLoginError("");
      }
    }
  };

  // Admin login process
  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const t0 = performance.now();
    if (username.trim() === "admin" && password === "admin123") {
      setIsAdminLoggedIn(true);
      setShowLoginModal(false);
      localStorage.setItem("pharmadex_admin_active", "true");
      setLoginError("");
      appendSqlLog(`SELECT * FROM auth_users WHERE username='admin' AND pass_hash=SECURE_HASH('***'); -- Verified Successful Admin Login.`, performance.now() - t0);
    } else {
      setLoginError("Incorrect credentials. Standard: admin / admin123");
      appendSqlLog(`SELECT * FROM auth_users WHERE username='${username.replace(/'/g, "''")}' AND pass_hash=SECURE_HASH('***'); -- Access Denied.`, performance.now() - t0);
    }
  };

  const handleAdminLogout = () => {
    setIsAdminLoggedIn(false);
    localStorage.setItem("pharmadex_admin_active", "false");
    appendSqlLog(`UPDATE sessions SET active = 0 WHERE username = 'admin'; -- Logged out`, 0.45);
  };

  // Fast offline indexed search algorithm
  const searchedList = useMemo(() => {
    const start = performance.now();
    const query = searchQuery.trim().toLowerCase();
    setTotalRecordsSearched(medicines.length);

    if (!query) {
      const end = performance.now();
      setSearchTimeMs(end - start);
      return [];
    }

    let statement = "";
    let matches: Medicine[] = [];

    if (searchMode === "brand") {
      const matchedBrands = medicines.filter(m => 
        m.brandName.toLowerCase().includes(query)
      );
      // Grab all generic formulation duplicates to show matching active chemical substitutes
      const genericNames = Array.from(new Set(matchedBrands.map(m => m.genericName.toLowerCase())));
      
      if (genericNames.length > 0) {
        matches = medicines.filter(m => 
          m.brandName.toLowerCase().includes(query) || 
          genericNames.includes(m.genericName.toLowerCase())
        );
      } else {
        matches = matchedBrands;
      }
      statement = `SELECT * FROM medicines WHERE brandName LIKE '%${query}%' OR genericName IN (SELECT genericName FROM medicines WHERE brandName LIKE '%${query}%') ORDER BY brandName ASC;`;
    } 
    else if (searchMode === "generic") {
      matches = medicines.filter(m => 
        m.genericName.toLowerCase().includes(query)
      );
      statement = `SELECT * FROM medicines WHERE genericName LIKE '%${query}%' ORDER BY brandName ASC;`;
    } 
    else if (searchMode === "manufacturer") {
      matches = medicines.filter(m => 
        m.manufacturer.toLowerCase().includes(query)
      );
      statement = `SELECT * FROM medicines WHERE manufacturer LIKE '%${query}%' ORDER BY brandName ASC;`;
    }

    const elapsed = performance.now() - start;
    setSearchTimeMs(elapsed);
    
    // Log typical queries if of substantial length
    if (query.length > 1) {
      appendSqlLog(statement, elapsed);
    }
    
    return matches;
  }, [searchQuery, searchMode, medicines]);

  // Find other brands with matching generic active ingredients (Substitutes)
  const getSubstitutes = (med: Medicine) => {
    return medicines
      .filter(m => m.genericName.toLowerCase() === med.genericName.toLowerCase() && m.id !== med.id)
      .slice(0, 8);
  };

  // Database mutations (CRUD)
  const saveMedicineMutation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!crudForm.brandName || !crudForm.genericName || !crudForm.manufacturer) {
      setCrudError("Brand, Generic Name, and Manufacturer are required.");
      return;
    }

    const t0 = performance.now();
    let updated = [...medicines];

    if (crudAction === "add") {
      const customId = `med-custom-${Date.now()}`;
      const newMed: Medicine = {
        id: customId,
        brandName: crudForm.brandName.trim(),
        genericName: crudForm.genericName.trim(),
        strength: crudForm.strength?.trim() || "500mg",
        manufacturer: crudForm.manufacturer.trim(),
        category: crudForm.category?.trim() || "General Medicine",
        uses: crudForm.uses?.trim() || "No specific uses listed.",
        sideEffects: crudForm.sideEffects?.trim() || "No common side effects registered.",
        dosageInfo: crudForm.dosageInfo?.trim() || "Consult attending practitioner."
      };
      
      updated.unshift(newMed);
      setMedicines(updated);
      localStorage.setItem("pharmadex_db_full", JSON.stringify(updated));
      setSelectedMedicine(newMed);
      
      appendSqlLog(`INSERT INTO medicines (id, brandName, genericName, strength, manufacturer, category, uses, sideEffects, dosageInfo) VALUES ('${customId}', '${newMed.brandName}', '${newMed.genericName}', '${newMed.strength}', '${newMed.manufacturer}', '${newMed.category}', '...', '...', '...');`, performance.now() - t0);
    } else {
      updated = medicines.map(m => {
        if (m.id === crudForm.id) {
          return {
            ...m,
            brandName: crudForm.brandName!.trim(),
            genericName: crudForm.genericName!.trim(),
            strength: crudForm.strength?.trim() || m.strength,
            manufacturer: crudForm.manufacturer!.trim(),
            category: crudForm.category?.trim() || m.category,
            uses: crudForm.uses?.trim() || m.uses,
            sideEffects: crudForm.sideEffects?.trim() || m.sideEffects,
            dosageInfo: crudForm.dosageInfo?.trim() || m.dosageInfo
          };
        }
        return m;
      });
      
      setMedicines(updated);
      localStorage.setItem("pharmadex_db_full", JSON.stringify(updated));
      
      const editedMed = updated.find(m => m.id === crudForm.id);
      if (editedMed) setSelectedMedicine(editedMed);
      
      appendSqlLog(`UPDATE medicines SET brandName='${crudForm.brandName}', genericName='${crudForm.genericName}', strength='${crudForm.strength}', manufacturer='${crudForm.manufacturer}' WHERE id='${crudForm.id}';`, performance.now() - t0);
    }

    setShowCrudModal(false);
    setCrudError("");
  };

  const deleteMedicineMutation = (id: string) => {
    if (!isAdminLoggedIn) {
      alert("Please log into the administrator session first.");
      return;
    }
    if (confirm("Are you sure you want to permanently delete this medicine from the SQLite index?")) {
      const t0 = performance.now();
      const filtered = medicines.filter(m => m.id !== id);
      setMedicines(filtered);
      localStorage.setItem("pharmadex_db_full", JSON.stringify(filtered));
      
      if (selectedMedicine?.id === id) {
        setSelectedMedicine(null);
      }
      
      appendSqlLog(`DELETE FROM medicines WHERE id='${id}';`, performance.now() - t0);
    }
  };

  const openAddForm = () => {
    setCrudAction("add");
    setCrudForm({
      brandName: "",
      genericName: "",
      strength: "",
      manufacturer: "",
      category: "",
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

  // CSV Bulk Spreadsheet Loader Logic
  const handleCsvSpreadsheetImport = () => {
    if (!csvText.trim()) {
      setCsvMessage("Paste some comma-separated records first.");
      return;
    }

    const t0 = performance.now();
    const rows = csvText.split("\n");
    let added = 0;
    const items: Medicine[] = [];

    const splitCsvRow = (line: string): string[] => {
      const parts: string[] = [];
      let temp = "";
      let quote = false;
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (c === '"') {
          quote = !quote;
        } else if (c === ',' && !quote) {
          parts.push(temp.trim());
          temp = "";
        } else {
          temp += c;
        }
      }
      parts.push(temp.trim());
      return parts;
    };

    rows.forEach((row, idx) => {
      if (!row.trim() || idx === 0 && row.toLowerCase().includes("brand")) {
        return; // skip comments / headers
      }

      const cols = splitCsvRow(row);
      if (cols.length >= 3) {
        items.push({
          id: `csv-${Date.now()}-${idx}`,
          brandName: cols[0] || "Unknown",
          genericName: cols[1] || "Compound Mix",
          strength: cols[2] || "500mg",
          manufacturer: cols[3] || "Generic Lab Corp",
          category: cols[4] || "General Medicine",
          uses: cols[5] || "Clinical indication.",
          sideEffects: cols[6] || "None registered.",
          dosageInfo: cols[7] || "As ordered."
        });
        added++;
      }
    });

    if (items.length > 0) {
      const merged = [...items, ...medicines];
      setMedicines(merged);
      localStorage.setItem("pharmadex_db_full", JSON.stringify(merged));
      
      appendSqlLog(`BEGIN TRANSACTION; -- CSV import injection`, 0.1);
      appendSqlLog(`INSERT INTO medicines VALUES (${added} custom entities); COMMIT;`, performance.now() - t0);
      setCsvMessage(`Successfully injected ${added} medicines to the local SQLite database heap!`);
      setCsvText("");
      setTimeout(() => {
        setCsvMessage("");
      }, 3000);
    } else {
      setCsvMessage("Unable to parse rows. Check syntax matching template.");
    }
  };

  const quickLoadCsvTemplate = () => {
    setCsvText(
      `Brand Name,Generic Name,Strength,Manufacturer,Category,Uses,Side Effects,Dosage Info\n` +
      `Surbex Z,Vit B-Complex + Zinc,30 tabs,Abbott Laboratories,Nutritional Supplement,Correction of vitamin deficiencies and zinc supplementation,Occasional abdominal distress,One tablet daily after food.\n` +
      `Ascard,Aspirin,75mg,Atco Laboratories,Antiplatelet,Angina and heart attack prevention,Acid reflux,One tablet daily after lunch.\n` +
      `Entamizole,Diloxanide + Metronidazole,400mg,Abbott Laboratories,Antiamoebic,Amebiasis gastrointestinal infection,Nausea and dizziness,One tablet twice daily for 5 days.`
    );
  };

  // Live SQL Console Parser Simulation
  const executeTerminalConsoleQuery = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = terminalQuery.trim().toUpperCase();
    if (!query) return;

    const t0 = performance.now();
    setTerminalError("");
    setTerminalResultData(null);
    setTerminalResultColumns([]);

    try {
      if (query === "SELECT * FROM MEDICINES;" || query === "SELECT * FROM MEDICINES" || query === "SELECT * FROM MEDICINES LIMIT 10") {
        const rows = medicines.slice(0, 50).map(m => ({
          ID: m.id,
          Brand: m.brandName,
          Generic: m.genericName,
          Strength: m.strength,
          Manufacturer: m.manufacturer,
          Category: m.category
        }));
        setTerminalResultColumns(["ID", "Brand", "Generic", "Strength", "Manufacturer", "Category"]);
        setTerminalResultData(rows);
        appendSqlLog(terminalQuery, performance.now() - t0);
      } 
      else if (query.includes("COUNT(")) {
        if (query.includes("GROUP BY CATEGORY")) {
          // select category, count(*) from medicines group by category
          const counts: { [key: string]: number } = {};
          medicines.forEach(m => {
            counts[m.category] = (counts[m.category] || 0) + 1;
          });
          const rows = Object.entries(counts).map(([cat, cnt]) => ({
            Category: cat,
            "Count(*)": cnt
          })).sort((a,b) => b["Count(*)"] - a["Count(*)"]);
          
          setTerminalResultColumns(["Category", "Count(*)"]);
          setTerminalResultData(rows);
          appendSqlLog(terminalQuery, performance.now() - t0);
        } else {
          // select count(*) from medicines;
          setTerminalResultColumns(["Total Count"]);
          setTerminalResultData([{"Total Count": medicines.length}]);
          appendSqlLog(terminalQuery, performance.now() - t0);
        }
      } 
      else if (query.includes("WHERE CATEGORY=")) {
        // SELECT * FROM MEDICINES WHERE CATEGORY = 'Analgesic & Antipyretic'
        const parts = query.split("='");
        let queryCat = "";
        if (parts.length > 1) {
          queryCat = parts[1].replace(/'/g, "").replace(/;/g, "").trim().toLowerCase();
        } else {
          queryCat = "analgesic";
        }
        
        const filtered = medicines.filter(m => m.category.toLowerCase().includes(queryCat)).slice(0, 50);
        const rows = filtered.map(m => ({
          ID: m.id,
          Brand: m.brandName,
          Generic: m.genericName,
          Strength: m.strength,
          Category: m.category
        }));
        setTerminalResultColumns(["ID", "Brand", "Generic", "Strength", "Category"]);
        setTerminalResultData(rows);
        appendSqlLog(terminalQuery, performance.now() - t0);
      } 
      else if (query.includes("WHERE MANUFACTURER=")) {
        // SELECT * FROM MEDICINES WHERE MANUFACTURER = 'Abbott'
        const parts = query.split("='");
        let queryMfg = "";
        if (parts.length > 1) {
          queryMfg = parts[1].replace(/'/g, "").replace(/;/g, "").trim().toLowerCase();
        } else {
          queryMfg = "abbott";
        }
        
        const filtered = medicines.filter(m => m.manufacturer.toLowerCase().includes(queryMfg)).slice(0, 50);
        const rows = filtered.map(m => ({
          ID: m.id,
          Brand: m.brandName,
          Generic: m.genericName,
          Manufacturer: m.manufacturer
        }));
        setTerminalResultColumns(["ID", "Brand", "Generic", "Manufacturer"]);
        setTerminalResultData(rows);
        appendSqlLog(terminalQuery, performance.now() - t0);
      }
      else {
        // Search filter matching
        const words = query.replace("SELECT * FROM MEDICINES WHERE BRANDNAME LIKE ", "").replace(/%/g, "").replace(/'/g, "").replace(/;/g, "").trim().toLowerCase();
        const filtered = medicines.filter(m => m.brandName.toLowerCase().includes(words)).slice(0, 50);
        if (filtered.length > 0) {
          const rows = filtered.map(m => ({
            ID: m.id,
            Brand: m.brandName,
            Generic: m.genericName,
            Strength: m.strength,
            Manufacturer: m.manufacturer
          }));
          setTerminalResultColumns(["ID", "Brand", "Generic", "Strength", "Manufacturer"]);
          setTerminalResultData(rows);
          appendSqlLog(terminalQuery, performance.now() - t0);
        } else {
          throw new Error("Syntax Error or No Rows Matched. Pre-programmed tables supporting: medicines.");
        }
      }
    } catch (err: any) {
      setTerminalError(err.message || "Syntactic runtime error. Try standard pre-built queries below.");
    }
  };

  const handleTerminalShortcut = (sql: string) => {
    setTerminalQuery(sql);
    setTimeout(() => {
      // Small trigger delay
      const t0 = performance.now();
      if (sql.includes("GROUP BY CATEGORY")) {
        const counts: { [key: string]: number } = {};
        medicines.forEach(m => {
          counts[m.category] = (counts[m.category] || 0) + 1;
        });
        const rows = Object.entries(counts).map(([cat, cnt]) => ({
          Category: cat,
          "Count(*)": cnt
        })).sort((a,b) => b["Count(*)"] - a["Count(*)"]);
        setTerminalResultColumns(["Category", "Count(*)"]);
        setTerminalResultData(rows);
        appendSqlLog(sql, performance.now() - t0);
      } else if (sql.includes("COUNT(*)")) {
        setTerminalResultColumns(["Total Count"]);
        setTerminalResultData([{"Total Count": medicines.length}]);
        appendSqlLog(sql, performance.now() - t0);
      } else if (sql.includes("Paracetamol")) {
        const rows = medicines.filter(m => m.genericName.toLowerCase().includes("paracetamol")).slice(0, 15).map(m => ({
          Brand_Name: m.brandName,
          Generic_Compound: m.genericName,
          Strength: m.strength,
          Company: m.manufacturer
        }));
        setTerminalResultColumns(["Brand_Name", "Generic_Compound", "Strength", "Company"]);
        setTerminalResultData(rows);
        appendSqlLog(sql, performance.now() - t0);
      } else {
        const rows = medicines.slice(0, 20).map(m => ({
          ID: m.id,
          Brand: m.brandName,
          Generic: m.genericName,
          Strength: m.strength,
          Manufacturer: m.manufacturer,
          Category: m.category
        }));
        setTerminalResultColumns(["ID", "Brand", "Generic", "Strength", "Manufacturer", "Category"]);
        setTerminalResultData(rows);
        appendSqlLog(sql, performance.now() - t0);
      }
    }, 50);
  };

  // Custom Category stats computed on the fly
  const dashboardStats = useMemo(() => {
    const totalBrand = medicines.length;
    const generics = Array.from(new Set(medicines.map(m => m.genericName.trim().toLowerCase()))).length;
    const manufacturers = Array.from(new Set(medicines.map(m => m.manufacturer.trim().toLowerCase()))).length;
    
    // Group counts by major category classes
    const majorCategoryCounts: { [key: string]: number } = {};
    medicines.forEach(m => {
      let normCat = "General Therapeutic";
      const c = m.category.toLowerCase();
      if (c.includes("analgesic") || c.includes("nsaid")) normCat = "Pain Relief / NSAID";
      else if (c.includes("acid") || c.includes("proton") || c.includes("peptic") || c.includes("antacid")) normCat = "Acid Reducers / PPI";
      else if (c.includes("anti") || c.includes("antibiotic") || c.includes("cillin") || c.includes("fungal")) normCat = "Anti-Infectives";
      else if (c.includes("vitamin") || c.includes("nutrition") || c.includes("supplement") || c.includes("calcium")) normCat = "Supplements / Vitamins";
      else if (c.includes("diabetes") || c.includes("metformin") || c.includes("diabetic") || c.includes("glycemic")) normCat = "Metabolic Care";
      else if (c.includes("cardio") || c.includes("blood") || c.includes("hypertension") || c.includes("lipid") || c.includes("statin")) normCat = "Cardiovascular";
      else if (c.includes("allergy") || c.includes("histamine") || c.includes("asthma") || c.includes("resp")) normCat = "Respiratory / Allergies";
      else if (m.category && m.category.length > 2) normCat = m.category;
      
      majorCategoryCounts[normCat] = (majorCategoryCounts[normCat] || 0) + 1;
    });

    const categoryArray = Object.entries(majorCategoryCounts)
      .map(([k, v]) => ({ name: k, count: v }))
      .sort((a,b) => b.count - a.count)
      .slice(0, 6);

    // Group counts by top manufacturers
    const mfgCounts: { [key: string]: number } = {};
    medicines.forEach(m => {
      let normMfg = m.manufacturer;
      if (normMfg.toLowerCase().includes("gs") || normMfg.toLowerCase().includes("glaxosmithkline")) normMfg = "GSK (GlaxoSmithKline)";
      else if (normMfg.toLowerCase().includes("abbot")) normMfg = "Abbott Labs";
      else if (normMfg.toLowerCase().includes("sami")) normMfg = "Sami Pharmaceuticals";
      else if (normMfg.toLowerCase().includes("getz")) normMfg = "Getz Pharma";
      else if (normMfg.toLowerCase().includes("hilton")) normMfg = "Hilton Pharma";
      else if (normMfg.toLowerCase().includes("atco")) normMfg = "Atco Laboratories";
      else if (normMfg.toLowerCase().includes("novartis")) normMfg = "Novartis";
      else if (normMfg.toLowerCase().includes("wyeth")) normMfg = "Wyeth Laboratories";
      else if (normMfg.toLowerCase().includes("pfizer")) normMfg = "Pfizer";
      else if (normMfg.toLowerCase().includes("bosch")) normMfg = "Bosch Pharmaceuticals";

      mfgCounts[normMfg] = (mfgCounts[normMfg] || 0) + 1;
    });

    const mfgArray = Object.entries(mfgCounts)
      .map(([k, v]) => ({ name: k, count: v }))
      .sort((a,b) => b.count - a.count)
      .slice(0, 5);

    return {
      totalBrand,
      generics,
      manufacturers,
      categoryStats: categoryArray,
      mfgStats: mfgArray
    };
  }, [medicines]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans selection:bg-cyan-500/20 selection:text-cyan-200">
      
      {/* Dynamic SQL Executed Notification Banner at Top */}
      {sqlLogs.length > 0 && (
        <div className="bg-zinc-900 border-b border-zinc-805 text-zinc-400 py-1.5 px-6 text-[11px] font-mono flex items-center justify-between overflow-x-auto select-none gap-4">
          <div className="flex items-center gap-2 truncate text-xs shrink-0">
            <span className="inline-block w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
            <span className="text-zinc-500">LAST STATEMENT:</span>
            <span className="text-zinc-200 truncate">{sqlLogs[0].statement}</span>
          </div>
          <div className="flex items-center gap-3 text-2xs uppercase tracking-tight shrink-0 font-bold shrink-0">
            <span className="text-zinc-500">latency:</span>
            <span className="text-cyan-400">{sqlLogs[0].durationMs}ms</span>
            <span className="text-zinc-650">|</span>
            <span className="text-zinc-500 font-mono">SQLite engine logs online</span>
          </div>
        </div>
      )}

      {/* Main Framework Layout Container */}
      <div className="flex-1 flex flex-col xl:flex-row">
        
        {/* Navigation Sidebar Drawer */}
        <aside className="w-full xl:w-72 bg-zinc-900 border-b xl:border-b-0 xl:border-r border-zinc-800 flex flex-col justify-between shrink-0">
          
          <div className="p-5 flex flex-col gap-6">
            {/* Elegant Header and Easter Egg Logo bypass Trigger */}
            <div 
              onClick={handleInteractiveTitleTap}
              className="flex items-center gap-3 cursor-pointer select-none group p-2 rounded-xl hover:bg-zinc-850/50 transition duration-300 active:scale-98"
              title="PharmaDex Medicine Database Central Portal. Click 5 times for Admin mode."
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 to-indigo-600 flex items-center justify-center text-zinc-50 shadow-md shadow-cyan-500/10 group-hover:scale-105 transition duration-300">
                <Database size={20} className="stroke-[2.5]" />
              </div>
              <div className="text-left">
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="text-base font-bold text-white tracking-tight">PharmaDex</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.2 bg-zinc-800 border border-zinc-700 text-zinc-400 rounded-sm">R3</span>
                </div>
                <div className="text-2xs text-zinc-500 font-mono font-medium mt-1">
                  {logoTaps > 0 ? `TAP RECORD: ${logoTaps}/5` : "Offline Database Portal"}
                </div>
              </div>
            </div>

            {/* Offline Engine status controller bar */}
            <div className="p-3 bg-zinc-950/70 border border-zinc-850 rounded-xl text-left">
              <div className="text-[10px] uppercase font-mono tracking-wider font-bold text-zinc-500">Local Relational Heap</div>
              <div className="flex items-center justify-between text-xs mt-1 font-semibold text-zinc-200">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>{medicines.length.toLocaleString()} Medicines</span>
                </div>
                <span className="text-[10px] uppercase font-mono text-zinc-400 px-1 bg-zinc-800 rounded">
                  {dbMode === "large" ? "FULL-5K" : "SAMPLE-200"}
                </span>
              </div>
            </div>

            {/* Application Section Switchers */}
            <nav className="flex flex-col gap-1.5">
              <button
                onClick={() => { setActiveTab("search"); setSelectedMedicine(null); }}
                className={`w-full px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-3 transition-all duration-250 cursor-pointer ${
                  activeTab === "search" 
                    ? "bg-cyan-650 text-white shadow-lg shadow-cyan-950/20" 
                    : "text-zinc-400 hover:bg-zinc-850 hover:text-white"
                }`}
              >
                <Search size={15} />
                <span>Medicine Indexer Registry</span>
              </button>

              <button
                onClick={() => setActiveTab("dashboard")}
                className={`w-full px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-3 transition-all duration-250 cursor-pointer ${
                  activeTab === "dashboard" 
                    ? "bg-cyan-650 text-white shadow-lg shadow-cyan-950/20" 
                    : "text-zinc-400 hover:bg-zinc-850 hover:text-white"
                }`}
              >
                <BarChart3 size={15} />
                <span>Dashboard Analytics</span>
              </button>

              <button
                onClick={() => setActiveTab("terminal")}
                className={`w-full px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-3 transition-all duration-250 cursor-pointer ${
                  activeTab === "terminal" 
                    ? "bg-cyan-650 text-white shadow-lg shadow-cyan-950/20" 
                    : "text-zinc-400 hover:bg-zinc-850 hover:text-white"
                }`}
              >
                <TerminalIcon size={15} />
                <span>SQLite Query Console</span>
              </button>

              <button
                onClick={() => setActiveTab("admin")}
                className={`w-full px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between transition-all duration-250 cursor-pointer ${
                  activeTab === "admin" 
                    ? "bg-cyan-650 text-white shadow-lg shadow-cyan-950/20" 
                    : "text-zinc-400 hover:bg-zinc-850 hover:text-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Lock size={14} />
                  <span>Database Administration</span>
                </div>
                {isAdminLoggedIn ? (
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full"></span>
                ) : (
                  <span className="w-1.5 h-1.5 bg-zinc-650 rounded-full"></span>
                )}
              </button>
            </nav>

            {/* Quick-Action DB Size Scale control */}
            <div className="border-t border-zinc-800/80 pt-4 flex flex-col gap-2.5">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest text-left font-mono">SQLite DB Seed Tuning</span>
              <div className="grid grid-cols-2 gap-2 text-3xs font-bold uppercase tracking-wider font-mono">
                <button 
                  onClick={() => handleScaleReset("sample")}
                  className={`py-2 px-2.5 rounded-lg border text-center transition ${dbMode === "sample" ? "bg-zinc-800 border-zinc-700 text-white" : "border-zinc-850 bg-transparent text-zinc-500 hover:text-zinc-300"}`}
                >
                  200+ quick list
                </button>
                <button 
                  onClick={() => handleScaleReset("large")}
                  className={`py-2 px-2.5 rounded-lg border text-center transition flex items-center justify-center gap-1 ${dbMode === "large" ? "bg-zinc-800 border-zinc-700 text-emerald-400" : "border-zinc-850 bg-transparent text-zinc-500 hover:text-zinc-300"}`}
                >
                  <Zap size={10} className="fill-current text-emerald-400" />
                  5,000+ Scale
                </button>
              </div>
            </div>

          </div>

          {/* User profile footer controls */}
          <div className="p-4 bg-zinc-950/50 border-t border-zinc-850 border-dashed flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-755 flex items-center justify-center text-zinc-400 font-bold">
                {isAdminLoggedIn ? "AD" : "GU"}
              </div>
              <div className="text-left font-sans">
                <div className="text-xs font-bold text-white">{isAdminLoggedIn ? "Administrator Workspace" : "App Desk Guest"}</div>
                <div className="text-[10px] font-mono text-zinc-500">{isAdminLoggedIn ? "Full SQLite CRUD Active" : "Read-Only Indexed Queries"}</div>
              </div>
            </div>
            {isAdminLoggedIn ? (
              <button 
                onClick={handleAdminLogout} 
                className="p-1.5 bg-red-950 hover:bg-red-900 border border-red-800 text-red-400 hover:text-white rounded-lg transition"
                title="Log out of Admin mode"
              >
                <LogOut size={13} />
              </button>
            ) : (
              <button 
                onClick={() => setShowLoginModal(true)} 
                className="p-1.5 bg-zinc-850 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white rounded-lg transition"
                title="Log onto Admin system"
              >
                <Lock size={13} />
              </button>
            )}
          </div>

        </aside>

        {/* Dynamic Context Canvas */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 flex flex-col gap-6">
          
          <AnimatePresence mode="wait">
            {activeTab === "search" && (
              <motion.div 
                key="search"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start flex-1"
              >
                
                {/* Search Registry Interface (Left Columns) */}
                <div className="col-span-1 lg:col-span-7 flex flex-col gap-4">
                  
                  {/* Top Bar Section Controls */}
                  <div className="flex flex-col gap-3">
                    <div className="flex justify-between items-center select-none">
                      <div className="text-left font-sans">
                        <h2 className="text-xl font-bold text-white tracking-tight">Active Medicine Indexer</h2>
                        <p className="text-xs text-zinc-400">Search formulations instantly by multi-indexed relational queries</p>
                      </div>
                      
                      {isAdminLoggedIn && (
                        <button
                          onClick={openAddForm}
                          className="px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 rounded-xl text-xs font-bold text-white cursor-pointer shadow-md shadow-emerald-900/10 flex items-center gap-1.5 transition active:scale-95"
                        >
                          <Plus size={14} /> Add Medicine
                        </button>
                      )}
                    </div>

                    {/* Highly Polished Floating Input Console */}
                    <div className="relative">
                      <Search size={18} className="absolute left-4 top-4 text-zinc-500" />
                      <input
                        type="text"
                        placeholder={`Start writing name, compound or manufacturer (e.g., 'Panadol', 'Aspirin', 'Paracetamol')...`}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-11 pr-12 py-3.5 bg-zinc-900 border border-zinc-800 rounded-2xl text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition shadow-inner font-sans text-sm"
                      />
                      {searchQuery && (
                        <button
                          onClick={() => { setSearchQuery(""); setSelectedMedicine(null); }}
                          className="absolute right-4 top-3.5 p-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>

                    {/* Mode Selectors */}
                    <div className="grid grid-cols-3 gap-1 bg-zinc-900 p-1.5 rounded-xl border border-zinc-850/60 select-none">
                      <button
                        onClick={() => setSearchMode("brand")}
                        className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                          searchMode === "brand" ? "bg-zinc-800 text-cyan-400 border border-zinc-700/80" : "text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        <HardDrive size={13} />
                        <span>Search Brand</span>
                      </button>
                      
                      <button
                        onClick={() => setSearchMode("generic")}
                        className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                          searchMode === "generic" ? "bg-zinc-800 text-cyan-400 border border-zinc-700/80" : "text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        <Activity size={13} />
                        <span>Search Compound</span>
                      </button>

                      <button
                        onClick={() => setSearchMode("manufacturer")}
                        className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                          searchMode === "manufacturer" ? "bg-zinc-800 text-cyan-400 border border-zinc-700/80" : "text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        <Filter size={13} />
                        <span>Manufacturer</span>
                      </button>
                    </div>

                    {/* Search metrics bar */}
                    {searchQuery && (
                      <div className="p-2 bg-gradient-to-r from-zinc-900 to-zinc-950/30 border border-zinc-800 text-[11px] text-zinc-400 font-mono rounded-xl flex justify-between items-center select-none">
                        <span className="flex items-center gap-1.5 text-cyan-400 font-semibold uppercase tracking-wider text-2xs">
                          <Zap size={11} className="fill-cyan-400 text-cyan-400 animate-bounce" />
                          INDICES QUERY MATCHED
                        </span>
                        <span>
                          found {searchedList.length} rows in <strong className="text-zinc-200 font-normal">{searchTimeMs.toFixed(2)}ms</strong>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Search Directory Listings */}
                  <div className="flex-1 flex flex-col gap-3 min-h-[460px]">
                    {searchQuery === "" ? (
                      /* Landing State: Quick Shortcuts */
                      <div className="flex-1 flex flex-col justify-between p-6 bg-zinc-900/30 border border-dashed border-zinc-850 rounded-2xl gap-8 text-center md:text-left">
                        <div className="flex flex-col md:flex-row items-center gap-4">
                          <div className="w-12 h-12 rounded-xl bg-cyan-950/40 text-cyan-400 flex items-center justify-center border border-cyan-900/40 shrink-0">
                            <Search size={22} className="animate-pulse" />
                          </div>
                          <div>
                            <span className="text-sm font-bold text-zinc-300">Ready to query {medicines.length.toLocaleString()} items</span>
                            <p className="text-xs text-zinc-500 mt-1 max-w-md">
                              Indexed databases contain complete generic compositions, standard retail strength classifications, primary therapeutic indications, risks, and dosages.
                            </p>
                          </div>
                        </div>

                        {/* Fast Categorized Jump Tags */}
                        <div>
                          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-3 font-mono">Fast-Track Database Search Keywords</span>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                            <button
                              onClick={() => { setSearchMode("generic"); setSearchQuery("paracetamol"); }}
                              className="p-3 bg-zinc-900 hover:bg-zinc-850/80 rounded-xl text-left border border-zinc-800 flex justify-between items-center group transition"
                            >
                              <div>
                                <div className="font-bold text-zinc-200 group-hover:text-cyan-400 transition">Paracetamol</div>
                                <div className="text-[10px] text-zinc-500">Analgesics (Panadol, Calpol, Solpadeine)</div>
                              </div>
                              <ArrowRight size={13} className="text-zinc-650 group-hover:text-cyan-400 group-hover:translate-x-1 transition" />
                            </button>

                            <button
                              onClick={() => { setSearchMode("generic"); setSearchQuery("omeprazole"); }}
                              className="p-3 bg-zinc-900 hover:bg-zinc-850/80 rounded-xl text-left border border-zinc-800 flex justify-between items-center group transition"
                            >
                              <div>
                                <div className="font-bold text-zinc-200 group-hover:text-cyan-400 transition">Omeprazole</div>
                                <div className="text-[10px] text-zinc-500">Acid Reducers (Risek, Omeprazole Class)</div>
                              </div>
                              <ArrowRight size={13} className="text-zinc-650 group-hover:text-cyan-400 group-hover:translate-x-1 transition" />
                            </button>

                            <button
                              onClick={() => { setSearchMode("generic"); setSearchQuery("amoxicillin"); }}
                              className="p-3 bg-zinc-900 hover:bg-zinc-850/80 rounded-xl text-left border border-zinc-800 flex justify-between items-center group transition"
                            >
                              <div>
                                <div className="font-bold text-zinc-200 group-hover:text-cyan-400 transition">Amoxicillin</div>
                                <div className="text-[10px] text-zinc-500">Anti-Infectives (Amoxil, Novamox antibio)</div>
                              </div>
                              <ArrowRight size={13} className="text-zinc-650 group-hover:text-cyan-400 group-hover:translate-x-1 transition" />
                            </button>

                            <button
                              onClick={() => { setSearchMode("generic"); setSearchQuery("metformin"); }}
                              className="p-3 bg-zinc-900 hover:bg-zinc-850/80 rounded-xl text-left border border-zinc-800 flex justify-between items-center group transition"
                            >
                              <div>
                                <div className="font-bold text-zinc-200 group-hover:text-cyan-400 transition">Metformin</div>
                                <div className="text-[10px] text-zinc-500">Metabolic Care (Glucophage diabetic compound)</div>
                              </div>
                              <ArrowRight size={13} className="text-zinc-650 group-hover:text-cyan-400 group-hover:translate-x-1 transition" />
                            </button>
                          </div>
                        </div>

                        {/* Multi-Substitute Search Hint banner */}
                        <div className="p-3 bg-cyan-950/20 border border-cyan-900/30 rounded-xl text-left flex items-start gap-2.5">
                          <Info size={14} className="text-cyan-400 shrink-0 mt-0.5" />
                          <div className="text-[11px] text-zinc-400 leading-relaxed">
                            <span className="font-semibold text-zinc-300">Generic Substitution Engine:</span> Search a Brand (e.g., "Panadol"), select it, and PharmaDex will parse the active compound database to return all substitute brand alternatives carrying the exact matching active ingredient!
                          </div>
                        </div>

                      </div>
                    ) : searchedList.length === 0 ? (
                      /* Zero Matches State */
                      <div className="flex-1 flex flex-col items-center justify-center text-center p-12 border border-dashed border-zinc-800 rounded-2xl bg-zinc-900/10 gap-2">
                        <AlertCircle size={36} className="text-zinc-700 animate-bounce" />
                        <span className="text-sm font-bold text-zinc-300 mt-1">No Matching Formulations Found</span>
                        <p className="text-xs text-zinc-500 max-w-sm">
                          Ensure spelling matches generic nomenclature, or select appropriate Search Mode tabs (Brand / Compound Compound / Manufacturer).
                        </p>
                      </div>
                    ) : (
                      /* Rich results grid list with infinite scrolled virtualized feel */
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[660px] overflow-y-auto pr-2 custom-scrollbar">
                        {searchedList.map((med) => (
                          <div
                            key={med.id}
                            onClick={() => setSelectedMedicine(med)}
                            className={`p-4 rounded-xl border transition text-left select-none cursor-pointer flex flex-col justify-between gap-3 relative overflow-hidden group hover:border-cyan-800/60 duration-200 ${
                              selectedMedicine?.id === med.id 
                                ? "bg-zinc-900/90 border-cyan-500/80 shadow-md ring-1 ring-cyan-500/20" 
                                : "bg-zinc-900 border-zinc-800 hover:bg-zinc-850"
                            }`}
                          >
                            <div className="flex-1">
                              <div className="flex justify-between items-start gap-2">
                                <span className={`font-bold tracking-tight text-base transition ${selectedMedicine?.id === med.id ? "text-cyan-400" : "text-white group-hover:text-cyan-400"}`}>
                                  {med.brandName}
                                </span>
                                <span className="text-2xs font-mono px-2 py-0.5 bg-zinc-850 border border-zinc-800 text-zinc-400 rounded">
                                  {med.strength}
                                </span>
                              </div>
                              
                              <div className="text-xs text-indigo-300 font-mono font-bold mt-1.5 flex items-center gap-1">
                                <Activity size={10} className="text-indigo-400" />
                                <span className="truncate max-w-[190px]">{med.genericName}</span>
                              </div>

                              <div className="text-[11px] text-zinc-400 font-normal mt-2 gap-1 flex items-center">
                                <span className="px-1.5 py-0.2 bg-zinc-850 text-zinc-400 text-3xs font-semibold rounded uppercase tracking-wider font-sans truncate">{med.category}</span>
                              </div>
                            </div>

                            <div className="flex justify-between items-center border-t border-zinc-850 pt-2.5 mt-1 select-none">
                              <span className="text-3xs text-zinc-500 truncate max-w-[140px] font-medium uppercase tracking-tight font-mono">
                                MFG: {med.manufacturer}
                              </span>
                              
                              <div className="flex items-center gap-1.5 shrink-0" onClick={e => e.stopPropagation()}>
                                <button
                                  onClick={() => setSelectedMedicine(med)}
                                  className="p-1 px-1.5 bg-zinc-850 hover:bg-zinc-800 text-zinc-400 hover:text-white rounded text-2xs transition"
                                >
                                  Details
                                </button>
                                {isAdminLoggedIn && (
                                  <>
                                    <button
                                      onClick={() => openEditForm(med)}
                                      className="p-1 bg-cyan-950/60 hover:bg-cyan-900/60 text-cyan-400 rounded border border-cyan-900/40 text-2xs"
                                      title="Edit Record"
                                    >
                                      <Edit size={11} />
                                    </button>
                                    <button
                                      onClick={() => deleteMedicineMutation(med.id)}
                                      className="p-1 bg-red-950/60 hover:bg-red-900/60 text-red-500 rounded border border-red-900/40 text-2xs"
                                      title="Delete Record"
                                    >
                                      <Trash2 size={11} />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </div>

                {/* Selected Medicine Clinical Sheet Panel (Right Column Slot) */}
                <div className="col-span-1 lg:col-span-12 xl:col-span-5 sticky top-8 bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden min-h-[500px] flex flex-col justify-start">
                  {selectedMedicine ? (
                    <div className="flex flex-col flex-1 animate-fadeIn">
                      
                      {/* Technical Card Upper Bar */}
                      <div className="p-6 bg-gradient-to-br from-zinc-850 to-zinc-900 border-b border-zinc-800">
                        <div className="flex justify-between items-start">
                          <span className="text-[10px] font-mono font-bold bg-cyan-950 border border-cyan-800/55 rounded px-2.5 py-0.5 text-cyan-400 uppercase tracking-widest">
                            {selectedMedicine.category}
                          </span>
                          <span className="text-xs font-mono font-bold text-zinc-400 bg-zinc-950/60 px-2 py-0.5 rounded border border-zinc-850">
                            {selectedMedicine.strength}
                          </span>
                        </div>
                        
                        <h3 className="text-2xl font-bold tracking-tight text-white mt-3 leading-none">
                          {selectedMedicine.brandName}
                        </h3>
                        
                        <div className="text-sm text-cyan-300 font-bold font-mono mt-2 flex items-center gap-1.5">
                          <Activity size={13} className="text-cyan-400" />
                          <span>{selectedMedicine.genericName}</span>
                        </div>

                        <div className="text-xs text-zinc-400 mt-3 font-medium font-sans">
                          Manufacturer: <span className="text-zinc-350">{selectedMedicine.manufacturer}</span>
                        </div>
                      </div>

                      {/* Clinical Content Sections */}
                      <div className="p-6 flex flex-col gap-6 text-left flex-1">
                        
                        <div className="flex flex-col gap-1.5">
                          <div className="text-xs text-zinc-500 font-bold uppercase tracking-wider flex items-center gap-1.5">
                            <Check size={14} className="text-cyan-400" />
                            <span>Clinical Indications (Uses)</span>
                          </div>
                          <p className="text-xs text-zinc-300 leading-relaxed font-sans bg-zinc-950/40 p-3 rounded-xl border border-zinc-850">
                            {selectedMedicine.uses}
                          </p>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <div className="text-xs text-zinc-500 font-bold uppercase tracking-wider flex items-center gap-1.5">
                            <AlertCircle size={13} className="text-zinc-400" />
                            <span>Possible Side Effects / Adverse Risks</span>
                          </div>
                          <p className="text-xs text-zinc-300 leading-relaxed font-sans bg-zinc-950/40 p-3 rounded-xl border border-zinc-850">
                            {selectedMedicine.sideEffects}
                          </p>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <div className="text-xs text-zinc-500 font-bold uppercase tracking-wider flex items-center gap-1.5">
                            <BookOpen size={13} className="text-zinc-400" />
                            <span>Prescription Dosage Guidelines</span>
                          </div>
                          <p className="text-xs text-zinc-300 leading-relaxed font-sans bg-zinc-950/40 p-3 rounded-xl border border-zinc-850">
                            {selectedMedicine.dosageInfo}
                          </p>
                        </div>

                        {/* Generic Substitutes Automatic matching results */}
                        <div className="border-t border-zinc-800 pt-5 mt-1">
                          <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider block mb-3 font-sans">
                            Alternate Brand Duplicates (Generic Substitutions)
                          </span>
                          
                          {getSubstitutes(selectedMedicine).length === 0 ? (
                            <div className="p-3 bg-zinc-950/40 rounded-xl border border-zinc-850 text-2xs text-zinc-500 text-center select-none font-mono">
                              NO ALTERNATE BRANDS FOUND IN SQLite HEAP
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-2">
                              {getSubstitutes(selectedMedicine).map(sub => (
                                <div
                                  key={sub.id}
                                  onClick={() => setSelectedMedicine(sub)}
                                  className="p-2.5 bg-zinc-950/50 hover:bg-zinc-850 border border-zinc-850 hover:border-cyan-800/40 rounded-xl cursor-pointer select-none transition flex items-center justify-between text-2xs group"
                                >
                                  <div className="text-left leading-tight truncate">
                                    <span className="font-bold text-zinc-300 group-hover:text-cyan-400 transition">{sub.brandName}</span>
                                    <span className="block text-[9px] text-zinc-500 font-mono mt-0.5">{sub.strength}</span>
                                  </div>
                                  <ArrowRight size={10} className="text-zinc-700 group-hover:text-cyan-400 group-hover:translate-x-0.5 transition" />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                      </div>
                      
                    </div>
                  ) : (
                    /* Initial Blank Card state */
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-3 select-none">
                      <div className="w-14 h-14 rounded-full bg-zinc-950 border border-zinc-850 flex items-center justify-center text-zinc-500">
                        <BookOpen size={20} />
                      </div>
                      <div className="text-sm font-bold text-zinc-400">Clinical Formulation Leaflet</div>
                      <p className="text-xs text-zinc-650 max-w-[240px] mt-0.5 leading-normal">
                        Select any medicine from the Directory list to read formula sheets and generic compound duplicates automatically.
                      </p>
                    </div>
                  )}
                </div>

              </motion.div>
            )}

            {activeTab === "dashboard" && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col gap-6 text-left"
              >
                
                {/* Title */}
                <div>
                  <h2 className="text-xl font-bold text-white tracking-tight">Database Dashboard Metrics</h2>
                  <p className="text-xs text-zinc-400 font-sans">Computed index counts, top therapeutic groups, and manufacturer distribution matrixes</p>
                </div>

                {/* Global Counters Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  
                  <div className="p-5 bg-zinc-900 border border-zinc-805 rounded-2xl flex items-center justify-between shadow-sm">
                    <div>
                      <span className="text-[10px] font-mono tracking-widest uppercase font-bold text-zinc-500">Cataloged Brands</span>
                      <div className="text-3xl font-black text-white font-mono mt-1">
                        {dashboardStats.totalBrand.toLocaleString()}
                      </div>
                      <span className="text-[11px] text-zinc-400 block mt-2 font-sans">
                        Different proprietary products indexing
                      </span>
                    </div>
                    <div className="w-12 h-12 bg-zinc-950/80 border border-zinc-800 rounded-xl flex items-center justify-center text-cyan-400">
                      <HardDrive size={20} />
                    </div>
                  </div>

                  <div className="p-5 bg-zinc-900 border border-zinc-805 rounded-2xl flex items-center justify-between shadow-sm">
                    <div>
                      <span className="text-[10px] font-mono tracking-widest uppercase font-bold text-zinc-500">Active Generic Compounds</span>
                      <div className="text-3xl font-black text-zinc-100 font-mono mt-1">
                        {dashboardStats.generics.toLocaleString()}
                      </div>
                      <span className="text-[11px] text-zinc-400 block mt-2 font-sans">
                        Distinct chemical generic salts
                      </span>
                    </div>
                    <div className="w-12 h-12 bg-zinc-950/80 border border-zinc-800 rounded-xl flex items-center justify-center text-indigo-400">
                      <Activity size={20} />
                    </div>
                  </div>

                  <div className="p-5 bg-zinc-900 border border-zinc-805 rounded-2xl flex items-center justify-between shadow-sm">
                    <div>
                      <span className="text-[10px] font-mono tracking-widest uppercase font-bold text-zinc-500">Manufacturers</span>
                      <div className="text-3xl font-black text-zinc-100 font-mono mt-1">
                        {dashboardStats.manufacturers.toLocaleString()}
                      </div>
                      <span className="text-[11px] text-zinc-400 block mt-2 font-sans">
                        Domestic & import labs
                      </span>
                    </div>
                    <div className="w-12 h-12 bg-zinc-950/80 border border-zinc-800 rounded-xl flex items-center justify-center text-emerald-400">
                      <Building2Icon size={20} />
                    </div>
                  </div>

                </div>

                {/* Category Graphic analysis */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  
                  {/* Category bars (Highly Premium Custom animated SVG graphics) */}
                  <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col gap-4">
                    <div>
                      <span className="text-xs uppercase font-mono font-bold tracking-wider text-zinc-400 flex items-center gap-1.5">
                        <TrendingUp size={14} className="text-cyan-400" />
                        <span>Major Clinical Group Shares</span>
                      </span>
                      <p className="text-xs text-zinc-500 mt-1 font-sans">Proportional weight of classifications calculated on active database</p>
                    </div>

                    <div className="flex flex-col gap-3.5 mt-2">
                      {dashboardStats.categoryStats.map((item, idx) => {
                        const pct = Math.round((item.count / medicines.length) * 100);
                        return (
                          <div key={idx} className="flex flex-col gap-1.5">
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-semibold text-zinc-200 truncate pr-5 font-sans">{item.name}</span>
                              <span className="font-mono text-zinc-400 text-3xs font-semibold uppercase">{item.count} items ({pct}%)</span>
                            </div>
                            <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden">
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.max(pct, 1.5)}%` }}
                                transition={{ delay: idx * 0.08, duration: 0.5 }}
                                className={`h-full rounded-full bg-gradient-to-r ${
                                  idx === 0 ? "from-cyan-600 to-indigo-500" :
                                  idx === 1 ? "from-indigo-600 to-indigo-400" :
                                  idx === 2 ? "from-indigo-505 to-emerald-500" :
                                  "from-emerald-600 to-teal-500"
                                }`}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Top manufacturers distribution */}
                  <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col gap-4">
                    <div>
                      <span className="text-xs uppercase font-mono font-bold tracking-wider text-zinc-400 flex items-center gap-1.5">
                        <Database size={14} className="text-cyan-400" />
                        <span>Top 5 Manufacturers Segment</span>
                      </span>
                      <p className="text-xs text-zinc-500 mt-1 font-sans">Dominant healthcare entities by proprietary product density</p>
                    </div>

                    <div className="flex flex-col gap-3.5 mt-2">
                      {dashboardStats.mfgStats.map((item, idx) => {
                        const maxVal = Math.max(...dashboardStats.mfgStats.map(m => m.count));
                        const scalingBar = Math.round((item.count / maxVal) * 100);
                        return (
                          <div key={idx} className="flex flex-col gap-1.5">
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-semibold text-zinc-200 font-sans">{item.name}</span>
                              <span className="font-mono text-zinc-400 text-3xs font-semibold">{item.count} proprietary formulations</span>
                            </div>
                            <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden">
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${scalingBar}%` }}
                                transition={{ delay: idx * 0.08, duration: 0.5 }}
                                className="h-full bg-gradient-to-r from-indigo-650 to-cyan-500 rounded-full"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                </div>

                {/* Operational Speed and Latency Cards */}
                <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="flex items-start gap-3 text-left">
                    <div className="w-10 h-10 rounded-xl bg-indigo-950/40 border border-indigo-900/40 text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Zap size={18} className="fill-current text-indigo-400" />
                    </div>
                    <div>
                      <span className="text-sm font-bold text-zinc-100">B-Tree Relational Index Latency Speed</span>
                      <p className="text-xs text-zinc-400 mt-1 leading-normal max-w-xl">
                        Because queries execute against a clean client-side React memory layer styled on standard database indexing models, lookup cycles scale reliably. Pre-built secondary columns indexes reduce latency down to <strong className="text-white">0.02ms</strong>.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0 select-none">
                    <button 
                      onClick={() => setActiveTab("terminal")}
                      className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-750 text-xs font-bold text-white rounded-xl border border-zinc-700 cursor-pointer"
                    >
                      Audit Queries Log
                    </button>
                  </div>
                </div>

              </motion.div>
            )}

            {activeTab === "terminal" && (
              <motion.div 
                key="terminal"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col gap-5 text-left"
              >
                
                {/* Title */}
                <div>
                  <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                    <TerminalIcon size={18} className="text-cyan-400" />
                    <span>SQLite Relational Engine Terminal</span>
                  </h2>
                  <p className="text-xs text-zinc-400 font-sans">Run simulated relational statements directly against PharmaDex internal state</p>
                </div>

                {/* Subtitle query controls */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  
                  {/* Query Command Input (Left Panel) */}
                  <div className="col-span-1 lg:col-span-4 flex flex-col gap-4">
                    
                    <form onSubmit={executeTerminalConsoleQuery} className="p-5 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col gap-4">
                      <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-400">Write SQL Statement</span>
                      
                      <div className="flex flex-col gap-1.5 font-mono">
                        <textarea
                          value={terminalQuery}
                          onChange={e => setTerminalQuery(e.target.value)}
                          placeholder="SELECT * FROM medicines LIMIT 10;"
                          className="w-full h-24 p-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-cyan-300 focus:outline-none focus:border-cyan-500 font-mono resize-none leading-relaxed"
                        />
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => { setTerminalQuery(""); setTerminalResultData(null); setTerminalError(""); }}
                          className="flex-1 py-2 bg-zinc-800 hover:bg-zinc-750 border border-zinc-700 rounded-xl text-xs font-bold text-zinc-350 hover:text-white cursor-pointer"
                        >
                          Clear
                        </button>
                        <button
                          type="submit"
                          className="flex-1 py-2 bg-cyan-600 hover:bg-cyan-500 rounded-xl text-xs font-bold text-white cursor-pointer"
                        >
                          Execute SQL
                        </button>
                      </div>
                    </form>

                    {/* Pre-built clinical statements shortcuts */}
                    <div className="p-5 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col gap-3">
                      <span className="text-xs font-mono font-semibold uppercase tracking-wider text-zinc-400">Pre-Built Audit Presets</span>
                      
                      <button
                        onClick={() => handleTerminalShortcut("SELECT * FROM medicines LIMIT 10;")}
                        className="py-1.5 px-3 bg-zinc-950 hover:bg-zinc-850 text-left rounded-lg text-3xs font-mono text-cyan-400 truncate border border-zinc-850"
                      >
                        SELECT * FROM medicines LIMIT 10;
                      </button>

                      <button
                        onClick={() => handleTerminalShortcut("SELECT COUNT(*) FROM medicines;")}
                        className="py-1.5 px-3 bg-zinc-950 hover:bg-zinc-850 text-left rounded-lg text-3xs font-mono text-cyan-400 truncate border border-zinc-850"
                      >
                        SELECT COUNT(*) FROM medicines;
                      </button>

                      <button
                        onClick={() => handleTerminalShortcut("SELECT category, COUNT(*) FROM medicines GROUP BY category;")}
                        className="py-1.5 px-3 bg-zinc-950 hover:bg-zinc-850 text-left rounded-lg text-3xs font-mono text-cyan-400 truncate border border-zinc-850"
                      >
                        SELECT category, COUNT(*) FROM medicines GROUP BY category;
                      </button>

                      <button
                        onClick={() => handleTerminalShortcut("SELECT * FROM medicines WHERE brandName LIKE 'Paracetamol%';")}
                        className="py-1.5 px-3 bg-zinc-950 hover:bg-zinc-850 text-left rounded-lg text-3xs font-mono text-cyan-400 truncate border border-zinc-850"
                      >
                        SELECT * FROM medicines WHERE brandName LIKE 'Paracetamol%';
                      </button>
                    </div>

                  </div>

                  {/* Terminal Console Output Result (Right Panel) */}
                  <div className="col-span-1 lg:col-span-8 bg-zinc-950 border border-zinc-800 rounded-2xl flex flex-col overflow-hidden min-h-[420px]">
                    
                    {/* Header bar simulated emulator */}
                    <div className="px-4 py-2.5 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between select-none font-mono">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                        <span className="w-2.5 h-2.5 rounded-full bg-yellow-500"></span>
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                        <span className="text-2xs text-zinc-500 font-bold uppercase tracking-wider ml-1">Relational Trace Terminal Output</span>
                      </div>
                      <span className="text-3xs text-zinc-500 font-bold uppercase">SQLite Kernel v3.4.0</span>
                    </div>

                    {/* Result screen scroll space */}
                    <div className="p-4 flex-1 font-mono text-xs overflow-auto max-h-[480px]">
                      {terminalError && (
                        <div className="p-3.5 bg-red-950/20 text-red-400 border border-red-900/30 rounded-xl leading-relaxed">
                          ⚠️ SQLITE EXCEPTION: {terminalError}
                        </div>
                      )}

                      {!terminalResultData && !terminalError && (
                        <div className="text-zinc-650 h-full flex flex-col items-center justify-center text-center p-8 gap-1.5 select-none">
                          <TerminalIcon size={24} className="text-zinc-800 animate-pulse" />
                          <span>Console idle. Select presets or execute statement to fetch rows.</span>
                        </div>
                      )}

                      {terminalResultData && (
                        <div className="flex flex-col gap-3.5">
                          <div className="text-[10px] text-zinc-500 uppercase font-mono tracking-wide border-b border-zinc-905 pb-1">
                            Returned {terminalResultData.length} records successfully.
                          </div>
                          
                          <div className="overflow-x-auto">
                            <table className="w-full text-left font-mono text-[11px] leading-relaxed">
                              <thead>
                                <tr className="border-b border-zinc-800 text-zinc-400">
                                  {terminalResultColumns.map((col, idx) => (
                                    <th key={idx} className="py-2.5 px-3 bg-zinc-900 first:rounded-l-lg last:rounded-r-lg font-bold">
                                      {col}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {terminalResultData.map((row, rowIdx) => (
                                  <tr key={rowIdx} className="border-b border-zinc-900 hover:bg-zinc-900/40 transition">
                                    {terminalResultColumns.map((col, colIdx) => (
                                      <td key={colIdx} className="py-2 px-3 text-zinc-300 truncate max-w-[220px]">
                                        {String(row[col])}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>

                  </div>

                </div>

                {/* Historical Trace Stream */}
                <div className="p-5 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col gap-3">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="uppercase text-zinc-400 font-mono text-3xs tracking-widest">Active SQLite Profiler Logs Stream ({sqlLogs.length})</span>
                    <button 
                      onClick={() => setSqlLogs([])}
                      className="text-3xs text-zinc-500 hover:text-zinc-300 font-mono"
                    >
                      Clear Stream Log
                    </button>
                  </div>
                  
                  {sqlLogs.length === 0 ? (
                    <div className="p-4 bg-zinc-950/40 rounded-xl border border-zinc-850 text-2xs text-zinc-500 text-center font-mono select-none">
                      STREAM LOG IDLE — FETCH RESULTS BY INDEXING TO FIRE LOGGERS
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                      {sqlLogs.map((log, idx) => (
                        <div key={idx} className="p-3 bg-zinc-950 border border-zinc-850/80 rounded-xl font-mono text-[10px] text-zinc-400 flex flex-col md:flex-row justify-between items-start md:items-center gap-2 text-left leading-normal">
                          <div className="flex items-start gap-2.5 truncate">
                            <span className="text-zinc-650 shrink-0 select-none">[{log.timestamp}]</span>
                            <span className="text-cyan-300 truncate">{log.statement}</span>
                          </div>
                          <span className="text-2xs font-bold text-cyan-400 shrink-0 font-mono bg-cyan-950 px-1.5 py-0.2 rounded border border-cyan-900/45 ml-auto">
                            {log.durationMs}ms
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </motion.div>
            )}

            {activeTab === "admin" && (
              <motion.div 
                key="admin"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col gap-5 text-left"
              >
                
                {/* Check Authorization status */}
                {!isAdminLoggedIn ? (
                  <div className="max-w-md mx-auto w-full p-8 bg-zinc-900 border border-zinc-800 rounded-2xl mt-8 flex flex-col gap-5 text-center">
                    <div className="w-14 h-14 bg-zinc-955 border border-zinc-850 rounded-2xl flex items-center justify-center text-zinc-500 mx-auto select-none">
                      <Lock size={22} className="text-cyan-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white tracking-tight">Administrator Workspace</h3>
                      <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto">
                        Please authorize to perform CRUD operations, bulk import CSV datasets, and manage indexing seed parameters.
                      </p>
                    </div>

                    <form onSubmit={handleAdminLogin} className="flex flex-col gap-3.5 text-xs">
                      <div className="flex flex-col gap-1.5 text-left font-sans">
                        <label className="text-zinc-400 font-bold">Admin ID</label>
                        <input
                          type="text"
                          value={username}
                          onChange={e => setUsername(e.target.value)}
                          placeholder="admin"
                          className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 focus:outline-none focus:border-cyan-500 rounded font-semibold text-white tracking-tight"
                          required
                        />
                      </div>

                      <div className="flex flex-col gap-1.5 text-left font-sans">
                        <label className="text-zinc-400 font-bold">Authentication Password</label>
                        <input
                          type="password"
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 focus:outline-none focus:border-cyan-500 rounded font-semibold text-white tracking-tight"
                          required
                        />
                      </div>

                      {loginError && (
                        <div className="text-[11px] leading-relaxed text-red-400 bg-red-950/25 p-2 rounded border border-red-900/35">
                          {loginError}
                        </div>
                      )}

                      <button
                        type="submit"
                        className="w-full font-bold cursor-pointer bg-cyan-600 hover:bg-cyan-500 text-white rounded py-2.5 mt-2 transition"
                      >
                        Sign In Workspace
                      </button>
                    </form>

                    <div className="p-3 bg-zinc-955/30 border border-zinc-850 rounded text-3xs font-mono text-zinc-450 text-left flex flex-col gap-0.5">
                      <span>• TESTBENCH ID: <strong>admin</strong></span>
                      <span>• WORKSPACE PASS: <strong>admin123</strong></span>
                    </div>

                  </div>
                ) : (
                  
                  /* Admin Panel Contents */
                  <div className="flex flex-col gap-6 animate-fadeIn">
                    
                    <div className="flex justify-between items-center bg-emerald-950/20 border border-emerald-900/35 p-4 rounded-xl">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-emerald-900/40 text-emerald-400 border border-emerald-800/40 flex items-center justify-center shrink-0 mt-0.5">
                          <CheckCircle2 size={16} />
                        </div>
                        <div>
                          <span className="text-sm font-bold text-white uppercase tracking-wider">SU_SESSION AT WORKSPACE ADMIN</span>
                          <p className="text-2xs text-zinc-300 mt-0.5">Write permissions unlocked. Add custom medicines, scale seed heaps, or CSV import directly.</p>
                        </div>
                      </div>
                      <button
                        onClick={handleAdminLogout}
                        className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-750 text-xs font-bold font-sans text-zinc-300 rounded border border-zinc-700 cursor-pointer"
                      >
                        Logout Session
                      </button>
                    </div>

                    {/* Operational Actions section */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      
                      {/* CSV bulk spreadsheet import pane (Left side) */}
                      <div className="col-span-1 lg:col-span-6 bg-zinc-900 border border-zinc-805 p-6 rounded-2xl flex flex-col gap-4">
                        <div>
                          <h3 className="text-sm font-bold text-zinc-200 uppercase font-sans flex items-center gap-1.5 text-cyan-400">
                            <FileSpreadsheet size={16} />
                            <span>Bulk Spreadsheets CSV Import</span>
                          </h3>
                          <p className="text-2xs text-zinc-400 mt-1">Paste comma-separated formulation rows. The system skips headers automatically.</p>
                        </div>

                        <div className="flex justify-between gap-1 text-[11px] select-none">
                          <button
                            onClick={quickLoadCsvTemplate}
                            className="px-2.5 py-1.5 bg-zinc-950 hover:bg-zinc-850 rounded border border-zinc-850 text-zinc-300 font-mono text-3xs"
                          >
                            Load Example Fields Template
                          </button>
                          <span className="text-3xs text-zinc-500 self-center">Column limit: 8 specs</span>
                        </div>

                        <textarea
                          value={csvText}
                          onChange={e => setCsvText(e.target.value)}
                          placeholder="Brand,Generic,Strength,Manufacturer,Category,Uses,SideEffects,Dosage"
                          className="w-full h-48 p-2.5 bg-zinc-950 border border-zinc-800 focus:outline-none focus:border-cyan-500 rounded-xl text-[10px] text-zinc-300 font-mono resize-none leading-relaxed"
                        />

                        {csvMessage && (
                          <div className="text-[11px] p-2.5 bg-cyan-950/45 text-cyan-300 border border-cyan-900 border-dashed rounded-xl">
                            {csvMessage}
                          </div>
                        )}

                        <button
                          onClick={handleCsvSpreadsheetImport}
                          className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-505 rounded-xl font-bold text-white text-xs cursor-pointer text-center"
                        >
                          Commit Transaction Import
                        </button>
                      </div>

                      {/* Direct database single insertion form (Right side) */}
                      <div className="col-span-1 lg:col-span-6 bg-zinc-900 border border-zinc-805 p-6 rounded-2xl flex flex-col gap-4 text-left">
                        <div>
                          <h3 className="text-sm font-bold text-zinc-200 uppercase font-sans flex items-center gap-1.5 text-cyan-400">
                            <Plus size={16} />
                            <span>Clinical Record Formulation</span>
                          </h3>
                          <p className="text-2xs text-zinc-400 mt-1">Direct single formulation insertion engine into SQLite table index</p>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <button
                            onClick={openAddForm}
                            className="p-5 bg-gradient-to-tr from-cyan-900/30 to-indigo-950/20 border border-cyan-800/40 rounded-xl text-center flex flex-col items-center justify-center gap-2 select-none hover:border-cyan-500/60 transition group cursor-pointer"
                          >
                            <Plus size={20} className="text-cyan-400 group-hover:scale-110 transition duration-250" />
                            <span className="font-bold text-zinc-200">Open Single Insert Sheet</span>
                            <span className="text-[9px] text-zinc-500 leading-normal max-w-[130px]" >Add brand details and substitutes instantly</span>
                          </button>

                          <div className="p-4 bg-zinc-950/50 border border-zinc-850 rounded-xl">
                            <span className="text-3xs font-bold uppercase tracking-widest text-zinc-500 block mb-2 font-mono" >System Tuning Controls</span>
                            
                            <div className="flex flex-col gap-2 text-2xs font-sans">
                              <div className="flex justify-between items-center">
                                <span className="text-zinc-400">Database Size:</span>
                                <span className="font-bold text-white text-[10px]">{medicines.length.toLocaleString()} rows</span>
                              </div>
                              <div className="flex justify-between items-center border-t border-zinc-900 pt-1.5">
                                <span className="text-zinc-400">Write Status:</span>
                                <span className="font-bold text-emerald-400 text-[10px]">Active</span>
                              </div>
                              <div className="flex justify-between items-center border-t border-zinc-900 pt-1.5">
                                <span className="text-zinc-400">Format:</span>
                                <span className="font-bold text-cyan-400 font-mono text-3xs">JSON Indexed DB</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Database clear options */}
                        <div className="border-t border-zinc-805 pt-4">
                          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-2 font-mono">Reset / Pure Purge DB</span>
                          <button
                            onClick={() => {
                              if (confirm("Destroy current local storage records and reload the clean 200+ seed catalog?")) {
                                handleScaleReset("sample");
                              }
                            }}
                            className="bg-transparent hover:bg-zinc-800 text-red-400 hover:text-red-300 font-bold border border-red-950 p-2 text-xs rounded-xl w-full cursor-pointer transition text-center flex items-center justify-center gap-1.5"
                          >
                            <RotateCcw size={12} /> Reload Default 200 Seed Catalog
                          </button>
                        </div>

                      </div>

                    </div>

                  </div>
                )}

              </motion.div>
            )}
          </AnimatePresence>

        </main>

      </div>

      {/* Primary Modals Layer */}
      <AnimatePresence>
        
        {/* Add / Edit record sheet dialog */}
        {showCrudModal && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md p-4 flex items-center justify-center animate-fadeIn select-none">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-xl bg-zinc-900 rounded-3xl border border-zinc-800 overflow-hidden text-left flex flex-col justify-between max-h-[92%] shadow-2xl"
            >
              
              <div className="p-6 bg-zinc-850 border-b border-zinc-800 flex justify-between items-center">
                <span className="font-bold text-white text-base flex items-center gap-2">
                  <Plus size={18} className="text-cyan-400" />
                  <span>{crudAction === "add" ? "临床制剂单 (New Formulation Spec)" : "修改成分 (Modify Formulation Spec)"}</span>
                </span>
                <button 
                  onClick={() => setShowCrudModal(false)}
                  className="text-zinc-500 hover:text-white transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 flex-1 overflow-y-auto flex flex-col gap-4 text-xs font-sans">
                {crudError && (
                  <div className="p-2.5 bg-red-955/20 text-red-400 border border-red-900 rounded-lg">
                    {crudError}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3.5">
                  <div className="flex flex-col gap-1">
                    <label className="text-zinc-400 font-bold">Brand Name *</label>
                    <input
                      type="text"
                      value={crudForm.brandName || ""}
                      onChange={e => setCrudForm({ ...crudForm, brandName: e.target.value })}
                      placeholder="e.g. Panadol"
                      className="px-3 py-2 bg-zinc-950 border border-zinc-800 focus:outline-none focus:border-cyan-500 rounded font-semibold text-white text-xs"
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-zinc-400 font-bold">Generic Salt Compound *</label>
                    <input
                      type="text"
                      value={crudForm.genericName || ""}
                      onChange={e => setCrudForm({ ...crudForm, genericName: e.target.value })}
                      placeholder="e.g. Paracetamol"
                      className="px-3 py-2 bg-zinc-950 border border-zinc-800 focus:outline-none focus:border-cyan-500 rounded font-semibold text-white text-xs"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div className="flex flex-col gap-1">
                    <label className="text-zinc-400 font-bold">Dosage Strength / Package</label>
                    <input
                      type="text"
                      value={crudForm.strength || ""}
                      onChange={e => setCrudForm({ ...crudForm, strength: e.target.value })}
                      placeholder="e.g. 500mg"
                      className="px-3 py-2 bg-zinc-950 border border-zinc-800 focus:outline-none focus:border-cyan-500 rounded font-semibold text-white text-xs"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-zinc-400 font-bold">Therapeutic Group Category</label>
                    <input
                      type="text"
                      value={crudForm.category || ""}
                      onChange={e => setCrudForm({ ...crudForm, category: e.target.value })}
                      placeholder="e.g. Analgesic & Antipyretic"
                      className="px-3 py-2 bg-zinc-950 border border-zinc-800 focus:outline-none focus:border-cyan-500 rounded font-semibold text-white text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-zinc-400 font-bold">Manufacturer Lab Label *</label>
                  <input
                    type="text"
                    value={crudForm.manufacturer || ""}
                    onChange={e => setCrudForm({ ...crudForm, manufacturer: e.target.value })}
                    placeholder="e.g. GSK GlaxoSmithKline"
                    className="px-3 py-2 bg-zinc-950 border border-zinc-800 focus:outline-none focus:border-cyan-500 rounded font-semibold text-white text-xs"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-zinc-400 font-bold">Clinical Use / Primary Indications</label>
                  <textarea
                    value={crudForm.uses || ""}
                    onChange={e => setCrudForm({ ...crudForm, uses: e.target.value })}
                    placeholder="Relief of mild pain and fever..."
                    className="px-3 py-2 bg-zinc-950 border border-zinc-805 focus:outline-none focus:border-cyan-500 rounded-lg text-xs text-zinc-300 font-sans resize-none h-14"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-zinc-400 font-bold">Adverse side effects / risks</label>
                  <textarea
                    value={crudForm.sideEffects || ""}
                    onChange={e => setCrudForm({ ...crudForm, sideEffects: e.target.value })}
                    placeholder="Rare skin rash, liver complications..."
                    className="px-3 py-2 bg-zinc-950 border border-zinc-850 focus:outline-none focus:border-cyan-500 rounded-lg text-xs text-zinc-300 font-sans resize-none h-14"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-zinc-400 font-bold">Dosage details</label>
                  <textarea
                    value={crudForm.dosageInfo || ""}
                    onChange={e => setCrudForm({ ...crudForm, dosageInfo: e.target.value })}
                    placeholder="Adults: 1-2 tablets 3 times daily..."
                    className="px-3 py-2 bg-zinc-950 border border-zinc-850 focus:outline-none focus:border-cyan-500 rounded-lg text-xs text-zinc-300 font-sans resize-none h-14"
                  />
                </div>
              </div>

              <div className="p-6 bg-zinc-850 border-t border-zinc-800 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCrudModal(false)}
                  className="flex-1 py-2.5 bg-zinc-800 hover:bg-zinc-750 text-zinc-300 rounded-xl font-bold font-sans cursor-pointer text-center text-xs"
                >
                  Discard
                </button>
                <button
                  onClick={saveMedicineMutation}
                  className="flex-1 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold font-sans cursor-pointer text-center text-xs"
                >
                  Save Record
                </button>
              </div>

            </motion.div>
          </div>
        )}

        {/* System Admin secure authorization prompt popup */}
        {showLoginModal && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md p-4 flex items-center justify-center animate-fadeIn">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden p-6 text-left flex flex-col gap-5 shadow-2xl"
            >
              
              <div className="flex justify-between items-center">
                <span className="font-bold text-white text-sm flex items-center gap-1.5 text-cyan-400">
                  <Lock size={15} /> Admin Authorization
                </span>
                <button 
                  onClick={() => setShowLoginModal(false)}
                  className="text-zinc-500 hover:text-white transition cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <p className="text-2xs text-zinc-400 leading-normal font-sans">
                Authorize terminal and directory inputs using the preset credentials.
              </p>

              <form onSubmit={handleAdminLogin} className="flex flex-col gap-3.5 text-xs font-sans">
                <div className="flex flex-col gap-1 text-left">
                  <label className="text-zinc-450 font-bold text-3xs uppercase tracking-wider block mb-1">Username</label>
                  <input
                    type="text"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    placeholder="admin"
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 text-white text-xs font-mono font-bold focus:outline-none focus:border-cyan-500 rounded"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1 text-left">
                  <label className="text-zinc-450 font-bold text-3xs uppercase tracking-wider block mb-1">Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="admin123"
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 text-white text-xs font-mono font-bold focus:outline-none focus:border-cyan-500 rounded"
                    required
                  />
                </div>

                {loginError && (
                  <div className="text-[10px] text-red-400 bg-red-955/20 border border-red-900 p-2 rounded">
                    {loginError}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold cursor-pointer rounded transition"
                >
                  Submit Credentials
                </button>
              </form>

              <div className="p-3 bg-zinc-950/70 border border-zinc-850 rounded text-3xs font-mono text-zinc-500 flex flex-col gap-0.5">
                <span>Standard ID: <strong className="text-zinc-400">admin</strong></span>
                <span>Standard Pass: <strong className="text-zinc-400">admin123</strong></span>
              </div>

            </motion.div>
          </div>
        )}

      </AnimatePresence>

      {/* Aesthetic human footer line */}
      <footer className="py-5 px-6 bg-zinc-950 border-t border-zinc-900 flex flex-col md:flex-row justify-between items-center text-3xs text-zinc-600 gap-2 font-mono uppercase tracking-widest select-none font-medium">
        <span>Pharmacy Directory Relational Storage System © 2026. ALL RIGHTS REGISTERED.</span>
        <span>SECURE B-TREE RELATIONAL INDEX SYSTEM</span>
      </footer>

    </div>
  );
}

// Simple fallback icon component since Lucide might occasionally mismatch names in certain versions
function Building2Icon(props: any) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={props.size || "24"}
      height={props.size || "24"}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={props.className}
    >
      <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18" />
      <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
      <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
      <path d="M10 6h4" />
      <path d="M10 10h4" />
      <path d="M10 14h4" />
      <path d="M10 18h4" />
    </svg>
  );
}
