# Architecture

## Voice-to-ledger request flow

1. The browser records a voice note and posts it to the authenticated `/api/ai/analyze-voice` route.
2. The backend tries ElevenLabs Scribe for speech-to-text when configured. If transcription is unavailable or fails, Gemini receives the audio directly.
3. Gemini extracts a transaction proposal from the transcript or audio. The API returns the proposal for user review; extraction does not itself write a ledger entry.
4. The trader confirms the details and authorizes the entry with their Trade PIN.
5. The frontend submits the confirmed transaction to the authenticated transaction API. MongoDB stores the ledger record.
6. The financial engine classifies the entry and nets credit repayments, cash movement, costs, and profit. Pulse and the coach read the resulting ledger summaries.

```mermaid
sequenceDiagram
  actor Trader
  participant Web as React frontend
  participant API as Express API
  participant Speech as ElevenLabs Scribe
  participant AI as Gemini
  participant DB as MongoDB

  Trader->>Web: Record voice note
  Web->>API: Authenticated audio request
  API->>Speech: Transcribe when configured
  alt Scribe unavailable or fails
    API->>AI: Audio for transcription and extraction
  else Scribe succeeds
    Speech-->>API: Transcript
    API->>AI: Extract transaction proposal
  end
  AI-->>Web: Proposed transaction
  Trader->>Web: Confirm details and enter Trade PIN
  Web->>API: Save confirmed transaction
  API->>DB: Persist ledger entry
  API->>API: Classify and net financial effects
  API-->>Web: Updated ledger and summaries
```

The extraction and confirmation steps are separate: only a confirmed, PIN-authorized transaction is written to the ledger.

## Backend process

`src/app.js` builds and exports the Express app without listening. `src/server.js` validates required environment variables, connects MongoDB, starts the listener, and handles shutdown signals. Configuration and database connection helpers live under `src/config/`.
