import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'

const accounts = 'huynh-ky-my-gia:daily-accounts'
const archive = 'huynh-ky-my-gia:reviews:v1'
// The game is played on iPads and laptops. Phones only have to stay usable.
const screens = {
  laptop: [[1366, 768], [1440, 900], [1280, 680]],
  ipad: [[1180, 820], [820, 1180], [1024, 700], [768, 954], [1366, 1024]],
  phone: [[390, 844], [844, 390], [375, 667]],
}
const everything = [
  'mi', 'hutieu', 'bun', 'egg', 'pork', 'loin', 'mince', 'shrimp', 'squid', 'kidney', 'fishball', 'wonton', 'wontonPork',
  'greens', 'chives', 'sprouts', 'scallion', 'shallots', 'chili', 'pepper',
]
const pantry = count => Object.fromEntries(everything.map(item => [item, count]))

const button = (page, name) => page.getByRole('button', { name, exact: true })
const amount = async locator => Number((await locator.textContent()).replace(/[^\d-]/g, ''))
const cell = (page, item) => page.locator(`.counter [data-item="${item}"]`)
const choice = (page, id) => page.locator(`[data-choice="${id}"]`)

// Opens a fresh browser profile, with a saved shop when one is given.
async function visit(browser, url, { size = [1180, 820], save, luck, clock = true } = {}) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: true })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(({ accounts, save, luck }) => {
    if (save && !localStorage.getItem(accounts)) {
      localStorage.setItem(accounts, JSON.stringify({ version: 1, debts: [], ...save }))
    }
    if (luck !== undefined) {
      window.luck = luck
      Math.random = () => window.luck
    }
  }, { accounts, save, luck })
  if (clock) await page.clock.install()
  await page.goto(url, { waitUntil: 'networkidle' })
  return { page, close: async () => {
    assert.deepEqual(errors, [])
    await context.close()
  } }
}

// Everything must fit the window, and nothing may be cut off or too small to tap.
async function checkLayout(page, [width, height], phone = false) {
  await page.setViewportSize({ width, height })
  await page.waitForFunction(({ width, height }) => {
    const canvas = document.querySelector('.game-stage canvas')
    if (!canvas || innerWidth !== width || innerHeight !== height) return false
    const host = document.querySelector('.game-stage__host').getBoundingClientRect()
    const rect = canvas.getBoundingClientRect()
    return rect.width > 0 && Math.abs(rect.width * 1.25 - rect.height) < 2 &&
      Math.abs(rect.width - host.width) < 2 && Math.abs(rect.height - host.height) < 2 &&
      document.documentElement.scrollWidth <= width && document.documentElement.scrollHeight <= height
  }, { width, height }, { timeout: 5000 })
  const problems = await page.evaluate(({ width, height, phone }) => {
    const found = []
    const least = phone ? 22 : 40
    const boxes = {}
    for (const name of ['game-header', 'game-stage', 'counter', 'cookbook', 'daily-report']) {
      const node = document.querySelector('.' + name)
      if (!node) continue
      const box = boxes[name] = node.getBoundingClientRect()
      if (box.left < 0 || box.top < 0 || box.right > width + 1 || box.bottom > height + 1) found.push(name + ' leaves the window')
      if (!phone && node.scrollHeight > node.clientHeight + 1) found.push(name + ' is clipped')
    }
    const names = Object.keys(boxes)
    for (const [i, a] of names.entries()) for (const b of names.slice(i + 1)) {
      const [p, q] = [boxes[a], boxes[b]]
      if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) found.push(`${a} covers ${b}`)
    }
    for (const node of document.querySelectorAll('.counter button, .bowl-slots button, .primary, .trouble button')) {
      const rect = node.getBoundingClientRect()
      if (rect.width < least || rect.height < least) {
        found.push(`${node.getAttribute('aria-label') ?? node.textContent} is ${Math.round(rect.width)}x${Math.round(rect.height)}`)
      }
    }
    if (!phone) for (const node of document.querySelectorAll('.counter .cell__name')) {
      if (node.scrollWidth > node.clientWidth + 1) found.push(node.textContent + ' does not fit its tray')
    }
    return found
  }, { width, height, phone })
  assert.deepEqual(problems, [], `${width}x${height}`)
}

async function boil(page, item, ms = 3700) {
  await cell(page, item).click()
  await page.clock.fastForward(ms)
  await button(page, 'Vớt sợi').click()
  await button(page, 'Chan nước dùng').click()
  await page.clock.fastForward(1000)
  await page.locator('.bowl-slots, .trouble').first().waitFor()
}

const ticket = page => page.locator('.ticket li').evaluateAll(nodes => nodes.map(({ dataset }) => ({ ...dataset })))

// Orders are random, so the cook reads the picture ticket like a player does.
async function garnish(page) {
  for (const { item, count } of (await ticket(page)).slice(1)) {
    const meat = item === 'pork' || item === 'loin'
    if (meat) await cell(page, item).click()
    for (let i = 0; i < Number(count); i++) await (meat ? page.locator('.board') : cell(page, item)).click()
  }
  assert.equal(await page.locator('.ticket [data-state="open"], .ticket [data-state="broken"]').count(), 0)
}

async function handOver(page) {
  const pack = button(page, 'Đóng gói')
  if (!await pack.count()) return button(page, 'Phục vụ').click()
  await pack.click()
  assert(await button(page, 'Giao cho tài xế').isDisabled())
  await button(page, 'Gói nước dùng').click()
  await button(page, 'Gói mì').click()
  await button(page, 'Giao cho tài xế').click()
}

const troubled = page => page.locator('.trouble').count()

async function serveTicket(page) {
  while (await page.locator('.sink:enabled').count()) await page.locator('.sink').click()
  await boil(page, (await ticket(page))[0].item)
  // Bé Na may change her order while the noodles cook.
  if (await troubled(page)) await choice(page, 'na-change').click()
  await garnish(page)
  await handOver(page)
  if (await troubled(page)) await page.locator('.trouble button').last().click()
  await page.locator('[data-outcome]').waitFor()
}

const next = page => page.getByRole('button', { name: /^(Khách tiếp theo|Xem kết quả)$/ }).click()

async function openShop(page) {
  await button(page, 'Về quán').click()
  await page.getByRole('button', { name: /^Mở bán/ }).click()
  await page.locator('.counter').waitFor()
}

// The first morning: 300,000₫, ten guests, and no question about how much money to take.
async function checkMarket(browser, url) {
  const { page, close } = await visit(browser, url)
  const board = page.locator('.market-map strong')
  const stall = async (name, goods) => {
    await button(page, name).click()
    for (const item of goods) {
      await page.locator('.market-goods button').filter({ hasText: item }).first().click()
      for (let i = 0; i < 4; i++) await button(page, '+').click()
      await page.getByRole('button', { name: /Mua đúng giá/ }).click()
    }
    await button(page, 'Đóng').click()
  }
  assert.equal(await amount(board), 300000)
  assert.match(await page.locator('.market-head').textContent(), /Màn 1 · 10 khách/)
  assert.equal(await page.getByText(/mang theo/i).count(), 0)
  await stall('Chú Ba Mì', ['Sợi mì', 'Hủ tiếu', 'Bún'])
  assert.equal(await amount(board), 225000)
  await stall('Bà Sáu Rau', ['Cải thìa', 'Giá', 'Hành ngò'])
  await stall('Cu Tí', ['Trứng luộc'])
  await button(page, 'Giỏ hàng').click()
  const dialog = page.getByRole('dialog')
  assert.match(await dialog.locator('.market-need').textContent(), /5\/10 tô.*Còn thiếu 5 tô/)
  assert.equal(await dialog.getByText(/mang theo/i).count(), 0)
  assert.equal(await dialog.locator('.menu-board li').count(), 15)
  assert.equal(await amount(dialog.locator('[data-dish="Mì trứng"] [data-testid="price"]')), 30000)
  assert.equal(await dialog.locator('[data-dish="Mì trứng"] [data-missing="true"]').count(), 0)
  assert.equal(await dialog.locator('[data-dish="Mì xá xíu"] [data-missing="true"]').textContent(), 'Xá xíu')
  // Prices are fixed on the first days.
  assert.equal(await button(page, 'Tăng giá Mì trứng').count(), 0)
  await dialog.getByRole('button', { name: 'Mở bán · 10 khách' }).click()
  assert.match(await page.locator('.customer-bubble__heading').textContent(), /1\/10/)
  for (const size of [...screens.laptop, ...screens.ipad]) await checkLayout(page, size)
  await close()
}

// A bowl from raw noodles to the sink, including a wrong dish both ways.
async function checkKitchen(browser, url, size) {
  const phone = screens.phone.includes(size)
  const { page, close } = await visit(browser, url, { size, luck: .3, save: { day: 1, cash: 500000, stock: pantry(20) } })
  const fits = () => checkLayout(page, size, phone)
  const clean = () => amount(page.getByTestId('clean'))
  await openShop(page)
  await fits()
  await button(page, 'Nấu tự do').click()
  await boil(page, 'hutieu')
  for (const item of ['shrimp', 'squid', 'chili', 'egg', 'wonton', 'kidney', 'fishball']) await cell(page, item).click()
  await page.getByText('Tô đầy rồi! Bớt một món trước nhé.').waitFor()
  await page.locator('.bowl-slots button').first().click()
  assert.equal(await page.locator('.bowl-slots button').count(), 5)
  await button(page, 'Hoàn thành').click()
  await button(page, 'Nấu tô tiếp theo').click()
  await button(page, 'Vào ca phục vụ').click()

  // Noodles may be lifted at once. Every slice goes in the bowl and cannot come back.
  assert.equal(await clean(), 4)
  await cell(page, (await ticket(page))[0].item).click()
  await fits()
  await page.clock.fastForward(400)
  await button(page, 'Vá trụng: vớt sợi').click()
  await page.getByText(/sợi còn sống/).waitFor()
  await button(page, 'Vá múc canh: chan nước dùng').click()
  await page.clock.fastForward(1000)
  await cell(page, 'loin').click()
  for (let i = 0; i < 4; i++) await page.locator('.board').click()
  assert.match(await page.locator('.board').textContent(), /4 lát/)
  assert.equal(await cell(page, 'loin').locator('.cell__stock').textContent(), '18')
  await cell(page, 'satay').click()
  assert.equal(await cell(page, 'satay').getAttribute('aria-pressed'), 'true')
  await fits()

  await button(page, 'Phục vụ').click()
  await page.getByText('Sai món rồi!').waitFor()
  await fits()
  await choice(page, 'remake').click()
  assert.equal(await clean(), 3)
  assert.equal(await amount(page.getByTestId('dirty')), 1)
  await fits()
  await page.locator('.sink').click()
  assert.equal(await clean(), 4)
  await serveTicket(page)
  assert.equal(await page.locator('[data-outcome]').textContent(), 'Đúng món, sợi chuẩn')
  assert(await amount(page.getByTestId('lost')) > 0)
  await fits()
  await next(page)

  await boil(page, (await ticket(page))[0].item)
  if (await troubled(page)) await choice(page, 'na-change').click()
  await handOver(page)
  await choice(page, 'leave').click()
  assert.equal(await page.locator('[data-outcome]').textContent(), 'Sai món, khách bỏ đi')
  assert.equal(await amount(page.getByTestId('order-net')), 0)
  await close()
}

// A whole day, its books, and the argument with the guests afterwards.
async function checkDay(browser, url) {
  const stock = { ...pantry(0), mi: 4, egg: 4, greens: 4 }
  const { page, close } = await visit(browser, url, { save: { day: 1, cash: 300000, stock } })
  await page.evaluate(archive => localStorage.setItem(archive, JSON.stringify([
    { id: 1, day: 1, guestId: 'mai', stars: 4, comment: 'Đánh giá từ bản trước.', reply: 'Lời đáp từ bản trước.' },
  ])), archive)
  await page.reload({ waitUntil: 'networkidle' })
  await openShop(page)
  let cash = 300000
  let served = 0
  for (let i = 0; i < 10; i++) {
    await page.locator('.customer-bubble__heading').getByText(`${i + 1}/10`).waitFor()
    const gone = button(page, 'Báo khách hết món')
    if (await gone.count()) {
      await gone.click()
      assert.equal(await page.locator('[data-outcome]').textContent(), 'Lỡ đơn')
    } else {
      await serveTicket(page)
      served++
    }
    cash += await amount(page.getByTestId('order-net')) - (i === 9 ? 30000 : 0)
    assert.equal(await amount(page.getByTestId('cash')), cash)
    assert.match(await page.locator('.day-score').textContent(), /Sao bí mật/)
    await next(page)
  }
  assert(served >= 3 && served <= 4, `served ${served}`)
  assert.equal(await amount(page.getByTestId('closing')), cash)
  for (const name of ['Theo khách', 'Đánh giá', 'Tổng kết']) {
    await button(page, name).click()
    for (const size of [[1366, 768], [820, 1180], [1180, 820]]) await checkLayout(page, size)
  }

  // Reviews are open already, all ten of them.
  await button(page, 'Đánh giá').click()
  assert.equal(await page.getByText('Mở đánh giá').count(), 0)
  assert.equal(await page.locator('.daily-report .review-comment').count(), 10)
  assert.match(await page.getByTestId('average-stars').textContent(), /^\d,\d$/)
  const thread = page.locator('.daily-report .review-thread').first()
  await thread.getByRole('button', { name: 'Trả lời', exact: true }).click()
  assert(await thread.getByRole('button', { name: 'Gửi trả lời' }).isDisabled())
  await thread.getByRole('button', { name: 'Trả treo' }).click()
  const sass = await thread.locator('textarea').inputValue()
  assert(sass.length > 10)
  await thread.getByRole('button', { name: 'Gửi trả lời' }).click()
  assert.equal(await thread.locator('.owner-reply p').textContent(), sass)
  assert.equal(await thread.locator('.guest-reply p').textContent(), 'đang gõ…')
  await page.clock.fastForward(1000)
  await thread.getByText('đang gõ…').waitFor({ state: 'detached' })
  const comeback = await thread.locator('.guest-reply p').textContent()
  assert(comeback.length > 10)
  await thread.getByRole('button', { name: 'Trả lời tiếp' }).click()
  await thread.locator('textarea').fill('Dạ quán xin lỗi mà!')
  await thread.getByRole('button', { name: 'Gửi trả lời' }).click()
  await page.clock.fastForward(1000)
  assert.equal(await thread.locator('.guest-reply').count(), 2)
  await button(page, 'Sang ngày mới').click()

  await page.reload({ waitUntil: 'networkidle' })
  assert.match(await page.locator('.market-head').textContent(), /Màn 2 · 14 khách/)
  assert.equal(await amount(page.locator('.market-map strong')), cash)
  await page.getByRole('button', { name: /Sổ đánh giá/ }).click()
  const dialog = page.getByRole('dialog')
  assert.equal(await dialog.locator('.review-thread').count(), 11)
  assert.equal(await dialog.getByText(comeback, { exact: true }).count(), 1)
  const former = dialog.locator('.review-thread').last()
  assert.equal(await former.locator('.owner-reply p').textContent(), 'Lời đáp từ bản trước.')
  await former.getByRole('button', { name: 'Xóa', exact: true }).click()
  await former.getByRole('button', { name: 'Xác nhận xóa' }).click()
  assert.equal(await former.locator('.owner-reply').count(), 0)
  await close()
}

// Each troublemaker in turn, on the busy days when the clock starts at the door.
async function checkTroubles(browser, url) {
  const save = { day: 11, cash: 900000, stock: pantry(60) }
  const { page, close } = await visit(browser, url, { luck: .99, save })
  await openShop(page)
  // Nothing has been tapped yet, but the guest is already waiting.
  await page.locator('.customer-patience').waitFor()
  assert.equal(await button(page, 'Nấu tự do').count(), 0)
  const answers = { khoa: 'khoa-charge', loan: 'loan-gift', tien: 'tien-argue', teo: 'teo-book' }
  const met = new Set()
  let owed = 0
  for (let i = 0; i < 10; i++) {
    const guest = await page.getByTestId('guest').getAttribute('data-guest')
    while (await page.locator('.sink:enabled').count()) await page.locator('.sink').click()
    await boil(page, (await ticket(page))[0].item)
    if (await troubled(page)) {
      // The clock stands still while the owner decides.
      await page.clock.fastForward(120000)
      await checkLayout(page, [1180, 820])
      await choice(page, 'na-change').click()
      met.add('na')
    }
    await garnish(page)
    await handOver(page)
    if (await troubled(page)) {
      await checkLayout(page, i % 2 ? [820, 1180] : [1366, 768])
      await choice(page, answers[guest]).click()
      met.add(guest)
    }
    assert.match(await page.locator('[data-outcome]').textContent(), /^Đúng món/)
    if (guest === 'teo') {
      const debt = page.locator('.order-settlement').getByText('Ghi sổ nợ')
      if (await debt.count()) owed = await amount(page.locator('.order-settlement dd').first())
    }
    if (guest === 'star') {
      met.add('star')
      assert.equal(await page.locator('.order-settlement').getByText('50.000').count(), 1)
    }
    await next(page)
  }
  assert.deepEqual([...met].sort(), ['khoa', 'loan', 'na', 'star', 'teo', 'tien'])
  assert(owed > 0)
  // Leave a guest at the counter and they give up without a tap.
  await page.clock.fastForward(120000)
  assert.equal(await page.locator('[data-outcome]').textContent(), 'Lỡ đơn')
  await close()
}

// What money buys: prices from day four, equipment at any time and staff from day fifty.
async function checkShop(browser, url) {
  const { page, close } = await visit(browser, url, { save: { day: 50, cash: 20000000, stock: pantry(90) } })
  await button(page, 'Giỏ hàng').click()
  const price = page.locator('[data-dish="Mì trứng"] [data-testid="price"]')
  await button(page, 'Tăng giá Mì trứng').click()
  await button(page, 'Tăng giá Mì trứng').click()
  assert.equal(await amount(price), 32000)
  await button(page, 'Đóng').click()
  await button(page, 'Nâng cấp & nhân viên').click()
  for (const name of ['Nồi inox hai đáy', 'Tô sứ vẽ tay viền vàng', 'Topping thượng hạng', 'Quầy sang gắn đèn']) {
    await button(page, 'Mua ' + name).click()
  }
  for (const name of ['A', 'B', 'C']) await button(page, 'Thuê Nhân viên ' + name).click()
  await button(page, 'Đóng').click()
  const left = 20000000 - 3400000 - 8000000
  assert.equal(await amount(page.locator('.market-map strong')), left)
  await page.reload({ waitUntil: 'networkidle' })
  assert.equal(await amount(page.locator('.market-map strong')), left)
  await openShop(page)
  assert.equal(await amount(page.getByTestId('clean')) >= 5, true)

  // Nobody taps the noodles, the strainer or the toppings.
  const run = async ms => { for (let i = 0; i < ms / 300; i++) await page.clock.runFor(300) }
  await run(5400)
  await button(page, 'Chan nước dùng').click()
  await run(1200)
  if (await troubled(page)) await choice(page, 'na-change').click()
  await run(4500)
  const lines = await ticket(page)
  const sauces = ['fish', 'soy', 'hoisin', 'chiliSauce', 'satay']
  assert.deepEqual(lines.filter(({ item, state }) => state === 'open' && !sauces.includes(item)), [])
  await checkLayout(page, [1180, 820])
  await close()
}

async function checkPhone(browser, url) {
  for (const size of screens.phone) await checkKitchen(browser, url, size)
}

const checks = {
  market: checkMarket,
  laptop: (browser, url) => checkKitchen(browser, url, [1366, 768]),
  ipadLandscape: (browser, url) => checkKitchen(browser, url, [1180, 820]),
  ipadPortrait: (browser, url) => checkKitchen(browser, url, [820, 1180]),
  phone: checkPhone,
  day: checkDay,
  troubles: checkTroubles,
  shop: checkShop,
}

async function checkGame(engine, url) {
  const browser = await engine.launch(process.env.EDGE && engine === chromium ? { channel: 'msedge' } : {})
  const waiting = Object.entries(checks).filter(([name]) => !process.argv[3] || name === process.argv[3])
  const failures = []
  // Each check has its own browser profile, so a few can run side by side.
  const worker = async () => {
    for (let job = waiting.shift(); job; job = waiting.shift()) {
      const [name, check] = job
      const start = Date.now()
      try {
        await check(browser, url)
        console.log(`ok   ${engine.name()} ${name} ${((Date.now() - start) / 1000).toFixed(1)}s`)
      } catch (error) {
        failures.push(name)
        console.error(`FAIL ${engine.name()} ${name}\n${error.stack}`)
      }
    }
  }
  try {
    await Promise.all([worker(), worker(), worker()])
  } finally {
    await browser.close()
  }
  assert.deepEqual(failures, [], engine.name())
}

// Name one engine, and optionally one check, such as "node tests/game-shell.mjs webkit day".
const engines = [chromium, webkit].filter(engine => !process.argv[2] || engine.name() === process.argv[2])
assert(engines.length, 'Choose chromium or webkit.')
const target = process.env.GAME_TEST_URL
const server = target ? null : await preview({ preview: { host: '127.0.0.1', port: 0 } })
try {
  for (const engine of engines) await checkGame(engine, target || server.resolvedUrls.local[0])
} finally {
  await server?.close()
}
