import { describe, expect, it } from 'vitest'
import { checkFile, checkPolicy, findHosts } from '../scripts/check-hosts'

const page = (policy: string) => `<meta http-equiv="Content-Security-Policy" content="${policy}">`

describe('findHosts', () => {
  it.each([
    ['a script call', 'fetch("https://api.example.com/v1")', 'api.example.com'],
    ['a socket', 'new WebSocket(`wss://live.example.com`)', 'live.example.com'],
    ['a style sheet', '@import url(//fonts.example.com/css);', 'fonts.example.com'],
    ['escaped JSON', '{"source":"https:\\/\\/data.example.com\\/x"}', 'data.example.com'],
    ['a host hidden behind a user name', 'https://github.com@evil.example/x', 'evil.example'],
  ])('finds the host in %s', (_name, text, host) => {
    expect(findHosts(text)).toEqual([host])
  })

  it('reports a host computed at run time', () => {
    expect(findHosts('fetch(`https://${host}/x`)')).toHaveLength(1)
  })

  it('ignores comments and relative paths', () => {
    expect(findHosts('// example.com is a site\nimport "./a.js"; fetch("/data.json")')).toEqual([])
  })
})

describe('checkPolicy', () => {
  it('accepts a policy that allows only local sources', () => {
    expect(checkPolicy(page("default-src 'self'; img-src 'self' data: blob:"))).toEqual([])
  })

  it.each([
    ['is missing', '<title>x</title>'],
    ['has no default', page("img-src 'self'")],
    ['names a host without a scheme', page("default-src 'self'; connect-src cdn.example.com")],
    ['allows every host', page('default-src *')],
  ])('rejects a policy that %s', (_name, html) => {
    expect(checkPolicy(html)).toHaveLength(1)
  })
})

describe('checkFile', () => {
  it('passes listed hosts and names the file and host otherwise', () => {
    const hosts = new Set(['github.com'])
    expect(checkFile('a.js', '"https://github.com/x"', hosts)).toEqual([])
    expect(checkFile('a.js', '"https://gist.github.com/x"', hosts)[0]).toMatch(/^a\.js .*gist\.github\.com/)
  })

  it('rejects peer connections', () => {
    expect(checkFile('a.js', 'new RTCPeerConnection()', new Set())).toHaveLength(1)
  })
})
