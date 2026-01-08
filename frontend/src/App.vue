<template>
  <div class="min-h-screen bg-gray-50 dark:bg-slate-900 transition-colors duration-300">
    <Header v-if="isAuthenticated" />
    <main class="container mx-auto px-4 py-6">
      <router-view />
    </main>
    <!-- AI 챗봇 -->
    <ChatBot v-if="isAuthenticated" />
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useThemeStore } from '@/stores/theme'
import Header from '@/components/common/Header.vue'
import ChatBot from '@/components/chat/ChatBot.vue'

const authStore = useAuthStore()
const themeStore = useThemeStore()
const isAuthenticated = computed(() => authStore.isAuthenticated)

// 테마 초기화
onMounted(() => {
  themeStore.applyTheme
})
</script>
