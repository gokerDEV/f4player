'use client';

import {
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Slider } from '@/components/ui/slider';
import { F4_PLAYBACK_RATES, formatTime, useF4Player } from '@/hooks/use-f4-player';

export type F4PlayerTheme = 'modern' | 'minimal' | 'classic-2011';

export interface F4PlayerProps {
  src: string;
  poster?: string;
  theme?: F4PlayerTheme;
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  crossOrigin?: 'anonymous' | 'use-credentials';
  className?: string;
}

export function F4Player({
  src,
  poster,
  theme = 'modern',
  autoPlay = false,
  muted = false,
  loop = false,
  crossOrigin,
  className = '',
}: F4PlayerProps) {
  const { videoRef, containerRef, state, actions } = useF4Player({ autoPlay, muted, loop });
  const effectiveVolume = state.muted ? 0 : Math.round(state.volume * 100);
  const progressPct = state.duration > 0 ? Math.min(95, Math.max(5, (state.currentTime / state.duration) * 100)) : 5;

  const seekSlider = (
    <Slider
      aria-label="Seek timeline"
      min={0}
      max={Math.max(state.duration, 1)}
      step={0.1}
      value={[state.currentTime]}
      onValueChange={(value) => {
        const next = Array.isArray(value) ? value[0] : value;
        if (typeof next === 'number') actions.seek(next);
      }}
    />
  );

  const playIcon = state.ended ? (
    <RotateCcw className="size-4" />
  ) : state.playing ? (
    <Pause className="size-4" />
  ) : (
    <Play className="size-4" />
  );

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label="Video player"
      onKeyDown={actions.onKeyDown}
      className={`group relative aspect-video w-full overflow-hidden bg-black text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        theme === 'classic-2011' ? 'rounded-none' : 'rounded-lg border border-border'
      } ${className}`}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        autoPlay={autoPlay}
        muted={muted}
        loop={loop}
        playsInline
        crossOrigin={crossOrigin}
        onClick={() => void actions.togglePlay()}
        onDoubleClick={() => void actions.toggleFullscreen()}
        className="h-full w-full object-contain"
      />

      {!state.playing && (
        <button
          type="button"
          onClick={() => void actions.togglePlay()}
          aria-label={state.ended ? 'Replay video' : 'Play video'}
          className="absolute inset-0 grid place-items-center bg-black/25 transition-opacity hover:bg-black/35"
        >
          <span
            className={
              theme === 'classic-2011'
                ? 'grid h-10 w-16 -skew-x-12 place-items-center rounded-sm bg-primary text-primary-foreground'
                : 'grid size-14 place-items-center rounded-full bg-primary text-primary-foreground'
            }
          >
            {state.ended ? <RotateCcw className="size-6" /> : <Play className="size-6" />}
          </span>
        </button>
      )}

      {state.error && (
        <div
          role="alert"
          className="absolute inset-x-3 top-3 rounded-md bg-destructive px-3 py-2 text-xs text-destructive-foreground"
        >
          {state.error}
        </div>
      )}

      {theme === 'classic-2011' ? (
        <div className="absolute inset-x-4 bottom-3 flex items-center gap-2.5">
          <Button
            size="icon"
            onClick={() => void actions.togglePlay()}
            aria-label={state.playing ? 'Pause' : 'Play'}
            className="h-8 w-12 -skew-x-12 rounded-sm"
          >
            {playIcon}
          </Button>

          <div className="flex h-7 flex-1 -skew-x-12 items-center gap-2.5 rounded-sm bg-background/90 px-2.5 text-foreground backdrop-blur-sm">
            <div className="relative flex flex-1 items-center">
              <span
                style={{ left: `${progressPct}%` }}
                className="pointer-events-none absolute -top-5 -translate-x-1/2 rounded-[2px] bg-primary px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-primary-foreground"
              >
                {formatTime(state.currentTime)}
              </span>
              {seekSlider}
            </div>

            <div className="w-10">
              <Slider
                aria-label="Volume"
                min={0}
                max={100}
                step={1}
                value={[effectiveVolume]}
                onValueChange={(value) => {
                  const next = Array.isArray(value) ? value[0] : value;
                  if (typeof next === 'number') actions.setVolume(next / 100);
                }}
              />
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => void actions.toggleFullscreen()}
              aria-label={state.fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="size-6 rounded-sm"
            >
              {state.fullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
            </Button>
          </div>
        </div>
      ) : theme === 'minimal' ? (
        <div className="absolute inset-x-0 bottom-0 flex flex-col border-t border-border bg-background/90 text-foreground backdrop-blur-sm">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => void actions.togglePlay()}
              aria-label={state.playing ? 'Pause' : 'Play'}
              className="size-8"
            >
              {playIcon}
            </Button>

            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {formatTime(state.currentTime)} / {formatTime(state.duration)}
            </span>

            <div className="flex-1" />

            <Button
              variant="ghost"
              size="icon"
              onClick={actions.toggleMute}
              aria-label={effectiveVolume === 0 ? 'Unmute' : 'Mute'}
              className="size-8"
            >
              {effectiveVolume === 0 ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => void actions.toggleFullscreen()}
              aria-label={state.fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="size-8"
            >
              {state.fullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </Button>
          </div>
          <div className="px-2 pb-1">{seekSlider}</div>
        </div>
      ) : (
        <div className="absolute inset-x-3 bottom-3 flex flex-col gap-2 rounded-md border border-border bg-background/90 px-3 py-2 text-foreground backdrop-blur-sm">
          {seekSlider}

          <div className="flex items-center gap-1.5">
            <Button
              size="icon"
              onClick={() => void actions.togglePlay()}
              aria-label={state.playing ? 'Pause' : 'Play'}
              className="size-8"
            >
              {playIcon}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={actions.toggleMute}
              aria-label={effectiveVolume === 0 ? 'Unmute' : 'Mute'}
              className="size-8"
            >
              {effectiveVolume === 0 ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
            </Button>

            <div className="hidden w-20 sm:block">
              <Slider
                aria-label="Volume"
                min={0}
                max={100}
                step={1}
                value={[effectiveVolume]}
                onValueChange={(value) => {
                  const next = Array.isArray(value) ? value[0] : value;
                  if (typeof next === 'number') actions.setVolume(next / 100);
                }}
              />
            </div>

            <span className="ml-1 font-mono text-xs tabular-nums text-muted-foreground">
              {formatTime(state.currentTime)} / {formatTime(state.duration)}
            </span>

            <div className="flex-1" />

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Playback speed"
                    className="h-8 px-2 font-mono text-xs"
                  />
                }
              >
                {state.playbackRate}x
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {F4_PLAYBACK_RATES.map((rate) => (
                  <DropdownMenuItem key={rate} onClick={() => actions.setPlaybackRate(rate)}>
                    {rate}x
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => void actions.togglePip()}
              aria-label="Picture in Picture"
              className="size-8"
            >
              <PictureInPicture2 className="size-4" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => void actions.toggleFullscreen()}
              aria-label={state.fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="size-8"
            >
              {state.fullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
