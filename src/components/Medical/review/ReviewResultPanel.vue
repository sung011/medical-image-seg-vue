<template>
  <section class="viewer-col">
    <div class="case-info">
      <div class="result-head">
        <span class="case-id">결과</span>
        <span class="badge" :class="resultClass">{{ resultLabel }}</span>
        <span v-if="sliceLabel" class="slice-badge">{{ sliceLabel }}</span>
      </div>
      <div class="case-actions">
        <slot name="actions" />
      </div>
    </div>

    <div class="viewer-panel">
      <XrayViewer
          v-if="imageSrc"
          ref="viewer"
          class="xray-fill"
          :image-src="imageSrc"
          :overlay-src="overlaySrc"
          :drawable="false"
          :rois="[]"
          @image-load="updateLayout"
      >
        <template #marks>
          <div
              v-if="answerShape && !overlaySrc"
              class="shape answer"
              :class="answerShape.type"
              :style="shapeStyle(answerShape)"
          />
          <div
              v-for="(roi, index) in displayUserRois"
              :key="'user-roi-' + index"
              class="shape user"
              :class="roi.type"
              :style="shapeStyle(roi)"
          />
        </template>
        <template #hud>
          <ul class="legend">
            <li>
              <span class="swatch user"></span>
              사용자 선택 영역
            </li>
            <li>
              <span class="swatch answer"></span>
              일치 병변
            </li>
          </ul>
        </template>
      </XrayViewer>
      <div class="footer-hint">
      <p class="feedback">{{ feedbackText }}</p>
      <ul v-if="kneeFindings.length" class="finding-list">
        <li v-for="item in kneeFindings" :key="'knee-' + (item.label || item.label_ko)">
          {{ findingLine(item) }}
        </li>
      </ul>
      <p v-if="kneeDisclaimer" class="disclaimer">{{ kneeDisclaimer }}</p>
    </div>
    </div>
  </section>
</template>

<script>
import XrayViewer from '../XrayViewer.vue'
import {
  containLayout,
  formatResult,
  isGradedResult,
  resultClass as gradeResultClass
} from './reviewModel'

export default {
  name: 'ReviewResultPanel',
  components: { XrayViewer },
  props: {
    imageSrc: {
      type: String,
      default: ''
    },
    overlaySrc: {
      type: String,
      default: ''
    },
    userRoi: {
      type: Object,
      default: null
    },
    userRois: {
      type: Array,
      default: null
    },
    grade: {
      type: Object,
      required: true
    },
    usingMock: {
      type: Boolean,
      default: false
    },
    type: {
      type: String,
      default: ''
    },
    sliceIndex: {
      type: Number,
      default: null
    },
    sliceTotal: {
      type: Number,
      default: null
    }
  },
  data() {
    return {
      layout: null
    }
  },
  computed: {
    displayUserRois() {
      if (Array.isArray(this.userRois) && this.userRois.length) {
        return this.userRois.filter(Boolean)
      }
      return this.userRoi ? [this.userRoi] : []
    },
    resultLabel() {
      return formatResult(this.grade.result)
    },
    resultClass() {
      return gradeResultClass(this.grade.result)
    },
    sliceLabel() {
      if (this.sliceIndex == null || !Number.isFinite(this.sliceIndex)) return ''
      const current = this.sliceIndex + 1
      if (this.sliceTotal != null && this.sliceTotal > 0) {
        return `슬라이스 ${current} / ${this.sliceTotal}`
      }
      return `슬라이스 ${current}`
    },
    feedbackText() {
      if (this.usingMock) {
        return '일치 병변을 부분적으로 포함했으나 범위가 일치 영역보다 넓습니다. 정상 폐실질 및 심 음영을 확인해주세요.'
      }
      const task = this.grade.classification && this.grade.classification.task
      const graded = isGradedResult(this.grade.result)
      if ((task === 'knee-mri' || task === 'knee') && !graded) {
        return this.grade.overlay_summary || '무릎 MRI를 채점하지 못했습니다.'
      }
      if (this.grade.result === '판독') {
        const name = (this.grade.classification && this.grade.classification.top_label_ko) || '소견'
        if (task === 'abdomen') {
          return `복부 CT로 장기 위치를 판독했습니다. 가장 높은 장기는 ${name}입니다. 질환 진단이 아니라 장기 위치 학습용입니다.`
        }
        return `뇌 MRI로 판독했습니다. 가장 높은 소견은 ${name}입니다. 뇌 CT 출혈 모델은 사용하지 않습니다.`
      }
      const sliceHint = this.sliceLabel ? ` (${this.sliceLabel})` : ''
      if (formatResult(this.grade.result) === '일치') {
        return `일치 병변을 잘 포함했습니다. 선택한 범위가 실제 이상 부위와 대체로 일치합니다.${sliceHint}`
      }
      if (formatResult(this.grade.result) === '부분일치') {
        return `일치 병변을 부분적으로 포함했으나 범위가 일치 영역과 완전히 같지는 않습니다. 색칠된 위치와 비교해 보세요.${sliceHint}`
      }
      return `선택한 영역이 일치 병변과 거의 겹치지 않습니다. 색칠된 일치 위치를 다시 확인해 주세요.${sliceHint}`
    },
    kneeFindings() {
      if (!this.grade.classification || this.grade.classification.task !== 'knee-mri') return []
      return this.grade.classification.findings || []
    },
    kneeDisclaimer() {
      if (!this.kneeFindings.length) return ''
      return this.grade.disclaimer || ''
    },
    answerShape() {
      const box = this.grade.abnormality_bbox
      if (!box) {
        if (!this.usingMock) return null
        return { type: 'circle', x: 0.52, y: 0.28, width: 0.22, height: 0.22 }
      }
      return {
        type: 'box',
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height
      }
    }
  },
  mounted() {
    this.$nextTick(this.updateLayout)
    window.addEventListener('resize', this.updateLayout)
  },
  beforeUnmount() {
    window.removeEventListener('resize', this.updateLayout)
  },
  methods: {
    updateLayout() {
      const viewer = this.$refs.viewer
      const frame = viewer && viewer.getImageLayout()
      if (!frame) return
      this.layout = containLayout(
        frame.naturalWidth,
        frame.naturalHeight,
        frame.frameWidth,
        frame.frameHeight
      )
    },
    findingLine(item) {
      const name = item.label_ko || item.label || '소견'
      if (item.status === 'not_evaluated') return `${name} · ${item.reason || '평가하지 않음'}`
      const prob = Number(item.score)
      const score = Number.isFinite(prob) ? ` (${prob.toFixed(3)})` : ''
      const verdict = item.verdict || name
      return `${name} · ${verdict}${score}`
    },
    shapeStyle(shape) {
      if (!this.layout || !shape) return { display: 'none' }
      return {
        left: `${this.layout.left + shape.x * this.layout.width}px`,
        top: `${this.layout.top + shape.y * this.layout.height}px`,
        width: `${shape.width * this.layout.width}px`,
        height: `${shape.height * this.layout.height}px`,
        borderRadius: shape.type === 'circle' ? '50%' : '0'
      }
    }
  }
}
</script>

<style scoped>
.viewer-col {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.case-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-shrink: 0;
  padding: 14px 16px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}
.case-id {
  font-size: 13px;
  font-weight: 700;
  color: #1e3a5f;
}
.case-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.viewer-panel {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  overflow: hidden;
}
.result-head {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.badge {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}
.badge.ok {
  background: #dcfce7;
  color: #166534;
}
.badge.partial {
  background: #fff1df;
  color: #d97706;
}
.badge.wrong {
  background: #fee2e2;
  color: #991b1b;
}
.badge.read {
  background: #dbeafe;
  color: #1d4ed8;
}
.finding-list {
  margin: 8px 0 0;
  padding-left: 18px;
  font-size: 13px;
  line-height: 1.6;
  color: #0f172a;
}
.disclaimer {
  margin: 8px 0 0;
  font-size: 12px;
  color: #64748b;
}
.slice-badge {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: #e0f2fe;
  color: #075985;
}
.footer-hint {
  margin: 0;
  padding: 10px 12px;
  flex-shrink: 0;
  background: #f8fafc;
  border-top: 1px solid #e5e7eb;
}
.feedback {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: #64748b;
}
.xray-fill {
  flex: 1;
  min-height: 0;
  position: relative;
}
@media (max-width: 860px) {
  .viewer-col {
    min-height: 520px;
  }
  .case-info,
  .case-actions {
    flex-wrap: wrap;
  }
}
.shape {
  position: absolute;
  z-index: 2;
  box-sizing: border-box;
  pointer-events: none;
}
.shape.user {
  border: 2px dashed #f59e0b;
  background: rgba(245, 158, 11, 0.08);
}
.shape.answer {
  border: 2px solid #14b8a6;
  background: rgba(20, 184, 166, 0.45);
}
.legend {
  position: absolute;
  right: 12px;
  bottom: 12px;
  z-index: 4;
  margin: 0;
  padding: 8px 10px;
  list-style: none;
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.72);
  color: #fff;
  font-size: 12px;
}
.legend li {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 4px 0;
}
.swatch {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  box-sizing: border-box;
}
.swatch.user {
  border: 2px dashed #f59e0b;
  background: transparent;
}
.swatch.answer {
  background: #14b8a6;
}
</style>
