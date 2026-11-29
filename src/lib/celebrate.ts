import confetti from 'canvas-confetti'

/** Short burst when a practice answer matches expected output. */
export function celebrateCorrect() {
  if (typeof window === 'undefined') return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const colors = ['#16a34a', '#22c55e', '#86efac', '#fbbf24', '#38bdf8']

  void confetti({
    particleCount: 90,
    spread: 70,
    startVelocity: 38,
    origin: { y: 0.65 },
    colors,
    disableForReducedMotion: true,
  })

  window.setTimeout(() => {
    void confetti({
      particleCount: 45,
      angle: 60,
      spread: 55,
      origin: { x: 0, y: 0.7 },
      colors,
      disableForReducedMotion: true,
    })
    void confetti({
      particleCount: 45,
      angle: 120,
      spread: 55,
      origin: { x: 1, y: 0.7 },
      colors,
      disableForReducedMotion: true,
    })
  }, 160)
}
