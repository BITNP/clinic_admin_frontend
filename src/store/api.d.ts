namespace API {
  type DateString = string
  type TimeString = string

  type NoShowBanLevel = 'campus' | 'global'

  type NoShowBanPolicy = {
    enabled: boolean
    duration_hours: number
    level: NoShowBanLevel
  }

  // /api/admin/campuses
  type Campus = {
    id: number
    name: string
    no_show_ban_policy?: NoShowBanPolicy
  }

  type RoomType = 'normal' | 'dynamic'

  // /api/admin/rooms
  type Room = {
    id: number
    name: string
    address: string
    enabled: boolean
    campus_id: number
    campus: Campus
    type: RoomType
  }

  // /api/admin/service-dates
  type ServiceDate = {
    id: number
    capacity: number
    room_id: number
    date: DateString
    startTime: string
    endTime: string
    title: string
    count: number
  }

  // /api/users/me/ or /api/user/
  interface IUsers {
    id: number
    account_id: string
    realname: string
    email: string
    role: string
  }

  // /api/admin/records
  type Record = {
    id: number
    user: string
    realname: string
    phone_num: string
    status: string
    appointment_time: DateString
    description: string
    campus: string
    worker_desc: string
    reject_reason: string
    referral_reason: string
    model: string
    password: string
    tag: string
    liquid_metal_status: string
    arrive_time: string | null
    finish_time: string | null
    worker_id: number | null
    worker_realname?: string
    approver_id?: number
    approver_realname?: string
    photo_count: number
    revertible?: boolean
    revertible_until?: string | null
    revertible_count?: number
    last_action_at?: string | null
  }

  interface IRecords {
    items: Record[]
    total: number
    page: number
    pageSize: number
  }

  type RecordPhoto = {
    id: number
    position: number
    content_type: string
    size: number
    created_at: string
    url: string
  }

  type RecordPhotoList = {
    items: RecordPhoto[]
    count: number
    max_count: number
    max_size_bytes: number
  }

  type RecordPhotoOrderRequest = {
    expected_photo_ids: number[]
    photo_ids: number[]
  }

  type RecordDesc = {
    label: string
    value: string
    children?: RecordDesc[]
  }

  interface IAnnouncement {
    id: number
    title: string
    content: string
    brief: string
    priority: number
    tag: AnnouncementTags
    enabled: boolean
    createdTime: string
    lastEditedTime: string
    expireDate: DateString
  }

  type AnnouncementTags = 'tos' | 'pinned' | 'normal'

  // /api/admin/work-schedules
  type WorkSchedule = {
    id: number
    name: string
    start_date: DateString
    end_date: DateString
    enabled: boolean
    weekdays?: WorkScheduleWeekday[]
  }

  type WorkScheduleWeekday = {
    id: number
    work_schedule_id: number
    weekday: number
    start_time: string
    end_time: string
    room_id: number
    room?: Room
    staff?: WorkScheduleStaff[]
  }

  type WorkScheduleStaff = {
    id: number
    weekday_id: number
    staff_id: number
    schedule_id: number
    staff?: Staff
  }

  // /api/admin/config
  type ConfigValueType = 'int' | 'double' | 'boolean' | 'string'
  type ConfigRoleLevel = 'staff' | 'admin' | 'superadmin'

  type ConfigGroup = {
    id: number
    name: string
    display_name: string
    sort_order: number
  }

  type ConfigItem = {
    id: number
    name: string
    value?: string
    value_type: ConfigValueType
    display_name: string
    unit?: string
    hint?: string
    is_required: boolean
    role_level: ConfigRoleLevel
    writeonly: boolean
    group_id: number
    sort_order: number
  }

  type ConfigCatalog = {
    groups: ConfigGroup[]
    items: ConfigItem[]
  }

  // /api/admin/llm
  type LlmHealthStatus = 'unknown' | 'up' | 'down'
  type LlmReasoningEffort = 'low' | 'medium' | 'high'

  type LlmHealth = {
    status: LlmHealthStatus
    checked_at: string | null
    error?: string
  }

  type LlmModel = {
    id: number
    name: string
    base_url: string
    model: string
    reasoning_effort: LlmReasoningEffort | null
    context_window: number | null
    timeout_seconds: number | null
    last_checked_at: string | null
    api_key_set: boolean
    health: LlmHealth
  }

  type LlmPolicy = {
    consumer: string
    model_ids: number[]
    active_model_id: number | null
  }

  type LlmPool = {
    models: LlmModel[]
    policies: LlmPolicy[]
  }

  type LlmModelInput = {
    name: string
    base_url: string
    model: string
    reasoning_effort: LlmReasoningEffort | null
    context_window: number | null
    timeout_seconds: number | null
  }

  // /api/admin/infrastructure
  type InfraComponentStatus = 'up' | 'down' | 'not_configured'

  type InfraComponent = {
    status: InfraComponentStatus
    in_use: boolean
  }

  type Infrastructure = {
    postgres: InfraComponent
    sqlite: InfraComponent
    redis: InfraComponent
    rustfs: InfraComponent
    database_ready: boolean
    // Server time of the probe that produced this report.
    checked_at: string
  }

  // /api/admin/dingtalk/status
  type DingTalkAttemptStatus = 'unknown' | 'success' | 'failed'

  type DingTalkAttempt = {
    status: DingTalkAttemptStatus
    attempted_at: string | null
    error?: string
  }

  type DingTalkStatus = {
    enabled: boolean
    token: DingTalkAttempt
    message: DingTalkAttempt
  }

  // /api/admin/journal
  type JournalActorType = 'staff' | 'customer' | 'system' | 'integration'

  type JournalEvent = {
    id: number
    occurred_at: string
    recorded_at: string
    actor_type: JournalActorType
    actor_id: string
    action: string
    entity_type: string
    entity_id: string
    operation_id: string
    caused_by_event_id: number | null
    details: Record<string, unknown>
  }

  type JournalPage = {
    items: JournalEvent[]
    next_cursor: number | null
  }

  type JournalEntityKind = {
    entity_type: string
    actions: string[]
  }

  // /api/admin/staff
  type Staff = {
    id: number
    account_id: string
    realname: string
    email: string
    role: string
    handled_count: number
    work_years: number[]
  }
}

export default API
