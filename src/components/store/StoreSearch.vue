<template>
  <div class="store-search d-flex flex-column h-100">
    <!-- ===== 검색창만 표시 ===== -->
    <div class="filters px-3 py-2">
      <v-row align="center" no-gutters>
        <v-col cols="12">
          <v-text-field
            class="no-ellipsis"
            v-model="keyword"
            label="검색어를 입력하세요"
            density="comfortable"
            variant="outlined"
            hide-details
            clearable
            @keyup.enter="fetch"
          >
            <template #append-inner>
              <v-btn icon="mdi-magnify" variant="text" @click="fetch" />
            </template>
          </v-text-field>
        </v-col>
      </v-row>
    </div>

    <!-- ===== 상태 ===== -->
    <div class="px-3" v-show="loading || msg">
      <v-alert v-if="loading" type="info" variant="tonal" class="mb-2">불러오는 중…</v-alert>
      <v-alert v-else-if="msg" type="warning" variant="tonal" class="mb-2">{{ msg }}</v-alert>
    </div>

    <!-- ===== 결과(패널 내부 스크롤) ===== -->
    <div class="results flex-1 overflow-auto px-3 pb-3" v-show="!loading">
      <div class="text-caption mb-2">총 {{ total || results.length }}곳</div>

      <v-row dense>
        <v-col v-for="p in sorted" :key="rowKey(p)" cols="12" sm="6" md="4">
          <v-card class="rounded-xl" variant="outlined" @click="openPlaceDetail(p.place_name)">
            <!-- 리스트 카드에서는 대표 이미지 한 장만 -->
            <v-img :src="previewImage(p.image_url)" height="140" cover class="rounded-t-xl">
              <template #placeholder><div class="img-fallback">이미지 불러오는 중…</div></template>
              <template #error><div class="img-fallback">이미지 없음</div></template>

              <div class="card-tag" v-if="p.category" @click.stop="applyTag(p.category)">
                #{{ displayCategory(p.category) }}
              </div>
            </v-img>

            <v-card-text class="py-3">
              <div class="text-subtitle-1 font-weight-bold clamp-2">{{ p.place_name }}</div>
              <div v-if="p.address" class="text-body-2 text-grey-darken-1 clamp-2">{{ p.address }}</div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
    </div>

    <!-- ===== 상세 오버레이 ===== -->
    <teleport to="body">
      <transition name="slide-x-reverse-transition">
        <div v-if="detailOpen" class="overlay" role="dialog" aria-modal="true">
          <div class="overlay__backdrop" @click="closeDetail"></div>
          <div class="panel">
            <div class="panel__header">
              <div class="text-subtitle-1 font-weight-bold">{{ selected?.place_name || '상세' }}</div>
              <v-btn icon="mdi-close" variant="text" @click="closeDetail" />
            </div>
            <div class="panel__content">
              <!-- 메인 이미지: activeImageIndex 기준 + 클릭하면 확대 -->
              <v-img
                :src="currentMainImage"
                height="180"
                cover
                class="rounded-lg mb-2 main-image"
                @click="openZoom"
              >
                <template #placeholder><div class="img-fallback">이미지 불러오는 중…</div></template>
                <template #error><div class="img-fallback">이미지 없음</div></template>
              </v-img>

              <!-- 썸네일들: 클릭 시 메인 이미지 변경 -->
              <div
                v-if="selectedImages.length"
                class="detail-sub-thumbnails mb-3"
              >
                <v-img
                  v-for="(img, idx) in selectedImages"
                  :key="idx"
                  :src="img"
                  height="60"
                  width="60"
                  cover
                  class="detail-sub-thumbnail"
                  :class="{ 'detail-sub-thumbnail--active': idx === activeImageIndex }"
                  @click.stop="activeImageIndex = idx"
                >
                  <template #error><div class="img-fallback">X</div></template>
                </v-img>
              </div>

              <div class="mb-2" v-if="selected?.category">
                <v-chip size="small" color="grey-darken-1" variant="flat">
                  #{{ displayCategory(selected!.category) }}
                </v-chip>
              </div>

              <v-list density="comfortable" lines="two" variant="flat">
                <v-list-item v-if="selected?.address" title="주소" :subtitle="selected.address" />
                <v-list-item v-if="selected?.business_hours" title="영업시간" :subtitle="selected.business_hours" />
                <template v-if="Array.isArray(selected?.menu) && selected!.menu.length">
                  <v-divider class="my-2" />
                  <v-list-subheader>메뉴</v-list-subheader>
                  <v-list-item
                    v-for="m in selected!.menu"
                    :key="menuKey(m)"
                    :title="menuName(m)"
                    :subtitle="menuPrice(m)"
                  />
                </template>
              </v-list>

              <div v-if="detailLoading" class="text-caption text-grey">상세 불러오는 중…</div>
              <div v-else-if="detailMsg" class="text-caption text-grey">{{ detailMsg }}</div>
            </div>
          </div>
        </div>
      </transition>
    </teleport>

    <!-- 확대 보기(라이트박스) -->
    <teleport to="body">
      <transition name="fade">
        <div v-if="zoomOpen" class="zoom-overlay" @click="closeZoom">
          <img :src="currentMainImage" class="zoom-image" alt="zoomed image" />
        </div>
      </transition>
    </teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import api from '@/api/axios'
import { useUser } from '@/store/User'

type Division = 'all' | 'cafe' | 'restaurant' | 'tour'
type MenuLike = string | { name?: string; price?: number | string }
type UIPlace = {
  place_name: string
  address?: string
  image_url?: string[] | string
  category?: string
  distance?: number
  rating?: number
}

const { user } = useUser()

const division = ref<Division>('all')
const keyword  = ref('')
const sortKey  = ref<'name'|'distance'|'rating'>('name')

const divisionItems = [
  { title: '전체', value: 'all' },
  { title: '카페', value: 'cafe' },
  { title: '음식점', value: 'restaurant' },
  { title: '관광', value: 'tour' },
]
const sortItems = [
  { title: '이름', value: 'name' },
  { title: '거리', value: 'distance' },
  { title: '평점', value: 'rating' },
]

const results = ref<UIPlace[]>([])
const loading = ref(false)
const msg     = ref('')
const total   = ref(0)

const detailOpen    = ref(false)
const selected      = ref<any>(null)
const detailLoading = ref(false)
const detailMsg     = ref('')

const filterSnapshot = ref<{ division: Division; keyword: string; sortKey: 'name'|'distance'|'rating' } | null>(null)

const PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="100%" height="100%" fill="#f3f3f3"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#aaaaaa" font-family="Arial" font-size="16">no image</text></svg>`)

const rowKey = (p: UIPlace) => `${(p.place_name || '').toLowerCase()}|${(p.address || '').toLowerCase()}`

function displayCategory(raw?: string) {
  const s = (raw || '').toLowerCase()
  if (s.includes('cafe') || s === 'cafe') return '카페'
  if (s.includes('restaurant') || s === 'restaurant') return '음식점'
  if (s.includes('tour') || s === 'tour') return '관광'
  return raw || ''
}

/** 공통: 이미지 배열로 변환 */
function extractImages(img?: string | string[] | null): string[] {
  if (!img) return []
  if (Array.isArray(img)) return img.filter(s => !!s)

  const s = String(img).trim()
  if (!s) return []
  if (s.startsWith('[')) {
    try {
      const a = JSON.parse(s)
      if (Array.isArray(a)) {
        return a.filter((x: any) => typeof x === 'string' && x.trim().length > 0)
      }
    } catch {}
  }
  return [s]
}

/** 리스트 카드에서 대표 이미지 1장만 필요할 때 */
function previewImage(img?: string | string[] | null): string {
  const arr = extractImages(img)
  return arr[0] || PLACEHOLDER
}

/** 상세 패널용 이미지 배열 */
const selectedImages = computed<string[]>(() => {
  return extractImages(selected.value?.image_url ?? null)
})

/** 현재 메인으로 보여줄 이미지 (썸네일 클릭 시 바뀜) */
const activeImageIndex = ref(0)
const currentMainImage = computed(() => {
  const arr = selectedImages.value
  if (!arr.length) return PLACEHOLDER
  if (activeImageIndex.value < 0 || activeImageIndex.value >= arr.length) return arr[0]
  return arr[activeImageIndex.value]
})

/** 확대 모달 상태 */
const zoomOpen = ref(false)
const openZoom = () => {
  if (selectedImages.value.length) zoomOpen.value = true
}
const closeZoom = () => {
  zoomOpen.value = false
}

const menuKey   = (m: MenuLike) => (typeof m === 'string' ? m : (m.name ?? JSON.stringify(m)))
const menuName  = (m: MenuLike) => (typeof m === 'string' ? m : (m?.name ?? ''))
const menuPrice = (m: MenuLike) => {
  const v = typeof m === 'string' ? undefined : m?.price
  if (v === undefined || v === null || v === '') return ''
  const n = typeof v === 'number' ? v : Number(String(v).replace(/[^0-9.-]/g, ''))
  return Number.isFinite(n) ? n.toLocaleString('ko-KR') + '원' : String(v)
}

async function fetch() {
  loading.value = true
  msg.value = ''
  try {
    const body: any = { search: keyword.value || '' }
    if (division.value !== 'all') body.division = division.value
    const uid = Number((user as any)?.id)
    if (uid) body.user = { user_id: uid }

    const { data } = await api.post('/place/search_place', body)
    const raw: UIPlace[] = (data?.results ?? []).map((it: any) => ({
      place_name: it.place_name,
      address: it.address,
      image_url: it.image_url,
      category: it.category,
      distance: it.distance ?? undefined,
      rating: it.rating ?? undefined
    }))

    results.value = raw
    total.value   = Number(data?.total ?? raw.length)
  } catch (e: any) {
    results.value = []
    msg.value = e?.response?.data?.message ?? '조회에 실패했습니다.'
  } finally {
    loading.value = false
  }
}

const sorted = computed<UIPlace[]>(() => {
  const arr = [...results.value]
  switch (sortKey.value) {
    case 'distance': return arr.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity))
    case 'rating'  : return arr.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1))
    default        : return arr.sort((a, b) => a.place_name.localeCompare(b.place_name, 'ko'))
  }
})

async function openPlaceDetail(name: string) {
  detailOpen.value = true
  detailLoading.value = true
  detailMsg.value = ''
  selected.value = null
  activeImageIndex.value = 0
  zoomOpen.value = false
  try {
    const { data } = await api.post('/place/select_place', { place: { place_name: name } })
    selected.value = data?.place ?? null
    if (!selected.value) detailMsg.value = '상세 정보를 불러오지 못했습니다.'
  } catch (e: any) {
    detailMsg.value = e?.response?.data?.message ?? '상세 정보를 불러오지 못했습니다.'
  } finally {
    detailLoading.value = false
  }
}

function applyTag(raw: string) {
  if (!filterSnapshot.value) {
    filterSnapshot.value = { division: division.value, keyword: keyword.value, sortKey: sortKey.value }
  }
  const c = (raw || '').toLowerCase()
  if (c.includes('cafe')) division.value = 'cafe'
  else if (c.includes('restaurant')) division.value = 'restaurant'
  else if (c.includes('tour')) division.value = 'tour'
  else division.value = 'all'
  keyword.value = ''
  fetch()
}

function closeDetail() {
  detailOpen.value = false
  zoomOpen.value   = false
  if (filterSnapshot.value) {
    const s = filterSnapshot.value
    division.value = s.division
    keyword.value  = s.keyword
    sortKey.value  = s.sortKey
    filterSnapshot.value = null
    fetch()
  }
}

watch([division, sortKey], () => fetch())
onMounted(fetch)
</script>

<style scoped>
.store-search{
  background:#fffbe6;
  border:1px solid #f2e7a1;
  border-radius:12px;
}

/* 검색 필드 라운드 */
.filters :deep(.v-field){ border-radius:14px; }

/* no-ellipsis: 필드 내부 텍스트 잘림 금지 */
.filters :deep(.no-ellipsis .v-field__input),
.filters :deep(.no-ellipsis .v-field-label),
.filters :deep(.no-ellipsis .v-select__selection-text),
.filters :deep(.no-ellipsis .sel-text),
.filters :deep(.no-ellipsis input) {
  font-size: 13px !important;
  white-space: nowrap !important;
  overflow: visible !important;
  text-overflow: clip !important;
  max-width: 100% !important;
}

/* 카드 태그 */
.card-tag{
  position:absolute; left:10px; bottom:10px;
  padding:4px 8px; border-radius:999px;
  background:rgba(0,0,0,.55); color:#fff; font-size:12px; font-weight:700;
}

/* v-img fallback */
.img-fallback{
  display:flex; align-items:center; justify-content:center;
  width:100%; height:100%;
  background:#f7f7f7; color:#9e9e9e; font-size:12px;
}

/* 2줄 말줄임 */
.clamp-2{
  display:-webkit-box;
  -webkit-line-clamp:2;
  -webkit-box-orient:vertical;
  overflow:hidden;
}

/* 상세 오버레이 */
.overlay{ position:fixed; inset:0; z-index:2000; }
.overlay__backdrop{ position:absolute; inset:0; background:rgba(0,0,0,.45); }
.panel{
  position:absolute; right:0; top:0; height:100%; width:min(420px, 92vw);
  background:#fff; border-top-left-radius:16px; border-bottom-left-radius:16px;
  box-shadow:-8px 0 28px rgba(0,0,0,.18); display:flex; flex-direction:column;
}
.panel__header{
  position:sticky; top:0; display:flex; align-items:center; justify-content:space-between; gap:8px;
  padding:12px; border-bottom:1px solid #eee; background:rgba(255,255,255,.95); backdrop-filter:blur(6px);
}
.panel__content{ padding:12px; overflow:auto; }

/* 상세 메인 이미지 */
.main-image{
  cursor: zoom-in;
}

/* 상세 썸네일 영역 */
.detail-sub-thumbnails{
  display:flex;
  flex-wrap:nowrap;
  gap:6px;
  overflow-x:auto; 
}

.detail-sub-thumbnail{
  border-radius:8px;
  overflow:hidden;
  border:1px solid #eee;
  cursor:pointer;
  opacity:0.8;
  flex:0 0 60px;
}

.detail-sub-thumbnail--active{
  border-color:#1976d2;
  opacity:1;
}

/* 확대 보기 오버레이 */
.zoom-overlay{
  position:fixed;
  inset:0;
  background:rgba(0,0,0,.75);
  display:flex;
  align-items:center;
  justify-content:center;
  z-index:3000;
}

.zoom-image{
  max-width:90vw;
  max-height:90vh;
  border-radius:12px;
  box-shadow:0 10px 40px rgba(0,0,0,.5);
}

/* fade transition */
.fade-enter-active,
.fade-leave-active{
  transition:opacity .2s ease;
}
.fade-enter-from,
.fade-leave-to{
  opacity:0;
}
</style>
