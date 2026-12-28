'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';

export const F4_PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export interface UseF4PlayerOptions {
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  initialVolume?: number;
  initialRate?: number;
}

export function useF4Player(options: UseF4PlayerOptions = {}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const volumeCacheRef = useRef<number>(options.initialVolume ?? 1);

  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolumeState] = useState(options.initialVolume ?? 1);
  const [muted, setMutedState] = useState(Boolean(options.muted));
  const [playbackRate, setPlaybackRateState] = useState(options.initialRate ?? 1);
  const [fullscreen, setFullscreen] = useState(false);
  const [pip, setPip] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

  const play = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return false;
    setError(null);
    try {
      await video.play();
      return true;
    } catch (err) {
      if (err instanceof DOMException && (err.name === 'AbortError' || err.name === 'NotAllowedError')) {
        return false;
      }
      setError(err instanceof Error ? err.message : 'Unable to start playback.');
      return false;
    }
  }, []);

  const pause = useCallback(() => {
    videoRef.current?.pause();
  }, []);

  const togglePlay = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return false;
    if (video.paused || video.ended) return play();
    video.pause();
    return false;
  }, [play]);

  const stop = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    video.currentTime = 0;
    setPlaying(false);
    setEnded(false);
    setCurrentTime(0);
  }, []);

  const seek = useCallback((seconds: number) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;
    const next = clamp(seconds, 0, video.duration);
    video.currentTime = next;
    setCurrentTime(next);
  }, []);

  const seekBy = useCallback(
    (delta: number) => {
      const video = videoRef.current;
      if (!video) return;
      seek(video.currentTime + delta);
    },
    [seek]
  );

  const stepFrame = useCallback(
    (frames = 1, fps = 30) => {
      const video = videoRef.current;
      if (!video) return;
      if (!video.paused) video.pause();
      seekBy(frames / fps);
    },
    [seekBy]
  );

  const setVolume = useCallback((nextVolume: number) => {
    const video = videoRef.current;
    const safe = clamp(nextVolume, 0, 1);
    if (video) {
      video.volume = safe;
      if (safe > 0 && video.muted) video.muted = false;
    }
    if (safe > 0) volumeCacheRef.current = safe;
    setVolumeState(safe);
    if (safe > 0) setMutedState(false);
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.muted || video.volume === 0) {
      video.muted = false;
      if (video.volume === 0) {
        video.volume = volumeCacheRef.current > 0 ? volumeCacheRef.current : 1;
      }
      setMutedState(false);
      setVolumeState(video.volume);
    } else {
      volumeCacheRef.current = video.volume;
      video.muted = true;
      setMutedState(true);
    }
  }, []);

  const setPlaybackRate = useCallback((rate: number) => {
    const video = videoRef.current;
    const safe = clamp(rate, 0.25, 4);
    if (video) video.playbackRate = safe;
    setPlaybackRateState(safe);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const container = containerRef.current;
    const video = videoRef.current;
    if (!container) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (container.requestFullscreen) {
        await container.requestFullscreen();
      } else if (video && 'webkitEnterFullscreen' in video) {
        (video as HTMLVideoElement & { webkitEnterFullscreen: () => void }).webkitEnterFullscreen();
      }
    } catch {
      // Ignore fullscreen rejection
    }
  }, []);

  const togglePip = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement === video) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // Ignore PiP rejection
    }
  }, []);

  const snapshot = useCallback(async (type = 'image/png', quality?: number): Promise<Blob | null> => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return null;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  }, []);

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLElement>) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isSlider = tag === 'INPUT' || (e.target as HTMLElement | null)?.getAttribute('role') === 'slider';

      switch (e.key) {
        case ' ':
        case 'k':
        case 'K':
          if (tag === 'BUTTON' && e.key === ' ') return;
          e.preventDefault();
          void togglePlay();
          break;
        case 'm':
        case 'M':
          e.preventDefault();
          toggleMute();
          break;
        case 'f':
        case 'F':
          e.preventDefault();
          void toggleFullscreen();
          break;
        case 'p':
        case 'P':
          e.preventDefault();
          void togglePip();
          break;
        case 'ArrowLeft':
          if (isSlider) return;
          e.preventDefault();
          seekBy(-5);
          break;
        case 'ArrowRight':
          if (isSlider) return;
          e.preventDefault();
          seekBy(5);
          break;
        case 'j':
        case 'J':
          e.preventDefault();
          seekBy(-10);
          break;
        case 'l':
        case 'L':
          e.preventDefault();
          seekBy(10);
          break;
        case 'ArrowUp':
          if (isSlider) return;
          e.preventDefault();
          setVolume((videoRef.current?.volume ?? 1) + 0.1);
          break;
        case 'ArrowDown':
          if (isSlider) return;
          e.preventDefault();
          setVolume((videoRef.current?.volume ?? 1) - 0.1);
          break;
        case ',':
          e.preventDefault();
          stepFrame(-1);
          break;
        case '.':
          e.preventDefault();
          stepFrame(1);
          break;
        default:
          if (e.key >= '0' && e.key <= '9' && !isSlider && duration > 0) {
            e.preventDefault();
            seek((Number(e.key) / 10) * duration);
          }
          break;
      }
    },
    [duration, seek, seekBy, setVolume, stepFrame, toggleFullscreen, toggleMute, togglePip, togglePlay]
  );

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.volume = options.initialVolume ?? 1;
    video.muted = Boolean(options.muted);
    video.playbackRate = options.initialRate ?? 1;

    const onPlay = () => {
      setError(null);
      setEnded(false);
      setPlaying(true);
    };
    const onPause = () => setPlaying(false);
    const onEnded = () => {
      setPlaying(false);
      setEnded(true);
    };
    const onWaiting = () => setBuffering(true);
    const onCanPlay = () => setBuffering(false);
    const onTimeUpdate = () => setCurrentTime(video.currentTime);
    const onLoadedMetadata = () => {
      setDuration(Number.isFinite(video.duration) ? video.duration : 0);
      setCurrentTime(video.currentTime);
    };
    const onProgress = () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0 || video.buffered.length === 0) {
        setBuffered(0);
        return;
      }
      const end = video.buffered.end(video.buffered.length - 1);
      setBuffered(clamp(end / video.duration, 0, 1));
    };
    const onVolumeChange = () => {
      setVolumeState(video.volume);
      setMutedState(video.muted);
    };
    const onRateChange = () => setPlaybackRateState(video.playbackRate);
    const onEnterPip = () => setPip(true);
    const onLeavePip = () => setPip(false);
    const onError = () => setError(video.error?.message || 'Unable to load media source.');
    const onFsChange = () => setFullscreen(document.fullscreenElement === containerRef.current);

    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('ended', onEnded);
    video.addEventListener('waiting', onWaiting);
    video.addEventListener('canplay', onCanPlay);
    video.addEventListener('playing', onCanPlay);
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('loadedmetadata', onLoadedMetadata);
    video.addEventListener('progress', onProgress);
    video.addEventListener('volumechange', onVolumeChange);
    video.addEventListener('ratechange', onRateChange);
    video.addEventListener('enterpictureinpicture', onEnterPip);
    video.addEventListener('leavepictureinpicture', onLeavePip);
    video.addEventListener('error', onError);
    document.addEventListener('fullscreenchange', onFsChange);

    return () => {
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('canplay', onCanPlay);
      video.removeEventListener('playing', onCanPlay);
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('progress', onProgress);
      video.removeEventListener('volumechange', onVolumeChange);
      video.removeEventListener('ratechange', onRateChange);
      video.removeEventListener('enterpictureinpicture', onEnterPip);
      video.removeEventListener('leavepictureinpicture', onLeavePip);
      video.removeEventListener('error', onError);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, [options.initialRate, options.initialVolume, options.muted]);

  return {
    videoRef,
    containerRef,
    state: {
      playing,
      ended,
      buffering,
      currentTime,
      duration,
      buffered,
      volume,
      muted,
      playbackRate,
      fullscreen,
      pip,
      error,
    },
    actions: {
      play,
      pause,
      togglePlay,
      stop,
      seek,
      seekBy,
      stepFrame,
      setVolume,
      toggleMute,
      setPlaybackRate,
      toggleFullscreen,
      togglePip,
      snapshot,
      onKeyDown,
    },
  };
}
