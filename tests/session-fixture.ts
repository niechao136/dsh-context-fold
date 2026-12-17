/**
 * A Session for the tests, built the way DSH 0.3 builds one.
 *
 * DSH 0.2 let a test write `Session.create(id, seed, ..., projections)`; 0.2.3 removed that and constructs Sessions
 * from `SessionData`. This is the smallest data object that plays the same part: an in-memory log with no storage.
 */
import { buildSessionHeader, type Session, type SessionEvent, type SessionMessageProjection } from '@deepseek-ai/dsh-session'
import type { SessionData } from '@deepseek-ai/dsh-session-data'
import { Session as SessionImpl } from '@deepseek-ai/dsh-session-store'

class MemorySessionData implements SessionData {
  readonly header
  readonly inheritedEventCount = 0 as never
  private events: SessionEvent[]

  constructor(header: SessionData['header'], events: readonly SessionEvent[]) {
    this.header = header
    this.events = [...events]
  }

  get seq() { return this.events.length as never }
  get isEmpty() { return this.events.length === 0 }
  readEvents = async (from = 0, to = this.events.length): Promise<readonly SessionEvent[]> => this.events.slice(from, to)
  eventAt(seq: never): SessionEvent | undefined { return this.events[seq as unknown as number] }
  snapshotEvents = (from = 0, to = this.events.length): readonly SessionEvent[] => this.events.slice(from, to)
  getState(): undefined { return undefined }
  getStates(): never { return {} as never }
  append(events: readonly SessionEvent[]): void { this.events.push(...events) }
  async flush(): Promise<void> {}
  async close(): Promise<void> {}
  readonlyView(): SessionData { return this }
  fork(): never { throw new Error('fork is not used by these tests') }
}

/** A fresh Session, optionally seeded with events and projections, exactly as the old `Session.create` did. */
export function createSession(id: string, events: readonly SessionEvent[] = [],
  projections: readonly SessionMessageProjection[] = []): Session {
  const data = new MemorySessionData(buildSessionHeader(id as never), events)
  return SessionImpl.fromData(data, { mode: 'create', projections }) as unknown as Session
}
