const express = require('express')

const app = express()
app.use(express.json({ limit: '1mb' }))

let deviceStatus = {
  deviceId: 'lock001',
  online: true,
  state: 'LOCKED',
  voltage: 3.95,
  battery_pct: 72,
  battery_level: 'NORMAL',
  fault: 0,
  msg: 'OK',
  updateTime: Date.now()
}

let commandQueue = []

app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`)
  next()
})

app.get('/api/getPendingCommand', (req, res) => {
  const deviceId = req.query.deviceId || 'lock001'
  const cmd = commandQueue.find(x => x.deviceId === deviceId && x.executed === false)

  if (!cmd) {
    return res.json({
      ok: true,
      hasCommand: false
    })
  }

  return res.json({
    ok: true,
    hasCommand: true,
    commandId: cmd.commandId,
    cmd: cmd.cmd
  })
})

app.post('/api/sendCommand', (req, res) => {
  const { deviceId = 'lock001', cmd = '' } = req.body || {}

  const allow = ['OPEN', 'CLOSE', 'STOP', 'CLEARFAULT']
  if (!allow.includes(cmd)) {
    return res.status(400).json({
      ok: false,
      msg: 'INVALID_CMD'
    })
  }

  const item = {
    commandId: `cmd_${Date.now()}`,
    deviceId,
    cmd,
    executed: false,
    createTime: Date.now()
  }

  commandQueue.push(item)

  return res.json({
    ok: true,
    msg:
      cmd === 'OPEN' ? '开锁命令已下发' :
      cmd === 'CLOSE' ? '关锁命令已下发' :
      cmd === 'STOP' ? '急停命令已下发' :
      '清故障命令已下发',
    data: item
  })
})

app.post('/api/updateDeviceStatus', (req, res) => {
  const {
    deviceId = 'lock001',
    online = true,
    state = 'UNKNOWN',
    voltage = 0,
    battery_pct = 0,
    battery_level = 'LOW',
    fault = 0,
    msg = 'OK'
  } = req.body || {}

  deviceStatus = {
    deviceId,
    online,
    state,
    voltage,
    battery_pct,
    battery_level,
    fault,
    msg,
    updateTime: Date.now()
  }

  return res.json({
    ok: true,
    msg: 'STATUS_UPDATED'
  })
})

app.post('/api/finishCommand', (req, res) => {
  const { commandId = '' } = req.body || {}

  const item = commandQueue.find(x => x.commandId === commandId)
  if (!item) {
    return res.status(404).json({
      ok: false,
      msg: 'CMD_NOT_FOUND'
    })
  }

  item.executed = true
  item.finishTime = Date.now()

  return res.json({
    ok: true,
    msg: 'COMMAND_FINISHED'
  })
})

app.get('/api/getDeviceStatus', (req, res) => {
  return res.json(deviceStatus)
})

app.get('/api/health', (req, res) => {
  return res.json({ ok: true, time: Date.now() })
})

app.use((err, req, res, next) => {
  console.error('SERVER ERROR:', err)
  res.status(500).json({
    ok: false,
    msg: 'SERVER_ERROR'
  })
})

process.on('uncaughtException', (err) => {
  console.error('uncaughtException:', err)
})

process.on('unhandledRejection', (err) => {
  console.error('unhandledRejection:', err)
})

app.listen(3000, '0.0.0.0', () => {
  console.log('server running at http://0.0.0.0:3000')
})