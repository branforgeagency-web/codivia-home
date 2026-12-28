import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion'
import { FaCompress, FaExpand, FaPause, FaPlay, FaVolumeMute, FaVolumeUp } from 'react-icons/fa'
import { MaskLines, Magnetic, Reveal, SceneSlot, SectionLabel } from '../ui.jsx'

// Set VITE_WALKTHROUGH_VIDEO_URL (Amplify env var) to swap the video without a code change.
const VIDEO_URL =
  import.meta.env.VITE_WALKTHROUGH_VIDEO_URL || '/demo-walkthrough.mp4'
const POSTER_URL = '/demo-walkthrough-poster.jpg'

const CHAPTERS = ['Account summary', 'Coding validation', 'Claim edits', 'Final codes']

const formatTime = (seconds) => {
  if (!Number.isFinite(seconds)) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

// Round "play" badge with text running around its edge.
function PlayBadge({ onClick }) {
  return (
    <Magnetic strength={0.35}>
      <button
        type="button"
        onClick={onClick}
        aria-label="Play the walkthrough video"
        data-cursor="Play"
        className="group relative flex h-36 w-36 items-center justify-center rounded-full sm:h-44 sm:w-44"
      >
        <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full animate-[spin_14s_linear_infinite]" aria-hidden="true">
          <defs>
            <path id="walkthrough-ring" d="M100,100 m-82,0 a82,82 0 1,1 164,0 a82,82 0 1,1 -164,0" />
          </defs>
          <text className="fill-bone/80 text-[15px] font-medium uppercase tracking-[0.42em]">
            <textPath href="#walkthrough-ring">Watch the walkthrough • Watch the walkthrough •</textPath>
          </text>
        </svg>
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-accent text-white shadow-[0_18px_50px_rgba(242,103,34,0.55)] transition-transform duration-500 group-hover:scale-110 sm:h-24 sm:w-24">
          <FaPlay className="ml-1 h-6 w-6 sm:h-7 sm:w-7" />
        </span>
      </button>
    </Magnetic>
  )
}

export default function Walkthrough() {
  const sectionRef = useRef(null)
  const frameRef = useRef(null)
  const videoRef = useRef(null)
  const barRef = useRef(null)

  const [started, setStarted] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [fullscreen, setFullscreen] = useState(false)
  const [controlsShown, setControlsShown] = useState(true)
  const [failed, setFailed] = useState(false)
  const hideTimer = useRef(null)

  // The player opens up from a card into a wide frame as it scrolls into view.
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start end', 'center center'] })
  // ...and turns upright like a screen being lifted, from lying back to facing you.
  const scale = useTransform(scrollYProgress, [0.15, 1], [0.78, 1])
  const radius = useTransform(scrollYProgress, [0.15, 1], [48, 28])
  const rotateX = useTransform(scrollYProgress, [0.15, 1], [38, 0])
  const y = useTransform(scrollYProgress, [0.15, 1], [80, 0])
  const turned = useTransform(scrollYProgress, [0.15, 1], [0.35, 0])

  // Pause when the player scrolls out of view.
  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting && videoRef.current && !videoRef.current.paused) videoRef.current.pause()
      },
      { threshold: 0.15 },
    )
    observer.observe(frame)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === frameRef.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  useEffect(() => () => clearTimeout(hideTimer.current), [])

  const nudgeControls = () => {
    setControlsShown(true)
    clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) setControlsShown(false)
    }, 2200)
  }

  const play = () => {
    const video = videoRef.current
    if (!video || failed) return
    setStarted(true)
    video.play().catch(() => {})
    nudgeControls()
  }

  const togglePlay = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) play()
    else video.pause()
  }

  const toggleMute = () => {
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    setMuted(video.muted)
  }

  const toggleFullscreen = () => {
    const frame = frameRef.current
    const video = videoRef.current
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
    } else if (frame?.requestFullscreen) {
      frame.requestFullscreen().catch(() => {})
    } else if (video?.webkitEnterFullscreen) {
      video.webkitEnterFullscreen() // iPhone Safari
    }
  }

  const seekFromPointer = (event) => {
    const bar = barRef.current
    const video = videoRef.current
    if (!bar || !video || !duration) return
    const box = bar.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
    video.currentTime = ratio * duration
    setTime(video.currentTime)
  }

  const onBarDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    seekFromPointer(event)
  }
  const onBarMove = (event) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) seekFromPointer(event)
  }

  const onKey = (event) => {
    if (event.target !== frameRef.current) return
    if (event.key === ' ' || event.key === 'k') {
      event.preventDefault()
      togglePlay()
    } else if (event.key === 'm') toggleMute()
    else if (event.key === 'f') toggleFullscreen()
  }

  const progress = duration ? (time / duration) * 100 : 0
  const showControls = started && (controlsShown || !playing)

  return (
    <section id="walkthrough" ref={sectionRef} className="relative py-24 sm:py-36">
      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-10">
        <div className="flex flex-col justify-between gap-10 lg:flex-row lg:items-center">
          <div>
            <SectionLabel index="03">Walkthrough</SectionLabel>
            <h2 className="mt-8 text-[clamp(2.4rem,5vw,4.5rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-bone">
              <MaskLines lines={['See how it works,', <>start <span className="font-serif-display text-accent">to finish.</span></>]} />
            </h2>
            <Reveal className="mt-6 max-w-md text-bone/60">
              A guided tour of a real EHR coding workflow — account summary, coding validation checks, claim edits and final
              codes — exactly as you&rsquo;ll see it on the job.
            </Reveal>
          </div>
          {/* the 3D tablet sits here */}
          <SceneSlot name="walkthrough" className="w-full max-w-[18rem] sm:max-w-xs lg:mr-8 lg:w-[20rem] lg:max-w-none" />
        </div>

        <motion.div
          ref={frameRef}
          tabIndex={0}
          onKeyDown={onKey}
          onPointerMove={started ? nudgeControls : undefined}
          data-cursor={failed ? undefined : started ? (playing ? 'Pause' : 'Play') : 'Play'}
          style={{ scale, borderRadius: radius, rotateX, y, transformPerspective: 1600, transformOrigin: '50% 100%' }}
          className={`group relative mt-16 aspect-video w-full overflow-hidden border border-bone/10 bg-[radial-gradient(ellipse_at_50%_40%,#2a1408,#0A0908_70%)] shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)] outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            fullscreen ? '!rounded-none border-0' : ''
          } ${showControls || !started ? '' : 'cursor-none'}`}
        >
          <video
            ref={videoRef}
            src={VIDEO_URL}
            poster={POSTER_URL}
            preload="metadata"
            playsInline
            muted={muted}
            onClick={started ? togglePlay : play}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onError={() => {
              setFailed(true)
              setStarted(false)
            }}
            onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
            onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
            className="h-full w-full object-cover"
          />

          {/* sheen while the screen is still tilted back */}
          <motion.div
            aria-hidden="true"
            style={{ opacity: turned }}
            className="pointer-events-none absolute inset-0 z-[1] bg-[linear-gradient(180deg,rgba(255,255,255,0.35),transparent_45%)]"
          />

          {/* Cover shown before the first play */}
          <AnimatePresence>
            {!started && (
              <motion.div
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6 }}
                className="absolute inset-0 flex items-center justify-center"
                onClick={play}
              >
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/60 to-black/55" />
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(242,103,34,0.18),transparent_60%)]" />
                {failed ? (
                  <div className="relative max-w-sm px-6 text-center">
                    <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-accent">Coming soon</p>
                    <p className="mt-3 text-bone/70">The walkthrough video is being updated. Meanwhile, try a real chart below.</p>
                  </div>
                ) : (
                  <div className="relative" onClick={(event) => event.stopPropagation()}>
                    <PlayBadge onClick={play} />
                  </div>
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-8">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-accent">Product tour</p>
                    <p className="mt-2 text-xl font-semibold tracking-tight text-bone sm:text-3xl">Codivia, in one walkthrough</p>
                  </div>
                  <ol className="hidden flex-wrap gap-2 md:flex">
                    {CHAPTERS.map((chapter, i) => (
                      <li key={chapter} className="rounded-full border border-bone/15 bg-black/40 px-3 py-1.5 text-xs text-bone/70 backdrop-blur-md">
                        <span className="mr-1.5 font-mono text-accent">0{i + 1}</span>
                        {chapter}
                      </li>
                    ))}
                  </ol>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Big pause indicator when stopped mid-way */}
          <AnimatePresence>
            {started && !playing && (
              <motion.button
                type="button"
                onClick={play}
                aria-label="Resume the video"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.2 }}
                transition={{ duration: 0.3 }}
                className="absolute left-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-accent text-white shadow-[0_18px_50px_rgba(242,103,34,0.55)]"
              >
                <FaPlay className="ml-1 h-6 w-6" />
              </motion.button>
            )}
          </AnimatePresence>

          {/* Controls */}
          <AnimatePresence>
            {showControls && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                transition={{ duration: 0.3 }}
                className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/75 to-transparent px-4 pb-4 pt-20 sm:px-8 sm:pb-6"
              >
                <div
                  ref={barRef}
                  role="slider"
                  aria-label="Seek"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(duration)}
                  aria-valuenow={Math.round(time)}
                  tabIndex={0}
                  onPointerDown={onBarDown}
                  onPointerMove={onBarMove}
                  onKeyDown={(event) => {
                    const video = videoRef.current
                    if (!video) return
                    if (event.key === 'ArrowRight') video.currentTime = Math.min(duration, video.currentTime + 5)
                    if (event.key === 'ArrowLeft') video.currentTime = Math.max(0, video.currentTime - 5)
                  }}
                  className="group/bar relative flex h-5 cursor-pointer touch-none items-center"
                >
                  <div className="h-[3px] w-full overflow-hidden rounded-full bg-bone/20 transition-[height] group-hover/bar:h-[5px]">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${progress}%` }} />
                  </div>
                  <span
                    className="absolute h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-bone shadow-[0_0_0_4px_rgba(242,103,34,0.35)]"
                    style={{ left: `${progress}%` }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between gap-4 text-bone">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label={playing ? 'Pause' : 'Play'}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-bone text-charcoal transition hover:bg-accent hover:text-white"
                    >
                      {playing ? <FaPause className="h-3.5 w-3.5" /> : <FaPlay className="ml-0.5 h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={muted ? 'Unmute' : 'Mute'}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-bone/20 bg-black/30 backdrop-blur-md transition hover:border-accent hover:text-accent"
                    >
                      {muted ? <FaVolumeMute className="h-4 w-4" /> : <FaVolumeUp className="h-4 w-4" />}
                    </button>
                    <span className="ml-1 font-mono text-xs tabular-nums text-bone">
                      {formatTime(time)} <span className="text-bone/60">/ {formatTime(duration)}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="hidden font-mono text-[11px] uppercase tracking-[0.25em] text-bone/40 sm:inline">Codivia walkthrough</span>
                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      aria-label={fullscreen ? 'Exit full screen' : 'Full screen'}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-bone/20 bg-black/30 backdrop-blur-md transition hover:border-accent hover:text-accent"
                    >
                      {fullscreen ? <FaCompress className="h-3.5 w-3.5" /> : <FaExpand className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  )
}
