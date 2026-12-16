import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Mic,
  Square,
  Send,
  Volume2,
  VolumeX,
  Users,
  TrendingUp,
  ArrowLeft,
  MessageSquare,
  MapPin,
} from 'lucide-react';
import AppShell from '../layout/AppShell';
import Header from '../home/Header';
import NavigationBar from '../home/NavigationBar';
import useIsDesktop from '../../hooks/useIsDesktop';
import { VoiceRecorder } from '../../services/voiceRecorder';
import { getCoachSnapshot, askBusinessCoach } from '../../services/geminiService';
import { useLanguage } from '../../i18n/LanguageContext';
import SparkleIcon from '../icons/SparkleIcon';
import { formatNaira } from '../../utils/format';

const COACH_LANGUAGES = ['English', 'Pidgin', 'Efik', 'Yoruba', 'Igbo', 'Hausa'];

const fmtNaira = (value) => formatNaira(value, { round: true });

function base64ToBlobUrl(base64, mimeType) {
  const byteChars = atob(base64);
  const bytes = new Uint8Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i += 1) {
    bytes[i] = byteChars.charCodeAt(i);
  }
  return URL.createObjectURL(new Blob([bytes], { type: mimeType }));
}

export default function VoiceCoach({ onNavigate, businessName = 'My Store', email }) {
  const isDesktop = useIsDesktop();
  const { language, setLanguage, t } = useLanguage();

  const [snapshot, setSnapshot] = useState(null);
  const [loadingSnapshot, setLoadingSnapshot] = useState(true);
  const [questionInput, setQuestionInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [isThinking, setIsThinking] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [messages, setMessages] = useState([]);
  const [speakingId, setSpeakingId] = useState(null);

  const recorderRef = useRef(null);
  const timerRef = useRef(null);
  const audioRef = useRef(null);
  const audioUrlRef = useRef(null);
  const chatEndRef = useRef(null);

  const stopAudioPlayback = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  }, []);

  useEffect(() => {
    recorderRef.current = new VoiceRecorder();
    const userEmail = email || localStorage.getItem('email');

    getCoachSnapshot(userEmail)
      .then((res) => {
        if (res?.snapshot) setSnapshot(res.snapshot);
      })
      .catch((err) => {
        console.warn('Could not load coach snapshot:', err.message);
      })
      .finally(() => setLoadingSnapshot(false));

    return () => {
      if (recorderRef.current) recorderRef.current.stopMediaStream();
      if (timerRef.current) clearInterval(timerRef.current);
      stopAudioPlayback();
    };
  }, [email, stopAudioPlayback]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  const playReplyAudio = useCallback(
    (msgId, text, audioBase64, mimeType) => {
      stopAudioPlayback();
      if (!text && !audioBase64) return;

      if (audioBase64 && mimeType) {
        try {
          const url = base64ToBlobUrl(audioBase64, mimeType);
          audioUrlRef.current = url;
          const el = new Audio(url);
          audioRef.current = el;
          setSpeakingId(msgId);
          el.onended = () => setSpeakingId(null);
          el.onerror = () => setSpeakingId(null);
          el.play().catch(() => setSpeakingId(null));
          return;
        } catch (err) {
          console.warn('Audio element failed, falling back to speechSynthesis:', err);
        }
      }

      if (typeof window !== 'undefined' && 'speechSynthesis' in window && text) {
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = 0.98;
        setSpeakingId(msgId);
        utter.onend = () => setSpeakingId(null);
        utter.onerror = () => setSpeakingId(null);
        window.speechSynthesis.speak(utter);
      }
    },
    [stopAudioPlayback],
  );

  const submitQuery = async ({ question = '', audioBase64 = null, mimeType = 'audio/webm' }) => {
    setErrorMsg(null);
    setIsThinking(true);
    stopAudioPlayback();

    const userEmail = email || localStorage.getItem('email');
    const pendingId = `msg_${Date.now()}`;

    try {
      const res = await askBusinessCoach({
        question,
        audioBase64,
        mimeType,
        language,
        email: userEmail,
      });

      const entry = {
        id: pendingId,
        prompt: res.transcript || question || 'Voice query',
        answer: res.answer,
        intent: res.intent,
        suggestedAction: res.suggestedAction,
        audioBase64: res.audioBase64,
        mimeType: res.mimeType,
        metrics: res.metrics,
        language: res.language || language,
      };

      setMessages((prev) => [...prev, entry]);
      if (res.metrics) {
        setSnapshot((prev) => ({
          ...(prev || {}),
          merchant: {
            ...(prev?.merchant || {}),
            businessName: res.metrics.businessName || businessName,
            location: res.metrics.location || prev?.merchant?.location,
          },
          today: {
            ...(prev?.today || {}),
            salesRevenue: res.metrics.todaySales,
            netProfit: res.metrics.todayProfit,
          },
          thisWeek: {
            ...(prev?.thisWeek || {}),
            salesRevenue: res.metrics.weekSales,
            netProfit: res.metrics.weekProfit,
          },
          debtors: {
            ...(prev?.debtors || {}),
            totalOwed: res.metrics.totalOwed,
            activeCount: res.metrics.activeDebtorsCount,
            topDebtors: res.metrics.topDebtor
              ? [res.metrics.topDebtor]
              : prev?.debtors?.topDebtors || [],
          },
        }));
      }

      playReplyAudio(entry.id, entry.answer, entry.audioBase64, entry.mimeType);
    } catch (err) {
      setErrorMsg(err.message || 'Could not reach AI Business Coach right now.');
    } finally {
      setIsThinking(false);
    }
  };

  const handleToggleMic = async () => {
    setErrorMsg(null);
    if (!isRecording) {
      try {
        await recorderRef.current.startRecording();
        setIsRecording(true);
        setRecordSeconds(0);
        timerRef.current = setInterval(() => {
          setRecordSeconds((s) => s + 1);
        }, 1000);
      } catch (err) {
        setErrorMsg(
          err.message?.includes('Permission') || err.message?.includes('denied')
            ? 'Microphone access was denied. Please allow mic permission or tap a quick question below.'
            : `Mic error: ${err.message || 'Unable to start recording'}`,
        );
      }
      return;
    }

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    try {
      const blob = await recorderRef.current.stopRecording();
      setIsRecording(false);
      const audioBase64 = await recorderRef.current.audioToBase64(blob);
      const mimeType = blob.actualMimeType || blob.type || 'audio/webm';
      await submitQuery({ audioBase64, mimeType });
    } catch (err) {
      setIsRecording(false);
      setErrorMsg(err.message || 'Could not process voice question.');
    }
  };

  const handleTextSubmit = async (e) => {
    e.preventDefault();
    const q = questionInput.trim();
    if (!q || isThinking) return;
    setQuestionInput('');
    await submitQuery({ question: q });
  };

  const weekProfit = snapshot?.thisWeek?.netProfit ?? 0;
  const totalOwed = snapshot?.debtors?.totalOwed ?? 0;
  const topDebtor = snapshot?.debtors?.topDebtors?.[0];

  const quickQuestions = [
    t('coach_quick_q1'),
    t('coach_quick_q2'),
    t('coach_quick_q3'),
    t('coach_quick_q4'),
  ];

  const storeLocation =
    snapshot?.merchant?.location || localStorage.getItem('location') || 'Calabar Market';

  return (
    <AppShell
      active="coach"
      onNavigate={onNavigate}
      businessName={businessName}
      title={t('coach_title', 'AI Business Coach')}
      subtitle={t('coach_subtitle', 'Ask your live ledger anything by voice or text')}
    >
      <div
        style={{
          maxWidth: 900,
          margin: '0 auto',
          padding: isDesktop ? '20px 24px 40px' : '10px 16px 100px',
        }}
      >
        {!isDesktop && (
          <div style={{ marginBottom: 10 }}>
            <Header businessName={businessName} onNavigate={onNavigate} />
          </div>
        )}

        {/* Top Bar + Language Pill */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('home')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: 999,
              padding: '7px 14px',
              fontSize: 12.5,
              fontWeight: 700,
              color: '#0f172a',
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={15} />
            <span>{t('common_back', 'Back')}</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11,
                fontWeight: 700,
                color: '#166534',
                background: '#dcfce7',
                padding: '4px 10px',
                borderRadius: 999,
              }}
            >
              <MapPin size={12} />
              {storeLocation}
            </span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Coach reply language"
              style={{
                background: '#052e16',
                color: '#ecfdf5',
                border: 'none',
                borderRadius: 999,
                padding: '5px 12px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {COACH_LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Hero Ask-Your-Ledger Card */}
        <section
          style={{
            background: 'linear-gradient(135deg, #063d20 0%, #032212 100%)',
            borderRadius: 24,
            padding: isDesktop ? '24px 28px' : '20px 18px',
            color: '#ffffff',
            boxShadow: '0 12px 30px rgba(5, 46, 22, 0.28)',
            border: '1px solid rgba(52, 211, 153, 0.3)',
            marginBottom: 18,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 14,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ flex: '1 1 240px' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'rgba(16, 185, 129, 0.2)',
                  border: '1px solid rgba(52, 211, 153, 0.35)',
                  borderRadius: 999,
                  padding: '4px 10px',
                  fontSize: 10.5,
                  fontWeight: 800,
                  color: '#6ee7b7',
                  textTransform: 'uppercase',
                  letterSpacing: 1.1,
                  marginBottom: 8,
                }}
              >
                <SparkleIcon size={12} />
                Ask Your Ledger • ZuraHack AI
              </div>
              <h2 style={{ margin: '0 0 6px', fontSize: isDesktop ? 22 : 19, fontWeight: 800 }}>
                {t('coach_title', 'AI Business Coach')}
              </h2>
              <p style={{ margin: 0, fontSize: 13, color: '#cbd5e1', lineHeight: 1.45 }}>
                {t(
                  'coach_subtitle',
                  'Ask in English, Pidgin, or Efik — Stockpile checks your live MongoDB sales, debtors, and stock.',
                )}
              </p>
            </div>

            {/* Voice Mic Button */}
            <button
              type="button"
              onClick={handleToggleMic}
              disabled={isThinking}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                width: isDesktop ? 132 : '100%',
                padding: '14px 16px',
                borderRadius: 18,
                border: isRecording ? '2px solid #f87171' : '1px solid rgba(52, 211, 153, 0.45)',
                background: isRecording ? '#dc2626' : '#10b981',
                color: isRecording ? '#ffffff' : '#052e16',
                fontWeight: 800,
                fontSize: 13,
                cursor: isThinking ? 'not-allowed' : 'pointer',
                boxShadow: isRecording
                  ? '0 0 0 6px rgba(248, 113, 113, 0.25)'
                  : '0 6px 18px rgba(16, 185, 129, 0.35)',
                transition: 'all 0.2s ease',
              }}
            >
              {isRecording ? <Square size={22} /> : <Mic size={22} />}
              <span>
                {isRecording
                  ? `${t('coach_listening', 'Listening...')} (${recordSeconds}s)`
                  : t('coach_tap_mic', 'Tap Mic & Ask')}
              </span>
            </button>
          </div>

          {/* Live Ledger KPI Strip */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 10,
              marginTop: 16,
            }}
          >
            <div
              style={{
                background: 'rgba(255,255,255,0.07)',
                borderRadius: 14,
                padding: '10px 12px',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 10.5,
                  color: '#a7f3d0',
                  fontWeight: 700,
                }}
              >
                <TrendingUp size={13} />
                Week Profit
              </div>
              <div style={{ fontSize: 15, fontWeight: 800, marginTop: 3 }}>
                {loadingSnapshot ? '...' : fmtNaira(weekProfit)}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate && onNavigate('credit')}
              style={{
                textAlign: 'left',
                background: 'rgba(255,255,255,0.07)',
                borderRadius: 14,
                padding: '10px 12px',
                border: '1px solid rgba(255,255,255,0.1)',
                color: '#fff',
                cursor: 'pointer',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 10.5,
                  color: '#fde68a',
                  fontWeight: 700,
                }}
              >
                <Users size={13} />
                Debtors
              </div>
              <div style={{ fontSize: 15, fontWeight: 800, marginTop: 3 }}>
                {loadingSnapshot ? '...' : fmtNaira(totalOwed)}
              </div>
              {topDebtor && (
                <div
                  style={{
                    fontSize: 10,
                    color: '#cbd5e1',
                    marginTop: 1,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Top: {topDebtor.name}
                </div>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate && onNavigate('weekly_pulse')}
              style={{
                textAlign: 'left',
                background: 'rgba(255,255,255,0.07)',
                borderRadius: 14,
                padding: '10px 12px',
                border: '1px solid rgba(255,255,255,0.1)',
                color: '#fff',
                cursor: 'pointer',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 10.5,
                  color: '#93c5fd',
                  fontWeight: 700,
                }}
              >
                <TrendingUp size={13} />
                This Week
              </div>
              <div style={{ fontSize: 15, fontWeight: 800, marginTop: 3 }}>
                {loadingSnapshot ? '...' : fmtNaira(weekProfit)}
              </div>
            </button>
          </div>
        </section>

        {/* Suggested Quick-Ask Chips */}
        <div style={{ marginBottom: 14 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: '#64748b',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom: 8,
            }}
          >
            {t('coach_quick_header')}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {quickQuestions.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isThinking || isRecording}
                onClick={() => submitQuery({ question: q })}
                style={{
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: 999,
                  padding: '7px 13px',
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: '#0f172a',
                  cursor: isThinking ? 'not-allowed' : 'pointer',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                }}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Text Input Form */}
        <form
          onSubmit={handleTextSubmit}
          style={{
            display: 'flex',
            gap: 8,
            marginBottom: 18,
            background: '#ffffff',
            padding: 8,
            borderRadius: 18,
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          }}
        >
          <input
            type="text"
            value={questionInput}
            onChange={(e) => setQuestionInput(e.target.value)}
            placeholder={t('coach_placeholder')}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              fontSize: 14,
              padding: '8px 10px',
              color: '#0f172a',
              background: 'transparent',
            }}
          />
          <button
            type="submit"
            disabled={!questionInput.trim() || isThinking}
            style={{
              background: '#052e16',
              color: '#ffffff',
              border: 'none',
              borderRadius: 12,
              padding: '10px 16px',
              fontWeight: 700,
              fontSize: 13,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              cursor: !questionInput.trim() || isThinking ? 'not-allowed' : 'pointer',
              opacity: !questionInput.trim() || isThinking ? 0.5 : 1,
            }}
          >
            <Send size={15} />
            <span>Ask</span>
          </button>
        </form>

        {errorMsg && (
          <div
            style={{
              background: '#fee2e2',
              border: '1px solid #fca5a5',
              color: '#b91c1c',
              padding: '12px 14px',
              borderRadius: 14,
              fontSize: 13,
              fontWeight: 600,
              marginBottom: 14,
            }}
          >
            {errorMsg}
          </div>
        )}

        {/* Thinking Indicator */}
        {isThinking && (
          <div
            style={{
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              color: '#065f46',
              padding: '14px 16px',
              borderRadius: 16,
              fontSize: 13.5,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              marginBottom: 14,
            }}
          >
            <span className="coach-think-spark">
              <SparkleIcon size={18} />
            </span>
            <span>{t('coach_thinking', 'Checking your live MongoDB ledger...')}</span>
          </div>
        )}

        {/* Conversation Feed */}
        {messages.length === 0 && !isThinking ? (
          <div
            style={{
              background: '#ffffff',
              borderRadius: 20,
              padding: '28px 20px',
              textAlign: 'center',
              border: '1px dashed #cbd5e1',
              color: '#64748b',
            }}
          >
            <MessageSquare size={28} color="#10b981" style={{ margin: '0 auto 10px' }} />
            <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
              Your ledger is ready to talk
            </div>
            <div style={{ fontSize: 13 }}>
              Tap the green mic or pick a question above to inspect your real-time profit, debtors,
              and stock.
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {messages.map((m) => {
              const isSpeaking = speakingId === m.id;
              return (
                <article
                  key={m.id}
                  style={{
                    background: '#ffffff',
                    borderRadius: 20,
                    padding: '16px 18px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
                  }}
                >
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', marginBottom: 8 }}>
                    You asked: &ldquo;{m.prompt}&rdquo;
                  </div>

                  <div
                    style={{
                      fontSize: 15,
                      color: '#0f172a',
                      lineHeight: 1.55,
                      fontWeight: 500,
                      marginBottom: 12,
                    }}
                  >
                    {m.answer}
                  </div>

                  {m.suggestedAction && (
                    <div
                      style={{
                        background: '#f0fdf4',
                        border: '1px solid #bbf7d0',
                        borderRadius: 12,
                        padding: '9px 12px',
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: '#166534',
                        marginBottom: 12,
                      }}
                    >
                      Tip: {m.suggestedAction}
                    </div>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        isSpeaking
                          ? stopAudioPlayback()
                          : playReplyAudio(m.id, m.answer, m.audioBase64, m.mimeType)
                      }
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        background: isSpeaking ? '#fee2e2' : '#ecfdf5',
                        color: isSpeaking ? '#b91c1c' : '#065f46',
                        border: 'none',
                        borderRadius: 999,
                        padding: '6px 12px',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {isSpeaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
                      <span>
                        {isSpeaking
                          ? t('coach_stop_reply', 'Stop')
                          : t('coach_listen_reply', 'Listen')}
                      </span>
                    </button>

                    <div style={{ display: 'flex', gap: 8 }}>
                      {m.intent === 'DEBTORS' && (
                        <button
                          type="button"
                          onClick={() => onNavigate && onNavigate('credit')}
                          style={{
                            background: '#fef3c7',
                            color: '#92400e',
                            border: 'none',
                            borderRadius: 999,
                            padding: '6px 12px',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Open Debtors
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
            <div ref={chatEndRef} />
          </div>
        )}
      </div>

      {!isDesktop && (
        <div className="mobile-only-nav" style={{ width: '100%', flexShrink: 0 }}>
          <NavigationBar onNavigate={onNavigate} currentPage="home" />
        </div>
      )}
    </AppShell>
  );
}
