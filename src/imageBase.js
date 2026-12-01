import {API_BASE} from './apiBase'

export const IMAGE_BASE = 'https://kr.object.ncloudstorage.com/biz02gj'
const OBJECT_HOST = 'kr.object.ncloudstorage.com'
const BUCKET_PATH = '/biz02gj'

/** 경로·URL 안의 slice_000 형태에서 장 번호(0부터)를 읽는다. */
export function sliceIndexFromImagePath(path) {
  const match = String(path || '').match(/slice[_-]?(\d+)/i)
  if (!match) return null
  const number = Number(match[1])
  return Number.isFinite(number) && number >= 0 ? number : null
}

/** 풀이·리뷰와 같이 문제 API로 한 장 바이트를 받는 주소. */
export function problemSliceImageUrl(studyIdx, sliceIndex = 0) {
  const study = Number(studyIdx)
  if (!Number.isFinite(study) || study < 1) return ''
  const slice = Number(sliceIndex)
  const index = Number.isFinite(slice) && slice >= 0 ? Math.floor(slice) : 0
  return `${API_BASE}/learning/problem/${study}/image?slice_index=${index}`
}

function isKneeSeriesPath(value) {
  return /\/knee_series\//i.test(String(value || ''))
}

/** 저장소가 `https://호스트/stylesheets/...`처럼 버킷 없이 주면 `biz02gj`를 넣는다. 이미 있으면 그대로 둔다. */
function ncloudUrlWithBucket(url) {
  let parsed
  try {
    parsed = new URL(url)
  } catch (e) {
    return url
  }
  if (parsed.hostname !== OBJECT_HOST) return url
  const path = parsed.pathname || '/'
  if (path === BUCKET_PATH || path.startsWith(`${BUCKET_PATH}/`)) return url
  parsed.pathname = `${BUCKET_PATH}${path.startsWith('/') ? path : `/${path}`}`
  return parsed.toString()
}

function pathsFromStImage(stImage) {
  if (Array.isArray(stImage)) {
    return stImage.map((item) => String(item || '').trim()).filter(Boolean)
  }
  if (typeof stImage !== 'string') return []
  const trimmed = stImage.trim()
  if (!trimmed) return []
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed)
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item || '').trim()).filter(Boolean)
      }
    } catch (e) {
      /* 단일 경로로 처리 */
    }
  }
  return [trimmed]
}

function pickSlicePath(stImage, sliceIndex) {
  const paths = pathsFromStImage(stImage)
  if (!paths.length) return ''
  const index = Number(sliceIndex)
  if (Number.isFinite(index) && index >= 0 && index < paths.length) return paths[Math.floor(index)]
  return paths[0]
}

const studyImagePaths = new Map()

/** 제출 이미지가 없을 때 문제의 `st_image`로 썸네일 주소를 만든다. */
export async function studyImageUrl(studyIdx, sliceIndex) {
  const study = Number(studyIdx)
  if (!Number.isFinite(study) || study < 1) return ''
  const key = String(Math.floor(study))
  if (!studyImagePaths.has(key)) {
    studyImagePaths.set(key, fetch(`${API_BASE}/learning/problem/${key}`)
      .then(async (response) => {
        if (!response.ok) return ''
        const data = await response.json().catch(() => ({}))
        const problem = data && data.problem ? data.problem : data
        return problem && problem.st_image != null ? problem.st_image : ''
      })
      .catch(() => ''))
  }
  const stImage = await studyImagePaths.get(key)
  return buildImageUrl(pickSlicePath(stImage, sliceIndex), {studyIdx: study, sliceIndex})
}

/**
 * 학습 영상 주소.
 * `/stylesheets`는 개발 프록시·공개 저장소, `/knee_series`는 공개 OSS에 없어
 * studyIdx가 있으면 `GET /learning/problem/{번호}/image?slice_index=`로 돌린다.
 * 절대 주소가 버킷 없는 NCloud `stylesheets`면 `biz02gj`를 붙인다.
 * options: { studyIdx, sliceIndex }
 */
export function buildImageUrl(path, options = {}) {
  if (path == null) return ''
  const value = String(path).trim()
  if (!value) return ''

  if (isKneeSeriesPath(value)) {
    const slice =
      options.sliceIndex != null && Number.isFinite(Number(options.sliceIndex))
        ? Number(options.sliceIndex)
        : sliceIndexFromImagePath(value)
    return problemSliceImageUrl(options.studyIdx, slice != null ? slice : 0)
  }

  if (/^https?:\/\//i.test(value) || value.startsWith('data:') || value.startsWith('blob:')) {
    return value.startsWith('data:') || value.startsWith('blob:') ? value : ncloudUrlWithBucket(value)
  }
  const rel = value.startsWith('/') ? value : `/${value}`
  // 서버가 준 문제 영상 API 주소는 개발 프록시(/__api)를 붙인다.
  if (rel.startsWith('/learning/problem/')) {
    const base = String(API_BASE || '').replace(/\/$/, '')
    return `${base}${rel}`
  }
  if (rel.startsWith('/medical/') || rel.startsWith('/learning/')) return rel
  return `${IMAGE_BASE}${rel}`
}
