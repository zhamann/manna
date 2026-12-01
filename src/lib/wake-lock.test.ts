import { describe, expect, it } from "vitest"

import {
  screenWakeLock,
  type HeldWakeLock,
  type Page,
  type WakeLockApi,
} from "./wake-lock"

class Sentinel implements HeldWakeLock {
  released = false
  private readonly listeners: (() => void)[] = []

  addEventListener(_type: "release", listener: () => void) {
    this.listeners.push(listener)
  }

  async release() {
    if (this.released) return
    this.released = true
    for (const listener of this.listeners) listener()
  }
}

class WakeLocks implements WakeLockApi {
  readonly granted: Sentinel[] = []
  refuse = false

  async request(type: "screen") {
    if (type !== "screen") throw new TypeError(type)
    if (this.refuse) throw new DOMException("Not allowed", "NotAllowedError")
    const sentinel = new Sentinel()
    this.granted.push(sentinel)
    return sentinel
  }

  get held() {
    return this.granted.filter((sentinel) => !sentinel.released).length
  }
}

class FakePage implements Page {
  visibilityState: DocumentVisibilityState = "visible"
  private readonly listeners = new Set<() => void>()

  addEventListener(_type: "visibilitychange", listener: () => void) {
    this.listeners.add(listener)
  }

  removeEventListener(_type: "visibilitychange", listener: () => void) {
    this.listeners.delete(listener)
  }

  get watchers() {
    return this.listeners.size
  }

  show(state: DocumentVisibilityState) {
    this.visibilityState = state
    for (const listener of this.listeners) listener()
  }
}

function setUp({ supported = true } = {}) {
  const wakeLock = new WakeLocks()
  const page = new FakePage()
  const changes: boolean[] = []
  let waiting: ((held: boolean) => void) | undefined
  const lock = screenWakeLock(
    (held) => {
      changes.push(held)
      waiting?.(held)
      waiting = undefined
    },
    { wakeLock: supported ? wakeLock : undefined, page }
  )
  const nextChange = () =>
    new Promise<boolean>((resolve) => {
      waiting = resolve
    })
  return { wakeLock, page, changes, lock, nextChange }
}

describe("screenWakeLock", () => {
  it("requests a screen lock when turned on", async () => {
    const { wakeLock, changes, lock } = setUp()

    expect(await lock.enable()).toBe(true)
    expect(wakeLock.held).toBe(1)
    expect(changes).toEqual([true])
  })

  it("asks only once while it already holds the lock", async () => {
    const { wakeLock, lock } = setUp()

    await lock.enable()
    expect(await lock.enable()).toBe(true)
    expect(wakeLock.granted).toHaveLength(1)
  })

  it("takes the lock again when the page comes back after the browser released it", async () => {
    const { wakeLock, page, changes, lock, nextChange } = setUp()
    await lock.enable()
    const [first] = wakeLock.granted

    page.show("hidden")
    await first?.release()
    expect(changes).toEqual([true, false])
    expect(wakeLock.granted).toHaveLength(1)

    const reacquired = nextChange()
    page.show("visible")
    expect(await reacquired).toBe(true)
    expect(wakeLock.granted).toHaveLength(2)
    expect(wakeLock.held).toBe(1)
    expect(changes).toEqual([true, false, true])
  })

  it("waits for the page to be visible before asking", async () => {
    const { wakeLock, page, lock } = setUp()
    page.visibilityState = "hidden"

    expect(await lock.enable()).toBe(false)
    expect(wakeLock.granted).toHaveLength(0)
  })

  it("releases the lock when turned off and stays off when the page returns", async () => {
    const { wakeLock, page, changes, lock } = setUp()
    await lock.enable()

    lock.disable()
    expect(wakeLock.held).toBe(0)
    expect(changes).toEqual([true, false])

    page.show("hidden")
    page.show("visible")
    expect(wakeLock.granted).toHaveLength(1)
  })

  it("stops watching the page and releases the lock when stopped", async () => {
    const { wakeLock, page, changes, lock } = setUp()
    await lock.enable()

    lock.stop()
    expect(page.watchers).toBe(0)
    expect(wakeLock.held).toBe(0)
    expect(changes).toEqual([true, false])
  })

  it("reports false without asking when the browser has no wake lock", async () => {
    const { wakeLock, changes, lock } = setUp({ supported: false })

    expect(await lock.enable()).toBe(false)
    expect(wakeLock.granted).toHaveLength(0)
    expect(changes).toEqual([])
    expect(() => lock.stop()).not.toThrow()
  })

  it("reports false when the browser refuses the lock", async () => {
    const { wakeLock, changes, lock } = setUp()
    wakeLock.refuse = true

    expect(await lock.enable()).toBe(false)
    expect(changes).toEqual([])
  })
})
