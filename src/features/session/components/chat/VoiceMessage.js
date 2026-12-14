"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Pause, Play, Square, Trash2, SendHorizontal } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export const mmss = (sec) => {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

// Only one voice message plays at a time across the page
let playingAudio = null;

/**
 * A voice message bubble body: play / pause, progress and time. `durationSec` comes from the server
 * (browser recordings often carry no length of their own).
 */
export function VoicePlayer({ src, durationSec, mine }) {
  const audio = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pos, setPos] = useState(0);
  const [failed, setFailed] = useState(false);
  const [fileSec, setFileSec] = useState(0); // the file's own length, used when the server's is missing

  useEffect(() => {
    const a = audio.current;
    return () => {
      a?.pause();
      if (playingAudio === a) playingAudio = null;
    };
  }, []);

  const toggle = async () => {
    const a = audio.current;
    if (!a) return;
    if (!a.paused) {
      a.pause();
      return;
    }
    if (playingAudio && playingAudio !== a) playingAudio.pause();
    playingAudio = a;
    setFailed(false);
    setLoading(true);
    try {
      await a.play();
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const total = durationSec || fileSec || 0;
  const pct = total > 0 ? Math.min(100, (pos / total) * 100) : 0;
  return (
    <div className="flex min-w-[13rem] items-center gap-3 py-0.5">
      <audio
        ref={audio}
        src={src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setPos(0);
          if (audio.current) audio.current.currentTime = 0;
        }}
        onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setFileSec(Math.round(e.currentTarget.duration))}
        onError={() => {
          setFailed(true);
          setLoading(false);
        }}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pause voice message" : "Play voice message"}
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full transition-colors",
          mine ? "bg-white/20 text-white hover:bg-white/30" : "bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-white/10 dark:text-gold-300"
        )}
      >
        {loading ? <Loader2 className="size-5 animate-spin" aria-hidden /> : playing ? <Pause className="size-5" aria-hidden /> : <Play className="ml-0.5 size-5" aria-hidden />}
      </button>
      <div className="min-w-0 flex-1">
        <div className={cn("h-1 overflow-hidden rounded-full", mine ? "bg-white/30" : "bg-line")}>
          <div className={cn("h-1 rounded-full", mine ? "bg-white" : "bg-brand-600 dark:bg-gold-400")} style={{ width: `${pct}%` }} />
        </div>
        <div className={cn("mt-1.5 flex items-center justify-between gap-2 text-xs", mine ? "text-white/80" : "text-muted")}>
          <span className="inline-flex items-center gap-1">
            <Mic className="size-3" aria-hidden />
            {failed ? "Couldn't play. Tap to retry" : "Voice message"}
          </span>
          <span className="tabular-nums">{playing || pos > 0 ? `${mmss(pos)} / ${mmss(total)}` : mmss(total)}</span>
        </div>
      </div>
    </div>
  );
}

/** The best format this browser can record: m4a (AAC) where possible, else webm (Opus). */
function pickMime() {
  if (typeof MediaRecorder === "undefined") return null;
  const options = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm;codecs=opus", "audio/webm"];
  return options.find((m) => MediaRecorder.isTypeSupported?.(m)) ?? "";
}

/** Voice recording works only on HTTPS (or localhost) in a browser with MediaRecorder. */
export const canRecordVoice = () =>
  typeof window !== "undefined" && window.isSecureContext && Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder !== "undefined";

/**
 * Voice recorder for the chat composer. Idle: just the mic button. Recording / review: takes over the
 * composer row (`onActiveChange`). Stops on its own at `maxSeconds`. `onSend(blob, seconds)` may throw:
 * the recording is kept so it can be sent again.
 */
export function VoiceRecorder({ maxSeconds, onSend, onActiveChange, disabled }) {
  const [phase, setPhase] = useState("idle"); // idle | recording | review | sending
  const [elapsed, setElapsed] = useState(0);
  const [take, setTake] = useState(null); // { blob, url, sec }
  const [note, setNote] = useState(null);
  const rec = useRef(null);
  const stream = useRef(null);
  const chunks = useRef([]);
  const startedAt = useRef(0);
  const timer = useRef(null);
  const preview = useRef(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [previewPos, setPreviewPos] = useState(0);

  useEffect(() => onActiveChange?.(phase !== "idle"), [phase, onActiveChange]);

  const releaseMic = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    clearInterval(timer.current);
  };

  // Leaving the chat (or the session ended): stop the mic and drop the recording
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      try {
        if (rec.current) rec.current.onstop = null;
        if (rec.current?.state === "recording") rec.current.stop();
      } catch {
        /* already stopped */
      }
      stream.current?.getTracks().forEach((t) => t.stop());
      clearInterval(timer.current);
    };
  }, []);
  useEffect(() => () => take?.url && URL.revokeObjectURL(take.url), [take]);

  const stop = () => {
    if (rec.current?.state === "recording") rec.current.stop();
  };

  const start = async () => {
    setNote(null);
    let media;
    try {
      media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (e) {
      setNote(e?.name === "NotAllowedError" ? "Allow microphone access for this site in your browser to send voice messages." : "No microphone found. Connect one and try again.");
      return;
    }
    if (!mounted.current) {
      media.getTracks().forEach((t) => t.stop()); // closed while the permission prompt was open
      return;
    }
    if (playingAudio) playingAudio.pause();
    stream.current = media;
    const mimeType = pickMime();
    let recorder;
    try {
      recorder = new MediaRecorder(media, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 64000 });
    } catch {
      releaseMic();
      setNote("Voice recording isn't supported in this browser.");
      return;
    }
    chunks.current = [];
    recorder.ondataavailable = (e) => e.data?.size && chunks.current.push(e.data);
    recorder.onstop = () => {
      const sec = Math.min(maxSeconds, Math.round((Date.now() - startedAt.current) / 1000));
      releaseMic();
      const blob = new Blob(chunks.current, { type: recorder.mimeType || mimeType || "audio/webm" });
      if (sec < 1 || !blob.size) {
        setPhase("idle");
        setNote("Too short. Record at least 1 second.");
        return;
      }
      setTake({ blob, url: URL.createObjectURL(blob), sec });
      setPreviewPos(0);
      setPhase("review");
    };
    rec.current = recorder;
    recorder.start(250);
    startedAt.current = Date.now();
    setElapsed(0);
    setPhase("recording");
    timer.current = setInterval(() => {
      const sec = Math.floor((Date.now() - startedAt.current) / 1000);
      setElapsed(sec);
      if (sec >= maxSeconds) {
        const limit = maxSeconds % 60 === 0 ? `${maxSeconds / 60} minute${maxSeconds === 60 ? "" : "s"}` : mmss(maxSeconds);
        setNote(`Maximum ${limit} reached. Listen and send.`);
        stop();
      }
    }, 250);
  };

  const discard = () => {
    if (phase === "recording") {
      rec.current.onstop = () => releaseMic();
      stop();
    }
    preview.current?.pause();
    setTake(null);
    setPhase("idle");
  };

  const send = async () => {
    if (!take) return;
    preview.current?.pause();
    setPhase("sending");
    setNote(null);
    try {
      await onSend(take.blob, take.sec);
      setTake(null);
      setPhase("idle");
    } catch (e) {
      setPhase("review");
      setNote(e?.message || "Couldn't send. Check your internet and try again.");
    }
  };

  const noteEl = note && (
    <p className="mb-2 flex items-start justify-between gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300" role="status">
      <span>{note}</span>
      <button type="button" onClick={() => setNote(null)} className="font-medium underline-offset-2 hover:underline" aria-label="Dismiss">
        Close
      </button>
    </p>
  );

  if (phase === "idle") {
    return (
      <>
        {noteEl && <div className="absolute inset-x-3 bottom-full">{noteEl}</div>}
        <button
          type="button"
          onClick={start}
          disabled={disabled}
          aria-label="Record a voice message"
          onMouseDown={(e) => e.preventDefault()}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white transition-colors hover:bg-brand-700 disabled:opacity-40 dark:bg-gold-500 dark:text-brand-950 dark:hover:bg-gold-400"
        >
          <Mic className="size-5" aria-hidden />
        </button>
      </>
    );
  }

  const nearEnd = maxSeconds - elapsed <= 15;
  return (
    <div className="flex-1">
      {noteEl}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={discard}
          disabled={phase === "sending"}
          aria-label="Delete recording"
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line text-red-600 hover:bg-red-50 disabled:opacity-40 dark:hover:bg-red-500/10"
        >
          <Trash2 className="size-5" aria-hidden />
        </button>
        <div className="flex min-h-11 flex-1 items-center gap-3 rounded-3xl border border-line bg-surface-muted px-4">
          {phase === "recording" ? (
            <>
              <span className="size-2.5 animate-pulse rounded-full bg-red-600" aria-hidden />
              <span className="flex-1 text-sm font-medium text-fg">Recording</span>
              <span className={cn("text-sm tabular-nums", nearEnd ? "font-semibold text-red-600" : "text-fg")} aria-live="off">
                {`${mmss(elapsed)} / ${mmss(maxSeconds)}`}
              </span>
            </>
          ) : (
            <>
              <audio
                ref={preview}
                src={take?.url}
                onPlay={() => setPreviewPlaying(true)}
                onPause={() => setPreviewPlaying(false)}
                onEnded={() => {
                  setPreviewPlaying(false);
                  setPreviewPos(0);
                }}
                onTimeUpdate={(e) => setPreviewPos(e.currentTarget.currentTime)}
              />
              <button
                type="button"
                onClick={() => (previewPlaying ? preview.current?.pause() : preview.current?.play())}
                aria-label={previewPlaying ? "Pause" : "Listen before sending"}
                className="text-brand-700 dark:text-gold-300"
              >
                {previewPlaying ? <Pause className="size-5" aria-hidden /> : <Play className="size-5" aria-hidden />}
              </button>
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-line">
                <div className="h-1 rounded-full bg-brand-600 dark:bg-gold-400" style={{ width: `${take?.sec ? Math.min(100, (previewPos / take.sec) * 100) : 0}%` }} />
              </div>
              <span className="text-sm tabular-nums text-muted">{previewPlaying ? mmss(previewPos) : mmss(take?.sec)}</span>
            </>
          )}
        </div>
        {phase === "recording" ? (
          <button
            type="button"
            onClick={stop}
            aria-label="Stop recording"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-red-600 text-white hover:bg-red-700"
          >
            <Square className="size-4 fill-current" aria-hidden />
          </button>
        ) : (
          <button
            type="button"
            onClick={send}
            disabled={phase === "sending"}
            aria-label="Send voice message"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white transition-colors hover:bg-brand-700 disabled:opacity-60 dark:bg-gold-500 dark:text-brand-950 dark:hover:bg-gold-400"
          >
            {phase === "sending" ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <SendHorizontal className="size-5" aria-hidden />}
          </button>
        )}
      </div>
    </div>
  );
}
