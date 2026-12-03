import * as WebBrowser from 'expo-web-browser';
import { ExternalLink, WifiOff } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import YoutubePlayer, { type YoutubeIframeRef } from 'react-native-youtube-iframe';

import { VIDEO_MIN_RATIO } from '@/domain/config';
import type { Topic } from '@/domain/types';
import { AppText } from '@/ui/components/AppText';
import { Card } from '@/ui/components/Card';
import { PillButton } from '@/ui/components/PillButton';
import { Skeleton } from '@/ui/components/Skeleton';
import { useOnline } from '@/ui/hooks/useOnline';
import { colors, radius, space } from '@/ui/theme';

const TICK_MS = 5000;
/** A jump bigger than this between two ticks is a seek, not playback. */
const MAX_STEP_S = TICK_MS / 1000 + 2;

type Props = { video: Topic['video']; onWatched?: () => void };

/**
 * Embedded YouTube player (SPEC.md §12). Progress is read every 5 s, only while playing (battery):
 * seconds actually played are added up, seeking does not count. At 70 % of the duration → onWatched.
 * States: offline ("Needs a connection") · loading (skeleton) · ready · error (open on YouTube).
 */
export function VideoBlock({ video, onWatched }: Props) {
  const online = useOnline();
  const player = useRef<YoutubeIframeRef | null>(null);
  const [width, setWidth] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [playing, setPlaying] = useState(false);
  const watched = useRef({ seconds: 0, last: null as number | null, done: false });

  const tick = useCallback(async () => {
    const p = player.current;
    if (!p || watched.current.done) return;
    try {
      const [t, d] = await Promise.all([p.getCurrentTime(), p.getDuration()]);
      const w = watched.current;
      if (w.last !== null) {
        const step = t - w.last;
        if (step > 0 && step <= MAX_STEP_S) w.seconds += step;
      }
      w.last = t;
      if (d > 0 && w.seconds >= d * VIDEO_MIN_RATIO) {
        w.done = true;
        onWatched?.();
      }
    } catch {
      // The player is gone (screen closed): nothing to record.
    }
  }, [onWatched]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(tick, TICK_MS);
    return () => clearInterval(id);
  }, [playing, tick]);

  const openOnYouTube = () => WebBrowser.openBrowserAsync(video.url);
  const height = Math.round((width * 9) / 16);

  return (
    <Card>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {!online && !ready ? (
          <View style={[styles.frame, styles.center, { height: height || 180 }]}>
            <WifiOff size={28} color={colors.ink} />
            <AppText variant="uiStrong">Needs a connection</AppText>
          </View>
        ) : error ? (
          <View style={[styles.frame, styles.center, { height: height || 180 }]}>
            <AppText variant="uiStrong" style={styles.centerText}>
              This video cannot play inside the app.
            </AppText>
          </View>
        ) : width > 0 ? (
          <View style={[styles.frame, { height }]}>
            {!ready ? (
              <View style={StyleSheet.absoluteFill}>
                <Skeleton height={height} rounded={radius.tile} color={colors.bg} />
              </View>
            ) : null}
            <YoutubePlayer
              ref={player}
              height={height}
              width={width}
              videoId={video.youtubeId}
              play={false}
              onReady={() => setReady(true)}
              onError={() => setError(true)}
              onChangeState={(s: string) => {
                const isPlaying = s === 'playing';
                setPlaying(isPlaying);
                if (isPlaying) watched.current.last = null; // restart the measure after a pause/seek
                if (s === 'ended') tick();
              }}
            />
          </View>
        ) : null}
      </View>
      <View>
        <AppText variant="h3">{video.title}</AppText>
        <AppText variant="caption" muted>
          {video.channelName} · {video.durationMinutes} min · watch 70 % for +20 XP
        </AppText>
      </View>
      {error ? (
        <PillButton
          label="Watch on YouTube"
          icon={ExternalLink}
          variant="secondary"
          onPress={openOnYouTube}
          accessibilityHint={`Opens the ${video.channelName} video on YouTube`}
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: radius.tile, overflow: 'hidden', backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center', gap: space.sm, padding: space.md },
  centerText: { textAlign: 'center' },
});
