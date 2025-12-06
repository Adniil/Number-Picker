import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { AppSettings, GroupingMode, HistoryItem, DrawGroup, NumberRange } from './types';
import SettingsModal from './components/SettingsModal';
import Button from './components/Button';
import NumberBall from './components/NumberBall';

const DEFAULT_SETTINGS: AppSettings = {
  range: { start: 1, end: 29 },
  girlStartNumber: 15,
  numberOfGroups: 6,
  mode: GroupingMode.GENDER
};

// Colors for up to 20 groups
const GROUP_COLOR_NAMES = [
  'red', 'orange', 'amber', 'yellow', 'lime', 
  'green', 'emerald', 'teal', 'cyan', 'sky', 
  'blue', 'indigo', 'violet', 'purple', 'fuchsia', 
  'pink', 'rose', 'stone', 'gray', 'slate'
];

const App: React.FC = () => {
  // --- State ---
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('cp_settings');
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  });

  const [history, setHistory] = useState<HistoryItem[]>(() => {
    const saved = localStorage.getItem('cp_history');
    return saved ? JSON.parse(saved) : [];
  });

  const [generatedGroups, setGeneratedGroups] = useState<number[][] | null>(null);

  const [currentNumber, setCurrentNumber] = useState<number | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [currentGroup, setCurrentGroup] = useState<string>('');
  
  // --- Effects ---
  useEffect(() => {
    localStorage.setItem('cp_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('cp_history', JSON.stringify(history));
  }, [history]);

  // Reset generated groups if settings change significantly (like range)
  useEffect(() => {
    setGeneratedGroups(null);
  }, [settings.range.start, settings.range.end, settings.numberOfGroups]);

  // --- Logic ---
  
  // Create a map of number -> groupIndex for O(1) lookup
  const groupMapping = useMemo(() => {
    const map: Record<number, number> = {};
    if (generatedGroups) {
      generatedGroups.forEach((group, idx) => {
        group.forEach(num => {
          map[num] = idx;
        });
      });
    }
    return map;
  }, [generatedGroups]);

  const getPool = useCallback((group: DrawGroup | string) => {
    const all: number[] = [];
    if (settings.range.start <= settings.range.end) {
      for (let i = settings.range.start; i <= settings.range.end; i++) all.push(i);
    }
    
    // Determine Boys/Girls based on split number
    const boys = all.filter(n => n < settings.girlStartNumber);
    const girls = all.filter(n => n >= settings.girlStartNumber);

    const drawnNumbers = new Set(history.map(h => h.number));

    let candidates: number[] = [];
    let groupLabel = '';

    if (group.startsWith('GROUP_')) {
        const groupIndex = parseInt(group.split('_')[1]);
        if (generatedGroups && generatedGroups[groupIndex]) {
            candidates = generatedGroups[groupIndex];
            groupLabel = `Group ${groupIndex + 1}`;
        } else {
            candidates = [];
            groupLabel = 'Unknown Group';
        }
    } else {
        switch (group) {
        case 'BOY':
            candidates = boys;
            groupLabel = 'Boy';
            break;
        case 'GIRL':
            candidates = girls;
            groupLabel = 'Girl';
            break;
        case 'ODD':
            candidates = all.filter(n => n % 2 !== 0);
            groupLabel = 'Odd';
            break;
        case 'EVEN':
            candidates = all.filter(n => n % 2 === 0);
            groupLabel = 'Even';
            break;
        default:
            candidates = all;
            groupLabel = 'All';
        }
    }

    // Filter out drawn
    const available = candidates.filter(n => !drawnNumbers.has(n));
    return { available, groupLabel };
  }, [settings, history, generatedGroups]);

  const handleDraw = (group: DrawGroup | string) => {
    if (isAnimating) return;

    const { available, groupLabel } = getPool(group);

    if (available.length === 0) {
      alert(`All numbers in this group (${groupLabel}) have been drawn.`);
      return;
    }

    setIsAnimating(true);
    setCurrentGroup(groupLabel);

    // Animation Logic
    const duration = 800; // ms
    const intervalTime = 50;
    let elapsed = 0;
    
    const intervalId = setInterval(() => {
      const randomIndex = Math.floor(Math.random() * available.length);
      setCurrentNumber(available[randomIndex]);
      
      elapsed += intervalTime;
      if (elapsed >= duration) {
        clearInterval(intervalId);
        
        const finalIndex = Math.floor(Math.random() * available.length);
        const winner = available[finalIndex];
        
        setCurrentNumber(winner);
        setIsAnimating(false);
        
        setHistory(prev => [{
          number: winner,
          timestamp: Date.now(),
          group: groupLabel
        }, ...prev]);
      }
    }, intervalTime);
  };

  const handleGenerateGroups = () => {
    setIsAnimating(true);
    
    // Fake loading delay
    setTimeout(() => {
      const all: number[] = [];
      if (settings.range.start <= settings.range.end) {
        for (let i = settings.range.start; i <= settings.range.end; i++) all.push(i);
      }

      // Fisher-Yates shuffle
      for (let i = all.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [all[i], all[j]] = [all[j], all[i]];
      }

      const numGroups = Math.max(1, settings.numberOfGroups);
      const newGroups: number[][] = Array.from({ length: numGroups }, () => []);

      // Distribute
      all.forEach((num, index) => {
        newGroups[index % numGroups].push(num);
      });

      // Sort internally for readability
      newGroups.forEach(g => g.sort((a, b) => a - b));

      setGeneratedGroups(newGroups);
      setIsAnimating(false);
      setCurrentNumber(null);
      // Optional: Clear history when regenerating groups? 
      // Teacher might want to keep history, so we don't force reset here.
    }, 600);
  };

  const resetHistory = () => {
    if (history.length === 0) return;
    if (window.confirm("Are you sure you want to reset all history?")) {
        setHistory([]);
        setCurrentNumber(null);
    }
  };

  const toggleMode = (newMode: GroupingMode) => {
    setSettings(prev => ({ ...prev, mode: newMode }));
    setCurrentNumber(null);
  };

  const toggleNumberStatus = (num: number) => {
    setHistory(prev => {
        const exists = prev.some(h => h.number === num);
        if (exists) {
            // Re-activate (remove from history)
            return prev.filter(h => h.number !== num);
        } else {
            // Mark as drawn (add to history)
            // Determine group for styling consistency
            let group = 'Manual';
            if (settings.mode === GroupingMode.GENDER) {
                 group = num < settings.girlStartNumber ? 'Boy' : 'Girl';
            } else if (settings.mode === GroupingMode.RANDOM_GROUP && generatedGroups) {
                 const gIdx = groupMapping[num];
                 group = gIdx !== undefined ? `Group ${gIdx + 1}` : 'Unknown';
            } else {
                 group = num % 2 !== 0 ? 'Odd' : 'Even';
            }
            return [{ number: num, timestamp: Date.now(), group }, ...prev];
        }
    });
  };

  // --- Render ---

  // Helper to determine ball color class in grid
  const getGridBallColor = (n: number, isDrawn: boolean) => {
     if (isDrawn) return 'bg-slate-200 text-slate-400 shadow-inner scale-95 opacity-70';
     
     if (settings.mode === GroupingMode.RANDOM_GROUP && generatedGroups) {
        const groupIdx = groupMapping[n];
        if (groupIdx !== undefined) {
             const color = GROUP_COLOR_NAMES[groupIdx % GROUP_COLOR_NAMES.length];
             // Using dynamic class strings
             return `bg-${color}-100 text-${color}-800 border-2 border-${color}-400 hover:bg-${color}-200`;
        }
        return 'bg-white text-slate-800 border-2 border-slate-300';
     }

     // Gender logic applies generally for color coding
     if (settings.mode === GroupingMode.GENDER) {
        return n < settings.girlStartNumber 
            ? 'bg-white text-slate-800 border-2 border-blue-500 hover:bg-blue-50' // Boy
            : 'bg-white text-slate-800 border-2 border-pink-500 hover:bg-pink-50'; // Girl
     }

     // Parity
     return n % 2 !== 0
        ? 'bg-white text-slate-800 border-2 border-amber-400 hover:bg-amber-50' // Odd
        : 'bg-white text-slate-800 border-2 border-purple-500 hover:bg-purple-50'; // Even
  };

  // Generate grid numbers
  const gridNumbers = [];
  if (settings.range.start <= settings.range.end) {
    for (let i = settings.range.start; i <= settings.range.end; i++) gridNumbers.push(i);
  }
  const drawnSet = new Set(history.map(h => h.number));

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800">
      
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-3">
             <div className="bg-indigo-600 text-white p-2 rounded-lg">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
             </div>
             <h1 className="text-xl font-bold tracking-tight text-slate-800">ClassPicker</h1>
          </div>
          <Button variant="outline" size="sm" onClick={() => setIsSettingsOpen(true)}>
             <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.09a2 2 0 0 1-1-1.74v-.47a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
             Settings
          </Button>
        </div>
      </header>

      {/* Main Stage */}
      <main className="flex-1 w-full max-w-5xl mx-auto p-4 flex flex-col md:flex-row gap-8">
        
        {/* Left: Controls and Draw Area */}
        <div className="flex-1 flex flex-col items-center justify-start gap-8 pt-4 w-full">
            
            {/* Range & Mode Indicator */}
            <div className="flex flex-col items-center gap-3 w-full">
                <div className="bg-white rounded-2xl p-1 shadow-sm border border-slate-200 flex flex-wrap justify-center gap-1">
                    <button 
                        onClick={() => toggleMode(GroupingMode.GENDER)}
                        className={`px-3 py-2 rounded-xl text-sm font-bold transition-all ${
                            settings.mode === GroupingMode.GENDER 
                            ? 'bg-indigo-100 text-indigo-700 shadow-sm' 
                            : 'text-slate-500 hover:bg-slate-50'
                        }`}
                    >
                        Gender Mode
                    </button>
                    <button 
                         onClick={() => toggleMode(GroupingMode.PARITY)}
                         className={`px-3 py-2 rounded-xl text-sm font-bold transition-all ${
                            settings.mode === GroupingMode.PARITY
                            ? 'bg-indigo-100 text-indigo-700 shadow-sm' 
                            : 'text-slate-500 hover:bg-slate-50'
                        }`}
                    >
                        Parity Mode
                    </button>
                    <button 
                         onClick={() => toggleMode(GroupingMode.RANDOM_GROUP)}
                         className={`px-3 py-2 rounded-xl text-sm font-bold transition-all ${
                            settings.mode === GroupingMode.RANDOM_GROUP
                            ? 'bg-indigo-100 text-indigo-700 shadow-sm' 
                            : 'text-slate-500 hover:bg-slate-50'
                        }`}
                    >
                        Group Mode
                    </button>
                </div>
                
                <div 
                  className="text-xs font-bold text-slate-400 bg-slate-100 px-3 py-1 rounded-full cursor-pointer hover:bg-slate-200 transition-colors"
                  onClick={() => setIsSettingsOpen(true)}
                >
                    Range: {settings.range.start} - {settings.range.end}
                </div>
            </div>

            {/* CONTENT AREA: Depends on Mode */}
            {settings.mode === GroupingMode.RANDOM_GROUP ? (
                // --- Group Mode View ---
                <div className="w-full flex flex-col items-center gap-6 animate-[fadeIn_0.3s_ease-out]">
                     
                     {/* Controls */}
                     <div className="flex items-center gap-4">
                        <Button 
                            variant="primary" 
                            size="lg" 
                            onClick={handleGenerateGroups}
                            isLoading={isAnimating}
                            className="bg-indigo-600 hover:bg-indigo-700 w-64"
                        >
                            Shuffle & Group ({settings.numberOfGroups})
                        </Button>
                     </div>

                     {generatedGroups ? (
                        <>
                           {/* Draw Area (Big Ball) */}
                           <div className="relative my-4">
                                <div className={`transition-all duration-300 ${isAnimating ? 'scale-95 blur-sm opacity-80' : 'scale-100 opacity-100'}`}>
                                    <NumberBall 
                                        number={currentNumber || 0} 
                                        size="xl" 
                                        highlight={true}
                                        group={currentNumber !== null ? currentGroup : 'Neutral'}
                                    />
                                </div>
                                {currentNumber === null && !isAnimating && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-white rounded-full border-4 border-slate-100 z-10 shadow-sm">
                                        <span className="text-4xl font-bold text-slate-300">Ready</span>
                                    </div>
                                )}
                            </div>

                           {/* Group Draw Buttons */}
                           <div className="w-full">
                                <h3 className="text-center text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">Draw from Group</h3>
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                                    {generatedGroups.map((group, idx) => {
                                        const color = GROUP_COLOR_NAMES[idx % GROUP_COLOR_NAMES.length];
                                        // Count remaining undrawn
                                        const remaining = group.filter(n => !drawnSet.has(n)).length;
                                        
                                        return (
                                            <button
                                                key={idx}
                                                onClick={() => handleDraw(`GROUP_${idx}`)}
                                                disabled={isAnimating || remaining === 0}
                                                className={`
                                                    relative p-3 rounded-xl border-b-4 font-bold text-sm transition-all active:border-b-0 active:translate-y-1
                                                    flex flex-col items-center justify-center gap-1
                                                    bg-${color}-100 text-${color}-800 border-${color}-300 hover:bg-${color}-200
                                                    disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed
                                                `}
                                            >
                                                <span>Group {idx + 1}</span>
                                                <span className="text-xs opacity-70">({remaining} left)</span>
                                            </button>
                                        )
                                    })}
                                </div>
                           </div>
                           
                           {/* Groups List (Collapsed/Small) */}
                            <div className="w-full mt-6 opacity-75 hover:opacity-100 transition-opacity">
                                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 text-center">Group Members Reference</div>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                                     {generatedGroups.map((group, idx) => {
                                         const color = GROUP_COLOR_NAMES[idx % GROUP_COLOR_NAMES.length];
                                         return (
                                            <div key={idx} className={`border border-${color}-200 bg-${color}-50 rounded-lg p-2`}>
                                                <span className={`font-bold text-${color}-700 mr-2`}>G{idx+1}:</span>
                                                <span className="text-slate-600">{group.join(', ')}</span>
                                            </div>
                                         )
                                     })}
                                </div>
                            </div>
                        </>
                     ) : (
                        <div className="py-12 text-slate-400 text-center border-2 border-dashed border-slate-200 rounded-2xl w-full">
                            Click button to generate groups
                        </div>
                     )}
                </div>
            ) : (
                // --- Single Draw View ---
                <>
                    <div className="relative my-4">
                        <div className={`transition-all duration-300 ${isAnimating ? 'scale-95 blur-sm opacity-80' : 'scale-100 opacity-100'}`}>
                            <NumberBall 
                                number={currentNumber || 0} 
                                size="xl" 
                                highlight={true}
                                group={currentNumber !== null ? currentGroup : 'Neutral'}
                            />
                        </div>
                        
                        {currentNumber === null && !isAnimating && (
                            <div className="absolute inset-0 flex items-center justify-center bg-white rounded-full border-4 border-slate-100 z-10 shadow-sm">
                                <span className="text-4xl font-bold text-slate-300">Ready</span>
                            </div>
                        )}
                    </div>

                    {/* Draw Buttons */}
                    <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
                        {settings.mode === GroupingMode.GENDER ? (
                            <>
                            <Button 
                                variant="primary" 
                                size="lg" 
                                onClick={() => handleDraw('BOY')} 
                                disabled={isAnimating}
                                className="w-full bg-blue-600 hover:bg-blue-700 border-blue-800 focus:ring-blue-500 shadow-blue-200"
                            >
                                Draw Boy
                            </Button>
                            <Button 
                                variant="secondary" 
                                size="lg" 
                                onClick={() => handleDraw('GIRL')}
                                disabled={isAnimating}
                                className="w-full bg-pink-500 hover:bg-pink-600 border-pink-700 focus:ring-pink-500 shadow-pink-200"
                            >
                                Draw Girl
                            </Button>
                            </>
                        ) : (
                            <>
                            <Button 
                                className="w-full bg-amber-500 hover:bg-amber-600 text-white border-b-4 border-amber-700 shadow-lg shadow-amber-200 active:border-b-0 active:translate-y-1"
                                size="lg"
                                onClick={() => handleDraw('ODD')}
                                disabled={isAnimating}
                            >
                                Draw Odd
                            </Button>
                            <Button 
                                className="w-full bg-purple-500 hover:bg-purple-600 text-white border-b-4 border-purple-700 shadow-lg shadow-purple-200 active:border-b-0 active:translate-y-1"
                                size="lg"
                                onClick={() => handleDraw('EVEN')}
                                disabled={isAnimating}
                            >
                                Draw Even
                            </Button>
                            </>
                        )}
                    </div>
                </>
            )}

            <div className="text-center text-sm text-slate-400 min-h-[20px]">
                {settings.mode !== GroupingMode.RANDOM_GROUP && (
                     settings.mode === GroupingMode.GENDER && (
                        <span>(Boys: {settings.range.start}~{settings.girlStartNumber - 1}, Girls: {settings.girlStartNumber}+)</span>
                    )
                )}
            </div>

        </div>

        {/* Right: Unified Status Grid */}
        <div className="w-full md:w-96 flex flex-col gap-4 animate-[fadeIn_0.5s_ease-out]">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full max-h-[600px]">
                <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                    <h3 className="font-bold text-slate-700 flex items-center gap-2">
                        Number Status
                    </h3>
                    <div className="text-xs text-slate-400">Click to toggle</div>
                </div>
                
                <div className="p-4 overflow-y-auto flex-1 custom-scrollbar">
                    <div className="grid grid-cols-5 gap-2">
                        {gridNumbers.map(n => {
                            const isDrawn = drawnSet.has(n);
                            // Pass color classes based on mode
                            const colorClass = getGridBallColor(n, isDrawn);
                            return (
                                <div 
                                    key={n}
                                    onClick={() => toggleNumberStatus(n)}
                                    title={isDrawn ? "Click to make active again" : "Click to mark as drawn"}
                                    className={`
                                        cursor-pointer text-center py-2 rounded-lg font-bold text-sm transition-all duration-200 select-none
                                        ${colorClass}
                                    `}
                                >
                                    {n}
                                </div>
                            )
                        })}
                        {gridNumbers.length === 0 && <span className="text-xs text-slate-400 col-span-5 text-center">No numbers</span>}
                    </div>
                </div>
                
                {/* Footer with Legend and Reset */}
                <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col gap-3">
                     <div className="flex gap-4 text-xs text-slate-500 justify-center">
                        <div className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-white border border-slate-400"></span> Active
                        </div>
                        <div className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-slate-200"></span> Drawn
                        </div>
                    </div>
                    <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={resetHistory}
                        disabled={history.length === 0}
                        className={`w-full border border-slate-200 bg-white
                            ${history.length === 0 ? 'text-slate-300 border-slate-100' : 'text-red-500 hover:bg-red-50 hover:border-red-200'}
                        `}
                    >
                        Reset Status
                    </Button>
                </div>
            </div>
        </div>

      </main>

      {/* History Bar (Only show in Draw modes) */}
      <section className="bg-white border-t border-slate-200 p-4">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-3">
             <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Recent History</h3>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-4 px-1 scroll-smooth">
            {history.length === 0 ? (
              <span className="text-slate-400 text-sm py-2">No numbers drawn yet.</span>
            ) : (
              history.slice(0, 15).map((item, idx) => (
                <div key={`${item.number}-${item.timestamp}`} className="flex-shrink-0 animate-[fadeIn_0.3s_ease-out]">
                   <NumberBall number={item.number} size="sm" group={item.group} />
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Settings Modal */}
      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSave={(newSettings) => {
          setSettings(newSettings);
        }}
        resetHistory={resetHistory}
      />
    </div>
  );
};

export default App;