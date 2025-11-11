<template>
  <div class="kakao-login">
    <button @click="loginWithKakao">카카오로 로그인</button>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useUser } from '@/store/User'
import { kakaoLoginViaPopup } from '@/api/kakao'   

const router = useRouter()
const { setNickname } = useUser()

async function loginWithKakao() {
  try {
    // 1) 팝업으로 카카오 로그인 → 백엔드 콜백이 JWT를 postMessage로 전달
    const payload = await kakaoLoginViaPopup()
    // payload: { userId, kakaoId, nickname, email, profileImage, accessToken, refreshToken, ... }

    // nickname이 undefined|null이면 '게스트'로 대체
    const nickname = payload?.nickname ?? '게스트'
    setNickname(nickname)

    // (원하면 localStorage에도 저장)
    localStorage.setItem('nickname', nickname)

    alert(`환영합니다, ${nickname}님!`)
    router.push('/game')
  } catch (e: any) {
    console.error('로그인 실패:', e)
    alert(e?.message || '로그인에 실패했습니다.')
  }
}
</script>

<style scoped>
button {
  background-color: #fee500;
  border: none;
  padding: 10px 20px;
  font-size: 16px;
  font-weight: bold;
  border-radius: 8px;
  cursor: pointer;
}
</style>
