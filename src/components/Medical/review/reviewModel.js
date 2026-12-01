import {API_BASE} from '../../../apiBase'
import {buildImageUrl, sliceIndexFromImagePath, studyImageUrl} from '../../../imageBase'

export const STORAGE_KEY = 'medlens.review'

export function normalizeResult(result) {
  if (result === '정답') return '일치'
  if (result === '부분정답' || result === '부분 정답') return '부분일치'
  if (result === '오답') return '불일치'
  return result
}

export const MOCK_GRADE = {
  result: '부분일치',
  has_abnormality: true,
  recall: 0.68,
  iou: 0.42,
  overlay_summary: '지주막하출혈 (p=0.82, 중부-중앙, ~741px)',
  classification: {
    top_label: 'subarachnoid',
    top_label_ko: '지주막하출혈',
    confidence: 0.82,
    task: 'hemorrhage',
    findings: [
      { label: 'subarachnoid', label_ko: '지주막하출혈', score: 0.82 },
      { label: 'any', label_ko: '두개내출혈', score: 0.81 },
      { label: 'intraparenchymal', label_ko: '뇌실질내출혈', score: 0.7 },
      { label: 'subdural', label_ko: '경막하출혈', score: 0.52 }
    ]
  },
  germinoma: {
    top_label: 'germinoma',
    top_label_ko: '생식세포종양',
    confidence: 0.36,
    task: 'germinoma',
    findings: [
      { label: 'germinoma', label_ko: '생식세포종양', score: 0.36 }
    ]
  }
}

export const MOCK_USER_ROI = {
  type: 'circle',
  x: 0.47,
  y: 0.24,
  width: 0.3,
  height: 0.3
}

export function publicAssetUrl(path, options = {}) {
  return buildImageUrl(path, options)
}

export function overlaySrcFromBase64(b64) {
  if (!b64) return ''
  if (String(b64).startsWith('data:')) return b64
  return `data:image/png;base64,${b64}`
}

export function containLayout(naturalW, naturalH, frameW, frameH) {
  const scale = Math.min(frameW / naturalW, frameH / naturalH)
  const width = naturalW * scale
  const height = naturalH * scale
  return {
    width,
    height,
    left: (frameW - width) / 2,
    top: (frameH - height) / 2
  }
}

export function formatResult(result) {
  return normalizeResult(result) || '채점 대기'
}

export function resultClass(result) {
  const normalized = normalizeResult(result)
  if (normalized === '일치') return 'ok'
  if (normalized === '부분일치') return 'partial'
  if (normalized === '판독') return 'read'
  return 'wrong'
}

export function isGradedResult(result) {
  const normalized = normalizeResult(result)
  return normalized === '일치' || normalized === '부분일치' || normalized === '불일치'
}

export function createDefaultReview() {
  return {
    imageSrc: '/medical/xray-sample.png',
    overlaySrc: '',
    userRoi: { ...MOCK_USER_ROI },
    userRois: [{ ...MOCK_USER_ROI }],
    grade: { ...MOCK_GRADE },
    usingMock: true,
    type: '',
    sliceIndex: null,
    sliceTotal: null
  }
}

export function normalizeUserRois(saved) {
  if (!saved) return []
  if (Array.isArray(saved.userRois) && saved.userRois.length) {
    return saved.userRois.filter(Boolean)
  }
  if (saved.userRoi) return [saved.userRoi]
  return []
}

export async function fetchSavedReview(reviewIdx, userIdx) {
  const params = new URLSearchParams({
    idx: String(reviewIdx),
    user_idx: String(userIdx)
  })
  const response = await fetch(`${API_BASE}/learning/review?${params}`)
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const detail = typeof data.detail === 'string' ? data.detail : '채점 기록을 불러오지 못했습니다.'
    throw new Error(detail)
  }
  const findings = data.findings && typeof data.findings === 'object' ? data.findings : {}
  const ratioOrNull = (value) => {
    if (value == null || value === '') return null
    const number = Number(value)
    return Number.isFinite(number) ? number : null
  }
  const recall = ratioOrNull(data.recall)
  const iou = ratioOrNull(data.iou)
  let sliceIndex = ratioOrNull(data.slice_index)
  if (sliceIndex == null || sliceIndex < 0) {
    const fromPath = sliceIndexFromImagePath(data.image)
    sliceIndex = fromPath != null ? fromPath : null
  }
  const studyIdx = data.study_idx
  const userRois = normalizeUserRois({
    userRois: Array.isArray(data.user_rois) ? data.user_rois : null,
    userRoi: data.user_roi || null
  })
  const answerBox = data.abnormality_bbox || findings.abnormality_bbox || null
  return {
    usingMock: false,
    grade: {
      result: normalizeResult(data.solution_label) || '불일치',
      disease: data.disease || '',
      recall,
      iou,
      overlay_summary: data.overlay_summary || '',
      classification: findings.classification || null,
      germinoma: findings.germinoma || null,
      abnormality_bbox: answerBox
    },
    studyIdx,
    imageSrc: publicAssetUrl(data.image, {studyIdx, sliceIndex}) || await studyImageUrl(studyIdx, sliceIndex),
    userRoi: userRois[0] || null,
    userRois,
    overlaySrc: '',
    type: data.type || '',
    sliceIndex: sliceIndex != null && sliceIndex >= 0 ? sliceIndex : null,
    sliceTotal: null
  }
}

const PART_REGION = {
  '1': 'brain',
  '2': 'chest',
  '3': 'abdomen',
  '4': 'knee'
}

const MODAL_TYPE = {
  '1': 'x-ray',
  '2': 'CT',
  '3': 'MRI'
}

export function mapRetryProblem(problem) {
  if (!problem || problem.idx == null) return null
  return {
    idx: problem.idx,
    region: PART_REGION[String(problem.st_part)] || '',
    type: MODAL_TYPE[String(problem.st_modal)] || ''
  }
}

export async function fetchLearnerReview(reviewIdx, userIdx) {
  const params = new URLSearchParams({ user_idx: String(userIdx) })
  const response = await fetch(`${API_BASE}/learning/reviews/${reviewIdx}?${params}`)
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const detail = typeof data.detail === 'string' ? data.detail : '풀이 상세를 불러오지 못했습니다.'
    throw new Error(detail)
  }
  return data.review || null
}

/** 채점 결과 임시 저장(medlens.review)을 지운다. 로그아웃·계정 종료의 공통 정리에서 부른다. */
export function clearReviewStorage() {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch (e) {
    // 저장소를 쓸 수 없으면 지울 것도 없다
  }
}

export function loadReviewFromStorage() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const saved = JSON.parse(raw)
    if (!saved || !saved.gradeResult) return null
    const sliceIndex =
      saved.sliceIndex != null && Number.isFinite(Number(saved.sliceIndex))
        ? Number(saved.sliceIndex)
        : sliceIndexFromImagePath(saved.imagePath)
    const sliceTotal =
      saved.sliceTotal != null && Number.isFinite(Number(saved.sliceTotal))
        ? Number(saved.sliceTotal)
        : null
    const studyIdx =
      saved.studyIdx != null && Number.isFinite(Number(saved.studyIdx))
        ? Number(saved.studyIdx)
        : null
    const userRois = normalizeUserRois(saved)
    const grade = {...saved.gradeResult}
    if (grade.result != null) grade.result = normalizeResult(grade.result)
    return {
      usingMock: false,
      grade,
      studyIdx,
      imageSrc:
        publicAssetUrl(saved.imagePath, {studyIdx, sliceIndex}) ||
        saved.imageDataUrl ||
        '',
      userRoi: userRois[0] || null,
      userRois,
      overlaySrc:
        publicAssetUrl(saved.overlayPath) ||
        overlaySrcFromBase64(saved.gradeResult.overlay_png_base64),
      type: saved.type || '',
      sliceIndex: sliceIndex != null && sliceIndex >= 0 ? sliceIndex : null,
      sliceTotal
    }
  } catch (e) {
    return null
  }
}
