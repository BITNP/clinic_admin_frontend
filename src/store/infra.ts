import { reactive } from 'vue'
import Api from '@/utils/Api'
import type API from './api'

// A live snapshot of physical dependencies; the backend never caches it.
const state = reactive({
  status: null as API.Infrastructure | null,
  updatedAt: null as Date | null,
  loaded: false,
  loading: false
})

const load = async () => {
  state.loading = true
  try {
    const res = await Api.get<API.Infrastructure>('/api/admin/infrastructure')
    state.status = res.data
    state.updatedAt = new Date()
    state.loaded = true
  } finally {
    state.loading = false
  }
}

const ensureLoaded = async () => {
  if (!state.loaded) await load()
}

const refresh = async () => {
  await load()
}

const isLoaded = () => state.loaded

export default {
  state,
  load,
  ensureLoaded,
  refresh,
  isLoaded
}
