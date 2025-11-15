<template>
  <div class="store-card">
    <!-- 메인 썸네일 -->
    <img
      class="thumbnail"
      :src="mainImage"
      alt="store image"
    />

    <!-- 여러 장일 때 아래에 작은 썸네일 리스트 -->
    <div v-if="subImages.length" class="sub-thumbnails">
      <img
        v-for="(img, idx) in subImages"
        :key="idx"
        class="sub-thumbnail"
        :src="img"
        alt="store sub image"
      />
    </div>

    <p class="name">{{ store.name }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  store: {
    id: string | number
    name: string
    category?: string
    description?: string
    image?: string | string[]
    visitedImage?: string | string[]
    visited?: boolean
  }
}>()

const fallback = '/default-store.png'

// 메인 이미지
const mainImage = computed(() => {
  const src = props.store.visited ? props.store.visitedImage : props.store.image

  if (Array.isArray(src)) {
    return src[0] ?? fallback
  }
  return src || fallback
})

// 서브 썸네일들 
const subImages = computed(() => {
  const src = props.store.visited ? props.store.visitedImage : props.store.image

  if (Array.isArray(src)) {
    return src.slice(1)
  }
  return []
})
</script>

<style scoped>
.store-card {
  display: flex;
  flex-direction: column;   /* 세로 배치 */
  align-items: center;      /* 이미지/텍스트 가운데 정렬 */
  background-color: #fff;
  border: 1px solid #ddd;
  padding: 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  box-sizing: border-box;
}

.store-card:hover {
  transform: scale(1.03);
  box-shadow: 0 3px 6px rgba(0, 0, 0, 0.1);
}

.thumbnail {
  width: 100px;
  height: 100px;
  object-fit: cover;
  border-radius: 6px;
  margin-bottom: 8px;
}

.sub-thumbnails {
  display: flex;
  gap: 4px;
  overflow-x: auto;  /* 이미지 많으면 좌우 스크롤 */
  margin-bottom: 6px;
}

.sub-thumbnail {
  width: 40px;
  height: 40px;
  object-fit: cover;
  border-radius: 4px;
}

.name {
  font-weight: bold;
  font-size: 16px;
  margin: 0;
  text-align: center;
}
</style>
