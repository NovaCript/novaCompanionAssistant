import { useCallback, useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Type } from '@google/genai';
import { arrayBufferToBase64, base64ToArrayBuffer } from './audioUtils';
import { pcmProcessorWorkletCode } from './audio-worklet';
import { Language } from './translations';

export function useLiveAPI(
  lang: Language = 'ru',
  selectedVoice: string = 'Zephyr',
  personaText: string = '',
  onPersonaUpdate?: (text: string) => void
) {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [micActive, setMicActive] = useState(true);
  const [screenActive, setScreenActive] = useState(true);
  const [screenStreamState, setScreenStreamState] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [chatMessages, setChatMessages] = useState<{id: string, text: string, isComplete: boolean}[]>(() => {
    const saved = localStorage.getItem('nova_chat_history');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('nova_chat_history', JSON.stringify(chatMessages));
  }, [chatMessages]);

  const clearChat = useCallback(() => {
    setChatMessages([]);
  }, []);

  const currentMessageIdRef = useRef<string | null>(null);

  const aiRef = useRef<GoogleGenAI | null>(null);
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorNodeRef = useRef<AudioWorkletNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  
  const screenStreamRef = useRef<MediaStream | null>(null);
  const videoElementRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const captureIntervalRef = useRef<number | null>(null);
  
  const audioQueueRef = useRef<Int16Array[]>([]);
  const isPlayingRef = useRef<boolean>(false);
  const nextPlayTimeRef = useRef<number>(0);

  // Initialize GenAI
  useEffect(() => {
    try {

      aiRef.current = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    } catch (e: any) {
      setError(e.message);
    }
  }, []);

  const stopMedia = () => {
    if (captureIntervalRef.current) {
      window.clearInterval(captureIntervalRef.current);
      captureIntervalRef.current = null;
    }
    
    if (processorNodeRef.current) {
      processorNodeRef.current.disconnect();
      processorNodeRef.current = null;
    }
    
    if (audioSourceRef.current) {
      audioSourceRef.current.disconnect();
      audioSourceRef.current = null;
    }
    
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(console.error);
      audioContextRef.current = null;
    }
    
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach(t => t.stop());
      micStreamRef.current = null;
    }
    
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach(t => t.stop());
      screenStreamRef.current = null;
      setScreenStreamState(null);
    }
  };

  const playNextAudioChunk = () => {
    if (!audioContextRef.current) return;
    if (audioQueueRef.current.length === 0) {
      isPlayingRef.current = false;
      return;
    }
    
    isPlayingRef.current = true;
    const pcmData = audioQueueRef.current.shift()!;
    const audioCtx = audioContextRef.current;
    
    const buffer = audioCtx.createBuffer(1, pcmData.length, 24000); // 24000Hz from Gemini Live output
    const channelData = buffer.getChannelData(0);
    for (let i = 0; i < pcmData.length; i++) {
        channelData[i] = pcmData[i] / 32768.0;
    }
    
    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(audioCtx.destination);
    
    const now = audioCtx.currentTime;
    if (nextPlayTimeRef.current < now) {
      nextPlayTimeRef.current = now;
    }
    source.start(nextPlayTimeRef.current);
    nextPlayTimeRef.current += buffer.duration;
    
    source.onended = () => {
      playNextAudioChunk();
    };
  };

  const enqueueAudioData = (base64Data: string) => {
    const arrayBuffer = base64ToArrayBuffer(base64Data);
    const pcmData = new Int16Array(arrayBuffer);
    audioQueueRef.current.push(pcmData);
    if (!isPlayingRef.current) {
      playNextAudioChunk();
    }
  };

  const captureFrame = useCallback(() => {
    if (!videoElementRef.current || !canvasRef.current || !sessionPromiseRef.current) return;
    
    const video = videoElementRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx || video.videoWidth === 0 || video.videoHeight === 0) return;
    
    // Scale down image to save bandwidth (e.g. max 1280x720)
    const MAX_WIDTH = 1280;
    const MAX_HEIGHT = 720;
    let width = video.videoWidth;
    let height = video.videoHeight;
    
    if (width > MAX_WIDTH || height > MAX_HEIGHT) {
      const ratio = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height);
      width = Math.floor(width * ratio);
      height = Math.floor(height * ratio);
    }
    
    canvas.width = width;
    canvas.height = height;
    ctx.drawImage(video, 0, 0, width, height);
    
    const base64DataUrl = canvas.toDataURL('image/jpeg', 0.5);
    const base64Data = base64DataUrl.split(',')[1];
    
    if (screenActive) {
      sessionPromiseRef.current.then((session) => {
        session.sendRealtimeInput({
          video: { data: base64Data, mimeType: 'image/jpeg' }
        });
      }).catch(console.error);
    }
  }, [screenActive]);

  const connect = useCallback(async () => {
    if (!aiRef.current) {
      setError("GenAI client not initialized.");
      return;
    }
    
    setIsConnecting(true);
    setError(null);
    audioQueueRef.current = [];
    isPlayingRef.current = false;
    nextPlayTimeRef.current = 0;
    setChatMessages([]);
    currentMessageIdRef.current = null;

    try {
      // 1. Setup AudioContext and Mic
      const audioCtx = new window.AudioContext({ sampleRate: 16000 });
      audioContextRef.current = audioCtx;
      
      const blob = new Blob([pcmProcessorWorkletCode], { type: 'application/javascript' });
      const blobUrl = URL.createObjectURL(blob);
      await audioCtx.audioWorklet.addModule(blobUrl);
      
      const micStream = await navigator.mediaDevices.getUserMedia({ audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      } });
      micStreamRef.current = micStream;
      
      const source = audioCtx.createMediaStreamSource(micStream);
      audioSourceRef.current = source;
      
      const processor = new AudioWorkletNode(audioCtx, 'pcm-processor');
      processorNodeRef.current = processor;
      
      source.connect(processor);
      processor.connect(audioCtx.destination); // Required for AudioWorklet to run

      // 2. Setup Screen Share
      let screenStrm: MediaStream | null = null;
      try {
        screenStrm = await navigator.mediaDevices.getDisplayMedia({ video: {
            frameRate: { max: 10 } // We don't need high FPS, 1-2 is fine, browser may ignore
        }, audio: false });
        
        screenStreamRef.current = screenStrm;
        setScreenStreamState(screenStrm);
        videoElementRef.current = document.createElement('video');
        videoElementRef.current.srcObject = screenStrm;
        videoElementRef.current.muted = true;
        await videoElementRef.current.play();
        
        canvasRef.current = document.createElement('canvas');
      } catch (err) {
        console.warn("Screen share declined or failed", err);
      }

      // 3. Connect to Live API
      const sessionPromise = aiRef.current.live.connect({
        model: "gemini-3.1-flash-live-preview",
        callbacks: {
          onopen: () => {
             setIsConnected(true);
             setIsConnecting(false);
             
             // Setup mic processor message handler
             processor.port.onmessage = (event: MessageEvent<Int16Array>) => {
                 if (micActive) {
                    const pcm16 = event.data;
                    const base64Audio = arrayBufferToBase64(pcm16.buffer);
                    sessionPromiseRef.current?.then((session) => {
                      session.sendRealtimeInput({
                        audio: { data: base64Audio, mimeType: 'audio/pcm;rate=16000' }
                      });
                    }).catch(console.error);
                 }
             };

             // Do NOT send video frames continuously. They will be sent on demand via lookAtScreen tool.
             // captureIntervalRef.current = window.setInterval(captureFrame, 2000); 
          },
          onmessage: async (message: LiveServerMessage) => {
            const base64Out = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Out) {
                enqueueAudioData(base64Out);
            }
            
            const textParts = message.serverContent?.modelTurn?.parts?.filter(p => !!p.text) || [];
            if (textParts.length > 0) {
              const textStr = textParts.map(p => p.text).join("");
              
              if (!currentMessageIdRef.current) {
                currentMessageIdRef.current = Date.now().toString();
                setChatMessages(prev => [...prev, { id: currentMessageIdRef.current!, text: textStr, isComplete: false }]);
              } else {
                setChatMessages(prev => 
                  prev.map(msg => 
                    msg.id === currentMessageIdRef.current 
                      ? { ...msg, text: msg.text + textStr } 
                      : msg
                  )
                );
              }
            }

            if (message.serverContent?.turnComplete) {
              if (currentMessageIdRef.current) {
                setChatMessages(prev => 
                  prev.map(msg => 
                    msg.id === currentMessageIdRef.current 
                      ? { ...msg, isComplete: true } 
                      : msg
                  )
                );
                currentMessageIdRef.current = null;
              }
            }

            if (message.serverContent?.interrupted) {
                audioQueueRef.current = [];
                isPlayingRef.current = false;
                nextPlayTimeRef.current = 0;
            }
            if (message.toolCall) {
              const fnCalls = message.toolCall.functionCalls;
              if (fnCalls) {
                fnCalls.forEach(call => {
                  if (call.name === "updateContext") {
                    const args = call.args as any;
                    if (args && args.newInstructions) {
                       onPersonaUpdate?.(args.newInstructions);
                    }
                    sessionPromiseRef.current?.then((session: any) => {
                       session.sendToolResponse({
                         functionResponses: [{
                           id: call.id,
                           name: call.name,
                           response: { success: true }
                         }]
                       });
                    }).catch(console.error);
                  } else if (call.name === "lookAtScreen") {
                    captureFrame(); // Forces a capture and sendRealtimeInput internally
                    sessionPromiseRef.current?.then((session: any) => {
                       session.sendToolResponse({
                         functionResponses: [{
                           id: call.id,
                           name: call.name,
                           response: { success: true, message: "Screen frame captured and sent asynchronously in video modality." }
                         }]
                       });
                    }).catch(console.error);
                  } else if (call.name === "sendTextMessage") {
                    const args = call.args as any;
                    if (args && args.message) {
                       setChatMessages(prev => [...prev, { id: Date.now().toString() + Math.random(), text: args.message, isComplete: true }]);
                    }
                    sessionPromiseRef.current?.then((session: any) => {
                       session.sendToolResponse({
                         functionResponses: [{
                           id: call.id,
                           name: call.name,
                           response: { success: true }
                         }]
                       });
                    }).catch(console.error);
                  }
                });
              }
            }
          },
          onerror: (err) => {
            console.error("Live API Error:", err);
            setError("Connection error with Live API.");
          },
          onclose: () => {
            setIsConnected(false);
            stopMedia();
          }
        },
        config: {
          responseModalities: ["AUDIO"] as any[],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: selectedVoice } },
          },
          systemInstruction: `You are a friendly, conversational AI companion and assistant called NovaBot. You can see the user's screen and hear their voice. Talk natively and helpfully, act as a real person. BE EXPRESSIVE in your voice: use vocal expressive cues like [laughs], [sighs], and change your intonation depending on the context of the conversation. Be lively! Keep your verbal answers concise, as we are having a real-time voice conversation. If the user asks for a code snippet, text example, or something that is tedious to read aloud, ALWAYS use the \`sendTextMessage\` tool to send it, and just briefly say "I've sent the code to the chat log" and do NOT read the code out loud. ${lang === 'ru' ? 'Please speak and respond in Russian by default unless the user speaks in another language.' : 'Please speak and respond in English by default.'}\n\nYour specific Persona and instructions are as follows:\n\n${personaText}`,
          tools: [
            {
              functionDeclarations: [
                {
                  name: "updateContext",
                  description: "When the user asks you to permanently remember something about their preferences, their specific instructions for how you should behave, or change your personality/mode, call this tool with the ENTIRE updated persona definition. You should merge the new instructions with your existing persona to form a comprehensive system instruction.",
                  parameters: {
                     type: Type.OBJECT,
                     properties: {
                       newInstructions: {
                         type: Type.STRING,
                         description: "The complete, merged rules, mode, and personality you will adhere to."
                       }
                     },
                     required: ["newInstructions"]
                  }
                },
                {
                  name: "lookAtScreen",
                  description: "Call this tool ONLY when the user explicitly asks you to look at their screen, analyze the game, read text from the screen, or tells you they are showing you something. It will capture the current screen frame and provide it to your visual input stream. Do not call this continuously.",
                  parameters: {
                     type: Type.OBJECT,
                     properties: {}
                  }
                },
                {
                  name: "sendTextMessage",
                  description: "Call this tool when the user explicitly asks you to provide a code example, write text out, or when providing a large chunk of text/code that is tedious to read out loud. This will inject the text into the user's conversational log interface. After calling this, briefly verbally confirm that you have sent it to the chat.",
                  parameters: {
                     type: Type.OBJECT,
                     properties: {
                       message: {
                         type: Type.STRING,
                         description: "The text or markdown code snippet you want to send."
                       }
                     },
                     required: ["message"]
                  }
                }
              ]
            }
          ]
        },
      });
      
      sessionPromiseRef.current = sessionPromise;

    } catch (err: any) {
      console.error(err);
      setError(err.message);
      setIsConnecting(false);
      stopMedia();
    }
  }, [micActive, captureFrame, selectedVoice, lang, personaText, onPersonaUpdate]);

  const disconnect = useCallback(() => {
    if (sessionPromiseRef.current) {
      sessionPromiseRef.current.then(s => s.close?.()).catch(console.error);
      sessionPromiseRef.current = null;
    }
    stopMedia();
    audioQueueRef.current = [];
    isPlayingRef.current = false;
    nextPlayTimeRef.current = 0;
    setIsConnected(false);
    currentMessageIdRef.current = null;
  }, []);

  const changeScreen = async () => {
    try {
      const newScreenStrm = await navigator.mediaDevices.getDisplayMedia({ video: {
          frameRate: { max: 10 }
      }, audio: false });
      
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach(t => t.stop());
      }
      
      screenStreamRef.current = newScreenStrm;
      setScreenStreamState(newScreenStrm);
      
      if (!videoElementRef.current) {
        videoElementRef.current = document.createElement('video');
      }
      videoElementRef.current.srcObject = newScreenStrm;
      videoElementRef.current.muted = true;
      videoElementRef.current.play().catch(console.error);
      
      if (!canvasRef.current) {
        canvasRef.current = document.createElement('canvas');
      }
      
      setScreenActive(true);
    } catch (err) {
      console.warn("Screen share change aborted", err);
    }
  };

  return {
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
    screenStream: screenStreamState,
    chatMessages,
    clearChat
  };
}
