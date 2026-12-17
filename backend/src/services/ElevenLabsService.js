/**
 * ElevenLabs voice service.
 *
 * Speech-to-Text: Scribe (POST /v1/speech-to-text)
 * Text-to-Speech: Flash v2.5 (POST /v1/text-to-speech/:voiceId)
 *
 * Both helpers throw on failure so callers can fall back to Gemini.
 */

const API_BASE = 'https://api.elevenlabs.io/v1';

const EXTENSION_BY_MIME = {
  'audio/webm': 'webm',
  'video/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/opus': 'opus',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/flac': 'flac',
  'audio/aiff': 'aiff',
};

function apiKey() {
  return process.env.ELEVENLABS_API_KEY || '';
}

function isConfigured() {
  return Boolean(apiKey());
}

function stripDataUrl(audioBase64) {
  return String(audioBase64 || '')
    .replace(/^data:[^;]+;base64,/, '')
    .trim();
}

function extensionFor(mimeType) {
  const clean = String(mimeType || '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  return EXTENSION_BY_MIME[clean] || 'webm';
}

function serviceError(message, statusCode = 502) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

/**
 * Transcribes audio with ElevenLabs Scribe.
 * Returns { text, languageCode, provider }. `text` may be "" when the clip
 * contains no speech.
 */
async function transcribeAudio(audioBase64, mimeType = 'audio/webm') {
  if (!isConfigured()) {
    throw serviceError('ElevenLabs API key not configured on server', 500);
  }

  const base64 = stripDataUrl(audioBase64);
  if (!base64) {
    throw serviceError('Missing audio for transcription', 400);
  }

  const buffer = Buffer.from(base64, 'base64');
  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mimeType }), `audio.${extensionFor(mimeType)}`);
  form.append('model_id', process.env.ELEVENLABS_STT_MODEL || 'scribe_v2');
  // Keep transcripts clean: no [laughter] / [applause] tags in trade logs.
  form.append('tag_audio_events', 'false');

  let response;
  try {
    response = await fetch(`${API_BASE}/speech-to-text`, {
      method: 'POST',
      headers: { 'xi-api-key': apiKey() },
      body: form,
      // Keep STT short: if the provider is slow we prefer Gemini's fallback
      // over leaving the merchant waiting on the analysis screen.
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    throw serviceError(`ElevenLabs STT request failed: ${error.message}`, 502);
  }

  const raw = await response.text().catch(() => '');
  if (!response.ok) {
    throw serviceError(
      `ElevenLabs STT failed (${response.status}): ${raw.slice(0, 300)}`,
      response.status === 401 || response.status === 403 ? 502 : response.status,
    );
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw serviceError('ElevenLabs STT returned an unparseable response', 502);
  }

  return {
    text: String(data?.text || '').trim(),
    languageCode: data?.language_code || null,
    provider: 'elevenlabs',
  };
}

/**
 * Synthesizes speech with ElevenLabs Flash v2.5.
 * Returns { audioBase64 (MP3), mimeType, provider }.
 */
async function textToSpeech(text) {
  if (!isConfigured()) {
    throw serviceError('ElevenLabs API key not configured on server', 500);
  }

  const script = String(text || '')
    .trim()
    .slice(0, 4900);
  if (!script) {
    throw serviceError('Missing text for speech synthesis', 400);
  }

  const voiceId = process.env.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM';
  const modelId = process.env.ELEVENLABS_TTS_MODEL || 'eleven_flash_v2_5';

  let response;
  try {
    response = await fetch(
      `${API_BASE}/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey(),
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text: script,
          model_id: modelId,
          voice_settings: { stability: 0.5, similarity_boost: 0.75 },
        }),
        signal: AbortSignal.timeout(30000),
      },
    );
  } catch (error) {
    throw serviceError(`ElevenLabs TTS request failed: ${error.message}`, 502);
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw serviceError(`ElevenLabs TTS failed (${response.status}): ${errText.slice(0, 300)}`, 502);
  }

  const arrayBuffer = await response.arrayBuffer();
  if (!arrayBuffer?.byteLength) {
    throw serviceError('ElevenLabs TTS returned no audio data', 502);
  }

  return {
    audioBase64: Buffer.from(arrayBuffer).toString('base64'),
    mimeType: 'audio/mpeg',
    provider: 'elevenlabs',
  };
}

module.exports = {
  isConfigured,
  transcribeAudio,
  textToSpeech,
};
