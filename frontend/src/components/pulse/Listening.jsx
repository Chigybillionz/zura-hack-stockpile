import { useEffect, useRef, useState } from 'react';
import { VoiceRecorder } from '../../services/voiceRecorder';
import Header from '../home/Header';
import NavigationBar from '../home/NavigationBar';
import { useLanguage } from '../../i18n/LanguageContext';

function MicrophoneIcon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="24" y="10" width="16" height="31" rx="8" fill="currentColor" />
      <path
        d="M16 31c0 9 6.7 16 16 16s16-7 16-16"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path d="M32 47v9" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

function MutedMicrophoneIcon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="24" y="10" width="16" height="31" rx="8" fill="currentColor" />
      <path
        d="M16 31c0 9 6.7 16 16 16s16-7 16-16"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path d="M32 47v9" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
      <line
        x1="12"
        y1="12"
        x2="52"
        y2="52"
        stroke="#ef4444"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="8" y="8" width="8" height="8" fill="none" stroke="currentColor" strokeWidth="2.7" />
    </svg>
  );
}

export default function Listening({ onNavigate, businessName }) {
  const { t } = useLanguage();
  const tRef = useRef(t);

  useEffect(() => {
    tRef.current = t;
  }, [t]);
  const recorderRef = useRef(null);
  const timerRef = useRef(null);
  const isStartingRef = useRef(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [micError, setMicError] = useState(null);

  useEffect(() => {
    recorderRef.current = new VoiceRecorder();

    // The browser can silently drop the microphone mid-recording (another
    // app claims it, the tab is suspended, permission is revoked). Reset the
    // UI instead of leaving a dead "Listening..." timer on screen.
    recorderRef.current.onUnexpectedStop = () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsRecording(false);
      setMicError(tRef.current('pulse_mic_error'));
    };

    return () => {
      if (recorderRef.current) {
        recorderRef.current.stopMediaStream();
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // Mobile browsers occasionally hand back a stream whose audio track ends
  // before MediaRecorder attaches, so the first start fails silently and the
  // user has to tap again. Retry once before showing an error.
  const startRecorder = async () => {
    try {
      return await recorderRef.current.startRecording();
    } catch (firstErr) {
      console.warn('First microphone start failed, retrying once:', firstErr);
      await new Promise((resolve) => setTimeout(resolve, 300));
      return recorderRef.current.startRecording();
    }
  };

  const handleStartRecording = async () => {
    // Guard against double taps starting two recorders (one tap can fire
    // both touch and click events on mobile).
    if (isStartingRef.current || isRecording) return;

    isStartingRef.current = true;
    setIsStarting(true);
    setMicError(null);
    try {
      await startRecorder();
      setIsRecording(true);
      setRecordSeconds(0);

      timerRef.current = setInterval(() => {
        setRecordSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Microphone start failed:', err);
      setMicError(
        err.message?.includes('Permission') || err.message?.includes('denied')
          ? t('pulse_mic_denied')
          : t('pulse_mic_failed', { error: err.message || 'Unknown error' }),
      );
    } finally {
      isStartingRef.current = false;
      setIsStarting(false);
    }
  };

  const handleStopAndAnalyze = async () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (!recorderRef.current || !isRecording) {
      if (onNavigate) onNavigate('analysing');
      return;
    }

    try {
      const audioBlob = await recorderRef.current.stopRecording();
      setIsRecording(false);
      const audioBase64 = await recorderRef.current.audioToBase64(audioBlob);
      const mimeType = audioBlob.actualMimeType || audioBlob.type || 'audio/webm';
      const audioStats = {
        size: audioBlob.recordedSize || audioBlob.size,
        duration: audioBlob.duration || Math.max(1, recordSeconds),
        mimeType: mimeType,
      };

      if (onNavigate) {
        onNavigate('analysing', { audioBase64, mimeType, audioStats });
      }
    } catch (err) {
      console.error('Error stopping recording:', err);
      setIsRecording(false);
      setMicError(err.message || 'Failed to finalize audio recording');
    }
  };

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <main className="listening-page" aria-label="Stockpile voice listening screen">
      <Header businessName={businessName} onNavigate={onNavigate} />

      <section className="listening-main" aria-labelledby="listening-title">
        {/* Mode Switcher: Log a Trade vs Ask AI Business Coach */}
        <div
          style={{
            display: 'inline-flex',
            background: '#e2e8f0',
            padding: 4,
            borderRadius: 999,
            marginBottom: 18,
            gap: 4,
          }}
        >
          <button
            type="button"
            style={{
              background: '#052e16',
              color: '#ffffff',
              border: 'none',
              borderRadius: 999,
              padding: '6px 14px',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'default',
            }}
          >
            {t('pulse_mode_trade')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('coach')}
            style={{
              background: 'transparent',
              color: '#1e293b',
              border: 'none',
              borderRadius: 999,
              padding: '6px 14px',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {t('pulse_mode_coach')}
          </button>
        </div>

        <button
          className="listening-mic"
          type="button"
          aria-label={t('pulse_start_btn')}
          style={
            !isRecording
              ? { boxShadow: 'none', background: '#d1d5db', color: '#4b5563', animation: 'none' }
              : {}
          }
          onClick={!isRecording ? handleStartRecording : handleStopAndAnalyze}
        >
          {isRecording && (
            <span className="listening-signal listening-signal-left" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          )}

          {isRecording ? <MicrophoneIcon /> : <MutedMicrophoneIcon />}

          {isRecording && (
            <span className="listening-signal listening-signal-right" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          )}
        </button>

        <h1 id="listening-title">
          {isRecording
            ? `${t('pulse_listening_state')} (${formatTimer(recordSeconds)})`
            : t('pulse_title_ready')}
        </h1>

        <p>{isRecording ? t('pulse_listening_prompt') : t('pulse_recording_prompt')}</p>

        {micError && (
          <div
            style={{
              background: '#fee2e2',
              border: '1px solid #f87171',
              borderRadius: '12px',
              padding: '12px 16px',
              color: '#b91c1c',
              fontSize: '14px',
              margin: '12px 0',
              maxWidth: '380px',
              textAlign: 'center',
            }}
          >
            {micError}
          </div>
        )}

        <div className="listening-actions">
          {!isRecording ? (
            <button
              type="button"
              className="listening-stop cursor-pointer"
              onClick={handleStartRecording}
              disabled={isStarting}
              aria-busy={isStarting}
              style={{
                background: isStarting ? '#0a4a2e' : '#052e16',
                cursor: isStarting ? 'wait' : 'pointer',
              }}
            >
              <div style={{ width: 20, height: 20, flexShrink: 0, marginRight: 4 }}>
                <MicrophoneIcon />
              </div>
              <span>{isStarting ? t('pulse_starting_state') : t('pulse_start_btn')}</span>
            </button>
          ) : (
            <button
              type="button"
              className="listening-stop cursor-pointer"
              onClick={handleStopAndAnalyze}
            >
              <StopIcon />
              <span>{t('pulse_stop_btn')}</span>
            </button>
          )}
          <button
            type="button"
            className="listening-cancel cursor-pointer"
            onClick={() => onNavigate && onNavigate('home')}
          >
            {t('common_cancel')}
          </button>
        </div>
      </section>
      <NavigationBar onNavigate={onNavigate} currentPage="listeng" />
    </main>
  );
}
