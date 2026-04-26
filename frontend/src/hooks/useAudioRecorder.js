import { useRef, useState, useCallback } from 'react';

const CHUNK_INTERVAL_MS = 30000; // 30 seconds

export function useAudioRecorder({ onChunk }) {
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState(null);

  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const intervalRef = useRef(null);
  const chunksRef = useRef([]);

  const flushChunk = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.requestData();
    }
  }, []);

  const startRecording = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      streamRef.current = stream;

      // Prefer webm/opus; fall back to whatever the browser supports
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';

      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
          chunksRef.current = []; // reset for next chunk
          onChunk(blob);
        }
      };

      recorder.onerror = (e) => {
        console.error('[Recorder] error:', e);
        setError('Recording error. Please try again.');
        stopRecording();
      };

      recorder.start(30000);
      setIsRecording(true);

      // Flush a chunk every 30s
      intervalRef.current = setInterval(flushChunk, CHUNK_INTERVAL_MS);
    } catch (err) {
      console.error('[Mic] access error:', err);
      setError(err.name === 'NotAllowedError'
        ? 'Microphone permission denied. Please allow mic access and try again.'
        : `Could not access microphone: ${err.message}`);
    }
  }, [onChunk, flushChunk]);

  const stopRecording = useCallback(() => {
    clearInterval(intervalRef.current);

    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.requestData(); // flush remaining audio
      recorderRef.current.stop();
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    setIsRecording(false);
  }, []);

  const forceFlush = useCallback(() => {
    flushChunk();
  }, [flushChunk]);

  return { isRecording, error, startRecording, stopRecording, forceFlush };
}
