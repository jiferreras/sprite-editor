import { useState, useEffect, useRef, useCallback } from 'react';
import { useSpriteStore } from '../../store/spriteStore';
import type { Animation } from '../../types';
import styles from '../../styles/AnimationsTab.module.css';

interface AnimationPlayerProps {
  animation: Animation;
}

function AnimationPlayer({ animation }: AnimationPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(true);
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
  const { setSelectedFrameIds, selectedFrameIds, moveFrames, duplicateFrames } = useSpriteStore();
  
  const frameTimeRef = useRef(0);
  const lastTimeRef = useRef(0);
  const animationFrameRef = useRef<number | null>(null);

  // Calculate frame duration in milliseconds
  const getFrameDuration = useCallback((frameIndex: number) => {
    if (animation.frames.length === 0) return 1000;
    const frame = animation.frames[frameIndex];
    if (!frame) return 1000;
    // Duration in frames * (1000ms / fps)
    return (frame.duration * 1000) / animation.fps;
  }, [animation.frames, animation.fps]);

  // Start/stop animation loop using refs for the animation function
  useEffect(() => {
    if (!isPlaying || animation.frames.length === 0) {
      return;
    }

    lastTimeRef.current = 0;
    frameTimeRef.current = 0;
    let currentIndex = currentFrameIndex;

    const animate = (timestamp: number) => {
      if (lastTimeRef.current === 0) {
        lastTimeRef.current = timestamp;
      }

      const deltaTime = timestamp - lastTimeRef.current;
      lastTimeRef.current = timestamp;
      frameTimeRef.current += deltaTime;

      const frameDuration = getFrameDuration(currentIndex);

      if (frameTimeRef.current >= frameDuration) {
        frameTimeRef.current = 0;
        
        const nextIndex = currentIndex + 1;
        if (nextIndex >= animation.frames.length) {
          if (isLooping) {
            currentIndex = 0;
            setCurrentFrameIndex(0);
          } else {
            setIsPlaying(false);
            return;
          }
        } else {
          currentIndex = nextIndex;
          setCurrentFrameIndex(nextIndex);
        }
      }

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, animation.frames.length, isLooping, getFrameDuration, currentFrameIndex]);

  // Update selected frame when current frame changes during playback
  useEffect(() => {
    if (isPlaying && animation.frames[currentFrameIndex]) {
      setSelectedFrameIds([animation.frames[currentFrameIndex].id]);
    }
  }, [currentFrameIndex, isPlaying, animation.frames, setSelectedFrameIds]);

  // Reset when animation changes
  useEffect(() => {
    queueMicrotask(() => {
      setCurrentFrameIndex(0);
      setIsPlaying(false);
    });
  }, [animation.id]);

  // Sync currentFrameIndex with selection when not playing
  useEffect(() => {
    if (!isPlaying && selectedFrameIds.length > 0) {
      const selectedIndex = animation.frames.findIndex(f => f.id === selectedFrameIds[0]);
      if (selectedIndex !== -1 && selectedIndex !== currentFrameIndex) {
        queueMicrotask(() => setCurrentFrameIndex(selectedIndex));
      }
    }
  }, [selectedFrameIds, animation.frames, isPlaying, currentFrameIndex]);

  const handlePlay = () => {
    if (animation.frames.length === 0) return;
    setIsPlaying(true);
  };

  const handlePause = () => {
    setIsPlaying(false);
  };

  const handleStop = () => {
    setIsPlaying(false);
    setCurrentFrameIndex(0);
    frameTimeRef.current = 0;
    if (animation.frames[0]) {
      setSelectedFrameIds([animation.frames[0].id]);
    }
  };

  const toggleLoop = () => {
    setIsLooping(!isLooping);
  };

  const handlePrevFrame = useCallback(() => {
    if (animation.frames.length === 0) return;
    const newIndex = currentFrameIndex > 0 ? currentFrameIndex - 1 : animation.frames.length - 1;
    setCurrentFrameIndex(newIndex);
    setSelectedFrameIds([animation.frames[newIndex].id]);
  }, [animation.frames, currentFrameIndex, setSelectedFrameIds]);

  const handleNextFrame = useCallback(() => {
    if (animation.frames.length === 0) return;
    const newIndex = currentFrameIndex < animation.frames.length - 1 ? currentFrameIndex + 1 : 0;
    setCurrentFrameIndex(newIndex);
    setSelectedFrameIds([animation.frames[newIndex].id]);
  }, [animation.frames, currentFrameIndex, setSelectedFrameIds]);

  const togglePlayPause = useCallback(() => {
    if (animation.frames.length === 0) return;
    setIsPlaying(prev => !prev);
  }, [animation.frames.length]);

  const handleFirstFrame = useCallback(() => {
    if (animation.frames.length === 0) return;
    setCurrentFrameIndex(0);
    setSelectedFrameIds([animation.frames[0].id]);
  }, [animation.frames, setSelectedFrameIds]);

  const handleLastFrame = useCallback(() => {
    if (animation.frames.length === 0) return;
    const lastIndex = animation.frames.length - 1;
    setCurrentFrameIndex(lastIndex);
    setSelectedFrameIds([animation.frames[lastIndex].id]);
  }, [animation.frames, setSelectedFrameIds]);

  const handleMoveFramesBack = useCallback(() => {
    if (selectedFrameIds.length === 0) return;
    moveFrames(animation.id, selectedFrameIds, 'back');
  }, [animation.id, selectedFrameIds, moveFrames]);

  const handleMoveFramesForward = useCallback(() => {
    if (selectedFrameIds.length === 0) return;
    moveFrames(animation.id, selectedFrameIds, 'forward');
  }, [animation.id, selectedFrameIds, moveFrames]);

  const handleDuplicateFrames = useCallback(() => {
    if (selectedFrameIds.length === 0) return;
    duplicateFrames(animation.id, selectedFrameIds);
  }, [animation.id, selectedFrameIds, duplicateFrames]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          togglePlayPause();
          break;
        case 'Comma':
          e.preventDefault();
          if (e.shiftKey) {
            // Shift+, = move frames back
            handleMoveFramesBack();
          } else if (!isPlaying) {
            handlePrevFrame();
          }
          break;
        case 'Period':
          e.preventDefault();
          if (e.shiftKey) {
            // Shift+. = move frames forward
            handleMoveFramesForward();
          } else if (!isPlaying) {
            handleNextFrame();
          }
          break;
        case 'BracketLeft':
          e.preventDefault();
          if (!isPlaying) {
            handleFirstFrame();
          }
          break;
        case 'BracketRight':
          e.preventDefault();
          if (!isPlaying) {
            handleLastFrame();
          }
          break;
        case 'KeyD':
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            handleDuplicateFrames();
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlayPause, handlePrevFrame, handleNextFrame, handleFirstFrame, handleLastFrame, handleMoveFramesBack, handleMoveFramesForward, handleDuplicateFrames, isPlaying]);

  const hasFrames = animation.frames.length > 0;

  return (
    <div className={styles.playerControls}>
      <button
        className={styles.playerBtn}
        onClick={handlePrevFrame}
        disabled={!hasFrames || isPlaying}
        title="Previous Frame (,)"
      >
        ⏮
      </button>
      <button
        className={styles.playerBtn}
        onClick={isPlaying ? handlePause : handlePlay}
        disabled={!hasFrames}
        title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
      >
        {isPlaying ? '⏸' : '▶'}
      </button>
      <button
        className={styles.playerBtn}
        onClick={handleNextFrame}
        disabled={!hasFrames || isPlaying}
        title="Next Frame (.)"
      >
        ⏭
      </button>
      <button
        className={styles.playerBtn}
        onClick={handleStop}
        disabled={!hasFrames}
        title="Stop"
      >
        ⏹
      </button>
      <button
        className={`${styles.playerBtn} ${isLooping ? styles.active : ''}`}
        onClick={toggleLoop}
        title={isLooping ? 'Loop On' : 'Loop Off'}
      >
        🔁
      </button>
      <span className={styles.frameIndicator}>
        {hasFrames ? `${currentFrameIndex + 1}/${animation.frames.length}` : '0/0'}
      </span>
    </div>
  );
}

export default AnimationPlayer;

