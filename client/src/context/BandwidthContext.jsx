import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'gramacare.lowBandwidth';
const BandwidthContext = createContext(null);

function readStoredPreference() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function BandwidthProvider({ children }) {
  const [lowBandwidth, setLowBandwidth] = useState(readStoredPreference);

  useEffect(() => {
    // One class on <html> lets every page honour the preference automatically.
    document.documentElement.classList.toggle('low-bandwidth', lowBandwidth);
    localStorage.setItem(STORAGE_KEY, String(lowBandwidth));
  }, [lowBandwidth]);

  const value = useMemo(() => ({ lowBandwidth, setLowBandwidth }), [lowBandwidth]);
  return <BandwidthContext.Provider value={value}>{children}</BandwidthContext.Provider>;
}

export function useBandwidth() {
  const context = useContext(BandwidthContext);
  if (!context) throw new Error('useBandwidth must be used inside BandwidthProvider');
  return context;
}
