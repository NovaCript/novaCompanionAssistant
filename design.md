# NeuroBot AI Companion

## Overview
NeuroBot is a real-time multimodal AI companion powered by the Gemini Multimodal Live API. It acts as an interactive assistant that can "see" your screen and "hear" your voice, responding to you verbally in real-time. It is designed to be a virtual companion while coding, gaming, or general computer usage.

## Architecture
- **Frontend**: React application built with Vite and Tailwind CSS.
- **AI Engine**: `@google/genai` SDK using the `gemini-3.1-flash-live-preview` model.
- **Media Capture**: 
  - `navigator.mediaDevices.getDisplayMedia()` for screen capturing.
  - `navigator.mediaDevices.getUserMedia()` for microphone audio.
- **Audio Processing**: Web Audio API (AudioContext) to encode microphone input to base64 PCM16 and decode server PCM16 responses to audio playback.
- **Video Processing**: An offscreen `<canvas>` captures frames from the screen-sharing `<video>` element, converts them to JPEG base64, and streams them to the model.

## Implementation Steps
1. **Setup Media Streams**: Create hooks or utility functions to request and manage media streams (screen and mic).
2. **Audio Worklet/Processor**: Define Web Audio API scripts to handle raw PCM data conversion to and from Base64 as required by the Live API.
3. **Session Management**: Implement `ai.live.connect` logic to establish the WebSocket connection, register callbacks (`onmessage`, `onopen`), and handle interruptions.
4. **Data Streaming**: 
   - A loop (`setInterval` or `requestAnimationFrame`) to capture screen frames and `sendRealtimeInput` as video.
   - Microhphone audio processor to `sendRealtimeInput` as audio.
5. **UI Development**: Build a clean, futuristic interface showing the status of the connection, current screen preview, and audio visualizer or indicator.

## UI Features
- Connect/Disconnect buttons.
- Screen share permission prompt and preview.
- Mic activation indicator.
- AI speaking indicator.
