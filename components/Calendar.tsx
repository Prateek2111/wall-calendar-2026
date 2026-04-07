"use client"
import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';

// Cache the Vibrant module to avoid HMR issues with dynamic imports
let CachedVibrant: any = null;

export default function Calendar() {
  const [startDate, setStartDate] = useState<number | null>(null);
  const [endDate, setEndDate] = useState<number | null>(null);
  const [hoverDate, setHoverDate] = useState<number | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [currentNote, setCurrentNote] = useState("");

  const images = ['/image1.png', '/image2.png', '/image3.png'];
  const [imageIndex, setImageIndex] = useState(0);

  const [currentMonth, setCurrentMonth] = useState(0); // January (0) to December (11)
  const currentYear = 2026;

  const [themeColors, setThemeColors] = useState({
    primary: '#2190d6',
    primaryLight: 'rgba(33, 144, 214, 0.1)',
    primaryHover: 'rgba(33, 144, 214, 0.2)',
    accent: '#1e3a8a',
    bg: '#f3f4f6'
  });

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  // Removing the 5 second auto-change as requested

  // Extract colors from the current image
  useEffect(() => {
    const extractColors = async () => {
      try {
        if (!CachedVibrant) {
          const mod = await import('node-vibrant/browser');
          CachedVibrant = mod.Vibrant || (mod as any).default?.Vibrant || mod;
        }
        
        const Vibrant = CachedVibrant;
        if (!Vibrant) return;

        // Use an explicit image object to ensure it's loaded before palette extraction
        const img = new window.Image();
        img.src = images[imageIndex];
        img.crossOrigin = "anonymous";

        img.onload = async () => {
          try {
            const palette = await Vibrant.from(img).getPalette();
            if (palette.Vibrant) {
              // Use LightMuted, Muted or a lightened version of the primary Vibrant color
              const lightBg = palette.LightMuted?.hex || palette.Muted?.hex || palette.Vibrant.hex + '22';

              setThemeColors({
                primary: palette.Vibrant.hex,
                primaryLight: palette.Vibrant.hex + '1a',
                primaryHover: palette.Vibrant.hex + '33',
                accent: palette.DarkVibrant ? palette.DarkVibrant.hex : palette.Vibrant.hex,
                bg: lightBg
              });
            }
          } catch (err) {
            console.error("Palette extraction failed:", err);
          }
        };
        img.onerror = (e) => {
          console.error("Image load failed for color extraction:", images[imageIndex], e);
        };
      } catch (error) {
        console.error("Vibrant import or extraction failed:", error);
      }
    };
    extractColors();
  }, [imageIndex, images]);

  const changeImageManual = () => {
    setImageIndex((prev) => (prev + 1) % images.length);
  };

  // Update selection/notes persistence...

  // Persist state to localStorage
  useEffect(() => {
    const savedData = localStorage.getItem('calendar_interactive_data');
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData);
        if (parsed.startDate) setStartDate(parsed.startDate);
        if (parsed.endDate) setEndDate(parsed.endDate);
        if (parsed.notes) setNotes(parsed.notes);
      } catch (e) {
        console.error("Failed to load calendar data", e);
      }
    }
  }, []);

  useEffect(() => {
    const rangeKey = getRangeKey(startDate, endDate);
    // Unique key for general month-level notes
    const monthKey = `${currentYear}-${currentMonth}-general`;
    
    if (rangeKey && notes[rangeKey] !== undefined) {
      setCurrentNote(notes[rangeKey]);
    } else if (!startDate && !endDate) {
      setCurrentNote(notes[monthKey] || "");
    } else {
      setCurrentNote("");
    }
    // Added currentMonth and currentYear to ensure month-level notes update on navigation
  }, [startDate, endDate, notes, currentMonth, currentYear]);

  const saveToLocal = (updatedNotes: Record<string, string>, start: number | null, end: number | null) => {
    localStorage.setItem('calendar_interactive_data', JSON.stringify({
      startDate: start,
      endDate: end,
      notes: updatedNotes
    }));
  };

  const getRangeKey = (start: number | null, end: number | null) => {
    if (start === null) return null;
    const prefix = `${currentYear}-${currentMonth}`;
    if (end === null) return `${prefix}-single-${start}`;
    const [s, e] = [Math.min(start, end), Math.max(start, end)];
    return `${prefix}-${s}-${e}`;
  };

  const handleDateClick = (day: number, isCurrentMonth: boolean) => {
    if (!isCurrentMonth) return;

    if (!startDate || (startDate && endDate)) {
      setStartDate(day);
      setEndDate(null);
      saveToLocal(notes, day, null);
    } else {
      const newEnd = day;
      setEndDate(newEnd);
      saveToLocal(notes, startDate, newEnd);
    }
  };

  const handleNoteChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setCurrentNote(val);

    const rangeKey = getRangeKey(startDate, endDate) || `${currentYear}-${currentMonth}-general`;
    const updatedNotes = { ...notes, [rangeKey]: val };
    setNotes(updatedNotes);
    saveToLocal(updatedNotes, startDate, endDate);
  };

  const clearSelection = () => {
    setStartDate(null);
    setEndDate(null);
    saveToLocal(notes, null, null);
  };

  const isInRange = (day: number) => {
    if (!startDate || !endDate) return false;
    const min = Math.min(startDate, endDate);
    const max = Math.max(startDate, endDate);
    return day >= min && day <= max;
  };

  const isSelectionBound = (day: number) => {
    return day === startDate || day === endDate;
  };

  const getDayStatus = (day: number, isCurrentMonth: boolean) => {
    if (!isCurrentMonth) return "none";
    if (isSelectionBound(day)) return "bound";
    if (isInRange(day)) return "range";
    if (startDate && !endDate && day === hoverDate) return "hover";
    return "none";
  };

  // Dynamic days calculation
  const getDaysInMonth = (month: number, year: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (month: number, year: number) => {
    // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    return new Date(year, month, 1).getDay();
  };

  const daysInCurrentMonth = getDaysInMonth(currentMonth, currentYear);
  const firstDay = getFirstDayOfMonth(currentMonth, currentYear);

  // Adjust first day for Monday start (0=Mon, 6=Sun)
  // getDay() returns 0 for Sun, 1 for Mon.
  // We want: Mon=0, Tue=1, Wed=2, Thu=3, Fri=4, Sat=5, Sun=6
  const firstDayAdjusted = (firstDay === 0) ? 6 : firstDay - 1;

  const currentMonthDays = Array.from({ length: daysInCurrentMonth }, (_, i) => i + 1);

  // Calculate previous month filler days
  const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
  const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
  const daysInPrevMonth = getDaysInMonth(prevMonth, prevYear);
  const prevMonthDays = Array.from({ length: firstDayAdjusted }, (_, i) => daysInPrevMonth - firstDayAdjusted + i + 1);

  // Calculate next month filler days
  const totalSlots = 42; // 6 rows * 7 columns
  const nextMonthSlots = totalSlots - (prevMonthDays.length + currentMonthDays.length);
  const nextMonthDays = Array.from({ length: nextMonthSlots }, (_, i) => i + 1);

  const goToPrevMonth = () => {
    setCurrentMonth(prev => (prev === 0 ? 11 : prev - 1));
    setImageIndex(prev => (prev === 0 ? images.length - 1 : prev - 1));
    clearSelection();
  };

  const goToNextMonth = () => {
    setCurrentMonth(prev => (prev === 11 ? 0 : prev + 1));
    setImageIndex(prev => (prev + 1) % images.length);
    clearSelection();
  };

  return (
    <div
      className="flex items-center justify-center min-h-screen transition-colors duration-700 ease-in-out p-4"
      style={{
        backgroundColor: themeColors.bg, // Use solid light muted background
        '--theme-primary': themeColors.primary,
        '--theme-primary-light': themeColors.primaryLight,
        '--theme-primary-hover': themeColors.primaryHover,
        '--theme-accent': themeColors.accent,
        '--theme-bg': themeColors.bg
      } as React.CSSProperties}
    >
      {/* Hanger / Shadow effects Wrapper */}
      <div className="relative w-full max-w-[650px] transition-all duration-500 drop-shadow-2xl">

        {/* Wire Binding Simulation */}
        <div className="absolute -top-[16px] md:-top-[20px] w-full flex justify-center z-30 pointer-events-none px-2 md:px-3">

          {/* Calendar Hanger Wire */}
          <div className="absolute inset-x-0 bottom-[4px] md:bottom-[16px] flex justify-center z-0 scale-90 md:scale-110">
            <svg
              className="w-32 md:w-60 transition-colors duration-500"
              style={{ overflow: 'visible', height: '10px', color: 'var(--theme-accent)' }}
              viewBox="0 0 200 10"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle cx="106" cy="-24" r="2.5" fill="rgba(0,0,0,0.2)" style={{ filter: 'blur(1.5px)' }} />
              <rect x="101.5" y="-39" width="5" height="12" rx="1" fill="rgba(0,0,0,0.2)" style={{ filter: 'blur(1.5px)' }} />
              <circle cx="100" cy="-28" r="2.5" fill="#7a7a7a" />
              <path d="M100 -28 L100 -20" stroke="#444" strokeWidth="1" />
              <rect x="97.5" y="-40" width="5" height="12" rx="1" fill="#1a1c1e" />
              <path
                d="M-150 4 L75 4 C85 4 88 -16 90 -21 L94 -28 C96 -34 104 -34 106 -28 L110 -21 C112 -16 115 4 125 4 L350 4"
                stroke="rgba(0,0,0,0.35)"
                strokeWidth="4.5"
                strokeLinecap="round"
                transform="translate(6, 12)"
                style={{ filter: 'blur(4px)' }}
              />
              <path
                d="M-150 4 L75 4 C85 4 88 -16 90 -21 L94 -28 C96 -34 104 -34 106 -28 L110 -21 C112 -16 115 4 125 4 L350 4"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* The Wire-o Double Loops */}
          <div className="flex justify-between w-full z-20 drop-shadow-[4px_8px_5px_rgba(0,0,0,0.3)] md:drop-shadow-[8px_16px_10px_rgba(0,0,0,0.4)]">
            <div className="flex gap-[1.5px] md:gap-[4px]">
              {Array.from({ length: 18 }).map((_, i) => (
                <div key={`left-ring-${i}`} className={`relative flex flex-col items-center justify-end h-6.5 md:h-9 ${i >= 16 ? 'hidden md:flex' : 'flex'}`}>
                  <div className="flex gap-[1px] md:gap-[2px] relative z-20 mb-[-4.5px] md:mb-[-7px]">
                    <div className="w-[1.8px] h-3.5 md:w-[3px] md:h-6 bg-gradient-to-b from-[#a0a5ad] via-[#52555a] to-[#25262a] rounded-full shadow-sm" />
                    <div className="w-[1.8px] h-3.5 md:w-[3px] md:h-6 bg-gradient-to-b from-[#a0a5ad] via-[#52555a] to-[#25262a] rounded-full shadow-sm" />
                  </div>
                  <div className="w-2 h-1 md:w-[12px] md:h-2 bg-[#cbd5e1] rounded-sm shadow-[inset_0_1px_2px_rgba(0,0,0,0.4)] z-10" />
                </div>
              ))}
            </div>
            
            <div className="flex-1 min-w-[30px]" />

            <div className="flex gap-[1.5px] md:gap-[4px]">
              {Array.from({ length: 18 }).map((_, i) => (
                <div key={`right-ring-${i}`} className={`relative flex flex-col items-center justify-end h-6.5 md:h-9 ${i >= 16 ? 'hidden md:flex' : 'flex'}`}>
                  <div className="flex gap-[1px] md:gap-[2px] relative z-20 mb-[-4.5px] md:mb-[-7px]">
                    <div className="w-[1.8px] h-3.5 md:w-[3px] md:h-6 bg-gradient-to-b from-[#a0a5ad] via-[#52555a] to-[#25262a] rounded-full shadow-sm" />
                    <div className="w-[1.8px] h-3.5 md:w-[3px] md:h-6 bg-gradient-to-b from-[#a0a5ad] via-[#52555a] to-[#25262a] rounded-full shadow-sm" />
                  </div>
                  <div className="w-2 h-1 md:w-[12px] md:h-2 bg-[#cbd5e1] rounded-sm shadow-[inset_0_1px_2px_rgba(0,0,0,0.4)] z-10" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Calendar Body */}
        <div className="w-full bg-white relative rounded-b-xl overflow-hidden mt-1 pb-10 shadow-[0_20px_50px_rgba(0,0,0,0.15)] border border-[var(--theme-primary-light)]">
          <div className="absolute top-0 left-0 right-0 h-10 md:h-12 bg-[#cbd5e1] z-0 shadow-[inset_0_-2px_4px_rgba(0,0,0,0.1)]" />

          {/* Top Visual Section */}
          <div className="relative w-full aspect-[16/10] md:aspect-[16/10] bg-white overflow-hidden">
            <svg width="0" height="0" className="absolute">
              <defs>
                <clipPath id="visualClip" clipPathUnits="objectBoundingBox">
                  <path d="M 0 0 L 1 0 L 1 0.45 L 0.38 0.92 L 0 0.65 Z" />
                </clipPath>
              </defs>
            </svg>

            <svg className="absolute inset-0 w-full h-full z-0 pointer-events-none transition-all duration-500" viewBox="0 0 100 100" preserveAspectRatio="none">
              <path d="M 0 65 L 26 82 L 0 90 Z" fill="var(--theme-primary)" />
            </svg>

            <div className="absolute inset-0 z-10">
              {images.map((src, idx) => (
                <div
                  key={src}
                  className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${idx === imageIndex ? 'opacity-100' : 'opacity-0'}`}
                  style={{ clipPath: 'url(#visualClip)', WebkitClipPath: 'url(#visualClip)' }}
                >
                  <Image
                    src={src}
                    alt="Calendar Theme"
                    fill
                    sizes="(max-width: 768px) 100vw, 650px"
                    className="object-cover object-center"
                    priority={idx === 0}
                  />
                </div>
              ))}
            </div>

            <div className="absolute inset-x-0 bottom-[6%] md:bottom-[4%] z-20 pointer-events-none flex items-end justify-between px-[4%] md:px-[6%] pb-2 md:pb-6">
              <div className="flex gap-2 pointer-events-auto">
                <button
                  onClick={goToPrevMonth}
                  className="w-6 h-6 md:w-10 md:h-10 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-md flex items-center justify-center transition-all border border-white/30 text-white"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
                </button>
                <button
                  onClick={goToNextMonth}
                  className="w-6 h-6 md:w-10 md:h-10 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-md flex items-center justify-center transition-all border border-white/30 text-white"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                </button>
              </div>
              <div className="text-right select-none transition-colors duration-500" style={{ color: 'var(--theme-primary)' }}>
                <p className="text-[12px] md:text-[18px] font-bold tracking-tight opacity-95 mb-0 md:mb-1">{currentYear}</p>
                <h1 className="text-[22px] md:text-[38px] font-extrabold tracking-widest uppercase leading-none">
                  {months[currentMonth]}
                </h1>
              </div>
            </div>

            <div className="absolute top-14 right-4 z-40 flex flex-col gap-2 scale-90 md:scale-100 origin-top-right">

              {(startDate || endDate) && (
                <button
                  onClick={clearSelection}
                  className="bg-white/80 hover:bg-white text-[10px] md:text-xs font-bold py-1.5 px-3 rounded-full shadow-sm backdrop-blur-sm transition-all border"
                  style={{ color: 'var(--theme-primary)', borderColor: 'var(--theme-primary-light)' }}
                >
                  Reset Selection
                </button>
              )}
            </div>
          </div>

          {/* Functional Calendar Section */}
          <div className="flex flex-col md:flex-row-reverse px-6 md:px-10 pt-8 md:pt-6 pb-6 gap-6 md:gap-8 relative z-30 bg-white">
            {/* Right side: Dates Grid */}
            <div className="flex-1">
              <div className="grid grid-cols-7 text-center text-[10px] md:text-[11px] font-bold mb-4 md:mb-5 tracking-widest text-[#666]">
                <div>MON</div><div>TUE</div><div>WED</div><div>THU</div><div>FRI</div>
                <div style={{ color: 'var(--theme-primary)' }}>SAT</div>
                <div style={{ color: 'var(--theme-primary)' }}>SUN</div>
              </div>

              <div className="grid grid-cols-7 gap-y-1 md:gap-y-2 text-center text-sm md:text-lg font-bold">
                {/* Previous Month Days */}
                {prevMonthDays.map(day => (
                  <div key={`prev-${day}`} className="h-8 md:h-12 flex items-center justify-center text-gray-300 font-medium">
                    {day}
                  </div>
                ))}

                {/* Current Month Days */}
                {currentMonthDays.map(day => {
                  const status = getDayStatus(day, true);
                  const date = new Date(currentYear, currentMonth, day);
                  const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
                  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

                  // Check if this day is part of any saved range with a note (month-specific)
                  const rangeWithNote = Object.entries(notes).find(([key, value]) => {
                    if (!value.trim() || key === "general") return false;
                    const prefix = `${currentYear}-${currentMonth}`;
                    if (!key.startsWith(prefix)) return false;

                    if (key.includes("-single-")) {
                      const d = parseInt(key.split("-single-")[1]);
                      return d === day;
                    }
                    const parts = key.split("-");
                    const s = parseInt(parts[2]);
                    const e = parseInt(parts[3]);
                    return day >= s && day <= e;
                  });

                  const hasNote = !!rangeWithNote;

                  const handleCellClick = () => {

                    if (hasNote && rangeWithNote) {
                      const [key] = rangeWithNote;
                      const prefix = `${currentYear}-${currentMonth}`;
                      if (key.includes("-single-")) {
                        const d = parseInt(key.split("-single-")[1]);
                        setStartDate(d);
                        setEndDate(null);
                        saveToLocal(notes, d, null);
                      } else {
                        const parts = key.split("-");
                        // Format: {year}-{month}-{start}-{end}
                        const s = parseInt(parts[2]);
                        const e = parseInt(parts[3]);
                        setStartDate(s);
                        setEndDate(e);
                        saveToLocal(notes, s, e);
                      }
                    } else {
                      handleDateClick(day, true);
                    }
                  };

                  return (
                    <div
                      key={`curr-${day}`}
                      className="relative h-8 md:h-12 flex flex-col items-center justify-center cursor-pointer group"
                      onClick={handleCellClick}
                      onMouseEnter={() => setHoverDate(day)}
                      onMouseLeave={() => setHoverDate(null)}
                    >
                      {/* Range Highlight Background */}
                      {(status === "range" || status === "bound") && (
                        <div className={`absolute inset-y-1 ${status === "bound" ? (startDate !== null && endDate !== null && day === startDate && day < endDate ? 'left-1/2 right-0' : (startDate !== null && endDate !== null && day === endDate && day > startDate ? 'left-0 right-1/2' : '')) : 'inset-x-0'} z-0 transition-all duration-300`}
                          style={{ backgroundColor: 'var(--theme-primary-light)' }}
                        />
                      )}

                      {/* Selection/Hover Circle */}
                      <div
                        className={`
                          z-10 w-7 h-7 md:w-10 md:h-10 rounded-full flex items-center justify-center transition-all duration-300 relative
                        `}
                        style={{
                          backgroundColor: status === "bound" ? 'var(--theme-primary)' : (status === "hover" ? 'var(--theme-primary-hover)' : 'transparent'),
                          color: status === "bound" ? '#fff' : (status === "range" || status === "hover" || (status === "none" && isWeekend) ? 'var(--theme-primary)' : '#111'),
                          boxShadow: status === "bound" ? '0 4px 12px rgba(0,0,0,0.15)' : 'none',
                          transform: status === "bound" ? 'scale(1.1)' : 'scale(1)'
                        }}
                      >
                        {day}
                      </div>

                      {/* Red Dot Indicator only for notes */}
                      {hasNote && (
                        <div className="absolute bottom-1 w-1 h-1 bg-red-500 rounded-full z-20 shadow-[0_0_2px_rgba(239,68,68,0.5)]" />
                      )}
                    </div>
                  );
                })}

                {/* Next Month Days */}
                {nextMonthDays.map(day => (
                  <div key={`next-${day}`} className="h-8 md:h-12 flex items-center justify-center text-gray-300 font-medium">
                    {day}
                  </div>
                ))}
              </div>
            </div>

            {/* Left side: Notes */}
            <div className="w-full md:w-[30%] lg:w-[25%] flex flex-col pt-2">
              <h3 className="text-sm font-bold text-[#333] tracking-normal mb-4 flex items-center justify-between">
                Notes
              </h3>
              <div className="relative flex-1 min-h-[100px] md:min-h-[180px] group transition-all duration-300">
                {/* Horizontal Ruled Lines */}
                <div className="absolute inset-0 flex flex-col pointer-events-none">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={`line-${i}`} className="w-full border-b border-gray-300/80" style={{ height: '28px' }} />
                  ))}
                </div>

                <textarea
                  value={currentNote}
                  onChange={handleNoteChange}
                  placeholder="Type notes here..."
                  className="relative w-full h-full bg-transparent text-[13px] text-gray-600 outline-none resize-none placeholder:text-gray-300 font-medium z-10 pt-[4px] pb-[6px] px-0"
                  style={{ lineHeight: '28px' }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
