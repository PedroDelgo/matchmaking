import React, { useEffect, useRef, useState } from "react";
import { Asset } from "expo-asset";
import {
  useCinematicPlayback,
  type CinematicIntroProps,
} from "../features/brand/useCinematicPlayback";
import { motion } from "../theme/motion";

const videoSource = Asset.fromModule(
  require("../../assets/video/matchmaking-mobile-v2.mp4"),
).uri;
const logoSource = Asset.fromModule(require("../../assets/brand/logo.png")).uri;

/** Metro selects this component only on web. No route or business side effects. */
export function CinematicIntro(props: CinematicIntroProps) {
  const {
    phase,
    reason,
    transitionDuration,
    playing,
    ended,
    fail,
    transitionComplete,
  } = useCinematicPlayback(props);
  const media = useRef<HTMLVideoElement>(null);
  const [finalSurface, setFinalSurface] = useState(false);
  const showVideo =
    props.ready && !props.reduced && !reason && phase !== "completed";
  useEffect(() => {
    if (!showVideo || !media.current) return;
    const video = media.current;
    let active = true;
    video.muted = true;
    try {
      Promise.resolve(video.play()).catch(() => {
        if (active) fail("autoplay-rejected");
      });
    } catch {
      fail("autoplay-rejected");
    }
    return () => {
      active = false;
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [showVideo, fail]);
  useEffect(() => {
    const hidden = () => {
      if (document.visibilityState === "hidden") fail("interrupted");
    };
    const blur = () => fail("interrupted");
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("blur", blur);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("blur", blur);
    };
  }, [fail]);
  return (
    <div
      data-testid="brand-intro"
      data-fallback={reason ?? undefined}
      role="progressbar"
      aria-label="Matchmaking. A disputa começa."
      aria-valuetext={phase}
      aria-busy="true"
      onContextMenu={(event) => event.preventDefault()}
      onTransitionEnd={(event) => {
        if (
          event.target === event.currentTarget &&
          event.propertyName === "opacity"
        )
          transitionComplete();
      }}
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 100,
        overflow: "hidden",
        backgroundColor: finalSurface && !reason ? "#FFFFFF" : "#000000",
        opacity: phase === "transitioning" || phase === "completed" ? 0 : 1,
        transition: `opacity ${transitionDuration}ms cubic-bezier(0.22, 1, 0.36, 1), background-color ${motion.duration.transition}ms linear`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        touchAction: "none",
      }}
    >
      {showVideo ? (
        <video
          ref={media}
          data-testid="cinematic-video"
          src={videoSource}
          autoPlay
          muted
          playsInline
          preload="auto"
          controls={false}
          loop={false}
          disablePictureInPicture
          disableRemotePlayback
          controlsList="nodownload nofullscreen noremoteplayback"
          tabIndex={-1}
          aria-hidden="true"
          onPlaying={playing}
          onEnded={ended}
          onError={() => fail("media-error")}
          onPause={(event) => {
            if (
              !event.currentTarget.ended &&
              event.currentTarget.currentTime > 0
            )
              fail("interrupted");
          }}
          onTimeUpdate={(event) => {
            // One surface change from the verified file; no per-frame updates.
            if (
              event.currentTarget.currentTime >= motion.cinematic.finalSurfaceAt
            )
              setFinalSurface(true);
          }}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
            display: "block",
            pointerEvents: "none",
          }}
        />
      ) : props.ready && !props.reduced ? (
        <img
          src={logoSource}
          alt=""
          style={{
            width: "min(560px, 85%)",
            maxHeight: "30%",
            objectFit: "contain",
          }}
        />
      ) : null}
    </div>
  );
}
