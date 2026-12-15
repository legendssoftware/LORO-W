'use client';

import * as React from 'react';

/**
 * Plays MediaMTX HLS. Uses hls.js when available; falls back to native HLS (Safari).
 */
export function HlsPlayer({
  src,
  username,
  password,
  className,
}: {
  src: string;
  username?: string;
  password?: string;
  className?: string;
}) {
  const videoRef = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    let destroyed = false;
    let hls: { destroy: () => void } | null = null;

    async function attach() {
      let playUrl = src;
      if (username && password) {
        try {
          const url = new URL(src);
          url.username = username;
          url.password = password;
          playUrl = url.toString();
        } catch {
          playUrl = src;
        }
      }

      if (video!.canPlayType('application/vnd.apple.mpegurl')) {
        video!.src = playUrl;
        return;
      }

      try {
        const mod = await import('hls.js');
        const Hls = mod.default;
        if (destroyed || !Hls?.isSupported()) {
          video!.src = playUrl;
          return;
        }
        const instance = new Hls({
          xhrSetup: (xhr: XMLHttpRequest) => {
            if (username && password) {
              xhr.setRequestHeader(
                'Authorization',
                `Basic ${btoa(`${username}:${password}`)}`
              );
            }
          },
        });
        instance.loadSource(src);
        instance.attachMedia(video!);
        hls = instance;
      } catch {
        video!.src = playUrl;
      }
    }

    void attach();

    return () => {
      destroyed = true;
      hls?.destroy();
      video.removeAttribute('src');
      video.load();
    };
  }, [src, username, password]);

  return (
    <video
      ref={videoRef}
      className={className}
      controls
      playsInline
      muted
      autoPlay
    />
  );
}
