<!-- src/components/game/UserDataPanel.vue -->
<template>
  <v-sheet class="panel-root d-flex flex-column h-100" color="#FFF7D6">
    <!-- ▷ 고정 헤더(탭) -->
    <v-sheet class="header-wrap" color="#FFF2A8" elevation="0">
      <v-tabs
        v-model="activeTab"
        class="header-tabs"
        density="comfortable"
        height="48"
        grow
        fixed-tabs
      >
        <v-tab value="user">사용자 정보</v-tab>
        <v-tab value="search">가게 검색</v-tab>
        <v-tab value="dex">도감</v-tab>
      </v-tabs>
    </v-sheet>

    <!-- ▷ 본문 -->
    <v-window v-model="activeTab" class="content-wrap">
      <!-- 사용자 정보 탭: 안내만 노출 -->
      <v-window-item value="user">
        <div class="stack gap-12">
          <Userinfo class="w-100" />
          <MiniGameInfo class="w-100" />
          <!-- ⛔️ 아래 영역(캐릭터ID/액션버튼/기록)은 완전히 제거 -->
        </div>
      </v-window-item>

      <!-- 가게 검색 -->
      <v-window-item value="search">
        <StoreSearch class="w-100" />
      </v-window-item>

      <!-- 도감 -->
      <v-window-item value="dex">
        <StoreCollection class="w-100" />
      </v-window-item>
    </v-window>
  </v-sheet>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import Userinfo from '@/components/game/Userinfo.vue'
import MiniGameInfo from '@/components/game/MiniGameInfo.vue'
import StoreSearch from '@/components/store/StoreSearch.vue'
import StoreCollection from '@/components/store/StoreCollection.vue'

const activeTab = ref<'user' | 'search' | 'dex'>('user')
</script>

<style scoped>
.panel-root {
  min-width: 340px;
  overflow: hidden;
}

/* ▷ 헤더(탭) */
.header-wrap {
  position: sticky;
  top: 0;
  z-index: 10;
  border-bottom: 1px solid #F0E3A1;
}

.header-tabs .v-tab {
  height: 48px !important;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
}

/* ▷ 본문만 스크롤 */
.content-wrap {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  padding: 12px;
}

/* 유틸 */
.stack { display: flex; flex-direction: column; }
.gap-12 { gap: 12px; }

/* Vuetify 내부 폭 보정 */
:deep(.v-card),
:deep(.v-list),
:deep(.v-expansion-panels),
:deep(form) { width: 100%; }

/* 입력/버튼 */
:deep(.v-input), :deep(.v-field) { width: 100%; }
:deep(.v-btn.block) { width: 100%; }
</style>
