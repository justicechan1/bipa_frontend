<template>
  <div class="login-page">
    <img class="background" src="@/assets/images/full_display.png" alt="배경 이미지" />
    <img class="logo" src="@/assets/images/로고.png" alt="게임 첫 화면" />
    <button class="start-btn" @click="startGame">게임 시작하기</button>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useUser } from '@/store/User'
import { kakaoLoginViaPopup } from '@/api/kakao'
import api from '@/api/axios'

const router = useRouter()
const { user, setNickname } = useUser()

async function startGame() {
  try {
    const payload = await kakaoLoginViaPopup()
    user.id = Number(payload.userId)
    setNickname(payload.nickname || '게스트')
    localStorage.setItem('nickname', payload.nickname || '게스트')

    // (선택) 보호 API 호출 테스트
    await api.get('/api/me')

    router.push('/game')
  } catch (e: any) {
    console.error('로그인 실패:', e)
    alert(e?.message || '로그인에 실패했습니다.')
  }
}
</script>

<style scoped>
.login-page { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; overflow: hidden; }
.background { position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover; object-position: 85% center; z-index: -1; }
.logo { width: 400px; margin-bottom: 40px; position: relative; z-index: 1; filter: drop-shadow(0 0 12px rgba(0,0,0,0.5)); }
.start-btn { background-color: #FEE500; border: none; padding: 18px 36px; font-size: 24px; font-weight: bold; border-radius: 10px; cursor: pointer; position: relative; z-index: 1; box-shadow: 0 4px 12px rgba(0,0,0,0.3); transition: transform .2s ease-in-out, background-color .2s ease-in-out; }
.start-btn:hover { background-color: #ffde00; transform: scale(1.05); }
</style>
