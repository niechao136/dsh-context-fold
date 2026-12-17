/**
 * The two Session-log helpers this plugin writes, across the DSH releases that moved them.
 *
 * Up to DSH 0.2.2 they lived in `@deepseek-ai/dsh-session`; from 0.2.3 the session-store-package guide moved them to
 * `@deepseek-ai/dsh-session-store`. DSH resolves peer-declared `@deepseek-ai/*` packages from its own install, so we
 * try the new home first and fall back to the old one at load time: one built artifact runs on either host without
 * anyone deciding which release it is.
 *
 * Loaded synchronously with `createRequire` because records are written from event handlers that cannot await.
 */
import { createRequire } from 'node:module'
import type { Session, SessionEvent, SessionSeq } from '@deepseek-ai/dsh-session'

interface SessionStoreApi {
  appendPluginRecord(session: Session, type: string, data: unknown): SessionSeq
  pluginRecordOf(event: SessionEvent): { data: unknown } | undefined
}

let resolved: SessionStoreApi | undefined

function store(): SessionStoreApi {
  if (resolved !== undefined) return resolved
  const require = createRequire(import.meta.url)
  for (const name of ['@deepseek-ai/dsh-session-store', '@deepseek-ai/dsh-session']) {
    try {
      const candidate = require(name) as Partial<SessionStoreApi>
      if (typeof candidate.appendPluginRecord === 'function' && typeof candidate.pluginRecordOf === 'function') {
        resolved = candidate as SessionStoreApi
        return resolved
      }
    } catch {
      // Not present on this DSH release; the other home is the one it ships.
    }
  }
  throw new Error('context-fold: neither @deepseek-ai/dsh-session-store nor @deepseek-ai/dsh-session exports the Session log helpers')
}

/** Append one plugin-owned durable record to a Session; see the host's `appendPluginRecord`. */
export function appendPluginRecord(session: Session, type: string, data: unknown): SessionSeq {
  return store().appendPluginRecord(session, type, data)
}

/** Read the durable record carried by a transcript event, or nothing when the event is not one. */
export function pluginRecordOf(event: SessionEvent): { data: unknown } | undefined {
  return store().pluginRecordOf(event)
}
