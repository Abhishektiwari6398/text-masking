// HeroMaskedVideos.jsx
import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

/**
 * Improved masking:
 * - Creates an SVG mask in USER SPACE (maskUnits="userSpaceOnUse") so the mask
 *   lines up exactly with screen pixels.
 * - Measures the text bounding box and places the mask text at the exact pixel
 *   position. This ensures only the portion of the text overlapping the videos
 *   reveals the video underneath.
 *
 * Usage:
 * - Replace video src paths with high-res (4K) sources if available.
 * - Tune fonts/sizes/positions as needed.
 */

const HeroMaskedVideos = () => {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [hoveredVideo, setHoveredVideo] = useState(null);

  // Refs for visible videos
  const leftVideoRef = useRef(null);
  const centerVideoRef = useRef(null);
  const rightVideoRef = useRef(null);

  // Refs for masked videos (inside the mask layer)
  const leftMaskVideoRef = useRef(null);
  const centerMaskVideoRef = useRef(null);
  const rightMaskVideoRef = useRef(null);

  // SVG text ref to measure bounding box in pixels
  const svgTextRef = useRef(null);

  // Mask bbox we compute and apply to the mask (userSpaceOnUse)
  const [maskBox, setMaskBox] = useState(null);

  // Video sources - use high resolution sources for best quality (4K if you have).
  const centerVideoSrc = "/videos/1.mp4"; // ideally high-res
  const leftVideoSrc = "/videos/2.mp4";
  const rightVideoSrc = "/videos/3.mp4";

  // ----- Scroll progress handling (used for sequencing/entrance) -----
  useEffect(() => {
    const handleScroll = () => {
      const scrolled = window.scrollY;
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const progress = Math.min(scrolled / maxScroll, 1);
      setScrollProgress(progress);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Entrance transforms - tuned to scrollProgress ranges
  const getTransformFor = (index) => {
    // index: 'left' | 'center' | 'right'
    let enterStart = 0.08;
    if (index === "center") enterStart = 0.08;
    if (index === "left") enterStart = 0.25;
    if (index === "right") enterStart = 0.40;

    const fadeInDur = 0.15;
    if (scrollProgress < enterStart) return { translateY: 100, opacity: 0 };
    if (scrollProgress < enterStart + fadeInDur) {
      const p = (scrollProgress - enterStart) / fadeInDur;
      return { translateY: 100 - p * 100, opacity: p };
    }
    return { translateY: 0, opacity: 1 };
  };

  const centerVideo = getTransformFor("center");
  const leftVideo = getTransformFor("left");
  const rightVideo = getTransformFor("right");

  // Hover scale
  const getVideoScale = (id) => (hoveredVideo === id ? 1.035 : 1);

  // ----- Measure SVG text and compute mask box in screen pixels -----
  useEffect(() => {
    const computeMaskBox = () => {
      if (!svgTextRef.current) return;
      // getBBox works on SVG text nodes
      const bbox = svgTextRef.current.getBBox(); // in SVG user coords
      // Because our SVG will use viewBox equal to [0,0, vw, vh], the bbox coordinates
      // map directly to CSS pixels if the SVG's width/height equals viewport size.
      setMaskBox({
        x: bbox.x,
        y: bbox.y,
        width: bbox.width,
        height: bbox.height,
      });
    };

    computeMaskBox();
    window.addEventListener("resize", computeMaskBox);
    // Also recalc after fonts load (text metrics may change)
    document.fonts && document.fonts.ready.then(computeMaskBox).catch(() => {});
    return () => window.removeEventListener("resize", computeMaskBox);
  }, [/* no deps - re-run on resize/fonts */]);

  // ----- Visibility control and basic play/pause of videos -----
  useEffect(() => {
    const checkVisibility = () => {
      const control = (ref) => {
        if (!ref?.current) return;
        const rect = ref.current.getBoundingClientRect();
        const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
        try {
          if (isVisible) ref.current.play().catch(() => {});
          else ref.current.pause();
        } catch {}
      };
      control(leftVideoRef);
      control(centerVideoRef);
      control(rightVideoRef);
      control(leftMaskVideoRef);
      control(centerMaskVideoRef);
      control(rightMaskVideoRef);
    };

    checkVisibility();
    window.addEventListener("scroll", checkVisibility, { passive: true });
    window.addEventListener("resize", checkVisibility);
    return () => {
      window.removeEventListener("scroll", checkVisibility);
      window.removeEventListener("resize", checkVisibility);
    };
  }, []);

  // ----- Sync mask videos with main videos (time) -----
  useEffect(() => {
    const sync = (mainRef, maskRef) => {
      if (!mainRef?.current || !maskRef?.current) return () => {};
      const onTime = () => {
        try {
          if (Math.abs(maskRef.current.currentTime - mainRef.current.currentTime) > 0.05) {
            maskRef.current.currentTime = mainRef.current.currentTime;
          }
        } catch {}
      };
      const onPlayPause = () => {
        try {
          if (mainRef.current.paused) maskRef.current.pause();
          else maskRef.current.play().catch(() => {});
        } catch {}
      };
      mainRef.current.addEventListener("timeupdate", onTime);
      mainRef.current.addEventListener("play", onPlayPause);
      mainRef.current.addEventListener("pause", onPlayPause);
      return () => {
        try {
          mainRef.current.removeEventListener("timeupdate", onTime);
          mainRef.current.removeEventListener("play", onPlayPause);
          mainRef.current.removeEventListener("pause", onPlayPause);
        } catch {}
      };
    };

    const c1 = sync(leftVideoRef, leftMaskVideoRef);
    const c2 = sync(centerVideoRef, centerMaskVideoRef);
    const c3 = sync(rightVideoRef, rightMaskVideoRef);

    return () => {
      c1?.();
      c2?.();
      c3?.();
    };
  }, []);

  // text content and sizing (tweak fontSize to suit)
  const text = "CRAZYFAMES";
  const fontSize = 180; // tune for your layout

  // Text vertical motion after videos entrance
  const textStartProgress = 0.55;
  let textTranslateY = 150;
  if (scrollProgress >= textStartProgress) {
    const progressSinceStart = (scrollProgress - textStartProgress) / (1 - textStartProgress);
    textTranslateY = 150 - progressSinceStart * 250; // from 150 -> -100
  }
  const textOpacity = scrollProgress >= textStartProgress ? 1 : 0;

  // ----- Render -----
  return (
    <div className="bg-black text-white overflow-x-hidden relative">
      <div style={{ minHeight: "500vh", position: "relative" }}>
        {/* --- Visible video cards (left, center, right) --- */}
        <div className="fixed inset-0 flex items-center justify-center z-10 pointer-events-auto">
          {/* LEFT */}
          <motion.div
            className="absolute"
            style={{
              width: 280,
              height: 500,
              left: "10%",
              top: "50%",
              marginTop: "-250px",
              transform: `translateY(${leftVideo.translateY}%) scale(${getVideoScale("left")})`,
              opacity: leftVideo.opacity,
            }}
            onHoverStart={() => setHoveredVideo("left")}
            onHoverEnd={() => setHoveredVideo(null)}
            transition={{ duration: 0.6 }}
          >
            <video
              ref={leftVideoRef}
              src={leftVideoSrc}
              loop
              muted
              playsInline
              preload="auto"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                borderRadius: 20,
                boxShadow: "0 18px 40px rgba(0,0,0,0.6)",
              }}
            />
          </motion.div>

          {/* CENTER */}
          <motion.div
            className="absolute"
            style={{
              width: 350,
              height: 620,
              left: "50%",
              marginLeft: -175,
              top: "50%",
              marginTop: -310,
              transform: `translateY(${centerVideo.translateY}%) scale(${getVideoScale("center")})`,
              opacity: centerVideo.opacity,
            }}
            onHoverStart={() => setHoveredVideo("center")}
            onHoverEnd={() => setHoveredVideo(null)}
            transition={{ duration: 0.6 }}
          >
            <video
              ref={centerVideoRef}
              src={centerVideoSrc}
              loop
              muted
              playsInline
              preload="auto"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                borderRadius: 24,
                boxShadow: "0 24px 60px rgba(0,0,0,0.7)",
              }}
            />
          </motion.div>

          {/* RIGHT */}
          <motion.div
            className="absolute"
            style={{
              width: 280,
              height: 500,
              right: "10%",
              top: "50%",
              marginTop: -250,
              transform: `translateY(${rightVideo.translateY}%) scale(${getVideoScale("right")})`,
              opacity: rightVideo.opacity,
            }}
            onHoverStart={() => setHoveredVideo("right")}
            onHoverEnd={() => setHoveredVideo(null)}
            transition={{ duration: 0.6 }}
          >
            <video
              ref={rightVideoRef}
              src={rightVideoSrc}
              loop
              muted
              playsInline
              preload="auto"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                borderRadius: 20,
                boxShadow: "0 18px 40px rgba(0,0,0,0.6)",
              }}
            />
          </motion.div>
        </div>

        {/* --- Text + Mask Layer --- */}
        {/* The SVG sits full-viewport; text is centered. We compute bbox so mask uses userSpaceOnUse */}
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 20,
            pointerEvents: "none",
            opacity: textOpacity,
            transition: "opacity 0.35s ease",
          }}
        >
          <motion.div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: `translate(-50%, -50%) translateY(${textTranslateY}vh)`,
              width: "100vw",
              height: "100vh",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
            transition={{ ease: "easeOut", duration: 0.7 }}
          >
            <svg
              width="100vw"
              height="100vh"
              viewBox={`0 0 ${window.innerWidth || 1920} ${window.innerHeight || 1080}`}
              preserveAspectRatio="xMidYMid slice"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                {/* mask in user-space so we can precisely control where the text reveals */}
                <mask id="textMask" maskUnits="userSpaceOnUse">
                  {/* black everywhere (hidden) */}
                  <rect
                    x="0"
                    y="0"
                    width={window.innerWidth || 1920}
                    height={window.innerHeight || 1080}
                    fill="black"
                  />
                  {/* white text area will reveal the content underneath */}
                  <text
                    ref={svgTextRef}
                    x={(window.innerWidth || 1920) / 2}
                    y={(window.innerHeight || 1080) / 2}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={fontSize}
                    fontWeight="900"
                    letterSpacing={-8}
                    fontFamily="Impact, Arial Black, sans-serif"
                    fill="white"
                    style={{ paintOrder: "stroke" }}
                  >
                    {text}
                  </text>
                </mask>
              </defs>

              {/* Base white text (visible where no video is present) */}
              <text
                x={(window.innerWidth || 1920) / 2}
                y={(window.innerHeight || 1080) / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={fontSize}
                fontWeight="900"
                letterSpacing={-8}
                fontFamily="Impact, Arial Black, sans-serif"
                fill="white"
                style={{
                  filter: "drop-shadow(0 10px 20px rgba(0,0,0,0.45))",
                }}
              >
                {text}
              </text>

              {/* Masked video layer: we put videos inside a <foreignObject> and apply the mask */}
              <foreignObject
                x="0"
                y="0"
                width={window.innerWidth || 1920}
                height={window.innerHeight || 1080}
                mask="url(#textMask)"
              >
                <div
                  xmlns="http://www.w3.org/1999/xhtml"
                  style={{
                    width: "100%",
                    height: "100%",
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  {/* Masked LEFT video - same transforms/positions as visible one */}
                  <div
                    style={{
                      position: "absolute",
                      left: "10%",
                      top: "50%",
                      transform: `translateY(-50%) translateY(${leftVideo.translateY}%) scale(${getVideoScale(
                        "left"
                      )})`,
                      width: 280,
                      height: 500,
                      opacity: leftVideo.opacity,
                      transition: "all 0.7s ease-out",
                    }}
                  >
                    <video
                      ref={leftMaskVideoRef}
                      src={leftVideoSrc}
                      loop
                      muted
                      playsInline
                      preload="auto"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        borderRadius: 20,
                      }}
                    />
                  </div>

                  {/* Masked CENTER video */}
                  <div
                    style={{
                      position: "absolute",
                      left: "50%",
                      top: "50%",
                      transform: `translate(-50%, -50%) translateY(${centerVideo.translateY}%) scale(${getVideoScale(
                        "center"
                      )})`,
                      width: 350,
                      height: 620,
                      opacity: centerVideo.opacity,
                      transition: "all 0.7s ease-out",
                    }}
                  >
                    <video
                      ref={centerMaskVideoRef}
                      src={centerVideoSrc}
                      loop
                      muted
                      playsInline
                      preload="auto"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        borderRadius: 24,
                      }}
                    />
                  </div>

                  {/* Masked RIGHT video */}
                  <div
                    style={{
                      position: "absolute",
                      right: "10%",
                      top: "50%",
                      transform: `translateY(-50%) translateY(${rightVideo.translateY}%) scale(${getVideoScale(
                        "right"
                      )})`,
                      width: 280,
                      height: 500,
                      opacity: rightVideo.opacity,
                      transition: "all 0.7s ease-out",
                    }}
                  >
                    <video
                      ref={rightMaskVideoRef}
                      src={rightVideoSrc}
                      loop
                      muted
                      playsInline
                      preload="auto"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        borderRadius: 20,
                      }}
                    />
                  </div>
                </div>
              </foreignObject>
            </svg>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default HeroMaskedVideos;
