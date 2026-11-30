export interface ScreenWakeLock {
  enable(): Promise<boolean>
  disable(): void
  stop(): void
}

export function canKeepScreenAwake() {
  return "wakeLock" in navigator
}

export function screenWakeLock(
  onChange: (held: boolean) => void
): ScreenWakeLock {
  let lock: WakeLockSentinel | undefined
  let enabled = false

  async function request(): Promise<boolean> {
    if (lock) return true
    if (!enabled || !canKeepScreenAwake()) return false
    if (document.visibilityState !== "visible") return false
    try {
      const sentinel = await navigator.wakeLock.request("screen")
      if (!enabled || lock) {
        await sentinel.release()
        return Boolean(lock)
      }
      lock = sentinel
      sentinel.addEventListener("release", () => {
        if (lock !== sentinel) return
        lock = undefined
        onChange(false)
      })
      onChange(true)
      return true
    } catch {
      return false
    }
  }

  function disable() {
    enabled = false
    const held = lock
    lock = undefined
    void held?.release()
    if (held) onChange(false)
  }

  const onVisibilityChange = () => void request()
  document.addEventListener("visibilitychange", onVisibilityChange)

  return {
    enable() {
      enabled = true
      return request()
    },
    disable,
    stop() {
      document.removeEventListener("visibilitychange", onVisibilityChange)
      disable()
    },
  }
}
