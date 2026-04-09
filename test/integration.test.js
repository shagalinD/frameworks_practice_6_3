import { describe, it, before, after } from 'node:test'
import assert from 'node:assert'
import { startServer } from '../src/server.js'
import { defaultConfigPath } from '../src/config.js'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

describe('Интеграционные тесты', () => {
  let server
  let port
  const configPath = path.resolve(__dirname, '../config/appsettings.json')

  before(async () => {
    server = await startServer(
      configPath,
      {
        APP_MODE: 'учебный',
        APP_PORT: '0', // динамический порт
      },
      [],
    )
    const address = server.address()
    port = address.port
  })

  after(() => {
    return new Promise((resolve) => {
      server.close(resolve)
    })
  })

  it('GET /api/items должен возвращать список товаров', async () => {
    const response = await fetch(`http://localhost:${port}/api/items`)
    assert.strictEqual(response.status, 200)
    const data = await response.json()
    assert.ok(Array.isArray(data))
    assert.ok(data.length > 0)
    assert.ok(data[0].hasOwnProperty('id'))
    assert.ok(data[0].hasOwnProperty('name'))
    assert.ok(data[0].hasOwnProperty('price'))
  })

  it('POST /api/items должен создавать новый товар', async () => {
    const newItem = { name: 'Тестовый товар', price: 999 }
    const response = await fetch(`http://localhost:${port}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newItem),
    })
    assert.strictEqual(response.status, 201)
    const data = await response.json()
    assert.strictEqual(data.name, newItem.name)
    assert.strictEqual(data.price, newItem.price)
    assert.ok(data.id)
  })

  it('GET /api/items/:id должен возвращать конкретный товар', async () => {
    // Сначала создаём товар
    const newItem = { name: 'Товар для поиска', price: 500 }
    const createRes = await fetch(`http://localhost:${port}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newItem),
    })
    const created = await createRes.json()

    // Получаем его по ID
    const response = await fetch(
      `http://localhost:${port}/api/items/${created.id}`,
    )
    assert.strictEqual(response.status, 200)
    const data = await response.json()
    assert.strictEqual(data.id, created.id)
    assert.strictEqual(data.name, newItem.name)
  })

  it('Должен возвращать 404 для несуществующего товара', async () => {
    const response = await fetch(
      `http://localhost:${port}/api/items/notexist123`,
    )
    assert.strictEqual(response.status, 404)
  })

  it('Должен возвращать 400 при создании товара без имени', async () => {
    const response = await fetch(`http://localhost:${port}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: 1000 }),
    })
    assert.strictEqual(response.status, 400)
  })
})
