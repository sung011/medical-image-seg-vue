// 화면이 /__api 로 보낸 요청을 학습 서버로 넘긴다.
// 주소는 src/apiBase.js 의 DEFAULT_API_BASE, vue.config.js 의 API_ORIGIN 과 같다.
// 기본 주소가 https 이면 화면은 CloudFront 를 직접 부르고 이 경로는 쓰지 않는다.
const UPSTREAM = 'https://d180iw8imfaysk.cloudfront.net'

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/__api' || url.pathname.startsWith('/__api/')) {
      return proxyToElb(request, url)
    }
    return env.ASSETS.fetch(request)
  }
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
