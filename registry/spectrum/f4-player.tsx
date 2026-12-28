'use client';

import { ActionButton, Button, Menu, MenuItem, MenuTrigger, Slider } from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import { F4_PLAYBACK_RATES, formatTime, useF4Player } from './use-f4-player';

export type F4PlayerTheme = 'modern' | 'minimal' | 'classic-2011';

export interface F4PlayerProps {
  src: string;
  poster?: string;
  theme?: F4PlayerTheme;
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  crossOrigin?: 'anonymous' | 'use-credentials';
}

export function F4Player({
  src,
  poster,
  theme = 'modern',
  autoPlay = false,
  muted = false,
  loop = false,
  crossOrigin,
}: F4PlayerProps) {
  const { videoRef, containerRef, state, actions } = useF4Player({ autoPlay, muted, loop });
  const effectiveVolume = state.muted ? 0 : Math.round(state.volume * 100);
  const progressPct = state.duration > 0 ? Math.min(95, Math.max(5, (state.currentTime / state.duration) * 100)) : 5;

  const seekSlider = (
    <Slider
      aria-label="Seek timeline"
      minValue={0}
      maxValue={Math.max(state.duration, 1)}
      step={0.1}
      value={state.currentTime}
      onChange={(val) => actions.seek(val)}
      isFilled
      styles={style({ width: 'full' })}
    />
  );

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label="Video player"
      onKeyDown={actions.onKeyDown}
      className={style({
        position: 'relative',
        width: 'full',
        overflow: 'hidden',
        backgroundColor: 'black',
      })}
      style={{
        aspectRatio: '16 / 9',
        borderRadius: theme === 'classic-2011' ? 0 : 10,
      }}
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
        style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
      />

      {!state.playing && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            background: 'rgba(0, 0, 0, 0.24)',
          }}
        >
          <div style={theme === 'classic-2011' ? { transform: 'skewX(-12deg)' } : undefined}>
            <Button
              variant="premium"
              size="L"
              aria-label={state.ended ? 'Replay video' : 'Play video'}
              onPress={() => void actions.togglePlay()}
            >
              {state.ended ? 'Replay' : 'Play'}
            </Button>
          </div>
        </div>
      )}

      {state.error && (
        <div
          role="alert"
          className={style({
            position: 'absolute',
            insetX: 12,
            top: 12,
            paddingX: 12,
            paddingY: 8,
            borderRadius: 'default',
            backgroundColor: 'negative',
            color: 'white',
            font: 'body-xs',
          })}
        >
          {state.error}
        </div>
      )}

      {theme === 'classic-2011' ? (
        <div
          style={{
            position: 'absolute',
            inset: 'auto 16px 12px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div style={{ transform: 'skewX(-12deg)' }}>
            <Button
              variant="premium"
              size="S"
              aria-label={state.playing ? 'Pause' : 'Play'}
              onPress={() => void actions.togglePlay()}
            >
              {state.playing ? 'Pause' : 'Play'}
            </Button>
          </div>

          <div
            className={style({
              flexGrow: 1,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              paddingX: 10,
              paddingY: 4,
              borderRadius: 'sm',
              backgroundColor: 'layer-2',
              color: 'neutral',
            })}
            style={{ transform: 'skewX(-12deg)' }}
          >
            <div style={{ position: 'relative', flex: 1 }}>
              <span
                className={style({
                  backgroundColor: 'accent',
                  color: 'white',
                  borderRadius: 'sm',
                  font: 'code-xs',
                })}
                style={{
                  position: 'absolute',
                  left: `${progressPct}%`,
                  top: -20,
                  transform: 'translateX(-50%)',
                  padding: '1px 6px',
                }}
              >
                {formatTime(state.currentTime)}
              </span>
              {seekSlider}
            </div>

            <Slider
              aria-label="Volume"
              minValue={0}
              maxValue={100}
              step={1}
              value={effectiveVolume}
              onChange={(val) => actions.setVolume(val / 100)}
              isFilled
              styles={style({ width: 56 })}
            />

            <ActionButton
              isQuiet
              size="S"
              aria-label={state.fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              onPress={() => void actions.toggleFullscreen()}
            >
              {state.fullscreen ? 'Exit' : 'Full'}
            </ActionButton>
          </div>
        </div>
      ) : theme === 'minimal' ? (
        <div
          className={style({
            position: 'absolute',
            insetX: 0,
            bottom: 0,
            display: 'flex',
            flexDirection: 'column',
            paddingX: 10,
            paddingY: 4,
            backgroundColor: 'layer-2',
            color: 'neutral',
          })}
        >
          <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
            <ActionButton
              isQuiet
              size="S"
              aria-label={state.playing ? 'Pause' : 'Play'}
              onPress={() => void actions.togglePlay()}
            >
              {state.playing ? 'Pause' : 'Play'}
            </ActionButton>

            <span className={style({ font: 'code-xs', color: 'neutral-subdued' })}>
              {formatTime(state.currentTime)} / {formatTime(state.duration)}
            </span>

            <div style={{ flex: 1 }} />

            <ActionButton
              isQuiet
              size="S"
              aria-label={effectiveVolume === 0 ? 'Unmute' : 'Mute'}
              onPress={actions.toggleMute}
            >
              {effectiveVolume === 0 ? 'Unmute' : 'Mute'}
            </ActionButton>

            <ActionButton
              isQuiet
              size="S"
              aria-label={state.fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              onPress={() => void actions.toggleFullscreen()}
            >
              {state.fullscreen ? 'Exit' : 'Full'}
            </ActionButton>
          </div>
          {seekSlider}
        </div>
      ) : (
        <div
          className={style({
            position: 'absolute',
            insetX: 12,
            bottom: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            paddingX: 12,
            paddingY: 8,
            borderRadius: 'default',
            backgroundColor: 'layer-2',
            color: 'neutral',
          })}
        >
          {seekSlider}

          <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
            <Button
              variant="premium"
              size="S"
              aria-label={state.playing ? 'Pause' : 'Play'}
              onPress={() => void actions.togglePlay()}
            >
              {state.playing ? 'Pause' : 'Play'}
            </Button>

            <ActionButton
              isQuiet
              size="S"
              aria-label={effectiveVolume === 0 ? 'Unmute' : 'Mute'}
              onPress={actions.toggleMute}
            >
              {effectiveVolume === 0 ? 'Unmute' : 'Mute'}
            </ActionButton>

            <Slider
              aria-label="Volume"
              minValue={0}
              maxValue={100}
              step={1}
              value={effectiveVolume}
              onChange={(val) => actions.setVolume(val / 100)}
              isFilled
              styles={style({ width: 84 })}
            />

            <span className={style({ font: 'code-xs', color: 'neutral-subdued' })}>
              {formatTime(state.currentTime)} / {formatTime(state.duration)}
            </span>

            <div style={{ flex: 1 }} />

            <MenuTrigger>
              <ActionButton isQuiet size="S" aria-label="Playback speed">
                {state.playbackRate}x
              </ActionButton>
              <Menu onAction={(key) => actions.setPlaybackRate(Number(key))}>
                {F4_PLAYBACK_RATES.map((rate) => (
                  <MenuItem key={String(rate)} id={String(rate)}>
                    {rate}x
                  </MenuItem>
                ))}
              </Menu>
            </MenuTrigger>

            <ActionButton
              isQuiet
              size="S"
              aria-label="Picture in Picture"
              onPress={() => void actions.togglePip()}
            >
              PiP
            </ActionButton>

            <ActionButton
              isQuiet
              size="S"
              aria-label={state.fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              onPress={() => void actions.toggleFullscreen()}
            >
              {state.fullscreen ? 'Exit' : 'Full'}
            </ActionButton>
          </div>
        </div>
      )}
    </div>
  );
}
