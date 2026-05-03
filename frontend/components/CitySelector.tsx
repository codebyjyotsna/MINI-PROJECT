"use client";
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Search, MapPin, ChevronDown, ChevronRight, X, Clock, Loader2 } from 'lucide-react';
import { searchCities, getStates, getStateCities } from '@/lib/api';

// Helper custom debounce
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

export default function CitySelector({ currentCityName }: { currentCityName: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  
  const [states, setStates] = useState<any[]>([]);
  const [expandedState, setExpandedState] = useState<string | null>(null);
  const [stateCities, setStateCities] = useState<any[]>([]);
  const [isLoadingStateCities, setIsLoadingStateCities] = useState(false);
  
  const [recentCities, setRecentCities] = useState<any[]>([]);
  const router = useRouter();
  
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Load Recents and States on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('recent_cities');
      if (stored) setRecentCities(JSON.parse(stored));
    } catch (e) {}

    if (isOpen && states.length === 0) {
      getStates().then(setStates).catch(console.error);
    }
  }, [isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
      setQuery('');
    }
  }, [isOpen]);

  // Handle Search
  useEffect(() => {
    if (debouncedQuery.length >= 2) {
      setIsSearching(true);
      searchCities(debouncedQuery).then(res => {
        setSearchResults(res);
        setSelectedIndex(0);
      }).catch(console.error)
      .finally(() => setIsSearching(false));
    } else {
      setSearchResults([]);
    }
  }, [debouncedQuery]);

  // Handle State Expand
  const toggleState = async (code: string) => {
    if (expandedState === code) {
      setExpandedState(null);
      return;
    }
    setExpandedState(code);
    setIsLoadingStateCities(true);
    try {
      const res = await getStateCities(code);
      setStateCities(res);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoadingStateCities(false);
    }
  };

  const handleSelect = (city: any) => {
    // Add to recents
    const recent = {
      slug: city.slug,
      name: city.city_name || city.name,
      state_name: city.state_name || city.state
    };
    
    const newRecents = [recent, ...recentCities.filter(c => c.slug !== recent.slug)].slice(0, 5);
    setRecentCities(newRecents);
    localStorage.setItem('recent_cities', JSON.stringify(newRecents));
    
    setIsOpen(false);
    router.push(`/city/${city.slug}`);
  };

  // Keyboard Navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') setIsOpen(false);
      
      const itemsCount = debouncedQuery.length >= 2 ? searchResults.length : 0;
      
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev < itemsCount - 1 ? prev + 1 : prev));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (itemsCount > 0 && searchResults[selectedIndex]) {
          handleSelect(searchResults[selectedIndex]);
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, searchResults, selectedIndex, debouncedQuery]);

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 hover:bg-white/10 px-3 py-1.5 -ml-3 rounded-lg transition-colors group"
      >
        <h1 className="text-3xl font-bold font-mono tracking-tight text-white drop-shadow-md group-hover:text-blue-400 transition-colors">
          {currentCityName}
        </h1>
        <ChevronDown className="text-gray-400 group-hover:text-white transition-colors" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-center bg-black/60 backdrop-blur-sm animate-overlay">
          <div className="absolute inset-0" onClick={() => setIsOpen(false)} />
          
          <div className="relative mt-20 w-full max-w-3xl h-[70vh] bg-[#111] border border-gray-800 shadow-[0_0_50px_rgba(0,0,0,0.8)] rounded-2xl flex flex-col overflow-hidden animate-content">
            
            {/* Header / Search */}
            <div className="p-4 border-b border-gray-800 flex items-center gap-4 bg-[#0a0a0a]">
              <Search className="text-gray-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search 500+ Indian cities..."
                className="flex-1 bg-transparent border-none outline-none text-xl text-white placeholder-gray-500 font-mono"
              />
              {isSearching && <Loader2 className="animate-spin text-blue-500" />}
              <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-gray-800 rounded-full text-gray-400 hover:text-white transition-colors">
                <X />
              </button>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-2" ref={listRef}>
              
              {/* Search Results */}
              {debouncedQuery.length >= 2 ? (
                <div className="p-2">
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 px-2">Search Results</h3>
                  {searchResults.length === 0 && !isSearching ? (
                    <p className="text-gray-500 p-2">No cities found.</p>
                  ) : (
                    searchResults.map((city, idx) => (
                      <div 
                        key={city.city_id} 
                        onClick={() => handleSelect(city)}
                        className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors ${idx === selectedIndex ? 'bg-blue-900/40 border-blue-500/50' : 'hover:bg-gray-800 border-transparent'} border`}
                      >
                        <div className="flex items-center gap-3">
                          <MapPin className={`${idx === selectedIndex ? 'text-blue-400' : 'text-gray-400'}`} size={18} />
                          <div>
                            <div className="text-white font-medium text-lg">{city.city_name}</div>
                            <div className="text-sm text-gray-400">{city.district_name}, {city.state_name}</div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div className="p-2 space-y-6">
                  
                  {/* Recent Cities */}
                  {recentCities.length > 0 && (
                    <div>
                      <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 px-2 flex items-center gap-2">
                        <Clock size={14} /> Recent Cities
                      </h3>
                      <div className="flex flex-wrap gap-2 px-2">
                        {recentCities.map(rc => (
                          <button 
                            key={rc.slug}
                            onClick={() => handleSelect(rc)}
                            className="flex items-center gap-2 bg-gray-900 hover:bg-gray-800 px-3 py-1.5 rounded-full border border-gray-800 hover:border-gray-600 text-sm transition-colors"
                          >
                            <span className="text-white font-medium">{rc.name}</span>
                            <span className="text-xs bg-gray-800 px-2 py-0.5 rounded-full text-gray-400">{rc.state_name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Browse by State */}
                  <div>
                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 px-2">Browse Directory</h3>
                    <div className="space-y-1">
                      {states.map(state => (
                        <div key={state.code} className="border border-gray-800/50 rounded-lg overflow-hidden">
                          <button 
                            onClick={() => toggleState(state.code)}
                            className="w-full flex items-center justify-between p-3 bg-[#0c0c0c] hover:bg-gray-800 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <span className="text-white font-medium text-lg">{state.name}</span>
                              <span className="text-xs bg-blue-900/30 text-blue-400 px-2.5 py-1 rounded-full border border-blue-500/20 font-mono">
                                {state.city_count} CITIES
                              </span>
                            </div>
                            {expandedState === state.code ? <ChevronDown size={20} className="text-gray-400"/> : <ChevronRight size={20} className="text-gray-400"/>}
                          </button>
                          
                          {expandedState === state.code && (
                            <div className="bg-[#050505] p-3 border-t border-gray-800">
                              {isLoadingStateCities ? (
                                <div className="flex justify-center p-6"><Loader2 className="animate-spin text-blue-500" /></div>
                              ) : (
                                stateCities.map(districtGroup => (
                                  <div key={districtGroup.district_name} className="mb-6 last:mb-0">
                                    <h4 className="text-xs text-gray-500 uppercase font-bold mb-3 pl-1">{districtGroup.district_name} District</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                      {districtGroup.cities.map((city: any) => (
                                        <button
                                          key={city.slug}
                                          onClick={() => handleSelect(city)}
                                          className="text-left flex flex-col p-3 rounded-lg bg-[#0f0f0f] hover:bg-gray-800 border border-gray-800 hover:border-gray-600 transition-all shadow-sm"
                                        >
                                          <div className="flex items-center justify-between mb-2">
                                            <span className="text-white font-semibold text-base">{city.name}</span>
                                            {city.tier && (
                                              <span className="text-[10px] font-bold bg-blue-900/30 text-blue-400 px-1.5 py-0.5 rounded border border-blue-500/30 uppercase">
                                                {city.tier}
                                              </span>
                                            )}
                                          </div>
                                          <div className="flex items-center gap-3 text-xs text-gray-400 font-mono">
                                            <span>POP: {city.population?.toLocaleString() || 'N/A'}</span>
                                          </div>
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              )}
            </div>
            
            <div className="p-3 border-t border-gray-800 bg-[#0a0a0a] text-center text-xs text-gray-500 flex justify-between px-6 items-center">
              <span className="flex items-center gap-2">Use <kbd className="bg-gray-800 px-2 py-1 rounded text-white border border-gray-700 shadow-sm font-sans">↑</kbd> <kbd className="bg-gray-800 px-2 py-1 rounded text-white border border-gray-700 shadow-sm font-sans">↓</kbd> to navigate</span>
              <span className="flex items-center gap-2">Press <kbd className="bg-gray-800 px-2 py-1 rounded text-white border border-gray-700 shadow-sm font-sans">Enter</kbd> to select, <kbd className="bg-gray-800 px-2 py-1 rounded text-white border border-gray-700 shadow-sm font-sans">Esc</kbd> to close</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
