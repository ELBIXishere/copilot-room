import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export const useThemeStore = defineStore('theme', () => {
  // 시스템 설정 또는 저장된 테마 불러오기
  const getInitialTheme = () => {
    const saved = localStorage.getItem('theme')
    if (saved) return saved
    
    // 시스템 설정 확인
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark'
    }
    return 'light'
  }

  const theme = ref(getInitialTheme())
  const isDark = ref(theme.value === 'dark')

  // 테마 변경 함수
  function setTheme(newTheme) {
    theme.value = newTheme
    isDark.value = newTheme === 'dark'
    localStorage.setItem('theme', newTheme)
    applyTheme()
  }

  // 테마 토글
  function toggleTheme() {
    setTheme(isDark.value ? 'light' : 'dark')
  }

  // DOM에 테마 적용
  function applyTheme() {
    if (isDark.value) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }

  // 초기 테마 적용
  applyTheme()

  // 시스템 테마 변경 감지
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!localStorage.getItem('theme')) {
      setTheme(e.matches ? 'dark' : 'light')
    }
  })

  return {
    theme,
    isDark,
    setTheme,
    toggleTheme
  }
})
