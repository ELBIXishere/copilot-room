<template>
  <div>
    <!-- 페이지 헤더 -->
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white">내 예약</h1>
      <p class="text-gray-600 dark:text-gray-400 mt-1">내가 예약한 회의실 목록입니다</p>
    </div>

    <!-- 로딩 상태 -->
    <div v-if="loading" class="flex items-center justify-center py-12">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
    </div>

    <!-- 예약 목록 -->
    <div v-else-if="myReservations.length > 0" class="space-y-4">
      <div
        v-for="reservation in myReservations"
        :key="reservation.id"
        class="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 p-5 hover:shadow-md transition-shadow"
      >
        <div class="flex items-start justify-between">
          <div class="flex-1">
            <div class="flex items-center gap-3">
              <h3 class="text-lg font-semibold text-gray-900 dark:text-white">{{ reservation.title }}</h3>
              <span
                :class="getStatusClass(reservation)"
                class="px-2 py-0.5 text-xs font-medium rounded-full"
              >
                {{ getStatusText(reservation) }}
              </span>
            </div>

            <div class="mt-2 space-y-1 text-sm text-gray-600 dark:text-gray-400">
              <div class="flex items-center gap-2">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                <span>{{ reservation.room?.name }}</span>
                <span class="text-gray-400 dark:text-gray-500">{{ reservation.room?.location }}</span>
              </div>

              <div class="flex items-center gap-2">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>{{ formatDate(reservation.reservation_date) }}</span>
              </div>

              <div class="flex items-center gap-2">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{{ formatTime(reservation.start_time) }} - {{ formatTime(reservation.end_time) }}</span>
              </div>
            </div>

            <p v-if="reservation.description" class="mt-3 text-sm text-gray-500 dark:text-gray-400">
              {{ reservation.description }}
            </p>
          </div>

          <button
            v-if="canCancel(reservation)"
            @click="handleCancel(reservation)"
            class="px-3 py-1.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
          >
            취소
          </button>
        </div>
      </div>
    </div>

    <!-- 예약 없을 때 -->
    <div v-else class="bg-white dark:bg-slate-800 rounded-lg shadow p-12 text-center">
      <svg class="w-16 h-16 mx-auto text-gray-300 dark:text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
      <h3 class="mt-4 text-lg font-medium text-gray-900 dark:text-white">예약 내역이 없습니다</h3>
      <p class="mt-2 text-gray-500 dark:text-gray-400">회의실을 예약해보세요</p>
      <router-link
        to="/"
        class="mt-4 inline-block px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
      >
        예약하러 가기
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { format, parseISO, isAfter } from 'date-fns'
import { ko } from 'date-fns/locale'
import { useReservationsStore } from '@/stores/reservations'

const reservationsStore = useReservationsStore()

const myReservations = computed(() => reservationsStore.myReservations)
const loading = computed(() => reservationsStore.loading)

function formatDate(dateStr) {
  return format(parseISO(dateStr), 'yyyy년 M월 d일 (EEE)', { locale: ko })
}

function formatTime(timeStr) {
  return timeStr?.substring(0, 5) || ''
}

function getStatusClass(reservation) {
  const isPast = !isAfter(
    parseISO(`${reservation.reservation_date}T${reservation.end_time}`),
    new Date()
  )
  
  if (isPast) {
    return 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
  }
  return 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400'
}

function getStatusText(reservation) {
  const isPast = !isAfter(
    parseISO(`${reservation.reservation_date}T${reservation.end_time}`),
    new Date()
  )
  
  if (isPast) {
    return '완료'
  }
  return '예정'
}

function canCancel(reservation) {
  return isAfter(
    parseISO(`${reservation.reservation_date}T${reservation.start_time}`),
    new Date()
  )
}

async function handleCancel(reservation) {
  if (!confirm(`"${reservation.title}" 예약을 취소하시겠습니까?`)) {
    return
  }

  const result = await reservationsStore.cancelReservation(reservation.id)
  if (!result.success) {
    alert(result.message)
  }
}

onMounted(() => {
  reservationsStore.fetchMyReservations()
})
</script>
