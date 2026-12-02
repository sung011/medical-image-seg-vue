<template>
  <div
    ref="layer"
    class="roi-layer"
    :class="{ eraser: tool === 'eraser' }"
    @pointerdown.prevent="onPointerDown"
    @pointermove.prevent="onPointerMove"
    @pointerup.prevent="onPointerUp"
    @pointercancel.prevent="onPointerUp"
  >
    <div
      v-for="roi in rois"
      :key="roi.id"
      class="roi-shape"
      :class="[roi.type, { erasable: tool === 'eraser' }]"
      :style="shapeStyle(roi)"
      @pointerdown.stop.prevent="onRoiPointerDown(roi, $event)"
    />
    <div
      v-if="draft"
      class="roi-shape draft"
      :class="draft.type"
      :style="shapeStyle(draft)"
    />
  </div>
</template>

<script>
export default {
  name: 'RoiLayer',
  props: {
    rois: {
      type: Array,
      default: () => []
    },
    tool: {
      type: String,
      default: 'box'
    }
  },
  emits: ['add-roi', 'remove-roi'],
  data() {
    return {
      drawing: false,
      pointerId: null,
      start: null,
      draft: null
    }
  },
  methods: {
    shapeStyle(roi) {
      return {
        left: `${roi.x}%`,
        top: `${roi.y}%`,
        width: `${roi.w}%`,
        height: `${roi.h}%`,
        borderRadius: roi.type === 'circle' ? '50%' : '0'
      }
    },
    getPoint(event) {
      const el = this.$refs.layer
      const rect = el.getBoundingClientRect()
      const x = ((event.clientX - rect.left) / rect.width) * 100
      const y = ((event.clientY - rect.top) / rect.height) * 100
      return {
        x: Math.min(100, Math.max(0, x)),
        y: Math.min(100, Math.max(0, y))
      }
    },
    onPointerDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      if (this.tool !== 'box' && this.tool !== 'circle') return
      this.drawing = true
      this.pointerId = event.pointerId
      this.start = this.getPoint(event)
      this.draft = {
        type: this.tool,
        x: this.start.x,
        y: this.start.y,
        w: 0,
        h: 0
      }
      if (event.currentTarget.setPointerCapture) {
        event.currentTarget.setPointerCapture(event.pointerId)
      }
    },
    onPointerMove(event) {
      if (!this.drawing || !this.start) return
      if (this.pointerId != null && event.pointerId !== this.pointerId) return
      const point = this.getPoint(event)
      let x = Math.min(this.start.x, point.x)
      let y = Math.min(this.start.y, point.y)
      let w = Math.abs(point.x - this.start.x)
      let h = Math.abs(point.y - this.start.y)
      if (this.draft.type === 'circle') {
        const size = Math.min(w, h)
        x = point.x < this.start.x ? this.start.x - size : this.start.x
        y = point.y < this.start.y ? this.start.y - size : this.start.y
        w = size
        h = size
      }
      this.draft = { ...this.draft, x, y, w, h }
    },
    onPointerUp(event) {
      if (!this.drawing) return
      if (this.pointerId != null && event.pointerId !== this.pointerId) return
      const target = event.currentTarget
      if (target && target.hasPointerCapture && target.hasPointerCapture(event.pointerId)) {
        target.releasePointerCapture(event.pointerId)
      }
      this.drawing = false
      this.pointerId = null
      if (this.draft && this.draft.w > 1.5 && this.draft.h > 1.5) {
        this.$emit('add-roi', {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          type: this.draft.type,
          x: this.draft.x,
          y: this.draft.y,
          w: this.draft.w,
          h: this.draft.h
        })
      }
      this.draft = null
      this.start = null
    },
    onRoiPointerDown(roi, event) {
      if (this.tool !== 'eraser') return
      if (event.pointerType === 'mouse' && event.button !== 0) return
      this.$emit('remove-roi', roi.id)
    }
  }
}
</script>

<style scoped>
.roi-layer {
  position: absolute;
  inset: 0;
  z-index: 2;
  cursor: crosshair;
  touch-action: none;
  -webkit-user-select: none;
  user-select: none;
}
.roi-layer.eraser {
  cursor: pointer;
}
.roi-shape {
  position: absolute;
  box-sizing: border-box;
  border: 2px dashed #2dd4bf;
  background: rgba(45, 212, 191, 0.12);
  pointer-events: none;
}
.roi-shape.draft {
  opacity: 0.75;
}
.roi-shape.erasable {
  pointer-events: auto;
  cursor: pointer;
  touch-action: none;
}

@media (max-width: 860px) {
  .roi-shape {
    border-width: 3px;
  }
}
</style>
