import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { api } from '../api/client'

export interface Interaction {
  id?: number
  hcp_name: string
  interaction_type: string
  interaction_date: string
  interaction_time: string
  attendees: string
  topics_discussed: string
  materials_shared: string[]
  samples_distributed: string[]
  sentiment: 'positive' | 'neutral' | 'negative'
  outcomes: string
  follow_up_actions: string
  ai_summary?: string
  ai_suggested_followups?: string[]
  raw_chat_input?: string
}

interface InteractionState {
  form: Interaction
  list: Interaction[]
  loading: boolean
  saving: boolean
  editingId: number | null
  suggestedFollowups: string[]
}

const today = new Date().toISOString().split('T')[0]
const now = new Date().toTimeString().slice(0, 5)

const emptyForm: Interaction = {
  hcp_name: '',
  interaction_type: 'Meeting',
  interaction_date: today,
  interaction_time: now,
  attendees: '',
  topics_discussed: '',
  materials_shared: [],
  samples_distributed: [],
  sentiment: 'neutral',
  outcomes: '',
  follow_up_actions: '',
}

export const saveInteraction = createAsyncThunk('interaction/save', async (payload: Interaction) => {
  if (payload.id) {
    const { data } = await api.patch(`/interactions/${payload.id}`, payload)
    return data
  }
  const { data } = await api.post('/interactions/', payload)
  return data
})

export const fetchInteractions = createAsyncThunk('interaction/fetchAll', async () => {
  const { data } = await api.get('/interactions/')
  return data
})

const interactionSlice = createSlice({
  name: 'interaction',
  initialState: {
    form: emptyForm,
    list: [],
    loading: false,
    saving: false,
    editingId: null,
    suggestedFollowups: [],
  } as InteractionState,
  reducers: {
    updateField(state, action: { payload: { field: keyof Interaction; value: any }; type: string }) {
      ;(state.form as any)[action.payload.field] = action.payload.value
    },
    mergeFormData(state, action: { payload: Partial<Interaction>; type: string }) {
      const incoming = { ...action.payload }
      // Ensure time is valid HH:MM for the time input, fallback to current time
      if (incoming.interaction_time !== undefined) {
        const t = incoming.interaction_time || ''
        incoming.interaction_time = /^\d{2}:\d{2}$/.test(t) ? t : new Date().toTimeString().slice(0, 5)
      }
      state.form = { ...state.form, ...incoming }
    },
    setSuggestedFollowups(state, action: { payload: string[]; type: string }) {
      state.suggestedFollowups = action.payload
    },
    resetForm(state) {
      state.form = emptyForm
      state.editingId = null
      state.suggestedFollowups = []
    },
    setEditingInteraction(state, action: { payload: Interaction; type: string }) {
      state.form = action.payload
      state.editingId = action.payload.id ?? null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(saveInteraction.pending, (state) => { state.saving = true })
      .addCase(saveInteraction.fulfilled, (state, action) => {
        state.saving = false
        const idx = state.list.findIndex((i: any) => i.id === action.payload.id)
        if (idx >= 0) state.list[idx] = action.payload
        else state.list.unshift(action.payload)
        state.form = emptyForm
        state.editingId = null
        state.suggestedFollowups = []
      })
      .addCase(saveInteraction.rejected, (state) => { state.saving = false })
      .addCase(fetchInteractions.pending, (state) => { state.loading = true })
      .addCase(fetchInteractions.fulfilled, (state, action) => {
        state.loading = false
        state.list = action.payload
      })
      .addCase(fetchInteractions.rejected, (state) => { state.loading = false })
  },
})

export const { updateField, mergeFormData, setSuggestedFollowups, resetForm, setEditingInteraction } =
  interactionSlice.actions
export default interactionSlice.reducer
