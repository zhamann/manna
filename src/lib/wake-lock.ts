export interface ScreenWakeLock {
  enable(): Promise<boolean>
  disable(): void
  stop(): void
}

export interface HeldWakeLock {
  release(): Promise<void>
  addEventListener(type: "release", listener: () => void): void
}

export interface WakeLockApi {
  request(type: "screen"): Promise<HeldWakeLock>
}

export interface Page {
  readonly visibilityState: DocumentVisibilityState
  addEventListener(type: "visibilitychange", listener: () => void): void
  removeEventListener(type: "visibilitychange", listener: () => void): void
}

export interface Browser {
  wakeLock: WakeLockApi | undefined
  page: Page
}

export function canKeepScreenAwake() {
  return "wakeLock" in navigator
}

function currentBrowser(): Browser {
  return {
    wakeLock: canKeepScreenAwake() ? navigator.wakeLock : undefined,
    page: document,
  }
}

export function screenWakeLock(
  onChange: (held: boolean) => void,
  { wakeLock, page }: Browser = currentBrowser()
): ScreenWakeLock {
  let lock: HeldWakeLock | undefined
  let enabled = false

  const isHeld = () => lock !== undefined
  const mayAsk = () => enabled && page.visibilityState === "visible"

  async function request(): Promise<boolean> {
    if (isHeld()) return true
    if (!wakeLock || !mayAsk()) return false
    try {
      const sentinel = await wakeLock.request("screen")
      if (!enabled || isHeld()) {
        await sentinel.release()
        return isHeld()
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
  page.addEventListener("visibilitychange", onVisibilityChange)

  return {
    enable() {
      enabled = true
      return request()
    },
    disable,
    stop() {
      page.removeEventListener("visibilitychange", onVisibilityChange)
      disable()
    },
  }
}
