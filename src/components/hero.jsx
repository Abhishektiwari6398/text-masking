import React, { useEffect, useRef, useState } from "react";

const ScrollVideoPage = () => {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [hoveredVideo, setHoveredVideo] = useState(null);
  const containerRef = useRef(null);
  const leftVideoRef = useRef(null);
  const centerVideoRef = useRef(null);
  const rightVideoRef = useRef(null);
  const leftMaskVideoRef = useRef(null);
  const centerMaskVideoRef = useRef(null);
  const rightMaskVideoRef = useRef(null);

  const centerVideoSrc = "/videos/1.mp4";
  const leftVideoSrc = "/videos/2.mp4";
  const rightVideoSrc = "/videos/3.mp4";

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;
      const scrolled = window.scrollY;
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const progress = Math.min(scrolled / maxScroll, 1);
      setScrollProgress(progress);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Video entrance animations
  const getCenterVideoTransform = () => {
    if (scrollProgress < 0.1) return { translateY: 100, opacity: 0 };
    if (scrollProgress < 0.25) {
      const p = (scrollProgress - 0.1) / 0.15;
      return { translateY: 100 - p * 100, opacity: p };
    }
    return { translateY: 0, opacity: 1 };
  };
  
  const getLeftVideoTransform = () => {
    if (scrollProgress < 0.25) return { translateY: 100, opacity: 0 };
    if (scrollProgress < 0.4) {
      const p = (scrollProgress - 0.25) / 0.15;
      return { translateY: 100 - p * 100, opacity: p };
    }
    return { translateY: 0, opacity: 1 };
  };
  
  const getRightVideoTransform = () => {
    if (scrollProgress < 0.4) return { translateY: 100, opacity: 0 };
    if (scrollProgress < 0.55) {
      const p = (scrollProgress - 0.4) / 0.15;
      return { translateY: 100 - p * 100, opacity: p };
    }
    return { translateY: 0, opacity: 1 };
  };

  const centerVideo = getCenterVideoTransform();
  const leftVideo = getLeftVideoTransform();
  const rightVideo = getRightVideoTransform();

  const getVideoScale = (id) => (hoveredVideo === id ? 1.04 : 1);

  // Text continuously moves after all videos load (55% onwards)
  const textStartProgress = 0.55;
  
  // Calculate continuous movement - bottom se top tak (improved smooth scrolling)
  let textTranslateY = 150; // Start from way below screen
  if (scrollProgress >= textStartProgress) {
    const progressSinceStart = scrollProgress - textStartProgress;
    // Smooth continuous scroll from 150vh to -100vh
    textTranslateY = 150 - (progressSinceStart / (1 - textStartProgress)) * 250;
  }
  
  const textOpacity = scrollProgress >= textStartProgress ? 1 : 0;

  const text = "CRAZYFAMES";

  // Check if videos are visible on screen
  useEffect(() => {
    const checkVisibility = () => {
      const checkAndControl = (ref, maskRef) => {
        if (ref.current) {
          const rect = ref.current.getBoundingClientRect();
          const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
          
          if (isVisible) {
            ref.current.play().catch(() => {});
            if (maskRef && maskRef.current) {
              maskRef.current.play().catch(() => {});
            }
          } else {
            ref.current.pause();
            if (maskRef && maskRef.current) {
              maskRef.current.pause();
            }
          }
        }
      };

      checkAndControl(leftVideoRef, leftMaskVideoRef);
      checkAndControl(centerVideoRef, centerMaskVideoRef);
      checkAndControl(rightVideoRef, rightMaskVideoRef);
    };

    checkVisibility();
    window.addEventListener("scroll", checkVisibility);
    window.addEventListener("resize", checkVisibility);

    return () => {
      window.removeEventListener("scroll", checkVisibility);
      window.removeEventListener("resize", checkVisibility);
    };
  }, []);

  // Sync mask videos with main videos (improved synchronization)
  useEffect(() => {
    const syncVideos = (mainRef, maskRef) => {
      if (mainRef.current && maskRef.current) {
        const syncTime = () => {
          if (Math.abs(maskRef.current.currentTime - mainRef.current.currentTime) > 0.1) {
            maskRef.current.currentTime = mainRef.current.currentTime;
          }
        };
        
        const syncPlayback = () => {
          if (mainRef.current.paused && !maskRef.current.paused) {
            maskRef.current.pause();
          } else if (!mainRef.current.paused && maskRef.current.paused) {
            maskRef.current.play().catch(() => {});
          }
        };

        mainRef.current.addEventListener("timeupdate", syncTime);
        mainRef.current.addEventListener("play", syncPlayback);
        mainRef.current.addEventListener("pause", syncPlayback);
        
        return () => {
          if (mainRef.current) {
            mainRef.current.removeEventListener("timeupdate", syncTime);
            mainRef.current.removeEventListener("play", syncPlayback);
            mainRef.current.removeEventListener("pause", syncPlayback);
          }
        };
      }
    };

    const cleanup1 = syncVideos(leftVideoRef, leftMaskVideoRef);
    const cleanup2 = syncVideos(centerVideoRef, centerMaskVideoRef);
    const cleanup3 = syncVideos(rightVideoRef, rightMaskVideoRef);

    return () => {
      cleanup1?.();
      cleanup2?.();
      cleanup3?.();
    };
  }, []);

  return (
    <div ref={containerRef} className="bg-black text-white overflow-x-hidden relative">
      <div className="relative min-h-[500vh]">
        {/* Fixed container for videos */}
        <div className="fixed inset-0 flex items-center justify-center z-10">
          {/* Left Video */}
          <div
            className="absolute transition-all duration-700 ease-out pointer-events-auto"
            style={{
              transform: `translateY(${leftVideo.translateY}%) scale(${getVideoScale("left")})`,
              opacity: leftVideo.opacity,
              width: "280px",
              height: "500px",
              left: "10%",
              top: "50%",
              marginTop: "-250px",
            }}
            onMouseEnter={() => setHoveredVideo("left")}
            onMouseLeave={() => setHoveredVideo(null)}
          >
            <video
              ref={leftVideoRef}
              src={leftVideoSrc}
              loop
              muted
              playsInline
              style={{
                width: "280px",
                height: "500px",
                objectFit: "cover",
                borderRadius: "20px",
                boxShadow: "0 25px 50px rgba(0,0,0,0.7)",
              }}
            />
          </div>

          {/* Center Video */}
          <div
            className="absolute transition-all duration-700 ease-out pointer-events-auto"
            style={{
              transform: `translateY(${centerVideo.translateY}%) scale(${getVideoScale("center")})`,
              opacity: centerVideo.opacity,
              width: "350px",
              height: "620px",
              left: "50%",
              marginLeft: "-175px",
              top: "50%",
              marginTop: "-310px",
            }}
            onMouseEnter={() => setHoveredVideo("center")}
            onMouseLeave={() => setHoveredVideo(null)}
          >
            <video
              ref={centerVideoRef}
              src={centerVideoSrc}
              loop
              muted
              playsInline
              style={{
                width: "350px",
                height: "620px",
                objectFit: "cover",
                borderRadius: "24px",
                boxShadow: "0 30px 60px rgba(0,0,0,0.8)",
              }}
            />
          </div>

          {/* Right Video */}
          <div
            className="absolute transition-all duration-700 ease-out pointer-events-auto"
            style={{
              transform: `translateY(${rightVideo.translateY}%) scale(${getVideoScale("right")})`,
              opacity: rightVideo.opacity,
              width: "280px",
              height: "500px",
              right: "10%",
              top: "50%",
              marginTop: "-200px",
            }}
            onMouseEnter={() => setHoveredVideo("right")}
            onMouseLeave={() => setHoveredVideo(null)}
          >
            <video
              ref={rightVideoRef}
              src={rightVideoSrc}
              loop
              muted
              playsInline
              style={{
                width: "280px",
                height: "500px",
                objectFit: "cover",
                borderRadius: "20px",
                boxShadow: "0 25px 50px rgba(0,0,0,0.7)",
              }}
            />
          </div>
        </div>

        {/* Enhanced Text with Video Masking - 4K Quality */}
        {scrollProgress >= textStartProgress && (
          <div
            className="fixed inset-0 pointer-events-none z-20"
            style={{
              opacity: textOpacity,
              willChange: "transform",
            }}
          >
            <div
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
            >
              <svg
                viewBox="0 0 2000 1000"
                xmlns="http://www.w3.org/2000/svg"
                style={{ 
                  width: "100vw",
                  height: "100vh",
                  position: "absolute",
                  top: 0,
                  left: 0,
                }}
                preserveAspectRatio="xMidYMid slice"
              >
                <defs>
                  {/* High quality text mask */}
                  <mask id="textMask">
                    <rect width="2000" height="1000" fill="black" />
                    <text
                      x="1000"
                      y="500"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="white"
                      fontSize="280"
                      fontWeight="900"
                      letterSpacing="-10"
                      fontFamily="Impact, Arial Black, sans-serif"
                    >
                      {text}
                    </text>
                  </mask>

                  {/* Clip path for crisp edges */}
                  <clipPath id="textClip">
                    <text
                      x="1000"
                      y="500"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="280"
                      fontWeight="900"
                      letterSpacing="-10"
                      fontFamily="Impact, Arial Black, sans-serif"
                    >
                      {text}
                    </text>
                  </clipPath>
                </defs>

                {/* Base white text - ye dikhega jahan video nahi hai */}
                <text
                  x="1000"
                  y="500"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="white"
                  fontSize="280"
                  fontWeight="900"
                  letterSpacing="-10"
                  fontFamily="Impact, Arial Black, sans-serif"
                  style={{
                    filter: "drop-shadow(0 8px 16px rgba(0,0,0,0.3))",
                  }}
                >
                  {text}
                </text>

                {/* Videos masked by text - HIGH QUALITY */}
                <foreignObject
                  x="0"
                  y="0"
                  width="2000"
                  height="1000"
                  mask="url(#textMask)"
                  clipPath="url(#textClip)"
                >
                  <div
                    xmlns="http://www.w3.org/1999/xhtml"
                    style={{
                      width: "100vw",
                      height: "100vh",
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    {/* Left Video for masking */}
                    <div
                      style={{
                        position: "absolute",
                        left: "10%",
                        top: "50%",
                        transform: `translateY(-50%) translateY(${leftVideo.translateY}%) scale(${getVideoScale("left")})`,
                        width: "280px",
                        height: "500px",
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
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          borderRadius: "20px",
                        }}
                      />
                    </div>

                    {/* Center Video for masking */}
                    <div
                      style={{
                        position: "absolute",
                        left: "50%",
                        top: "50%",
                        transform: `translate(-50%, -50%) translateY(${centerVideo.translateY}%) scale(${getVideoScale("center")})`,
                        width: "350px",
                        height: "620px",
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
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          borderRadius: "24px",
                        }}
                      />
                    </div>

                    {/* Right Video for masking */}
                    <div
                      style={{
                        position: "absolute",
                        right: "10%",
                        top: "50%",
                        transform: `translateY(-50%) translateY(${rightVideo.translateY}%) scale(${getVideoScale("right")})`,
                        width: "280px",
                        height: "500px",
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
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          borderRadius: "20px",
                        }}
                      />
                    </div>
                  </div>
                </foreignObject>
              </svg>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ScrollVideoPage;