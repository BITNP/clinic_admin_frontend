import ui from './ui'
import rooms from './rooms'
import records from './records'
import schedule from './schedule'
import staff from './staff'
import announcements from './announcements'
import workSchedules from './work-schedules'
import config from './config'
import journal from './journal'
import infra from './infra'
import dingtalkStatus from './dingtalk-status'
import modelPool from './model-pool'

// Domain modules that own reloadable data. `ui` is deliberately excluded.
const registry = {
  rooms,
  records,
  schedule,
  staff,
  announcements,
  workSchedules,
  config,
  journal,
  infra,
  dingtalkStatus,
  modelPool
}

export type StorePart = keyof typeof registry

/**
 * Refresh one or more parts of the store, each independently of the others.
 *
 *   refresh()                       // everything
 *   refresh('records')              // only the ticket list
 *   refresh('schedule', 'rooms')    // just these two
 *
 * Each part implements the same `refresh()` contract, so callers don't need to
 * know what a domain actually fetches.
 */
export async function refresh(...parts: StorePart[]): Promise<void> {
  const targets = parts.length ? parts : (Object.keys(registry) as StorePart[])
  await Promise.all(targets.map((part) => registry[part].refresh()))
}

/**
 * Refresh only the given parts whose data has already been loaded, skipping any
 * the user has not opened yet (those load fresh when navigated to). Used by the
 * background sync poller so it does not fetch untouched sections.
 */
export async function refreshLoaded(...parts: StorePart[]): Promise<void> {
  const targets = (parts.length ? parts : (Object.keys(registry) as StorePart[])).filter((part) =>
    registry[part].isLoaded()
  )
  await Promise.all(targets.map((part) => registry[part].refresh()))
}

export {
  ui,
  rooms,
  records,
  schedule,
  staff,
  announcements,
  workSchedules,
  config,
  journal,
  infra,
  dingtalkStatus,
  modelPool
}
