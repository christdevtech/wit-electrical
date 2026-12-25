import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const mode = process.argv[2]
assert.ok(['status', 'validate', 'close', 'open'].includes(mode), 'Pass status, validate, close or open')
const script = readFileSync(new URL('./vps-write-gate.sh', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const result = execFileSync('ssh', [
  '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes', '-o', 'ConnectTimeout=7',
  'root@178.105.158.232', 'sh -s -- ' + mode,
], { input: script, stdio: ['pipe', 'pipe', 'inherit'] })
process.stdout.write(result)
