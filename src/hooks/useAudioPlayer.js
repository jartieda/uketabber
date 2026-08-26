import { useRef, useCallback } from 'react';
import * as Tone from 'tone';
import { DURATION_TO_TONE } from '../utils/noteUtils';

export function useAudioPlayer() {
  const synthRef = useRef(null);
  const isStartedRef = useRef(false);

  const ensureStarted = useCallback(async () => {
    if (!isStartedRef.current) {
      await Tone.start();
      isStartedRef.current = true;
    }
    if (!synthRef.current) {
      // Plucked/nylon sound approximation for ukulele
      synthRef.current = new Tone.PluckSynth({
        attackNoise: 1,
        dampening: 4000,
        resonance: 0.98,
      }).toDestination();
    }
  }, []);

  const playNote = useCallback(async (pitches, duration) => {
    await ensureStarted();
    const toneDuration = DURATION_TO_TONE[duration] || '4n';
    const now = Tone.now();
    pitches.forEach((p) => {
      // Convert VexFlow pitch "C/4" → Tone.js "C4"
      const fixed = p.split('/').join('');
      try {
        synthRef.current.triggerAttackRelease(fixed, toneDuration, now);
      } catch (e) {
        console.warn('Tone.js playNote error', e);
      }
    });
  }, [ensureStarted]);

  const playSong = useCallback(async (song) => {
    await ensureStarted();
    Tone.getTransport().cancel();
    Tone.getTransport().bpm.value = song.bpm;

    let time = 0;
    const beatDuration = { w: 4, h: 2, q: 1, '8': 0.5, '16': 0.25 };

    song.measures.forEach((measure) => {
      measure.notes.forEach((note) => {
        const beats = beatDuration[note.duration] || 1;
        const toneDuration = DURATION_TO_TONE[note.duration] || '4n';
        const scheduleTime = time;
        Tone.getTransport().schedule((t) => {
          note.pitches.forEach((p) => {
            const fixed = p.split('/').join('');
            try {
              synthRef.current.triggerAttackRelease(fixed, toneDuration, t);
            } catch (e) {
              console.warn('Tone.js schedule error', e);
            }
          });
        }, `+${scheduleTime}m`);
        time += beats / song.timeSignature[0];
      });
    });

    Tone.getTransport().start();
  }, [ensureStarted]);

  const stop = useCallback(() => {
    Tone.getTransport().stop();
    Tone.getTransport().cancel();
  }, []);

  return { playNote, playSong, stop };
}
