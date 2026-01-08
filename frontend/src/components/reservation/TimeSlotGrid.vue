<template>
  <div class="timeslot-grid bg-white dark:bg-slate-800 rounded-lg shadow dark:shadow-slate-900/50 transition-colors duration-300">
    <!-- 헤더: 회의실 목록 -->
    <div class="flex border-b border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-700/50 rounded-t-lg">
      <div class="w-20 flex-shrink-0 py-3 px-3 font-medium text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-slate-700">
        시간
      </div>
      <div
        v-for="room in rooms"
        :key="room.id"
        class="flex-1 py-3 px-2 text-center font-medium text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-slate-700 last:border-r-0"
      >
        <div class="text-sm">{{ room.name }}</div>
        <div class="text-xs text-gray-500 dark:text-gray-400">{{ room.location }}</div>
      </div>
    </div>

    <!-- 타임슬롯 그리드 -->
    <div class="max-h-[600px] overflow-y-auto">
      <div
        v-for="slot in timeSlots"
        :key="slot.index"
        class="time-row"
        :class="{ 'bg-gray-50 dark:bg-slate-700/30': slot.isHalfHour }"
      >
        <!-- 시간 라벨 -->
        <div
          class="time-label"
          :class="{ 'font-semibold text-gray-900 dark:text-white': !slot.isHalfHour, 'text-gray-600 dark:text-gray-400': slot.isHalfHour }"
        >
          {{ slot.label }}
        </div>

        <!-- 각 회의실별 슬롯 -->
        <div
          v-for="room in rooms"
          :key="`${room.id}-${slot.index}`"
          class="slot-cell flex items-center justify-center text-xs"
          :class="getSlotClass(room.id, slot)"
          @click="handleSlotClick(room, slot)"
        >
          <template v-if="getReservation(room.id, slot)">
            <span class="truncate px-1">{{ getReservation(room.id, slot).title }}</span>
          </template>
        </div>
      </div>
    </div>

    <!-- 범례 -->
    <div class="flex items-center justify-end gap-4 px-4 py-2 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-700/50 rounded-b-lg text-xs">
      <div class="flex items-center gap-1">
        <div class="w-4 h-4 bg-white dark:bg-slate-600 border border-gray-300 dark:border-slate-500 rounded"></div>
        <span class="text-gray-600 dark:text-gray-400">예약 가능</span>
      </div>
      <div class="flex items-center gap-1">
        <div class="w-4 h-4 bg-blue-500 rounded"></div>
        <span class="text-gray-600 dark:text-gray-400">예약됨</span>
      </div>
      <div class="flex items-center gap-1">
        <div class="w-4 h-4 bg-blue-200 dark:bg-blue-400 rounded"></div>
        <span class="text-gray-600 dark:text-gray-400">선택됨</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { generateTimeSlots, getOverlappingReservation } from '@/utils/timeSlots'

const props = defineProps({
  rooms: {
    type: Array,
    required: true
  },
  reservations: {
    type: Array,
    default: () => []
  },
  selectedDate: {
    type: String,
    required: true
  },
  selectedSlots: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['slot-click'])

// 09:00 ~ 18:00 사이의 30분 단위 슬롯 생성
const timeSlots = computed(() => generateTimeSlots(9, 18, 30))

// 특정 회의실의 예약 필터링
function getRoomReservations(roomId) {
  return props.reservations.filter(r => r.room_id === roomId)
}

// 해당 슬롯에 예약이 있는지 확인
function getReservation(roomId, slot) {
  const roomReservations = getRoomReservations(roomId)
  return getOverlappingReservation(slot, roomReservations)
}

// 슬롯 선택 여부 확인
function isSelected(roomId, slot) {
  return props.selectedSlots.some(
    s => s.roomId === roomId && s.startTime === slot.startTime
  )
}

// 슬롯 클래스 계산
function getSlotClass(roomId, slot) {
  const reservation = getReservation(roomId, slot)
  if (reservation) {
    return 'occupied'
  }
  if (isSelected(roomId, slot)) {
    return 'selected'
  }
  return ''
}

// 슬롯 클릭 핸들러
function handleSlotClick(room, slot) {
  const reservation = getReservation(room.id, slot)
  if (reservation) {
    // 이미 예약된 슬롯 클릭 시 예약 정보 표시 가능
    return
  }

  emit('slot-click', {
    room,
    slot,
    date: props.selectedDate
  })
}
</script>

<style scoped>
.time-row {
  @apply flex border-b border-gray-100 dark:border-slate-700 last:border-b-0;
}

.time-label {
  @apply w-20 flex-shrink-0 py-2 px-3 bg-gray-50 dark:bg-slate-700/50 text-sm border-r border-gray-200 dark:border-slate-700;
}

.slot-cell {
  @apply flex-1 min-h-[40px] border-r border-gray-100 dark:border-slate-700 last:border-r-0 cursor-pointer transition-colors;
}

.slot-cell:hover:not(.occupied) {
  @apply bg-blue-50 dark:bg-blue-900/30;
}

.slot-cell.occupied {
  @apply bg-blue-500 text-white cursor-default;
}

.slot-cell.selected {
  @apply bg-blue-200 dark:bg-blue-400;
}
</style>
