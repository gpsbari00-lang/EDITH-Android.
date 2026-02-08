import React, { useEffect, useState, useRef } from 'react';
import { GeminiService } from './services/geminiService';
import { SystemService } from './services/systemService';
import { ConnectionState } from './types';
import Visualizer from './components/Visualizer';
import InfoPanel from './components/InfoPanel';
import { OfflineService } from './services/offlineService';

const App: React.FC = () => {
  const [status, setStatus] = useState<ConnectionState>(ConnectionState.DISCONNECTED);
  const [volume, setVolume] = useState(0);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [isWakeLockActive, setIsWakeLockActive] = useState(false);
  
  const geminiRef = useRef<GeminiService | null>(null);
  const offlineRef = useRef<OfflineService | null>(null);
  const systemRef = useRef<SystemService>(new SystemService());

  // Initialize Services
  useEffect(() => {
    // PWA Install Prompt Listener
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    });

    // Online/Offline listener
    window.addEventListener('online', () => setIsOnline(true));
    window.addEventListener('offline', () => setIsOnline(false));

    // Daily Intro Logic
    const lastIntro = localStorage.getItem('edith_last_intro');
    const today = new Date().toDateString();
    if (lastIntro !== today) {
       localStorage.setItem('edith_last_intro', today);
    }

    return () => {
      geminiRef.current?.disconnect();
      systemRef.current.disableAlwaysOn();
    };
  }, []);

  const handleStart = async () => {
    // Engage "Always On" Mode (Wake Lock)
    await systemRef.current.enableAlwaysOn();
    setIsWakeLockActive(true);

    // Initialize Gemini Service
    if (isOnline) {
      if (!geminiRef.current) {
        geminiRef.current = new GeminiService();
        geminiRef.current.onStateChange = setStatus;
        geminiRef.current.onVolumeChange = setVolume;
      }
      await geminiRef.current.connect();
    } else {
      // Fallback to offline mode
      setStatus(ConnectionState.OFFLINE);
      if (!offlineRef.current) {
        offlineRef.current = new OfflineService(
          (cmd) => processOfflineCommand(cmd),
          (s) => console.log(s)
        );
      }
      offlineRef.current.speak("I am offline, but basic driving assistance is active.");
      offlineRef.current.startListening();
    }
  };

  const handleStop = async () => {
    await geminiRef.current?.disconnect();
    await systemRef.current.disableAlwaysOn();
    setIsWakeLockActive(false);
    setStatus(ConnectionState.DISCONNECTED);
    setVolume(0);
  };

  const handleInstallClick = () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    installPrompt.userChoice.then((choiceResult: any) => {
      if (choiceResult.outcome === 'accepted') {
        setInstallPrompt(null);
      }
    });
  };

  const processOfflineCommand = (cmd: string) => {
    const command = cmd.toLowerCase();
    const svc = offlineRef.current;
    
    if (command.includes('time')) {
        svc?.speak(`It is ${new Date().toLocaleTimeString()}`);
    } else if (command.includes('date')) {
        svc?.speak(`Today is ${new Date().toDateString()}`);
    } else if (command.includes('call')) {
        svc?.speak("I cannot look up contacts offline in web mode. Please say the number.");
    } else {
        svc?.speak("I didn't understand that command in offline mode.");
    }
    setTimeout(() => svc?.startListening(), 3000);
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-between py-12 px-4 selection:bg-cyan-500/30">
        {/* Header / Brand */}
        <div className="absolute top-6 left-6 flex items-center space-x-2 opacity-80">
            <div className="w-8 h-8 border-2 border-cyan-400 rounded-sm flex items-center justify-center">
                <div className="w-4 h-4 bg-cyan-400"></div>
            </div>
            <h1 className="text-2xl font-tech text-cyan-400 tracking-widest">EDITH</h1>
        </div>

        {/* Top Right Status Indicators */}
        <div className="absolute top-6 right-6 flex flex-col items-end space-y-2">
            {isWakeLockActive && (
                 <div className="flex items-center space-x-2 text-xs text-emerald-400 bg-emerald-900/30 px-2 py-1 rounded border border-emerald-800">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>24/7 ACTIVE</span>
                 </div>
            )}
            {installPrompt && (
                <button 
                  onClick={handleInstallClick}
                  className="text-xs bg-cyan-900/40 text-cyan-300 border border-cyan-700 px-3 py-1 rounded hover:bg-cyan-800/50 transition-colors uppercase tracking-wider"
                >
                  Install System
                </button>
            )}
        </div>

        {/* Main Display Area */}
        <div className="flex-1 flex flex-col items-center justify-center w-full max-w-2xl z-10">
            <InfoPanel status={isOnline ? status : ConnectionState.OFFLINE} />
            
            <div className="my-8 w-full flex justify-center">
                <Visualizer 
                    volume={volume} 
                    isActive={status === ConnectionState.CONNECTED || status === ConnectionState.OFFLINE}
                    isListening={true}
                />
            </div>

            {/* Hint Text */}
            <div className="text-center space-y-2 opacity-60 mt-8">
                <p className="text-sm font-light tracking-wide text-cyan-100">
                    "Hey EDITH, navigate to home"
                </p>
                <p className="text-sm font-light tracking-wide text-cyan-100">
                    "Call Mom" • "Play Music"
                </p>
            </div>
        </div>

        {/* Controls - Large for Car Usage */}
        <div className="w-full max-w-md z-20 mb-8 space-y-4">
            {status === ConnectionState.DISCONNECTED || status === ConnectionState.ERROR ? (
                <button 
                    onClick={handleStart}
                    className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-tech text-xl py-6 rounded-2xl shadow-[0_0_30px_rgba(8,145,178,0.5)] border border-cyan-400 transition-all active:scale-95"
                >
                    INITIALIZE SYSTEM
                </button>
            ) : (
                <div className="space-y-4">
                    <div className="text-center text-xs text-cyan-500/60 uppercase tracking-widest mb-2">
                         System Locked • Keep Screen On
                    </div>
                    <button 
                        onClick={handleStop}
                        className="w-full bg-red-900/50 hover:bg-red-800/50 text-red-200 font-tech text-xl py-6 rounded-2xl border border-red-500/50 backdrop-blur-md transition-all active:scale-95"
                    >
                        DISENGAGE
                    </button>
                </div>
            )}
        </div>
    </div>
  );
};

export default App;