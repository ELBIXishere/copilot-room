<template>
  <div>
    <!-- 페이지 헤더 -->
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white">회의실 예약</h1>
      <p class="text-gray-600 dark:text-gray-400 mt-1">원하는 회의실과 시간을 선택하여 예약하세요</p>
    </div>

    <!-- 날짜 선택 -->
    <div class="bg-white dark:bg-slate-800 rounded-lg shadow dark:shadow-slate-900/50 p-4 mb-6 transition-colors duration-300">
      <div class="flex items-center gap-4 flex-wrap">
        <label class="text-sm font-medium text-gray-700 dark:text-gray-300">날짜 선택</label>
        <input
          v-model="selectedDate"
          type="date"
          :min="minDate"
          class="px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        />
        <div class="flex gap-2">
          <button
            @click="goToToday"
            class="px-3 py-2 text-sm text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded-lg transition-colors"
          >
            오늘
          </button>
          <button
            @click="goToPrevDay"
            class="px-3 py-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            ← 이전
          </button>
          <button
            @click="goToNextDay"
            class="px-3 py-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            다음 →
          </button>
        </div>
      </div>
    </div>

    <!-- 로딩 상태 -->
    <div v-if="loading" class="flex items-center justify-center py-12">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 dark:border-primary-400"></div>
      <span class="ml-3 text-gray-600 dark:text-gray-400">불러오는 중...</span>
    </div>

    <!-- 회의실이 없을 때 -->
    <div v-else-if="rooms.length === 0" class="bg-white dark:bg-slate-800 rounded-lg shadow dark:shadow-slate-900/50 p-12 text-center transition-colors duration-300">
      <svg class="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      </svg>
      <h3 class="mt-4 text-lg font-medium text-gray-900 dark:text-white">등록된 회의실이 없습니다</h3>
      <p class="mt-2 text-gray-500 dark:text-gray-400">먼저 회의실을 등록해주세요</p>
      <router-link
        to="/rooms"
        class="mt-4 inline-block px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
      >
        회의실 등록하기
      </router-link>
    </div>

    <!-- 타임슬롯 그리드 -->
    <TimeSlotGrid
      v-else
      :rooms="rooms"
      :reservations="reservations"
      :selected-date="selectedDate"
      @slot-click="handleSlotClick"
    />

    <!-- 예약 폼 모달 -->
    <ReservationForm
      v-model="showReservationForm"
      :room="selectedRoom"
      :selected-date="selectedDate"
      :start-time="selectedStartTime"
      :end-time="selectedEndTime"
      @success="handleReservationSuccess"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { format, addDays, subDays } from 'date-fns'
import { useRoomsStore } from '@/stores/rooms'
import { useReservationsStore } from '@/stores/reservations'
import TimeSlotGrid from '@/components/reservation/TimeSlotGrid.vue'
import ReservationForm from '@/components/reservation/ReservationForm.vue'

const roomsStore = useRoomsStore()
const reservationsStore = useReservationsStore()

const rooms = computed(() => roomsStore.rooms)
const reservations = computed(() => reservationsStore.reservations)
const loading = computed(() => roomsStore.loading || reservationsStore.loading)

// 날짜 관리
const today = format(new Date(), 'yyyy-MM-dd')
const minDate = today
const selectedDate = ref(today)

// 예약 폼 상태
const showReservationForm = ref(false)
const selectedRoom = ref(null)
const selectedStartTime = ref('')
const selectedEndTime = ref('')

// 날짜 이동 함수
function goToToday() {
  selectedDate.value = today
}

function goToPrevDay() {
  const current = new Date(selectedDate.value)
  const prev = subDays(current, 1)
  if (format(prev, 'yyyy-MM-dd') >= minDate) {
    selectedDate.value = format(prev, 'yyyy-MM-dd')
  }
}

function goToNextDay() {
  const current = new Date(selectedDate.value)
  selectedDate.value = format(addDays(current, 1), 'yyyy-MM-dd')
}

// 슬롯 클릭 핸들러
function handleSlotClick({ room, slot, date }) {
  selectedRoom.value = room
  selectedStartTime.value = slot.startTime
  selectedEndTime.value = slot.endTime
  showReservationForm.value = true
}

// 예약 성공 핸들러
function handleReservationSuccess() {
  // 예약 목록 새로고침
  reservationsStore.fetchReservations({ date: selectedDate.value })
}

// 날짜 변경 시 예약 목록 새로고침
watch(selectedDate, (newDate) => {
  reservationsStore.fetchReservations({ date: newDate })
})

// 초기 데이터 로드
onMounted(async () => {
  await roomsStore.fetchRooms()
  await reservationsStore.fetchReservations({ date: selectedDate.value })
})
</script>
