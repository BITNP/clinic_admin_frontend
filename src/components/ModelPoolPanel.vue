<template>
  <n-card title="模型池" embedded>
    <template #header-extra>
      <n-space :size="8">
        <n-button size="small" :loading="store.state.loading" @click="refresh">刷新</n-button>
        <n-button size="small" type="primary" @click="openCreate">新增模型</n-button>
      </n-space>
    </template>

    <n-empty
      v-if="models.length === 0"
      description="尚未配置模型。添加模型并加入下方标签模型顺序后，工单自动打标签功能才会启用。"
      style="padding: 24px 0"
    />

    <div v-else class="table-scroll">
      <n-table :single-line="false" size="small">
        <thead>
          <tr>
            <th>名称</th>
            <th>接口地址</th>
            <th>模型</th>
            <th>推理强度</th>
            <th>上下文</th>
            <th>超时</th>
            <th>连接状态</th>
            <th>最近检测</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="model in models" :key="model.id">
            <td>{{ model.name }}</td>
            <td class="url-cell">{{ model.base_url }}</td>
            <td>{{ model.model }}</td>
            <td>{{ model.reasoning_effort ?? '默认' }}</td>
            <td>{{ model.context_window ?? DEFAULT_CONTEXT_WINDOW }}</td>
            <td>{{ model.timeout_seconds ?? DEFAULT_TIMEOUT_SECONDS }}s</td>
            <td>
              <n-tooltip trigger="hover">
                <template #trigger>
                  <span class="health-cell">
                    <span class="health-dot" :class="model.health.status" />
                    {{ healthLabel(model.health) }}
                  </span>
                </template>
                <span class="health-tooltip">{{ healthTooltip(model) }}</span>
              </n-tooltip>
            </td>
            <td class="check-cell">{{ lastCheckLabel(model) }}</td>
            <td>
              <n-space :size="4">
                <n-button
                  size="tiny"
                  :loading="store.state.checking[model.id]"
                  @click="check(model)"
                >
                  检测
                </n-button>
                <n-button size="tiny" @click="openEdit(model)">编辑</n-button>
                <n-tooltip trigger="hover" :disabled="!isUsed(model.id)">
                  <template #trigger>
                    <n-button
                      size="tiny"
                      type="error"
                      tertiary
                      :disabled="isUsed(model.id)"
                      @click="remove(model)"
                    >
                      删除
                    </n-button>
                  </template>
                  请先从下方标签模型顺序中移除该模型
                </n-tooltip>
              </n-space>
            </td>
          </tr>
        </tbody>
      </n-table>
    </div>

    <n-divider />

    <div class="policy-title">工单标签模型顺序</div>
    <div class="policy-hint">
      按顺序尝试：当前模型不可用时自动切换到下一个；优先级更高的模型恢复后自动切回。顺序为空时停用自动打标签。
    </div>

    <n-space vertical :size="8" style="margin-top: 12px">
      <div v-for="(id, index) in policy.model_ids" :key="id" class="policy-row">
        <n-tag size="small" :bordered="false">{{ index + 1 }}</n-tag>
        <span class="policy-name">{{ nameOf(id) }}</span>
        <n-tag v-if="policy.active_model_id === id" size="small" type="success" :bordered="false">
          当前使用
        </n-tag>
        <n-space :size="4" style="margin-left: auto">
          <n-button size="tiny" :disabled="index === 0" @click="move(id, -1)">上移</n-button>
          <n-button
            size="tiny"
            :disabled="index === policy.model_ids.length - 1"
            @click="move(id, 1)"
          >
            下移
          </n-button>
          <n-button size="tiny" tertiary type="error" @click="drop(id)">移除</n-button>
        </n-space>
      </div>
      <n-empty
        v-if="policy.model_ids.length === 0"
        description="尚未配置顺序，自动打标签已停用"
        :show-icon="false"
      />
      <n-space>
        <n-select
          v-model:value="addSelection"
          :options="availableOptions"
          placeholder="选择要添加的模型"
          style="min-width: 240px"
        />
        <n-button :disabled="addSelection === null" @click="add">添加</n-button>
      </n-space>
    </n-space>

    <n-modal
      v-model:show="modalVisible"
      preset="card"
      :title="editing ? '编辑模型' : '新增模型'"
      style="max-width: 560px"
    >
      <n-form label-placement="top" :show-feedback="false">
        <n-form-item label="名称" required>
          <n-input v-model:value="form.name" placeholder="例如 qwen-primary" />
        </n-form-item>
        <n-form-item
          :label="editing ? 'API 密钥（留空表示不修改）' : 'API 密钥'"
          :required="!editing"
        >
          <n-input
            v-model:value="form.api_key"
            type="password"
            show-password-on="click"
            placeholder="sk-..."
          />
        </n-form-item>
        <n-form-item label="接口地址" required>
          <n-input v-model:value="form.base_url" placeholder="https://ai.example/v1" />
        </n-form-item>
        <n-form-item label="模型名称" required>
          <n-input v-model:value="form.model" placeholder="例如 qwen3.8-flash" />
        </n-form-item>
        <n-form-item label="推理强度">
          <n-select
            v-model:value="form.reasoning_effort"
            :options="reasoningOptions"
            clearable
            placeholder="使用服务商默认值"
          />
        </n-form-item>
        <n-form-item :label="`上下文窗口（留空默认 ${DEFAULT_CONTEXT_WINDOW}）`">
          <n-input-number
            v-model:value="form.context_window"
            :min="1"
            :show-button="false"
            placeholder="32000"
            style="width: 100%"
          />
        </n-form-item>
        <n-form-item :label="`超时时间（秒，留空默认 ${DEFAULT_TIMEOUT_SECONDS}）`">
          <n-input-number
            v-model:value="form.timeout_seconds"
            :min="1"
            :show-button="false"
            placeholder="30"
            style="width: 100%"
          />
        </n-form-item>
      </n-form>
      <template #footer>
        <n-space justify="end">
          <n-button @click="modalVisible = false">取消</n-button>
          <n-button type="primary" :loading="saving" @click="save">保存</n-button>
        </n-space>
      </template>
    </n-modal>
  </n-card>
</template>

<script setup lang="ts">
import modelPool, { TaggerConsumer } from '@/store/model-pool'
import type API from '@/store/api'
import { addModel, moveModel, removeModel } from '@/utils/ModelOrder'
import { useMessage } from 'naive-ui'
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'

const DEFAULT_CONTEXT_WINDOW = 32000
const DEFAULT_TIMEOUT_SECONDS = 30
const POLL_INTERVAL_MS = 20000

const store = modelPool
const message = useMessage()

const models = computed(() => store.state.models)
const policy = computed(() => store.policyFor(TaggerConsumer))
const availableOptions = computed(() =>
  models.value
    .filter((model) => !policy.value.model_ids.includes(model.id))
    .map((model) => ({ label: model.name, value: model.id }))
)

const saving = ref(false)
const modalVisible = ref(false)
const editing = ref<API.LlmModel | null>(null)
const addSelection = ref<number | null>(null)

interface ModelForm {
  name: string
  api_key: string
  base_url: string
  model: string
  reasoning_effort: API.LlmReasoningEffort | null
  context_window: number | null
  timeout_seconds: number | null
}

const form = reactive<ModelForm>({
  name: '',
  api_key: '',
  base_url: '',
  model: '',
  reasoning_effort: null,
  context_window: null,
  timeout_seconds: null
})

const reasoningOptions = [
  { label: '低（low）', value: 'low' },
  { label: '中（medium）', value: 'medium' },
  { label: '高（high）', value: 'high' }
]

const isUsed = (id: number) => policy.value.model_ids.includes(id)

const nameOf = (id: number) => store.modelById(id)?.name ?? `#${id}`

const healthLabel = (health: API.LlmHealth) => {
  switch (health.status) {
    case 'up':
      return '正常'
    case 'down':
      return '异常'
    default:
      return '未检测'
  }
}

const healthTooltip = (model: API.LlmModel) => {
  const lines = [lastCheckLabel(model) === '—' ? '尚未检测' : `最近检测：${lastCheckLabel(model)}`]
  if (model.health.error) lines.push(model.health.error)
  return lines.join('\n')
}

const lastCheckLabel = (model: API.LlmModel) =>
  model.last_checked_at ? new Date(model.last_checked_at).toLocaleString() : '—'

const errorText = (error: unknown) => {
  const response = (error as { response?: { status?: number; data?: { error?: string } } })
    ?.response
  if (response?.status === 401) return '登录已过期，请重新登录后再试。'
  if (response?.status === 403) return '没有权限修改模型池。'
  return response?.data?.error || '操作失败，请稍后重试。'
}

const resetForm = () => {
  form.name = ''
  form.api_key = ''
  form.base_url = ''
  form.model = ''
  form.reasoning_effort = null
  form.context_window = null
  form.timeout_seconds = null
}

const openCreate = () => {
  editing.value = null
  resetForm()
  modalVisible.value = true
}

const openEdit = (model: API.LlmModel) => {
  editing.value = model
  form.name = model.name
  form.api_key = ''
  form.base_url = model.base_url
  form.model = model.model
  form.reasoning_effort = model.reasoning_effort
  form.context_window = model.context_window
  form.timeout_seconds = model.timeout_seconds
  modalVisible.value = true
}

const save = async () => {
  if (!form.name.trim() || !form.base_url.trim() || !form.model.trim()) {
    message.warning('请填写名称、接口地址和模型名称。')
    return
  }
  if (!editing.value && !form.api_key.trim()) {
    message.warning('请填写 API 密钥。')
    return
  }

  const payload: API.LlmModelInput = {
    name: form.name.trim(),
    base_url: form.base_url.trim(),
    model: form.model.trim(),
    reasoning_effort: form.reasoning_effort,
    context_window: form.context_window,
    timeout_seconds: form.timeout_seconds
  }
  const apiKey = form.api_key.trim()

  saving.value = true
  try {
    if (editing.value) {
      await store.updateModel(editing.value.id, apiKey ? { ...payload, api_key: apiKey } : payload)
      message.success('模型已保存。')
    } else {
      await store.createModel({ ...payload, api_key: apiKey })
      message.success('模型已创建。')
    }
    modalVisible.value = false
  } catch (error) {
    message.error(errorText(error))
  } finally {
    saving.value = false
  }
}

const check = async (model: API.LlmModel) => {
  try {
    const health = await store.checkModel(model.id)
    if (health.status === 'up') {
      message.success(`${model.name} 连接正常。`)
    } else {
      message.error(`${model.name} 连接失败：${health.error || '未知错误'}`)
    }
  } catch (error) {
    message.error(errorText(error))
  }
}

const remove = async (model: API.LlmModel) => {
  try {
    await store.deleteModel(model.id)
    message.success('模型已删除。')
  } catch (error) {
    message.error(errorText(error))
  }
}

const persistOrder = async (ids: number[]) => {
  try {
    await store.updatePolicy(TaggerConsumer, ids)
  } catch (error) {
    message.error(errorText(error))
  }
}

const move = (id: number, offset: number) =>
  persistOrder(moveModel(policy.value.model_ids, id, offset))

const drop = (id: number) => persistOrder(removeModel(policy.value.model_ids, id))

const add = async () => {
  if (addSelection.value === null) return
  await persistOrder(addModel(policy.value.model_ids, addSelection.value))
  addSelection.value = null
}

const refresh = async () => {
  try {
    await store.refresh()
  } catch (error) {
    message.error(errorText(error))
  }
}

let pollTimer: ReturnType<typeof setInterval> | undefined

onMounted(async () => {
  try {
    await store.ensureLoaded()
  } catch (error) {
    message.error(errorText(error))
  }
  pollTimer = setInterval(() => {
    store.refresh().catch(() => undefined)
  }, POLL_INTERVAL_MS)
})

onBeforeUnmount(() => {
  if (pollTimer) clearInterval(pollTimer)
})
</script>

<style scoped>
.table-scroll {
  overflow-x: auto;
}

.check-cell {
  white-space: nowrap;
}

.url-cell {
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.health-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: default;
}

.health-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--text-color-3);
}

.health-dot.up {
  background: #18a058;
}

.health-dot.down {
  background: #d03050;
}

.health-tooltip {
  white-space: pre-line;
}

.policy-title {
  color: var(--color-heading);
  font-weight: 600;
}

.policy-hint {
  color: var(--text-color-3);
  font-size: 12px;
  line-height: 1.5;
  margin-top: 4px;
}

.policy-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 0;
  border-top: 1px solid var(--color-border);
}

.policy-row:first-child {
  border-top: none;
}

.policy-name {
  overflow-wrap: anywhere;
}
</style>
