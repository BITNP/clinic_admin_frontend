import { reactive } from 'vue'
import Api from '@/utils/Api'
import type API from './api'

export const TaggerConsumer = 'tagger'

const state = reactive({
  models: [] as API.LlmModel[],
  policies: [] as API.LlmPolicy[],
  loaded: false,
  loading: false,
  checking: {} as Record<number, boolean>
})

const load = async () => {
  state.loading = true
  try {
    const res = await Api.get<API.LlmPool>('/api/admin/llm/pool')
    state.models = res.data.models
    state.policies = res.data.policies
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

const modelById = (id: number) => state.models.find((model) => model.id === id)

const policyFor = (consumer: string) =>
  state.policies.find((policy) => policy.consumer === consumer) ?? {
    consumer,
    model_ids: [] as number[],
    active_model_id: null
  }

const createModel = async (input: API.LlmModelInput & { api_key: string }) => {
  const res = await Api.post<API.LlmModel>('/api/admin/llm/models', input)
  await load()
  // Probe the new model so the settings page shows a verdict immediately.
  await checkModel(res.data.id).catch(() => undefined)
  return res.data
}

const updateModel = async (id: number, input: API.LlmModelInput & { api_key?: string }) => {
  const res = await Api.put<API.LlmModel>(`/api/admin/llm/models/${id}`, input)
  await load()
  await checkModel(id).catch(() => undefined)
  return res.data
}

const deleteModel = async (id: number) => {
  await Api.delete(`/api/admin/llm/models/${id}`)
  await load()
}

const checkModel = async (id: number) => {
  state.checking[id] = true
  try {
    const res = await Api.post<API.LlmHealth>(`/api/admin/llm/models/${id}/check`)
    // Reload so the persisted last check time reaches the table.
    await load()
    return res.data
  } finally {
    delete state.checking[id]
  }
}

const updatePolicy = async (consumer: string, modelIDs: number[]) => {
  const res = await Api.put<API.LlmPolicy>(`/api/admin/llm/policies/${consumer}`, {
    model_ids: modelIDs
  })
  await load()
  return res.data
}

export default {
  state,
  load,
  ensureLoaded,
  refresh,
  isLoaded,
  modelById,
  policyFor,
  createModel,
  updateModel,
  deleteModel,
  checkModel,
  updatePolicy
}
