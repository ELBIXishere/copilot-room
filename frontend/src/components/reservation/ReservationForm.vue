<template>
  <Modal v-model="isOpen" :title="modalTitle" size="md">
    <form @submit.prevent="handleSubmit" class="space-y-4">
      <!-- 회의실 정보 -->
      <div class="bg-blue-50 dark:bg-blue-900/30 rounded-lg p-3">
        <div class="text-sm text-blue-800 dark:text-blue-300">
          <span class="font-medium">{{ room?.name }}</span>
          <span class="text-blue-600 dark:text-blue-400 ml-2">{{ room?.location }}</span>
        </div>
        <div class="text-sm text-blue-600 dark:text-blue-400 mt-1">
          {{ selectedDate }} | {{ startTime }} - {{ endTime }}
        </div>
      </div>

      <!-- 회의 제목 -->
      <div>
        <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          회의 제목 <span class="text-red-500">*</span>
        </label>
        <input
          v-model="form.title"
          type="text"
          placeholder="회의 제목을 입력하세요"
          class="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          required
        />
      </div>

      <!-- 시간 선택 -->
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">시작 시간</label>
          <select
            v-model="form.startTime"
            class="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500"
          >
            <option v-for="slot in availableStartTimes" :key="slot" :value="slot">
              {{ slot }}
            </option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">종료 시간</label>
          <select
            v-model="form.endTime"
            class="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500"
          >
            <option v-for="slot in availableEndTimes" :key="slot" :value="slot">
              {{ slot }}
            </option>
          </select>
        </div>
      </div>

      <!-- 참석자 수 -->
      <div>
        <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">참석자 수</label>
        <input
          v-model.number="form.attendeesCount"
          type="number"
          min="1"
          :max="room?.capacity || 20"
          class="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500"
        />
        <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">최대 {{ room?.capacity || 20 }}명</p>
      </div>

      <!-- 설명 -->
      <div>
        <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">설명 (선택)</label>
        <textarea
          v-model="form.description"
          rows="3"
          placeholder="회의 내용이나 특이사항을 입력하세요"
          class="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-primary-500 resize-none"
        ></textarea>
      </div>

      <!-- 에러 메시지 -->
      <div v-if="error" class="bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-sm p-3 rounded-lg">
        {{ error }}
      </div>
    </form>

    <template #footer>
      <div class="flex justify-end gap-3">
        <button
          type="button"
          @click="handleClose"
          class="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-slate-600 hover:bg-gray-200 dark:hover:bg-slate-500 rounded-lg transition-colors"
        >
          취소
        </button>
        <button
          @click="handleSubmit"
          :disabled="loading || !form.title"
          class="px-4 py-2 text-white bg-primary-600 hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed rounded-lg transition-colors"
        >
          {{ loading ? '예약 중...' : '예약하기' }}
        </button>
      </div>
    </template>
  </Modal>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import Modal from '@/components/common/Modal.vue'
import { useReservationsStore } from '@/stores/reservations'
import { generateTimeSlots } from '@/utils/timeSlots'

const props = defineProps({
  modelValue: Boolean,
  room: Object,
  selectedDate: String,
  startTime: String,
  endTime: String
})

const emit = defineEmits(['update:modelValue', 'success'])

const reservationsStore = useReservationsStore()

const isOpen = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const modalTitle = computed(() => `예약하기 - ${props.room?.name || ''}`)

const form = ref({
  title: '',
  description: '',
  startTime: '',
  endTime: '',
  attendeesCount: 1
})

const loading = ref(false)
const error = ref('')

// 시간 슬롯 목록
const timeSlots = generateTimeSlots(9, 18, 30)
const availableStartTimes = computed(() => timeSlots.map(s => s.startTime))
const availableEndTimes = computed(() => {
  const startIndex = timeSlots.findIndex(s => s.startTime === form.value.startTime)
  if (startIndex === -1) return []
  return timeSlots.slice(startIndex + 1).map(s => s.startTime).concat(['18:00'])
})

// props 변경 시 폼 초기화
watch(() => [props.startTime, props.endTime], ([start, end]) => {
  form.value.startTime = start || '09:00'
  form.value.endTime = end || '09:30'
}, { immediate: true })

watch(isOpen, (open) => {
  if (open) {
    form.value.title = ''
    form.value.description = ''
    form.value.attendeesCount = 1
    error.value = ''
  }
})

async function handleSubmit() {
  if (!form.value.title.trim()) {
    error.value = '회의 제목을 입력해주세요.'
    return
  }

  loading.value = true
  error.value = ''

  const result = await reservationsStore.createReservation({
    room_id: props.room.id,
    title: form.value.title,
    description: form.value.description,
    reservation_date: props.selectedDate,
    start_time: form.value.startTime,
    end_time: form.value.endTime,
    attendees_count: form.value.attendeesCount
  })

  loading.value = false

  if (result.success) {
    emit('success', result.reservation)
    handleClose()
  } else {
    error.value = result.message
  }
}

function handleClose() {
  isOpen.value = false
}
</script>
