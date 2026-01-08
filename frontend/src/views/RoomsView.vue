<template>
  <div>
    <!-- 페이지 헤더 -->
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-900 dark:text-white">회의실 관리</h1>
        <p class="text-gray-600 dark:text-gray-400 mt-1">회의실을 등록하고 관리하세요</p>
      </div>
      <button
        @click="openCreateModal"
        class="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        회의실 등록
      </button>
    </div>

    <!-- 로딩 상태 -->
    <div v-if="loading" class="flex items-center justify-center py-12">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
    </div>

    <!-- 회의실 목록 -->
    <div v-else-if="rooms.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div
        v-for="room in rooms"
        :key="room.id"
        class="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden hover:shadow-md transition-shadow"
      >
        <!-- 회의실 정보 -->
        <div class="p-5">
          <div class="flex items-start justify-between">
            <div>
              <h3 class="text-lg font-semibold text-gray-900 dark:text-white">{{ room.name }}</h3>
              <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">{{ room.location }}</p>
            </div>
            <span class="px-2 py-1 bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 text-xs font-medium rounded-full">
              {{ room.capacity }}인
            </span>
          </div>

          <p v-if="room.description" class="text-sm text-gray-600 dark:text-gray-400 mt-3">
            {{ room.description }}
          </p>

          <!-- 편의시설 태그 -->
          <div v-if="room.amenities?.length" class="flex flex-wrap gap-2 mt-4">
            <span
              v-for="amenity in room.amenities"
              :key="amenity"
              class="px-2 py-1 bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 text-xs rounded"
            >
              {{ amenity }}
            </span>
          </div>
        </div>

        <!-- 액션 버튼 -->
        <div class="px-5 py-3 bg-gray-50 dark:bg-slate-700/50 border-t border-gray-100 dark:border-slate-600 flex justify-end gap-2">
          <button
            @click="openEditModal(room)"
            class="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-white dark:hover:bg-slate-600 rounded transition-colors"
          >
            수정
          </button>
          <button
            @click="handleDelete(room)"
            class="px-3 py-1.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded transition-colors"
          >
            삭제
          </button>
        </div>
      </div>
    </div>

    <!-- 회의실 없을 때 -->
    <div v-else class="bg-white dark:bg-slate-800 rounded-lg shadow p-12 text-center">
      <svg class="w-16 h-16 mx-auto text-gray-300 dark:text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      </svg>
      <h3 class="mt-4 text-lg font-medium text-gray-900 dark:text-white">등록된 회의실이 없습니다</h3>
      <p class="mt-2 text-gray-500 dark:text-gray-400">첫 번째 회의실을 등록해보세요</p>
      <button
        @click="openCreateModal"
        class="mt-4 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
      >
        회의실 등록하기
      </button>
    </div>

    <!-- 회의실 등록/수정 모달 -->
    <Modal v-model="showModal" :title="isEditing ? '회의실 수정' : '회의실 등록'" size="md">
      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            회의실 이름 <span class="text-red-500">*</span>
          </label>
          <input
            v-model="form.name"
            type="text"
            placeholder="대회의실 A"
            class="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-primary-500"
            required
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">위치</label>
          <input
            v-model="form.location"
            type="text"
            placeholder="3층 301호"
            class="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-primary-500"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">수용 인원</label>
          <input
            v-model.number="form.capacity"
            type="number"
            min="1"
            max="100"
            class="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">설명</label>
          <textarea
            v-model="form.description"
            rows="3"
            placeholder="회의실 설명을 입력하세요"
            class="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-primary-500 resize-none"
          ></textarea>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">편의시설</label>
          <div class="flex flex-wrap gap-2">
            <label
              v-for="amenity in availableAmenities"
              :key="amenity"
              class="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-slate-700 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-300"
            >
              <input
                type="checkbox"
                :value="amenity"
                v-model="form.amenities"
                class="rounded text-primary-600 focus:ring-primary-500 dark:bg-slate-600 dark:border-slate-500"
              />
              <span class="text-sm">{{ amenity }}</span>
            </label>
          </div>
        </div>

        <div v-if="error" class="bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-sm p-3 rounded-lg">
          {{ error }}
        </div>
      </form>

      <template #footer>
        <div class="flex justify-end gap-3">
          <button
            type="button"
            @click="closeModal"
            class="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-slate-600 hover:bg-gray-200 dark:hover:bg-slate-500 rounded-lg transition-colors"
          >
            취소
          </button>
          <button
            @click="handleSubmit"
            :disabled="submitting || !form.name"
            class="px-4 py-2 text-white bg-primary-600 hover:bg-primary-700 disabled:bg-gray-300 rounded-lg transition-colors"
          >
            {{ submitting ? '저장 중...' : (isEditing ? '수정' : '등록') }}
          </button>
        </div>
      </template>
    </Modal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoomsStore } from '@/stores/rooms'
import Modal from '@/components/common/Modal.vue'

const roomsStore = useRoomsStore()

const rooms = computed(() => roomsStore.rooms)
const loading = computed(() => roomsStore.loading)

const showModal = ref(false)
const isEditing = ref(false)
const editingRoomId = ref(null)
const submitting = ref(false)
const error = ref('')

const availableAmenities = ['프로젝터', 'TV 모니터', '화이트보드', '화상회의', '스피커폰', '에어컨']

const form = ref({
  name: '',
  location: '',
  capacity: 10,
  description: '',
  amenities: []
})

function resetForm() {
  form.value = {
    name: '',
    location: '',
    capacity: 10,
    description: '',
    amenities: []
  }
  error.value = ''
}

function openCreateModal() {
  isEditing.value = false
  editingRoomId.value = null
  resetForm()
  showModal.value = true
}

function openEditModal(room) {
  isEditing.value = true
  editingRoomId.value = room.id
  form.value = {
    name: room.name,
    location: room.location || '',
    capacity: room.capacity,
    description: room.description || '',
    amenities: room.amenities || []
  }
  error.value = ''
  showModal.value = true
}

function closeModal() {
  showModal.value = false
}

async function handleSubmit() {
  if (!form.value.name.trim()) {
    error.value = '회의실 이름을 입력해주세요.'
    return
  }

  submitting.value = true
  error.value = ''

  let result
  if (isEditing.value) {
    result = await roomsStore.updateRoom(editingRoomId.value, form.value)
  } else {
    result = await roomsStore.createRoom(form.value)
  }

  submitting.value = false

  if (result.success) {
    closeModal()
  } else {
    error.value = result.message
  }
}

async function handleDelete(room) {
  if (!confirm(`"${room.name}" 회의실을 삭제하시겠습니까?`)) {
    return
  }

  const result = await roomsStore.deleteRoom(room.id)
  if (!result.success) {
    alert(result.message)
  }
}

onMounted(() => {
  roomsStore.fetchRooms()
})
</script>
