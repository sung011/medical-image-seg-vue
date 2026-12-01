// /__api 는 학습 서버(CloudFront)로, /stylesheets 는 공개 영상 버킷으로 넘긴다.
// 학습 주소는 src/apiBase.js 의 DEFAULT_API_BASE, vue.config.js 의 API_ORIGIN 과 같다.
const UPSTREAM = 'https://d180iw8imfaysk.cloudfront.net'
const IMAGE_ORIGIN = 'https://kr.object.ncloudstorage.com/biz02gj'

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/__api' || url.pathname.startsWith('/__api/')) {
      return proxyToElb(request, url)
    }
    if (url.pathname.startsWith('/stylesheets/')) {
      return proxyStylesheet(request, url)
    }
    return env.ASSETS.fetch(request)
  }
}

async function proxyStylesheet(request, url) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405 })
  }
  const upstream = await fetch(IMAGE_ORIGIN + url.pathname + url.search, { method: request.method, redirect: 'manual' })
  const headers = new Headers()
  const type = upstream.headers.get('content-type')
  if (type) headers.set('content-type', type)
  headers.set('cache-control', 'public, max-age=86400')
  return new Response(upstream.body, { status: upstream.status, headers })
}

async function proxyToElb(request, url) {
  const path = url.pathname.slice('/__api'.length) || '/'
  const target = new URL(path + url.search, UPSTREAM)
  const headers = new Headers(request.headers)
  headers.delete('host')
  const init = { method: request.method, headers, redirect: 'manual' }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body
    init.duplex = 'half'
  }
  const upstream = await fetch(target, init)
  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: new Headers(upstream.headers)
  })
}
