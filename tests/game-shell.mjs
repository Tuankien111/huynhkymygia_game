import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'

async function checkLayout(page, width, height) {
  await page.setViewportSize({ width, height })
  // The browser updates the layout and Phaser resizes its canvas on separate frames.
  await page.waitForFunction(({ width, height }) => {
    const canvas = document.querySelector('.game-stage canvas')
    if (!canvas || innerWidth !== width || innerHeight !== height) return false
    const stage = document.querySelector('.game-stage__host').getBoundingClientRect()
    const rect = canvas.getBoundingClientRect()
    return rect.width > 0 && rect.top >= 0 && rect.left >= 0 &&
      rect.right <= width && rect.bottom <= height &&
      Math.abs(rect.width * 1.25 - rect.height) < 2 &&
      Math.abs(rect.width - stage.width) < 2 && Math.abs(rect.height - stage.height) < 2 &&
      document.documentElement.scrollWidth <= width && document.documentElement.scrollHeight <= height
  }, { width, height }, { timeout: 5000 })
  assert.equal(await page.locator('canvas').count(), 1)
}

const button = (page, name) => page.getByRole('button', { name, exact: true })
const amount = async locator => Number((await locator.textContent()).replace(/[^\d-]/g, ''))
const shelfOf = {
  egg: 0, pork: 0, mince: 0, shrimp: 1, squid: 1, wonton: 1, greens: 2, chives: 2, sprouts: 2, shallots: 3, chili: 3, lime: 3,
}

// Nothing in the panel may be cut off and every tray must stay easy to tap.
async function checkPanel(page) {
  const problems = await page.evaluate(() => {
    const found = []
    const panel = document.querySelector('.cookbook, .daily-report')
    const box = panel.getBoundingClientRect()
    if (panel.scrollHeight > panel.clientHeight + 1) found.push('panel content is clipped')
    for (const node of panel.querySelectorAll('button, p, dd')) {
      const rect = node.getBoundingClientRect()
      if (rect.width && (rect.bottom > box.bottom + 1 || rect.top < box.top - 8 || rect.right > box.right + 1)) {
        found.push(node.className + ' ' + node.textContent + ' leaves the panel')
      }
    }
    for (const node of document.querySelectorAll('.trays button, .shelf-tabs button, .bowl-slots button')) {
      const rect = node.getBoundingClientRect()
      if (rect.width < 40 || rect.height < 40) found.push(node.textContent + ' is too small')
    }
    return found
  })
  assert.deepEqual(problems, [])
}

async function boilNoodles(page, noodle) {
  await button(page, noodle === 'mi' ? 'Trụng sợi mì' : noodle === 'bun' ? 'Trụng bún' : 'Trụng hủ tiếu').click()
  await page.clock.fastForward(3650)
  await button(page, 'Vớt sợi').click()
  await button(page, 'Chan nước dùng').click()
  await page.clock.fastForward(1000)
  await page.locator('.bowl-slots, .trouble').waitFor()
}

async function addItem(page, item) {
  await page.locator('.shelf-tabs button').nth(shelfOf[item]).click()
  assert.equal(await page.locator('.trays button').count(), 3)
  await page.locator(`.trays [data-item="${item}"]`).click()
}

// Orders are random, so the cook reads the picture ticket like a player does.
async function cookTicket(page) {
  await boilNoodles(page, await page.locator('.ticket li').first().getAttribute('data-item'))
  // Bé Na may change her order while the noodles cook.
  if (await scene(page).count()) await decide(page, 'na-change')
  const lines = await page.locator('.ticket li').evaluateAll(nodes => nodes.map(node => ({ ...node.dataset })))
  const needs = lines.slice(1)
  for (const { item, count } of needs) for (let i = 0; i < Number(count); i++) await addItem(page, item)
  assert.equal(await page.locator('.ticket [data-state="open"], .ticket [data-state="broken"]').count(), 0)
}

const scene = page => page.locator('.trouble')

async function decide(page, choice) {
  await page.locator(`[data-choice="${choice}"]`).click()
  await scene(page).waitFor({ state: 'detached' })
}

async function handOver(page) {
  const pack = button(page, 'Đóng gói')
  if (!await pack.count()) return button(page, 'Phục vụ').click()
  await pack.click()
  const handoff = button(page, 'Giao cho tài xế')
  await checkPanel(page)
  assert(await handoff.isDisabled())
  await button(page, 'Gói nước dùng').click()
  await button(page, 'Gói mì').click()
  await handoff.click()
}

async function shop(page) {
  for (const name of ['Chú Ba Mì', 'Cu Tí', 'Bà Sáu Rau']) {
    await button(page,name).click()
    await button(page,'+5').click()
    await button(page,'−').click()
    await page.getByRole('button',{ name:/Mua đúng giá/ }).click()
    await button(page,'Đóng').click()
  }
  await openMarketDay(page)
}

// From day two the owner decides how much money goes to the market.
async function checkPurse(page, owned) {
  const dialog = page.getByRole('dialog', { name: 'Tiền đi chợ' })
  const field = dialog.locator('input')
  const go = dialog.locator('.deal')
  assert.equal(await amount(page.getByTestId('owned')), owned)
  for (const [width, height] of [[568, 320], [320, 568]]) {
    await page.setViewportSize({ width, height })
    const box = await dialog.boundingBox()
    assert(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height)
    assert(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth))
  }
  for (const bad of [String(owned + 1), '']) {
    await field.fill(bad)
    assert(await go.isDisabled())
    await field.press('Enter')
    assert.equal(await dialog.count(), 1)
  }
  await field.fill('20000')
  await go.click()
  const board = page.locator('.market-map strong')
  assert.equal(await amount(board), 20000)
  await button(page, 'Chú Ba Mì').click()
  await button(page, '+5').click()
  assert(await page.getByRole('button', { name: /Mua đúng giá/ }).isDisabled())
  await button(page, 'Đóng').click()
  await button(page, 'Đổi số tiền mang theo').click()
  await button(page, 'Mang hết').click()
  await go.click()
  assert.equal(await amount(board), owned)
}

async function openMarketDay(page) {
  await button(page,'Về quán').click()
  await page.getByRole('button',{name:/Mở bán/}).click()
}

async function checkPractice(page) {
  await button(page, 'Nấu tự do').click()
  await page.clock.install()
  await boilNoodles(page, 'hutieu')
  for (const item of ['shrimp', 'shrimp', 'chili', 'lime', 'egg', 'wonton', 'squid']) await addItem(page, item)
  assert.equal(await page.locator('.bowl-slots button').count(), 6)
  await page.getByText('Tô đầy rồi! Bớt một món trước nhé.').waitFor()
  await page.locator('.bowl-slots button').first().click()
  assert.equal(await page.locator('.bowl-slots button').count(), 5)
  await button(page, 'Hoàn thành').click()
  await button(page, 'Nấu tô tiếp theo').click()
  assert.match(await page.locator('.day-hud').textContent(), /1 tô/)
  await button(page, 'Vào ca phục vụ').click()
  await page.locator('.ticket').waitFor()
}

// Any guest may make a scene on a random day. Answer without cooking again.
async function settleScene(page) {
  if (!await scene(page).count()) return
  await checkPanel(page)
  await page.locator('.trouble button').last().click()
}

// With every random roll at its top, day two brings all five troublemakers in a known order.
async function checkTroubles(browser, url) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const meet = async (guest, choice) => {
    assert.equal(await page.getByTestId('guest').getAttribute('data-guest'), guest)
    for (const [width, height] of [[568, 320], [320, 568]]) {
      await checkLayout(page, width, height)
      await checkPanel(page)
    }
    await decide(page, choice)
  }
  const net = () => amount(page.getByTestId('order-net'))
  const next = () => button(page, 'Khách tiếp theo').click()
  try {
    await page.addInitScript(() => {
      window.luck = .99
      Math.random = () => window.luck
      if (!localStorage.length) localStorage.setItem('huynh-ky-my-gia:daily-accounts', '{"version":1,"day":2,"cash":100000,"stock":{"mi":6,"egg":1,"greens":10,"wonton":1,"chives":1,"shrimp":6,"squid":4}}')
    })
    await page.clock.install()
    await page.goto(url, { waitUntil: 'networkidle' })

    await checkPurse(page, 100000)
    await openMarketDay(page)
    await cookTicket(page)
    await handOver(page)
    await page.evaluate(() => { window.luck = 0 })
    await meet('khoa', 'khoa-treat')
    await page.evaluate(() => { window.luck = .99 })
    assert.equal(await net(),60000)
    await next()

    const dish = page.locator('.customer-bubble p')
    await boilNoodles(page, await page.locator('.ticket li').first().getAttribute('data-item'))
    assert.equal(await page.locator('.trays').count(), 0)
    await page.clock.fastForward(120000)
    await meet('na', 'na-change')
    assert.equal(await dish.textContent(), 'Mì hải sản')
    // The clock stood still, so she is still waiting for the new dish.
    await button(page, 'Phục vụ').click()
    assert.equal(await page.locator('[data-outcome]').textContent(), 'Sai món')
    await next()

    await cookTicket(page)
    await handOver(page)
    await meet('loan', 'loan-gift')
    await next()

    await cookTicket(page)
    await handOver(page)
    await meet('tien', 'tien-remake')
    await cookTicket(page)
    await handOver(page)
    assert.equal(await page.locator('[data-outcome]').textContent(), 'Đúng món, sợi chuẩn')
    await next()

    await cookTicket(page)
    await handOver(page)
    await meet('teo', 'teo-book')
    assert.equal(await net(), 0)
    await button(page, 'Xem kết quả').click()
    const debt = await amount(page.getByTestId('debt'))
    assert(debt > 0)
    await checkPanel(page)
    await button(page, 'Theo khách').click()
    await checkPanel(page)
    const cash = await amount(page.getByTestId('closing'))
    await button(page, 'Sang ngày mới').click()

    await page.reload({ waitUntil: 'networkidle' })
    await checkPurse(page, cash)
    await button(page, 'Sổ nợ').click()
    assert.equal(await amount(page.getByTestId('debt-total')), debt)
    await button(page, 'Đóng sổ').click()
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
}

async function checkDay(browser, url) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const both = async () => {
    for (const [width, height] of [[568, 320], [320, 568]]) {
      await checkLayout(page, width, height)
      await checkPanel(page)
    }
  }
  try {
    await page.clock.install()
    // WebKit reports a page error if the reload below cancels the stall picture.
    await page.goto(url, { waitUntil: 'networkidle' })
    await page.evaluate(() => localStorage.setItem('huynh-ky-my-gia:reviews:v1', JSON.stringify([
      { id: 1, day: 1, guestId: 'mai', stars: 4, comment: 'Đánh giá từ bản trước.', reply: '' },
    ])))
    await page.reload()
    await shop(page)
    let cash = 440000
    const outcomes = ['Đúng món, sợi chuẩn', 'Sai món', 'Đúng món, sợi chuẩn', 'Lỡ đơn', 'Đúng món, sợi chuẩn']
    for (const [i, outcome] of outcomes.entries()) {
      await page.locator('.customer-bubble__heading').getByText(`${i + 1}/5`).waitFor()
      if (i === 0) await both()
      if (outcome === 'Lỡ đơn') {
        await button(page, 'Trụng sợi mì').click()
        await page.clock.fastForward(76000)
      } else {
        if (outcome === 'Sai món') await boilNoodles(page, await page.locator('.ticket li').first().getAttribute('data-item'))
        else await cookTicket(page)
        if (i === 0) await both()
        await settleScene(page)
        await handOver(page)
        await settleScene(page)
      }
      assert.equal(await page.locator('[data-outcome]').textContent(), outcome, `order ${i + 1}`)
      cash += await amount(page.getByTestId('order-net')) - (i === 4 ? 30000 : 0)
      assert.equal(await amount(page.getByTestId('cash')), cash)
      // The verdict stays secret until the day ends.
      assert.match(await page.locator('.day-score').textContent(), /Sao bí mật/)
      assert.equal(await page.locator('.game-shell').getByText('★').count(), 0)
      if (i < 2) await both()
      await button(page, i === 4 ? 'Xem kết quả' : 'Khách tiếp theo').click()
    }
    assert.equal(await amount(page.getByTestId('closing')), cash)
    for (const name of ['Theo khách', 'Tổng kết', 'Đánh giá']) {
      await button(page, name).click()
      await both()
    }
    const stars = []
    for (let i = 0; i < 5; i++) {
      assert.equal(await page.getByTestId('average-stars').textContent(), '?')
      await button(page, 'Mở đánh giá').click()
      stars.push(Number.parseInt(await page.locator('.secret-review [role="img"]').getAttribute('aria-label')))
      await both()
      if (i < 4) await button(page, 'Đánh giá tiếp theo').click()
    }
    const average = (stars.reduce((a, b) => a + b) / 5).toFixed(1).replace('.', ',')
    assert.equal(await page.getByTestId('average-stars').textContent(), average)
    assert.match(await page.locator('.day-score').textContent(), new RegExp(average))

    const comment = await page.locator('.secret-review p').textContent()
    const dialog = page.getByRole('dialog')
    await button(page, 'Trả lời').click()
    assert.equal(await dialog.locator('.review-thread > p').textContent(), comment)
    await dialog.locator('textarea').fill('   ')
    assert(await button(page, 'Gửi trả lời').isDisabled())
    await dialog.locator('textarea').fill('  Dạ, quán cảm ơn!  ')
    await button(page, 'Gửi trả lời').click()
    await button(page, 'Sửa').click()
    await dialog.locator('textarea').fill('Quán ghi nhận góp ý.')
    await button(page, 'Lưu thay đổi').click()
    await button(page, 'Đóng sổ').click()
    await button(page, 'Sang ngày mới').click()
    await page.reload()
    await page.getByText('Ngày 2',{exact:true}).waitFor()
    await checkPurse(page, cash)
    await page.getByRole('button', { name: /Sổ đánh giá/ }).click()
    assert.equal(await dialog.locator('.review-thread').count(), 6)
    await dialog.getByText('Ngày 1 · Mì trứng').first().waitFor()
    assert.equal(await dialog.locator('.owner-reply p').textContent(), 'Quán ghi nhận góp ý.')
    await button(page, 'Xóa').click()
    await button(page, 'Xác nhận xóa').click()
    await button(page, 'Đóng sổ').click()
    await page.reload()
    await page.getByRole('button', { name: /Sổ đánh giá/ }).click()
    assert.equal(await dialog.locator('.owner-reply').count(), 0)
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
}

async function checkGame(engine, url) {
  const browser = await engine.launch(process.env.EDGE && engine===chromium ? {channel:'msedge'} : {})
  try {
    const errors = []
    for (const mobile of [true, false]) {
      const page = await browser.newPage({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 },
        isMobile: mobile,
        hasTouch: mobile,
      })
      page.on('pageerror', error => errors.push(error.message))
      await page.goto(url)
      await shop(page)
      assert.equal(await page.locator('h1').textContent(), 'Huỳnh Ký Mỳ Gia')
      assert.equal(await page.locator('.day-hud__value').textContent(), '1')
      const sizes = mobile
        ? [[390, 844], [844, 390], [390, 844], [320, 568], [568, 320], [375, 667], [480, 640], [390, 844]]
        : [[1366, 768]]
      for (const [width, height] of sizes) {
        console.log(engine.name(), width, height)
        await checkLayout(page, width, height)
        await checkPanel(page)
      }
      await checkPractice(page)
      await page.close()
    }
    await checkDay(browser, url)
    await checkTroubles(browser, url)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}

// Name one engine, such as "node tests/game-shell.mjs webkit", to run both side by side.
const engines = [chromium, webkit].filter(engine => !process.argv[2] || engine.name() === process.argv[2])
assert(engines.length, 'Choose chromium or webkit.')
const target = process.env.GAME_TEST_URL
const server = target ? null : await preview({ preview: { host: '127.0.0.1' } })
try {
  for (const engine of engines) await checkGame(engine, target || server.resolvedUrls.local[0])
} finally {
  await server?.close()
}
