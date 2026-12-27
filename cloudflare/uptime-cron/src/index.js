export default {
  async scheduled(_controller, env) {
    if (!env.UPTIME_ENDPOINT_URL || !env.UPTIME_WORKER_SECRET) {
      throw new Error('UPTIME_ENDPOINT_URL and UPTIME_WORKER_SECRET must be configured.')
    }

    const response = await fetch(env.UPTIME_ENDPOINT_URL, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${env.UPTIME_WORKER_SECRET}`,
      },
      redirect: 'error',
    })
    const body = await response.text()

    if (!response.ok) {
      throw new Error(`Uptime endpoint returned HTTP ${response.status}: ${body}`)
    }

    console.log(body)
  },
}
