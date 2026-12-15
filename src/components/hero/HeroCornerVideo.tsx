
import React, { useEffect, useRef } from 'react';

const HERO_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260601_110537_3a579fa0-7bbc-4d94-9d25-0e816c7840f5.mp4';

/**
 * Corner hero video element with desktop mouse-delta scrubbing (with seeked tracking)
 * and mobile autoplay fallback.
 */
export const HeroCornerVideo: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const prevXRef = useRef<number | null>(null);
  const targetTimeRef = useRef<number>(0);
  const isSeekingRef = useRef<boolean>(false);

  // Desktop mouse-scrubbing hook (>= 1024px)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleSeeked = () => {
      isSeekingRef.current = false;
      if (
        Number.isFinite(video.duration) &&
        Math.abs(video.currentTime - targetTimeRef.current) > 0.015
      ) {
        isSeekingRef.current = true;
        video.currentTime = targetTimeRef.current;
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (window.innerWidth < 1024) return;
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;

      if (prevXRef.current === null) {
        prevXRef.current = e.clientX;
        return;
      }

      const delta = e.clientX - prevXRef.current;
      prevXRef.current = e.clientX;

      const nextTime =
        targetTimeRef.current + (delta / window.innerWidth) * 0.8 * video.duration;
      const clamped = Math.max(0, Math.min(video.duration, nextTime));
      targetTimeRef.current = clamped;

      if (!isSeekingRef.current) {
        isSeekingRef.current = true;
        video.currentTime = clamped;
      }
    };

    video.addEventListener('seeked', handleSeeked);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    return () => {
      video.removeEventListener('seeked', handleSeeked);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  // Mobile autoplay hook (< 1024px)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const syncPlaybackMode = () => {
      if (window.innerWidth < 1024) {
        video.autoplay = true;
        video.loop = true;
        void video.play().catch(() => {
          // Ignore autoplay restrictions if browser blocks unmuted/background play
        });
      } else {
        video.autoplay = false;
        video.pause();
      }
    };

    syncPlaybackMode();
    window.addEventListener('resize', syncPlaybackMode);
    return () => window.removeEventListener('resize', syncPlaybackMode);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative mt-6 aspect-square w-full overflow-hidden rounded-3xl md:aspect-video lg:absolute lg:-right-4 lg:-top-4 lg:z-0 lg:mt-0 lg:aspect-auto lg:h-[540px] lg:w-[54%] lg:rounded-none lg:[mask-image:linear-gradient(to_right,transparent_0%,black_20%,black_100%)]"
    >
      <video
        ref={videoRef}
        src={HERO_VIDEO_URL}
        muted
        playsInline
        preload="auto"
        className="h-full w-full object-cover object-right mix-blend-multiply brightness-[1.08] contrast-[1.08] lg:object-right-top dark:mix-blend-normal dark:brightness-90 dark:contrast-105 dark:opacity-90"
      />
    </div>
  );
};
