// src/api/kakao.ts
export type KakaoPayload = {
  type: 'KAKAO_LOGIN_DONE';
  userId: number;
  kakaoId: number;
  nickname?: string | null;
  email?: string | null;
  profileImage?: string | null;
  accessToken: string;
  refreshToken: string;
};

export async function kakaoLoginViaPopup(): Promise<KakaoPayload> {
  const BACKEND = import.meta.env.VITE_BACKEND_BASE ?? 'http://localhost:8080';
  const ORIGIN  = window.location.origin; // 예: http://localhost:5173

  const rawState = `popup|${ORIGIN}`;
  const state = encodeURIComponent(rawState);
  const loginUrl = `${BACKEND}/auth/kakao/login?state=${state}&prompt=login`;
  const payload: KakaoPayload = await new Promise((resolve, reject) => {
    const onMessage = (ev: MessageEvent) => {
      if (!ev.data || ev.data.type !== 'KAKAO_LOGIN_DONE') return;

      const safe = { ...ev.data, accessToken: '***', refreshToken: '***' };
      console.log('[KAKAO LOGIN] payload:', ev.origin, safe);
      const allowedOrigins = [ORIGIN, 'http://localhost:8080'];
      if (!allowedOrigins.includes(ev.origin)) {
        console.warn('[KAKAO LOGIN] origin mismatch. expected one of', allowedOrigins, 'got', ev.origin);
        return;
      }

      if (!ev.data || ev.data.type !== 'KAKAO_LOGIN_DONE') return;
      cleanup();
      resolve(ev.data); 
    };
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error('로그인 시간 초과'));
    }, 60_000);

    let popup: Window | null = null;
    const closedWatch = setInterval(() => {
      if (popup && popup.closed) {
        clearInterval(closedWatch);
        cleanup();
        reject(new Error('팝업이 닫혔습니다.'));
      }
    }, 500);

    const cleanup = () => {
      clearTimeout(timeout);
      window.removeEventListener('message', onMessage);
      try { popup?.close(); } catch {}
    };

    window.addEventListener('message', onMessage);

    // ✅ 팝업은 여기서 "한 번만" 연다 (features도 여기서 정의)
    const w = 480, h = 640;
    const left = window.screenX + Math.max(0, (window.outerWidth - w) / 2);
    const top  = window.screenY + Math.max(0, (window.outerHeight - h) / 2);
    const features = `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`;

    popup = window.open(loginUrl, 'kakaoLogin', features);
    if (!popup) {
      cleanup();
      reject(new Error('팝업이 차단되었습니다. 브라우저에서 팝업을 허용해 주세요.'));
    }
  });

  // 토큰/유저 저장 (필요 시 스토어로 이동)
  localStorage.setItem('accessToken', payload.accessToken);
  localStorage.setItem('refreshToken', payload.refreshToken);
  localStorage.setItem('userId', String(payload.userId));
  if (payload.nickname != null)            localStorage.setItem('nickname', payload.nickname ?? '');
  if (payload.email !== undefined)         localStorage.setItem('email', payload.email ?? '');
  if (payload.profileImage !== undefined)  localStorage.setItem('profileImage', payload.profileImage ?? '');

  return payload;
}
