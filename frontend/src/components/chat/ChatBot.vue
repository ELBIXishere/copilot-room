<template>
  <!-- 챗봇 토글 버튼 (드래그 가능) -->
  <button
    ref="toggleButton"
    @click="handleToggleClick"
    @mousedown="startDrag"
    @touchstart="startDrag"
    :style="buttonStyle"
    class="fixed w-14 h-14 bg-primary-600 hover:bg-primary-700 text-white rounded-full shadow-lg flex items-center justify-center transition-all z-50 hover:scale-110 cursor-move select-none"
    :class="{ 'rotate-90': isOpen }"
  >
    <svg v-if="!isOpen" class="w-6 h-6 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
    <svg v-else class="w-6 h-6 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
    </svg>
  </button>

  <!-- 챗봇 패널 -->
  <Transition name="chat">
    <div
      v-if="isOpen"
      :style="panelStyle"
      class="fixed w-96 h-[500px] bg-white dark:bg-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden z-50 border border-gray-200 dark:border-slate-700"
    >
      <!-- 헤더 (드래그 핸들) -->
      <div 
        @mousedown="startPanelDrag"
        @touchstart="startPanelDrag"
        class="bg-primary-600 text-white px-4 py-3 flex items-center gap-3 cursor-move select-none"
      >
        <div class="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center pointer-events-none">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
        </div>
        <div class="flex-1 pointer-events-none">
          <h3 class="font-semibold">예약 도우미</h3>
          <p class="text-xs text-white/80">회의실 예약을 도와드려요</p>
        </div>
        <div class="flex items-center gap-1">
          <button 
            @click.stop="resetPosition"
            class="w-8 h-8 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors"
            title="위치 초기화"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </div>

      <!-- 메시지 목록 -->
      <div ref="messagesContainer" class="flex-1 overflow-y-auto p-4 space-y-4">
        <!-- 환영 메시지 -->
        <div v-if="messages.length === 0" class="text-center py-8">
          <div class="w-16 h-16 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg class="w-8 h-8 text-primary-600 dark:text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <p class="text-gray-600 dark:text-gray-400 text-sm">
            안녕하세요! 👋<br>
            회의실 예약을 도와드릴게요.<br>
            <span class="text-xs text-gray-400">직접 예약도 가능해요!</span>
          </p>
          
          <!-- 빠른 질문 버튼 -->
          <div class="mt-4 space-y-2">
            <button
              v-for="question in quickQuestions"
              :key="question"
              @click="sendQuickQuestion(question)"
              class="block w-full text-left px-3 py-2 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 rounded-lg text-sm text-gray-700 dark:text-gray-300 transition-colors"
            >
              {{ question }}
            </button>
          </div>
        </div>

        <!-- 메시지 목록 -->
        <template v-for="(msg, index) in messages" :key="index">
          <div
            :class="[
              'flex',
              msg.role === 'user' ? 'justify-end' : 'justify-start'
            ]"
          >
            <div
              :class="[
                'max-w-[80%] px-4 py-2 rounded-2xl text-sm',
                msg.role === 'user'
                  ? 'bg-primary-600 text-white rounded-br-md'
                  : 'bg-gray-100 dark:bg-slate-700 text-gray-800 dark:text-gray-200 rounded-bl-md'
              ]"
            >
              <div class="whitespace-pre-wrap" v-html="formatMessage(msg.content)"></div>
            </div>
          </div>
          
          <!-- 예약 확인 카드 -->
          <div 
            v-if="msg.reservation && msg.role === 'assistant'"
            class="flex justify-start"
          >
            <div class="bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-xl p-4 max-w-[90%]">
              <div class="flex items-center gap-2 mb-3">
                <svg class="w-5 h-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span class="font-semibold text-green-800 dark:text-green-300">예약 정보</span>
              </div>
              <div class="space-y-1 text-sm text-green-700 dark:text-green-300">
                <p><span class="font-medium">회의실:</span> {{ msg.reservation.roomName }}</p>
                <p><span class="font-medium">날짜:</span> {{ msg.reservation.date }}</p>
                <p><span class="font-medium">시간:</span> {{ msg.reservation.startTime }} ~ {{ msg.reservation.endTime }}</p>
                <p><span class="font-medium">제목:</span> {{ msg.reservation.title }}</p>
              </div>
              <div class="mt-3 flex gap-2">
                <button
                  v-if="!msg.reservation.confirmed && !msg.reservation.failed"
                  @click="confirmReservation(index)"
                  :disabled="reserving"
                  class="flex-1 px-3 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  {{ reserving ? '예약 중...' : '예약하기' }}
                </button>
                <button
                  v-if="!msg.reservation.confirmed && !msg.reservation.failed"
                  @click="cancelReservationCard(index)"
                  class="px-3 py-2 bg-gray-200 dark:bg-slate-600 hover:bg-gray-300 dark:hover:bg-slate-500 text-gray-700 dark:text-gray-200 text-sm rounded-lg transition-colors"
                >
                  취소
                </button>
                <div v-if="msg.reservation.confirmed" class="flex items-center gap-2 text-green-600 dark:text-green-400">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                  </svg>
                  <span class="font-medium">예약 완료!</span>
                </div>
                <div v-if="msg.reservation.failed" class="text-red-600 dark:text-red-400 text-sm">
                  {{ msg.reservation.error }}
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- 로딩 인디케이터 -->
        <div v-if="loading" class="flex justify-start">
          <div class="bg-gray-100 dark:bg-slate-700 px-4 py-3 rounded-2xl rounded-bl-md">
            <div class="flex gap-1">
              <span class="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 0ms"></span>
              <span class="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 150ms"></span>
              <span class="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 300ms"></span>
            </div>
          </div>
        </div>
      </div>

      <!-- 입력 영역 -->
      <div class="p-4 border-t border-gray-200 dark:border-slate-700">
        <form @submit.prevent="sendMessage" class="flex gap-2">
          <input
            v-model="inputMessage"
            type="text"
            placeholder="메시지를 입력하세요..."
            class="flex-1 px-4 py-2 border border-gray-300 dark:border-slate-600 rounded-full bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
            :disabled="loading"
          />
          <button
            type="submit"
            :disabled="!inputMessage.trim() || loading"
            class="w-10 h-10 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-300 dark:disabled:bg-slate-600 text-white rounded-full flex items-center justify-center transition-colors"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, reactive, computed, nextTick, watch, onUnmounted } from 'vue'
import { chatApi } from '@/api/chat'

const isOpen = ref(false)
const messages = ref([])
const inputMessage = ref('')
const loading = ref(false)
const reserving = ref(false)
const messagesContainer = ref(null)
const toggleButton = ref(null)

// 드래그 상태
const isDragging = ref(false)
const dragStartPos = reactive({ x: 0, y: 0 })
const hasMoved = ref(false)

// 위치 상태 (localStorage에서 복원)
const position = reactive({
  button: { 
    right: parseInt(localStorage.getItem('chatbot-btn-right') || '24'), 
    bottom: parseInt(localStorage.getItem('chatbot-btn-bottom') || '24')
  },
  panel: { 
    right: parseInt(localStorage.getItem('chatbot-panel-right') || '24'), 
    bottom: parseInt(localStorage.getItem('chatbot-panel-bottom') || '96')
  }
})

const buttonStyle = computed(() => ({
  right: `${position.button.right}px`,
  bottom: `${position.button.bottom}px`
}))

const panelStyle = computed(() => ({
  right: `${position.panel.right}px`,
  bottom: `${position.panel.bottom}px`
}))

const quickQuestions = [
  '이번 주에 20명 회의실 예약해줘',
  '오늘 오후에 빈 회의실 예약하고 싶어',
  '내일 10시부터 2시간 회의실 예약해줘'
]

// 드래그 관련 함수
function startDrag(e) {
  isDragging.value = true
  hasMoved.value = false
  const clientX = e.touches ? e.touches[0].clientX : e.clientX
  const clientY = e.touches ? e.touches[0].clientY : e.clientY
  dragStartPos.x = clientX
  dragStartPos.y = clientY
  
  document.addEventListener('mousemove', onDragButton)
  document.addEventListener('mouseup', stopDrag)
  document.addEventListener('touchmove', onDragButton)
  document.addEventListener('touchend', stopDrag)
}

function onDragButton(e) {
  if (!isDragging.value) return
  
  const clientX = e.touches ? e.touches[0].clientX : e.clientX
  const clientY = e.touches ? e.touches[0].clientY : e.clientY
  
  const deltaX = dragStartPos.x - clientX
  const deltaY = dragStartPos.y - clientY
  
  if (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5) {
    hasMoved.value = true
  }
  
  position.button.right = Math.max(10, Math.min(window.innerWidth - 70, position.button.right + deltaX))
  position.button.bottom = Math.max(10, Math.min(window.innerHeight - 70, position.button.bottom + deltaY))
  
  dragStartPos.x = clientX
  dragStartPos.y = clientY
}

function stopDrag() {
  isDragging.value = false
  document.removeEventListener('mousemove', onDragButton)
  document.removeEventListener('mouseup', stopDrag)
  document.removeEventListener('touchmove', onDragButton)
  document.removeEventListener('touchend', stopDrag)
  
  localStorage.setItem('chatbot-btn-right', position.button.right)
  localStorage.setItem('chatbot-btn-bottom', position.button.bottom)
}

function startPanelDrag(e) {
  isDragging.value = true
  hasMoved.value = false
  const clientX = e.touches ? e.touches[0].clientX : e.clientX
  const clientY = e.touches ? e.touches[0].clientY : e.clientY
  dragStartPos.x = clientX
  dragStartPos.y = clientY
  
  document.addEventListener('mousemove', onDragPanel)
  document.addEventListener('mouseup', stopPanelDrag)
  document.addEventListener('touchmove', onDragPanel)
  document.addEventListener('touchend', stopPanelDrag)
}

function onDragPanel(e) {
  if (!isDragging.value) return
  
  const clientX = e.touches ? e.touches[0].clientX : e.clientX
  const clientY = e.touches ? e.touches[0].clientY : e.clientY
  
  const deltaX = dragStartPos.x - clientX
  const deltaY = dragStartPos.y - clientY
  
  if (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5) {
    hasMoved.value = true
  }
  
  position.panel.right = Math.max(10, Math.min(window.innerWidth - 400, position.panel.right + deltaX))
  position.panel.bottom = Math.max(10, Math.min(window.innerHeight - 510, position.panel.bottom + deltaY))
  
  dragStartPos.x = clientX
  dragStartPos.y = clientY
}

function stopPanelDrag() {
  isDragging.value = false
  document.removeEventListener('mousemove', onDragPanel)
  document.removeEventListener('mouseup', stopPanelDrag)
  document.removeEventListener('touchmove', onDragPanel)
  document.removeEventListener('touchend', stopPanelDrag)
  
  localStorage.setItem('chatbot-panel-right', position.panel.right)
  localStorage.setItem('chatbot-panel-bottom', position.panel.bottom)
}

function handleToggleClick() {
  if (!hasMoved.value) {
    isOpen.value = !isOpen.value
  }
  hasMoved.value = false
}

function resetPosition() {
  position.button.right = 24
  position.button.bottom = 24
  position.panel.right = 24
  position.panel.bottom = 96
  localStorage.removeItem('chatbot-btn-right')
  localStorage.removeItem('chatbot-btn-bottom')
  localStorage.removeItem('chatbot-panel-right')
  localStorage.removeItem('chatbot-panel-bottom')
}

function formatMessage(content) {
  let formatted = content.replace(/\n/g, '<br>')
  formatted = formatted.replace(/📅/g, '<span class="text-lg">📅</span>')
  return formatted
}

async function sendMessage() {
  const message = inputMessage.value.trim()
  if (!message || loading.value) return

  messages.value.push({ role: 'user', content: message })
  inputMessage.value = ''
  loading.value = true

  await scrollToBottom()

  try {
    const history = messages.value.map(m => ({
      role: m.role,
      content: m.content
    }))

    const response = await chatApi.sendMessage(message, history.slice(0, -1))
    
    const aiResponse = { role: 'assistant', content: response.data.message }
    
    if (response.data.reservation) {
      aiResponse.reservation = {
        ...response.data.reservation,
        confirmed: false,
        failed: false
      }
    }
    
    messages.value.push(aiResponse)
  } catch (error) {
    console.error('Chat error:', error)
    messages.value.push({
      role: 'assistant',
      content: '죄송합니다. 오류가 발생했습니다. 다시 시도해주세요.'
    })
  } finally {
    loading.value = false
    await scrollToBottom()
  }
}

async function confirmReservation(messageIndex) {
  const msg = messages.value[messageIndex]
  if (!msg.reservation || reserving.value) return
  
  reserving.value = true
  
  try {
    const response = await chatApi.createReservation(msg.reservation)
    
    if (response.data.success) {
      msg.reservation.confirmed = true
      messages.value.push({
        role: 'assistant',
        content: '✅ 예약이 완료되었습니다! 내 예약 메뉴에서 확인하실 수 있어요.'
      })
    } else {
      msg.reservation.failed = true
      msg.reservation.error = response.data.message || '예약에 실패했습니다.'
    }
  } catch (error) {
    console.error('Reservation error:', error)
    msg.reservation.failed = true
    msg.reservation.error = error.response?.data?.message || '예약 중 오류가 발생했습니다.'
  } finally {
    reserving.value = false
    await scrollToBottom()
  }
}

function cancelReservationCard(messageIndex) {
  const msg = messages.value[messageIndex]
  if (msg.reservation) {
    delete msg.reservation
  }
}

function sendQuickQuestion(question) {
  inputMessage.value = question
  sendMessage()
}

async function scrollToBottom() {
  await nextTick()
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
}

watch(messages, scrollToBottom, { deep: true })

onUnmounted(() => {
  document.removeEventListener('mousemove', onDragButton)
  document.removeEventListener('mouseup', stopDrag)
  document.removeEventListener('mousemove', onDragPanel)
  document.removeEventListener('mouseup', stopPanelDrag)
})
</script>

<style scoped>
.chat-enter-active,
.chat-leave-active {
  transition: all 0.3s ease;
}

.chat-enter-from,
.chat-leave-to {
  opacity: 0;
  transform: translateY(20px) scale(0.95);
}
</style>
