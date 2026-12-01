export interface SttAdapter {
  readonly isSupported: boolean;
  startListening(onTranscript: (text: string) => void, onError: (msg: string) => void): void;
  stopListening(): void;
}

export interface SpeechOutAdapter {
  readonly isSupported: boolean;
  speak(text: string, rate?: number, pitch?: number): void;
  stop(): void;
}

interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
}

interface SpeechRecognitionAlternativeLike {
  readonly transcript: string;
}

interface SpeechRecognitionResultItemLike {
  readonly [index: number]: SpeechRecognitionAlternativeLike | undefined;
  readonly isFinal: boolean;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  readonly [index: number]: SpeechRecognitionResultItemLike | undefined;
}

interface SpeechRecognitionEventLike extends Event {
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionInstanceLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

interface SpeechWindow extends Window {
  readonly SpeechRecognition?: SpeechRecognitionCtor;
  readonly webkitSpeechRecognition?: SpeechRecognitionCtor;
}

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as unknown as SpeechWindow;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

/**
 * Ephemeral browser Web Speech recognition adapter.
 * Uses browser SpeechRecognition APIs and never stores raw audio.
 */
export class BrowserSttAdapter implements SttAdapter {
  private instance: SpeechRecognitionInstanceLike | null = null;
  private listening = false;

  public get isSupported(): boolean {
    return getSpeechRecognitionCtor() !== null;
  }

  public startListening(
    onTranscript: (text: string) => void,
    onError: (msg: string) => void
  ): void {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      onError('Speech Recognition is not supported in this browser. Type your response below.');
      return;
    }

    if (this.listening) {
      this.stopListening();
    }

    try {
      const recognition = new Ctor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-GB';

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          const alt = event.results[i]?.[0];
          if (alt?.transcript) {
            parts.push(alt.transcript);
          }
        }
        onTranscript(parts.join(' ').trim());
      };

      recognition.onerror = (err: SpeechRecognitionErrorEventLike) => {
        this.listening = false;
        onError(`Microphone capture failed (${err.error}). Use text input instead.`);
      };

      recognition.onend = () => {
        this.listening = false;
      };

      recognition.start();
      this.instance = recognition;
      this.listening = true;
    } catch (err: unknown) {
      this.listening = false;
      onError(err instanceof Error ? err.message : 'Unable to start speech recognition.');
    }
  }

  public stopListening(): void {
    const active = this.instance;
    if (active) {
      try {
        active.stop();
      } catch (err: unknown) {
        if (err instanceof Error && err.name !== 'InvalidStateError') {
          console.warn('Unexpected error stopping speech recognition:', err.message);
        }
      }
      this.instance = null;
    }
    this.listening = false;
  }
}

/**
 * Ephemeral browser Web Speech output adapter (never persists audio).
 */
export class BrowserSpeechOutAdapter implements SpeechOutAdapter {
  public get isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  public speak(text: string, rate = 0.95, pitch = 1.0): void {
    if (!this.isSupported || text.trim().length === 0) {
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-GB';
    utterance.rate = Math.min(2.0, Math.max(0.5, rate));
    utterance.pitch = Math.min(1.8, Math.max(0.6, pitch));
    window.speechSynthesis.speak(utterance);
  }

  public stop(): void {
    if (this.isSupported) {
      window.speechSynthesis.cancel();
    }
  }
}

export class NoopSpeechOutAdapter implements SpeechOutAdapter {
  public readonly isSupported = false;
  public speak(): void { }
  public stop(): void { }
}

export class NoopSttAdapter implements SttAdapter {
  public readonly isSupported = false;
  public startListening(
    onTranscript: (text: string) => void,
    onError: (msg: string) => void
  ): void {
    if (typeof onTranscript !== 'function') {
      return;
    }
    onError('Speech recognition is unavailable in offline test mode.');
  }
  public stopListening(): void { }
}
