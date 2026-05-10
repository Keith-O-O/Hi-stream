import { useParams, useLocation } from "wouter";
import { useGetContent, useUpdateProgress, useFetchContentProgress } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, Play, Pause, Volume2, VolumeX, Maximize, Minimize, SkipForward, Settings, Loader2 } from "lucide-react";

const FALLBACK_VIDEO = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";

function formatTime(secs: number) {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = Math.floor(secs % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function Watch() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id, 10);
  const [, setLocation] = useLocation();
  const { activeProfileId } = useAuth();

  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const progressSaveTimer = useRef<NodeJS.Timeout | undefined>(undefined);
  const hideControlsTimer = useRef<NodeJS.Timeout | undefined>(undefined);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showSkipIntro, setShowSkipIntro] = useState(false);
  const [buffering, setBuffering] = useState(false);

  const { data: content } = useGetContent(id, { query: { enabled: !!id, queryKey: ["/api/content", id] } });
  const { data: savedProgress } = useFetchContentProgress(id, { query: { enabled: !!id, queryKey: ["/api/progress", id] } });
  const updateProgress = useUpdateProgress();

  const videoUrl = content?.videoUrl ?? FALLBACK_VIDEO;

  // Start from saved position
  useEffect(() => {
    if (savedProgress && savedProgress.position > 10 && videoRef.current) {
      videoRef.current.currentTime = savedProgress.position;
    }
  }, [savedProgress, videoUrl]);

  // Save progress every 10s
  const saveProgress = useCallback(() => {
    if (!activeProfileId || !videoRef.current || duration === 0) return;
    updateProgress.mutate({
      contentId: id,
      data: {
        profileId: activeProfileId,
        position: Math.floor(videoRef.current.currentTime),
        duration: Math.floor(duration),
      },
    });
  }, [activeProfileId, id, duration]);

  useEffect(() => {
    if (playing) {
      progressSaveTimer.current = setInterval(saveProgress, 10000);
    } else {
      clearInterval(progressSaveTimer.current);
    }
    return () => clearInterval(progressSaveTimer.current);
  }, [playing, saveProgress]);

  // Save on unmount
  useEffect(() => {
    return () => {
      saveProgress();
    };
  }, [saveProgress]);

  // Show skip intro for first 90s
  useEffect(() => {
    setShowSkipIntro(currentTime > 5 && currentTime < 90);
  }, [currentTime]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (playing) { videoRef.current.pause(); setPlaying(false); }
    else { videoRef.current.play(); setPlaying(true); }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const t = Number(e.target.value);
    if (videoRef.current) videoRef.current.currentTime = t;
    setCurrentTime(t);
  };

  const handleVolume = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Number(e.target.value);
    setVolume(v);
    if (videoRef.current) videoRef.current.volume = v;
    setMuted(v === 0);
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const newMuted = !muted;
    videoRef.current.muted = newMuted;
    setMuted(newMuted);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen();
      setFullscreen(true);
    } else {
      document.exitFullscreen();
      setFullscreen(false);
    }
  };

  const changeSpeed = (speed: number) => {
    setPlaybackRate(speed);
    if (videoRef.current) videoRef.current.playbackRate = speed;
    setShowSpeedMenu(false);
  };

  const skipIntro = () => {
    if (videoRef.current) videoRef.current.currentTime = 90;
  };

  const showControlsTemp = () => {
    setShowControls(true);
    clearTimeout(hideControlsTimer.current);
    hideControlsTimer.current = setTimeout(() => {
      if (playing) setShowControls(false);
    }, 3000);
  };

  return (
    <div
      ref={containerRef}
      className="relative w-screen h-screen bg-black overflow-hidden"
      onMouseMove={showControlsTemp}
      onClick={togglePlay}
      data-testid="page-watch"
    >
      {buffering && (
        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
          <Loader2 className="h-12 w-12 animate-spin text-white/70" />
        </div>
      )}

      <video
        ref={videoRef}
        src={videoUrl}
        className="w-full h-full object-contain"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onWaiting={() => setBuffering(true)}
        onPlaying={() => setBuffering(false)}
        data-testid="video-player"
      />

      <AnimatePresence>
        {showControls && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top bar */}
            <div className="flex items-center gap-4 px-6 pt-6 pb-2 bg-gradient-to-b from-black/80 to-transparent">
              <button
                data-testid="button-back-watch"
                onClick={() => { saveProgress(); window.history.back(); }}
                className="flex items-center gap-2 text-white/80 hover:text-white text-sm transition-colors"
              >
                <ChevronLeft className="h-5 w-5" />
                Back
              </button>
              {content && (
                <div className="ml-2">
                  <p className="text-white font-semibold text-sm">{content.title}</p>
                </div>
              )}
            </div>

            {/* Skip Intro */}
            <div className="flex-1" />
            <AnimatePresence>
              {showSkipIntro && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="absolute right-8 bottom-32"
                >
                  <button
                    data-testid="button-skip-intro"
                    onClick={skipIntro}
                    className="px-4 py-2 border border-white/60 bg-black/60 text-white text-sm font-medium hover:bg-white/20 transition-colors rounded"
                  >
                    Skip Intro
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Bottom controls */}
            <div className="px-6 pb-6 pt-2 bg-gradient-to-t from-black/80 to-transparent">
              {/* Seek bar */}
              <div className="mb-3 flex items-center gap-3">
                <span className="text-white/80 text-xs tabular-nums">{formatTime(currentTime)}</span>
                <div className="flex-1 relative group/seek">
                  <input
                    data-testid="input-seek"
                    type="range"
                    min={0}
                    max={duration || 100}
                    value={currentTime}
                    onChange={handleSeek}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full h-1 rounded-full appearance-none cursor-pointer bg-white/30 accent-primary"
                    style={{
                      background: `linear-gradient(to right, hsl(270 72% 60%) ${(currentTime / (duration || 1)) * 100}%, rgba(255,255,255,0.3) 0%)`,
                    }}
                  />
                </div>
                <span className="text-white/80 text-xs tabular-nums">{formatTime(duration)}</span>
              </div>

              {/* Buttons row */}
              <div className="flex items-center gap-4">
                <button data-testid="button-play-pause" onClick={togglePlay} className="text-white hover:text-white/80 transition-colors">
                  {playing ? <Pause className="h-6 w-6 fill-white" /> : <Play className="h-6 w-6 fill-white" />}
                </button>

                {/* Volume */}
                <div className="flex items-center gap-2">
                  <button data-testid="button-mute" onClick={toggleMute} className="text-white/80 hover:text-white">
                    {muted || volume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                  </button>
                  <input
                    data-testid="input-volume"
                    type="range"
                    min={0}
                    max={1}
                    step={0.1}
                    value={muted ? 0 : volume}
                    onChange={handleVolume}
                    onClick={(e) => e.stopPropagation()}
                    className="w-20 h-1 accent-white cursor-pointer hidden sm:block"
                  />
                </div>

                <div className="flex-1" />

                {/* Playback speed */}
                <div className="relative">
                  <button
                    data-testid="button-speed"
                    onClick={(e) => { e.stopPropagation(); setShowSpeedMenu(!showSpeedMenu); }}
                    className="flex items-center gap-1 text-white/80 hover:text-white text-xs font-medium transition-colors"
                  >
                    <Settings className="h-4 w-4" />
                    <span>{playbackRate}x</span>
                  </button>
                  <AnimatePresence>
                    {showSpeedMenu && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute bottom-8 right-0 bg-black/90 border border-white/10 rounded-lg overflow-hidden w-24"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {[0.5, 0.75, 1, 1.25, 1.5, 2].map((speed) => (
                          <button
                            key={speed}
                            data-testid={`button-speed-${speed}`}
                            onClick={() => changeSpeed(speed)}
                            className={`block w-full text-left px-3 py-1.5 text-xs hover:bg-white/10 transition-colors ${playbackRate === speed ? "text-primary" : "text-white/80"}`}
                          >
                            {speed}x {speed === 1 ? "(Normal)" : ""}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <button data-testid="button-fullscreen" onClick={toggleFullscreen} className="text-white/80 hover:text-white transition-colors">
                  {fullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
