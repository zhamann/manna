import { Buffer } from "node:buffer"

import { Failure } from "@/server/failure"

export function expectOk(status: number) {
  if (status >= 200 && status < 300) return
  const refused = [401, 403, 429].includes(status)
  throw new Failure(refused ? "refused" : "unreachable")
}

export async function readLimited(
  body: AsyncIterable<Uint8Array>,
  limit: number
): Promise<Buffer> {
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    for await (const chunk of body) {
      size += chunk.length
      if (size > limit) throw new Failure("too-large")
      chunks.push(chunk)
    }
  } catch (error) {
    throw error instanceof Failure ? error : new Failure("unreachable")
  }
  return Buffer.concat(chunks)
}
