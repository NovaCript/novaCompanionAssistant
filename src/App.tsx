import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Play, Square, Mic, MicOff, Monitor, MonitorOff, Activity, AlertCircle, RefreshCw, Settings, Save, RotateCcw, MessageSquare, ChevronDown, ChevronRight } from 'lucide-react';
import { useLiveAPI } from './lib/useLiveAPI';
import { useEffect, useRef, useState, useCallback, ChangeEvent } from 'react';
import { Language, translations, CONSTANTS } from './lib/translations';

export default function App() {
  const [isPersonaOpen, setIsPersonaOpen] = useState(false);
  const [isInputVectorsOpen, setIsInputVectorsOpen] = useState(true);
  
  const [lang, setLang] = useState<Language>(() => {
    return (localStorage.getItem('nova_lang') as Language) || 'ru';
  });
  
  const [voice, setVoice] = useState(() => {
    return localStorage.getItem('nova_voice') || 'Charon';
  });
  
  const [personaMode, setPersonaMode] = useState<'default' | 'coder' | 'troll'>(() => {
    return (localStorage.getItem('nova_personaMode') as any) || 'default';
  });
  
  const [customPersonas, setCustomPersonas] = useState(() => {
    const saved = localStorage.getItem('nova_customPersonas');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return {
      ru: {
        default: CONSTANTS.ru.defaultPersona,
        coder: CONSTANTS.ru.coderPersona,
        troll: CONSTANTS.ru.trollPersona,
      },
      en: {
        default: CONSTANTS.en.defaultPersona,
        coder: CONSTANTS.en.coderPersona,
        troll: CONSTANTS.en.trollPersona,
      }
    };
  });

  useEffect(() => {
    localStorage.setItem('nova_lang', lang);
    localStorage.setItem('nova_voice', voice);
    localStorage.setItem('nova_personaMode', personaMode);
    localStorage.setItem('nova_customPersonas', JSON.stringify(customPersonas));
  }, [lang, voice, personaMode, customPersonas]);

  const personaText = customPersonas[lang][personaMode];
  
  const t = translations[lang];

  const handleModeChange = (mode: 'default' | 'coder' | 'troll') => {
    setPersonaMode(mode);
  };

  const handleTextChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setCustomPersonas(prev => ({
      ...prev,
      [lang]: {
        ...prev[lang],
        [personaMode]: e.target.value
      }
    }));
  };

  const resetCurrentPersona = () => {
    setCustomPersonas(prev => ({
      ...prev,
      [lang]: {
        ...prev[lang],
        [personaMode]: CONSTANTS[lang][`${personaMode}Persona` as keyof typeof CONSTANTS.ru]
      }
    }));
  };

  const handlePersonaUpdateFromAI = useCallback((newText: string) => {
    setCustomPersonas(prev => ({
      ...prev,
      [lang]: {
        ...prev[lang],
        [personaMode]: newText
      }
    }));
  }, [lang, personaMode]);

  const {
    isConnected,
    isConnecting,
    micActive,
    setMicActive,
    screenActive,
    setScreenActive,
    error,
    connect,
    disconnect,
    changeScreen,
    screenStream,
    chatMessages,
    clearChat
  } = useLiveAPI(lang, voice, personaText, handlePersonaUpdateFromAI);

  const previewVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (previewVideoRef.current && screenStream) {
      previewVideoRef.current.srcObject = screenStream;
      previewVideoRef.current.play().catch(console.error);
    }
  }, [screenStream, isConnected]);

  useEffect(() => {
    const chatAnchor = document.getElementById('chat-anchor');
    if (chatAnchor) {
      chatAnchor.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  return (
    <div className="h-screen flex flex-col bg-[#0a0a0b] text-[#e0e0e0] font-sans overflow-hidden">
      
      {/* Top Navigation / Status Bar */}
      <nav className="h-16 md:h-20 border-b border-white/10 flex items-center justify-between px-6 md:px-8 bg-[#0e0e10] shrink-0">
        <div className="flex items-center gap-4">
          <div className={`w-3 h-3 rounded-full shadow-[0_0_10px_rgba(59,130,246,0.5)] ${isConnected ? 'bg-blue-500' : 'bg-neutral-700'}`}></div>
          <span className="text-base uppercase tracking-widest font-bold hidden sm:block">{t.title}</span>
          <span className="text-sm uppercase tracking-widest font-bold sm:hidden">{t.titleMobile}</span>
        </div>
        <div className="flex items-center gap-4 md:gap-6 text-[10px] sm:text-xs uppercase tracking-widest text-white/40 font-medium">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-neutral-700'}`}></span>
            <span className="hidden sm:inline-block">{t.status}: {isConnected ? t.connected : isConnecting ? t.connecting : t.standby}</span>
            <span className="sm:hidden">{isConnected ? t.connected : isConnecting ? "..." : t.standby}</span>
          </div>
          <div className="hidden md:flex items-center gap-2">
             <span>{t.vision}: {screenActive && isConnected ? t.visionActive : t.visionDisabled}</span>
          </div>
          
          {/* Language Switcher Button */}
          <button 
            onClick={() => setLang(lang === 'en' ? 'ru' : 'en')}
            className="w-8 h-8 ml-2 flex items-center justify-center border border-white/20 rounded hover:bg-white/10 text-xs font-bold text-white/70 transition-colors"
            title={lang === 'en' ? 'Switch to Russian' : 'Switch to English'}
          >
            {lang === 'en' ? 'RU' : 'EN'}
          </button>

        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden p-4 md:p-6 gap-6 max-w-7xl mx-auto w-full min-h-0">
        
        {/* Left Column: Vision & Neural Processing */}
        <div className="w-full md:flex-[1.4] flex flex-col gap-6 md:h-full md:min-h-0">
          
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl flex items-start gap-3 shrink-0">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="text-xs">{error}</p>
            </div>
          )}

          {/* Chat / AI Response Panel */}
          <div className="flex-1 min-h-[300px] md:min-h-0 bg-[#141415] rounded-3xl border border-white/5 relative flex flex-col pt-4 overflow-hidden">
            <div className="px-6 flex justify-between items-center mb-4 shrink-0">
               <div className="flex gap-2 items-center">
                 <MessageSquare className="w-4 h-4 text-blue-400" />
                 <span className="text-xs uppercase tracking-widest font-bold text-white/60">NovaBot Log</span>
               </div>
               <div className="flex items-center gap-2">
                 <button 
                   onClick={clearChat}
                   className="px-2 py-1 flex items-center gap-1.5 text-[10px] font-bold text-white/50 border border-white/10 rounded hover:bg-white/5 transition-colors"
                 >
                   <RotateCcw className="w-3 h-3" />
                   <span>Clear Chat</span>
                 </button>
                 <button 
                   className="px-2 py-1 flex items-center gap-1.5 text-[10px] font-bold text-white/50 border border-white/10 rounded hover:bg-white/5 transition-colors"
                   title="Configure Local LLM Settings (Coming Soon)"
                 >
                   <Settings className="w-3 h-3" />
                   <span>LLM Config</span>
                 </button>
               </div>
            </div>
            
            <div className="flex-1 overflow-y-auto px-6 pb-6 custom-scrollbar space-y-4">
               {chatMessages.length === 0 && (
                 <div className="h-full flex flex-col items-center justify-center text-center opacity-50">
                   <Activity className="w-8 h-8 mb-3 text-white/20" />
                   <p className="text-xs uppercase tracking-widest text-white/40">Waiting for AI responses...</p>
                 </div>
               )}
               {chatMessages.map((msg, i) => (
                 <div key={msg.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 text-sm text-white/80">
                   <div className="flex items-center gap-2 mb-2 opacity-50">
                     <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                     <span className="text-[10px] uppercase font-bold tracking-wider">AI</span>
                   </div>
                   <div className="markdown-body text-xs sm:text-sm prose prose-invert max-w-none">
                     <ReactMarkdown
                       components={{
                         code({node, inline, className, children, ...props}: any) {
                           const match = /language-(\w+)/.exec(className || '')
                           return !inline && match ? (
                             <SyntaxHighlighter
                               {...props}
                               children={String(children).replace(/\n$/, '')}
                               style={vscDarkPlus as any}
                               language={match[1]}
                               PreTag="div"
                               customStyle={{ background: '#0d1117', margin: '1em 0', padding: '1rem', borderRadius: '0.5rem', fontSize: '0.85em' }}
                             />
                           ) : (
                             <code className={`${className} bg-white/10 px-1 py-0.5 rounded text-white/90`} {...props}>
                               {children}
                             </code>
                           )
                         }
                       }}
                     >
                       {msg.text}
                     </ReactMarkdown>
                   </div>
                 </div>
               ))}
               <div id="chat-anchor"></div>
            </div>
          </div>
        </div>

        {/* Right Column: Context & Memory */}
        <div className="w-full md:flex-[0.6] flex flex-col gap-6 md:h-full md:overflow-y-auto custom-scrollbar md:pr-2">
          
          {/* Voice Neural Interface */}
          <div className="h-48 shrink-0 bg-[#141415] rounded-3xl border border-white/5 p-6 flex flex-col justify-between relative overflow-hidden">
             
             {/* Decorative background circle */}
             <div className="absolute -top-10 -right-10 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl pointer-events-none"></div>

             <div className="flex justify-between items-start relative z-10">
               <div></div>
               <div className="text-right flex flex-col items-end">
                 <span className="text-[10px] text-white/30 uppercase">{t.model} : Gemini 3.1 Live</span>
                 <div className="flex items-center gap-2 mt-1">
                   <span className="text-[10px] text-white/30 uppercase">{t.voice}:</span>
                   <select 
                     value={voice} 
                     onChange={(e) => setVoice(e.target.value)}
                     disabled={isConnected || isConnecting}
                     className="bg-black/40 border border-white/10 text-white text-[10px] uppercase rounded px-1 py-0.5 cursor-pointer disabled:opacity-50 outline-none"
                   >
                     {/* @ts-ignore */}
                     {Object.keys(t.voices).map(v => (
                       <option key={v} value={v}>{t.voices[v]}</option>
                     ))}
                   </select>
                 </div>
               </div>
             </div>
             
             <div className="flex items-center justify-center gap-1.5 h-12 relative z-10 mt-auto mb-4">
               {isConnected ? (
                 <>
                   <div className="w-1 h-4 bg-blue-500/40 rounded-full animate-pulse"></div>
                   <div className="w-1 h-8 bg-blue-500/60 rounded-full animate-pulse" style={{ animationDelay: '100ms' }}></div>
                   <div className="w-1 h-12 bg-blue-500 rounded-full animate-pulse" style={{ animationDelay: '200ms' }}></div>
                   <div className="w-1 h-6 bg-blue-500/80 rounded-full animate-pulse" style={{ animationDelay: '150ms' }}></div>
                   <div className="w-1 h-10 bg-blue-500/60 rounded-full animate-pulse" style={{ animationDelay: '50ms' }}></div>
                 </>
               ) : (
                 <>
                   <div className="w-1 h-2 bg-white/10 rounded-full"></div>
                   <div className="w-1 h-2 bg-white/10 rounded-full"></div>
                   <div className="w-1 h-2 bg-white/10 rounded-full"></div>
                   <div className="w-1 h-2 bg-white/10 rounded-full"></div>
                   <div className="w-1 h-2 bg-white/10 rounded-full"></div>
                 </>
               )}
             </div>
             
             <div className="flex justify-between items-center relative z-10">
               {!isConnected ? (
                 <button 
                    onClick={connect} 
                    disabled={isConnecting}
                    className="w-full px-4 py-2.5 bg-white text-black text-xs font-bold rounded-full uppercase tracking-tighter hover:bg-white/90 transition-all active:scale-95 disabled:opacity-50"
                 >
                    {isConnecting ? t.initializingNode : t.initiateConnection}
                 </button>
               ) : (
                 <button 
                    onClick={disconnect}
                    className="w-full px-4 py-2.5 border border-red-500/30 text-xs font-bold text-red-400 rounded-full uppercase tracking-tighter hover:bg-red-500/10 transition-all active:scale-95"
                 >
                    {t.severConnection}
                 </button>
               )}
             </div>
          </div>

          {/* Active Context Panel */}
          <div className="bg-[#141415] rounded-3xl border border-white/5 p-6 flex flex-col">
             <div 
               onClick={() => setIsInputVectorsOpen(prev => !prev)}
               className="flex items-center justify-between cursor-pointer group mb-2"
             >
               <div className="flex items-center gap-2">
                 <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                 <h3 className="text-xs uppercase tracking-widest font-bold text-white/60">{t.inputVectors}</h3>
               </div>
               <div className={`w-4 h-4 flex items-center justify-center transition-transform ${isInputVectorsOpen ? 'rotate-180' : ''}`}>
                 <ChevronDown className="w-3 h-3 text-white/40" />
               </div>
             </div>
             
             {isInputVectorsOpen && (
               <div className="flex-1 space-y-4 overflow-y-auto pr-2 custom-scrollbar mt-4 max-h-[350px]">
                 
                 {/* Mic Input */}
                 <div className={`p-4 rounded-2xl border transition-all ${micActive ? 'bg-white/5 border-white/10' : 'bg-red-500/5 border-red-500/10'}`}>
                   <div className="flex justify-between items-center">
                      <div>
                        <p className="text-[10px] uppercase text-white/30 mb-1">{t.audioStream}</p>
                        <p className={`text-xs ${micActive ? 'text-white/80' : 'text-red-400/80 italic'}`}>
                          {micActive ? t.capturingAudio : t.micMuted}
                        </p>
                      </div>
                      <button 
                        onClick={() => setMicActive(!micActive)}
                        disabled={!isConnected}
                        className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${micActive ? 'border-white/20 hover:bg-white/10 text-white' : 'border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20'}`}
                      >
                        {micActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                      </button>
                   </div>
                 </div>

               {/* Screen Input */}
               <div className={`p-4 rounded-2xl border transition-all ${screenActive ? 'bg-white/5 border-white/10' : 'bg-amber-500/5 border-amber-500/10'}`}>
                 <div className="flex justify-between items-center mb-3">
                    <div>
                      <p className="text-[10px] uppercase text-white/30 mb-1">{t.visualStream}</p>
                      <p className={`text-xs ${screenActive ? 'text-white/80' : 'text-amber-400/80 italic'}`}>
                        {screenActive ? t.transmittingMatrix : t.screenPaused}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={changeScreen}
                        disabled={!isConnected}
                        className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center hover:bg-white/10 transition-colors disabled:opacity-50"
                        title={t.changeScreen}
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        onClick={() => setScreenActive(!screenActive)}
                        disabled={!isConnected}
                        className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${screenActive ? 'border-white/20 hover:bg-white/10 text-white' : 'border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'}`}
                      >
                        {screenActive ? <Monitor className="w-3.5 h-3.5" /> : <MonitorOff className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                 </div>

                 {/* Miniature Screen Preview */}
                 <div className="w-full aspect-video bg-black/60 rounded-xl overflow-hidden border border-white/5 relative flex items-center justify-center">
                   {isConnected && screenStream ? (
                      <video 
                        ref={previewVideoRef} 
                        className={`w-full h-full object-cover transition-all duration-300 ${!screenActive ? 'opacity-20 blur-sm grayscale' : ''}`}
                        muted
                      />
                   ) : (
                      <Monitor className="w-6 h-6 text-white/20" />
                   )}
                   {screenActive && isConnected && (
                      <div className="absolute top-2 left-2 flex gap-1">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div>
                      </div>
                   )}
                 </div>
               </div>

             </div>
             )}
          </div>

          {/* Persona Editor Panel */}
          <div className="bg-[#141415] rounded-3xl border border-white/5 p-4 flex flex-col shrink-0 transition-all duration-300">
             <div 
               className="flex items-center justify-between cursor-pointer group"
               onClick={() => setIsPersonaOpen(!isPersonaOpen)}
             >
               <div className="flex items-center gap-2">
                 <Settings className="w-4 h-4 text-purple-400 group-hover:rotate-90 transition-transform" />
                 <h3 className="text-xs uppercase tracking-widest font-bold text-white/60">{t.personaContext}</h3>
               </div>
               
               <div className="flex items-center gap-2">
                 <div className="text-[10px] text-white/30 uppercase mr-2">{t.modeDefault}: {personaMode}</div>
                 <div className={`w-4 h-4 flex items-center justify-center transition-transform ${isPersonaOpen ? 'rotate-180' : ''}`}>
                   <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg">
                     <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="stroke-white/40 group-hover:stroke-white/80"/>
                   </svg>
                 </div>
               </div>
             </div>

             {isPersonaOpen && (
               <div className="mt-4 flex flex-col gap-3">
                 <div className="flex items-center gap-2 justify-end mb-2">
                   {/* Mode Switches */}
                   <div className="flex bg-black/40 border border-white/10 rounded-md p-0.5">
                     {(['default', 'coder', 'troll'] as const).map(mode => (
                       <button
                         key={mode}
                         onClick={() => handleModeChange(mode)}
                         disabled={isConnected || isConnecting}
                         className={`px-2 py-1 text-[10px] uppercase font-bold rounded-sm transition-colors ${personaMode === mode ? 'bg-white/20 text-white' : 'text-white/40 hover:text-white/80'} disabled:opacity-50`}
                       >
                         {mode === 'default' ? t.modeDefault : mode === 'coder' ? t.modeCoder : t.modeTroll}
                       </button>
                     ))}
                   </div>
                 </div>

                 <textarea
                   value={personaText}
                   onChange={handleTextChange}
                   disabled={isConnected || isConnecting}
                   className="w-full h-32 bg-black/40 border border-white/10 rounded-xl p-3 text-[10px] text-white/70 font-mono resize-none focus:outline-none focus:border-white/30 disabled:opacity-50 custom-scrollbar"
                   placeholder="Enter custom persona..."
                 />

                 <div className="flex gap-2 justify-end">
                   <button
                     onClick={resetCurrentPersona}
                     disabled={isConnected || isConnecting}
                     className="px-3 py-1.5 flex items-center gap-1.5 text-[10px] font-bold text-white/50 border border-white/10 rounded hover:bg-white/5 transition-colors disabled:opacity-50"
                   >
                     <RotateCcw className="w-3 h-3" />
                     {t.resetPersona}
                   </button>
                   {isConnected && (
                     <button
                       onClick={() => disconnect()}
                       className="px-3 py-1.5 flex items-center gap-1.5 text-[10px] font-bold text-red-400 border border-red-500/30 rounded hover:bg-red-500/10 transition-colors"
                     >
                       {t.resetMemory}
                     </button>
                   )}
                 </div>
               </div>
             )}
          </div>

        </div>
      </main>

      {/* Bottom Control Bar */}
      {isConnected && (
        <footer className="h-16 md:h-20 bg-[#0e0e10] border-t border-white/10 px-6 md:px-8 flex items-center justify-between shrink-0">
          <div className="flex gap-4">
            <button 
               onClick={() => setMicActive(!micActive)}
               className={`px-5 py-2 text-xs font-bold rounded-full uppercase tracking-tighter transition-all ${micActive ? 'bg-white text-black hover:bg-white/90' : 'border border-white/20 text-white/60 hover:bg-white/5'}`}
            >
               {micActive ? t.muteMicro : t.unmuteMicro}
            </button>
            <button 
               onClick={() => setScreenActive(!screenActive)}
               className={`hidden sm:block px-5 py-2 border rounded-full text-xs transition-all ${screenActive ? 'border-white/20 text-white/60 hover:bg-white/5' : 'bg-amber-500/20 text-amber-500 border-amber-500/30 hover:bg-amber-500/30'}`}
            >
               {screenActive ? t.blindfoldNova : t.enableVision}
            </button>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase text-white/30">{t.activeFeed}</span>
            <span className="text-xs font-mono text-emerald-400">{t.transmitting}</span>
          </div>
        </footer>
      )}

    </div>
  );
}
