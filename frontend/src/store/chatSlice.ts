import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { api } from '../api/client'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

interface ChatState {
  messages: ChatMessage[]
  loading: boolean
  sessionId: string
  extractedData: Record<string, any> | null
}

export const sendChatMessage = createAsyncThunk(
  'chat/send',
  async ({ message, sessionId }: { message: string; sessionId: string }) => {
    const { data } = await api.post('/chat/', { message, session_id: sessionId })
    return data
  }
)

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    messages: [
      {
        role: 'assistant' as const,
        content:
          'Log interaction details here (e.g., "Met Dr. Smith, discussed Product X efficacy, positive sentiment, shared brochure") or ask for help.',
      },
    ],
    loading: false,
    sessionId: `session_${Date.now()}`,
    extractedData: null,
  } as ChatState,
  reducers: {
    clearChat(state) {
      state.messages = [{ role: 'assistant', content: 'Log interaction details here or ask for help.' }]
      state.extractedData = null
      state.sessionId = `session_${Date.now()}`
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendChatMessage.pending, (state, action) => {
        state.loading = true
        state.messages.push({ role: 'user', content: action.meta.arg.message })
      })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        state.loading = false
        state.messages.push({ role: 'assistant', content: action.payload.reply })
        if (action.payload.extracted_data) {
          state.extractedData = action.payload.extracted_data
        }
      })
      .addCase(sendChatMessage.rejected, (state) => {
        state.loading = false
        state.messages.push({ role: 'assistant', content: 'Sorry, something went wrong. Please try again.' })
      })
  },
})

export const { clearChat } = chatSlice.actions
export default chatSlice.reducer
