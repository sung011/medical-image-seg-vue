<template>
  <header class="med-header">
    <div class="med-header__left">
      <router-link class="logo" to="/main">
        <BrandMark size="sm"/>
      </router-link>

      <span class="divider" aria-hidden="true"/>

      <span class="mode">CASE SOLVING</span>

      <span class="divider" aria-hidden="true"/>

      <span class="meta">{{ metaLabel }}</span>
    </div>

    <div class="med-header__right">
      <div class="guide-menu" ref="guideMenu">
        <button
            type="button"
            class="guide-btn"
            :aria-expanded="guideOpen ? 'true' : 'false'"
            aria-controls="solving-guide"
            @click="onGuide"
        >
          <i class="fa fa-question-circle" aria-hidden="true"/>
          <span>가이드</span>
        </button>
        <div v-if="guideOpen" id="solving-guide" class="guide-panel" role="region" aria-label="풀이 방법">
          <p class="guide-panel__title">풀이 방법</p>
          <ol>
            <li>원 또는 박스를 고른 뒤 영상 위를 드래그해 영역을 지정합니다. 지우기로 지울 수 있습니다.</li>
            <li>제출을 누르면 그린 ROI를 모두 리뷰에 남기고, 여러 개면 전체를 감싼 영역으로 채점합니다.</li>
            <li>채점이 끝나면 리뷰 화면에서 판정과 오버레이를 확인합니다.</li>
          </ol>
        </div>
      </div>
      <div v-if="user" class="user-menu" ref="userMenu">
        <span class="guide-btn">{{ user.user_name }}</span>
        <button
            type="button"
            class="avatar-btn"
            :aria-expanded="menuOpen ? 'true' : 'false'"
            aria-haspopup="true"
            :title="user.user_name || user.user_id"
            @click="onUserMenu"
        >
          <i class="fa fa-user" aria-hidden="true"/>
        </button>
        <div v-if="menuOpen" class="user-dropdown">
          <p class="user-dropdown__name">{{ user.user_name || user.user_id }}</p>
          <button type="button" class="user-dropdown__logout" @click="onLogout">
            로그아웃
          </button>
        </div>
      </div>
      <router-link v-else class="login-link" to="/login">로그인</router-link>
    </div>
  </header>
</template>

<script>
import {getUserSession} from '../login/authSession'
import {logout} from '../login/accountSession'
import BrandMark from '../main/BrandMark.vue'


const REGION_LABELS = {
  brain: '뇌',
  chest: '흉부',
  abdomen: '복부',
  knee: '무릎'
}

export default {
  name: 'MedHeader',
  components: {
    BrandMark
  },
  data() {
    return {
      user: getUserSession(),
      menuOpen: false,
      loggingOut: false,
      guideOpen: false
    }
  },
  computed: {
    regionLabel() {
      const region = this.$route.query.region
      if (!region) return ''
      return REGION_LABELS[region] || region
    },
    typeLabel() {
      return this.$route.query.type || ''
    },
    metaLabel() {
      const parts = []
      if (this.regionLabel) parts.push(this.regionLabel)
      if (this.typeLabel) parts.push(this.typeLabel)
      parts.push('문제 풀이')
      return parts.join(' · ')
    }
  },
  mounted() {
    document.addEventListener('click', this.onDocClick)
  },
  beforeUnmount() {
    document.removeEventListener('click', this.onDocClick)
  },
  methods: {
    onDocClick(e) {
      const menu = this.$refs.userMenu
      if (menu && !menu.contains(e.target)) {
        this.menuOpen = false
      }
      const guide = this.$refs.guideMenu
      if (guide && !guide.contains(e.target)) {
        this.guideOpen = false
      }
    },
    onGuide() {
      this.guideOpen = !this.guideOpen
      if (this.guideOpen) {
        this.menuOpen = false
      }
    },
    onUserMenu() {
      this.menuOpen = !this.menuOpen
      if (this.menuOpen) {
        this.guideOpen = false
      }
    },
    async onLogout() {
      if (this.loggingOut) return
      this.menuOpen = false
      this.loggingOut = true
      await logout()
      this.loggingOut = false
      this.user = getUserSession()
      if (!this.user) this.$router.push('/login')
    }
  }
}
</script>

<style scoped>
.med-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 56px;
  flex-shrink: 0;
  padding: 0 24px;
  background: #fff;
  border-top: 3px solid #2f6fed;
  border-bottom: 1px solid #e8edf5;
  color: #1a2b4c;
  box-sizing: border-box;
}

.med-header__left,
.med-header__right {
  display: flex;
  align-items: center;
  min-width: 0;
}

.med-header__left {
  gap: 14px;
}

.med-header__right {
  gap: 16px;
  flex-shrink: 0;
}

.logo {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  text-decoration: none;
  color: inherit;
  flex-shrink: 0;
}

.logo-icon {
  position: relative;
  width: 22px;
  height: 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.logo-icon__ring {
  width: 16px;
  height: 16px;
  border: 2px solid #1e3a5f;
  border-radius: 50%;
  box-sizing: border-box;
}

.logo-icon__cross::before,
.logo-icon__cross::after {
  content: '';
  position: absolute;
  left: 50%;
  top: 50%;
  background: #1e3a5f;
  transform: translate(-50%, -50%);
}

.logo-icon__cross::before {
  width: 2px;
  height: 20px;
}

.logo-icon__cross::after {
  width: 20px;
  height: 2px;
}

.divider {
  width: 1px;
  height: 18px;
  background: #d7dee9;
  flex-shrink: 0;
}

.mode {
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: #2ec4b6;
}

.meta {
  font-size: 13px;
  font-weight: 500;
  color: #334155;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.guide-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: none;
  background: transparent;
  color: #64748b;
  font-size: 13px;
  cursor: pointer;
}

.guide-btn:hover {
  color: #1e3a5f;
}

.guide-btn .fa {
  font-size: 15px;
}

.guide-menu {
  position: relative;
}

.guide-panel {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: 280px;
  padding: 12px 14px;
  border: 1px solid #e5e9f0;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 8px 24px rgba(26, 43, 76, 0.12);
  text-align: left;
  z-index: 20;
}

.guide-panel__title {
  margin: 0 0 8px;
  font-size: 13px;
  font-weight: 700;
  color: #1a2b4c;
}

.guide-panel ol {
  margin: 0;
  padding-left: 18px;
  color: #334155;
  font-size: 13px;
  line-height: 1.5;
}

.guide-panel li + li {
  margin-top: 6px;
}

.user-menu {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 16px;
}

.avatar-btn {
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 50%;
  background: #1e3a5f;
  color: #fff;
  font-size: 14px;
  cursor: pointer;
}

.avatar-btn:hover {
  background: #16304f;
}

.user-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  min-width: 140px;
  padding: 10px;
  border: 1px solid #e5e9f0;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 8px 24px rgba(26, 43, 76, 0.12);
  z-index: 20;
}

.user-dropdown__name {
  margin: 0 0 8px;
  padding: 0 4px;
  font-size: 13px;
  font-weight: 600;
  color: #1a2b4c;
  white-space: nowrap;
}

.user-dropdown__logout {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid #e5e9f0;
  border-radius: 6px;
  background: #f8fafc;
  color: #334155;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.user-dropdown__logout:hover {
  background: #eef2f7;
}

.login-link {
  color: #1e3a5f;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
}

.login-link:hover {
  text-decoration: underline;
}

@media (max-width: 720px) {
  .med-header {
    height: auto;
    min-height: 56px;
    padding: 8px 14px;
    flex-wrap: wrap;
    gap: 8px;
  }

  .meta {
    display: none;
  }

  .guide-btn span {
    display: none;
  }

  .guide-panel {
    width: min(280px, calc(100vw - 32px));
  }

  .med-header__right {
    margin-left: auto;
  }
}
</style>
