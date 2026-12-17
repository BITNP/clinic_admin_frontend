import { reactive } from 'vue'
import Api from '@/utils/Api'
import type API from './api'

// The backend serves its last recorded attempts; reads never acquire a token or
// send a message.
const state = reactive({
  status: null as API.DingTalkStatus | null,
  loaded: false,
  loading: false
})

const load = async () => {
  state.loading = true
  try {
    const res = await Api.get<API.DingTalkStatus>('/api/admin/dingtalk/status')
    state.status = res.data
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

const testToken = async () => {
  const res = await Api.post<API.DingTalkStatus>('/api/admin/dingtalk/status/token')
  state.status = res.data
  state.loaded = true
  return res.data
}

const isLoaded = () => state.loaded

export default {
  state,
  load,
  ensureLoaded,
  refresh,
  testToken,
  isLoaded
}
