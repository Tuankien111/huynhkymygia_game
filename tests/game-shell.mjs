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

async function cookBowl(page) {
  await page.getByRole('button', { name: 'Nấu tự do' }).click()
  await page.getByRole('button', { name: /Mì đặc biệt/ }).click()
  await page.getByRole('button', { name: 'Trụng mì', exact: true }).click()
  await page.getByText('Vớt ngay để mì dai ngon!').waitFor({ timeout: 7000 })
  await page.getByRole('button', { name: 'Vớt mì', exact: true }).click()
  await page.getByRole('button', { name: 'Chan nước vào tô' }).click()
  const finish = page.getByRole('button', { name: 'Hoàn thành', exact: true })
  await finish.waitFor({ timeout: 4000 })
  assert(await finish.isDisabled())
  for (const item of ['Cải thìa', 'Xá xíu', 'Trứng']) {
    await page.getByRole('button', { name: item, exact: true }).click()
  }
  await finish.click()
  await page.getByRole('button', { name: 'Nấu tô tiếp theo' }).click()
  assert.match(await page.locator('.day-hud').textContent(), /1 tô/)
  assert.equal(await page.locator('canvas').count(), 1)
}

async function serveFirstGuest(page) {
  await page.locator('.recipe').filter({ hasText: 'Mì xá xíu' }).click()
  assert.equal(await page.locator('.recipes').count(), 1)
  await page.locator('.recipe').filter({ hasText: 'Mì trứng' }).click()
  await page.getByRole('button', { name: 'Trụng mì', exact: true }).click()
  await page.getByText('Vớt ngay để mì dai ngon!').waitFor({ timeout: 7000 })
  await page.getByRole('button', { name: 'Vớt mì', exact: true }).click()
  await page.getByRole('button', { name: 'Chan nước vào tô' }).click()
  for (const item of ['Trứng', 'Cải thìa']) {
    await page.getByRole('button', { name: item, exact: true }).click()
  }
  await page.getByRole('button', { name: 'Phục vụ', exact: true }).click()
  await page.getByRole('button', { name: 'Khách tiếp theo' }).click()
  await page.getByText(/Chú Tư/).first().waitFor({ timeout: 3000 })
  assert.match(await page.locator('.day-hud').textContent(), /1 tô/)
}

async function checkDelivery(browser, url, late) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true })
  const button = name => page.getByRole('button', { name, exact: true })
  const select = dish => page.locator('.recipe').filter({ hasText: dish }).tap()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  try {
    await page.clock.install()
    await page.goto(url)
    await select('Mì trứng')
    await page.clock.fastForward(61000)
    await button('Khách tiếp theo').tap()
    await select('Mì xá xíu')
    await button('Trụng mì').tap()
    await page.clock.fastForward(3650)
    await button('Vớt mì').tap()
    await button('Chan nước vào tô').tap()
    await page.clock.fastForward(1000)
    await button('Xá xíu').tap()
    await button('Cải thìa').tap()
    await button('Đóng gói').tap()
    const handoff = button('Giao cho tài xế')
    assert(await handoff.isDisabled())
    await button('Gói nước dùng').tap()
    assert(await handoff.isDisabled())
    await checkLayout(page, 568, 320)
    await button('Gói mì').tap()
    assert(await handoff.isEnabled())
    assert.equal(await page.getByTestId('cash').textContent(), '88.000₫')
    if (late) await page.clock.fastForward(51000)
    else await handoff.tap()
    await button('Khách tiếp theo').waitFor()
    assert.equal(await page.getByTestId('cash').textContent(), late ? '70.000₫' : '115.000₫')
    const comment = await page.locator('.customer-review__comment').textContent()
    const dialog = page.getByRole('dialog')
    await button('Trả lời').tap()
    assert.equal(await dialog.locator('.review-thread > p').textContent(), comment)
    await dialog.locator('textarea').fill('   ')
    assert(await button('Gửi trả lời').isDisabled())
    await dialog.locator('textarea').fill('  Dạ, quán cảm ơn chú!  ')
    await button('Gửi trả lời').tap()
    assert.equal(await dialog.locator('.owner-reply p').textContent(), 'Dạ, quán cảm ơn chú!')
    await button('Đóng sổ').tap()
    await button('Khách tiếp theo').tap()
    await select('Mì đặc biệt')
    await page.clock.fastForward(46000)
    await button('Xem kết quả').tap()
    await button('Đánh giá').tap()
    assert.match(await page.getByTestId('average-stars').textContent(), late ? /1,0/ : /2,3/)
    for (const name of ['Cô Mai', 'Chú Tư', 'Anh Minh']) {
      await page.locator('.daily-report').getByText(name, { exact: true }).waitFor()
    }
    assert.equal(await page.getByTestId('closing').textContent(), late ? '27.000₫' : '72.000₫')
    await checkLayout(page, 568, 320)
    await checkLayout(page, 320, 568)
    const delivery = page.locator('.daily-report__review').nth(1)
    assert.equal(await delivery.locator('p').textContent(), comment)
    await button('Đã trả lời').tap()
    await button('Sửa').tap()
    await dialog.locator('textarea').fill('Quán ghi nhận góp ý của chú.')
    await button('Lưu thay đổi').tap()
    await button('Đóng sổ').tap()
    await button('Sang ngày mới').tap()
    await page.reload()
    await button('Sổ đánh giá').tap()
    assert.equal(await dialog.locator('.review-thread').count(), 3)
    assert.equal(await dialog.locator('.owner-reply p').textContent(), 'Quán ghi nhận góp ý của chú.')
    await button('Xóa').tap()
    await button('Xác nhận xóa').tap()
    await button('Đóng sổ').tap()
    await page.reload()
    await button('Sổ đánh giá').tap()
    assert.equal(await dialog.locator('.owner-reply').count(), 0)
    await button('Đóng sổ').tap()
    assert.equal(await page.locator('.day-hud__value').textContent(), '2')
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
}

async function checkDayClose(browser, url) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  try {
    await page.clock.install()
    await page.goto(url)
    const cash = () => page.locator('[data-testid="cash"]').textContent()
    assert.equal(await cash(), '100.000₫')
    for (const [i, dish] of ['Mì trứng', 'Mì xá xíu', 'Mì đặc biệt'].entries()) {
      await page.locator('.recipe').filter({ hasText: dish }).click()
      await page.getByRole('button', { name: 'Trụng mì', exact: true }).waitFor()
      await page.clock.fastForward(61000)
      await page.getByRole('button', { name: i === 2 ? 'Xem kết quả' : 'Khách tiếp theo' }).click()
    }
    // Even missed orders consume ingredients. Overhead is applied once per day.
    assert.equal(await page.locator('[data-testid="closing"]').textContent(), '27.000₫')
    for (const [width, height] of [[320, 568], [568, 320]]) {
      await checkLayout(page, width, height)
      for (const name of ['Tổng kết', 'Theo khách']) {
        await page.getByRole('button', { name, exact: true }).click()
        const footer = await page.locator('.daily-report__footer').boundingBox()
        const amounts = await page.locator('.daily-report > :not(footer) dd')
          .evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().bottom))
        assert(amounts.length && amounts.every(bottom => bottom <= footer.y))
        assert(footer.y + footer.height <= height)
      }
    }
    await page.getByRole('button', { name: 'Sang ngày mới' }).click()
    assert.equal(await page.locator('.day-hud__value').textContent(), '2')
    assert.equal(await cash(), '27.000₫')
    await page.reload()
    assert.equal(await page.locator('.day-hud__value').textContent(), '2')
    assert.equal(await cash(), '27.000₫')
  } finally {
    await page.close()
  }
}

async function checkGame(engine, url) {
  const browser = await engine.launch()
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
      assert.equal(await page.locator('h1').textContent(), 'Huỳnh Ký Mỳ Gia')
      assert.equal(await page.locator('.day-hud__value').textContent(), '1')
      const sizes = mobile
        ? [[390, 844], [844, 390], [390, 844], [320, 568], [568, 320], [375, 667], [480, 640]]
        : [[1366, 768]]
      for (const [width, height] of sizes) {
        console.log(engine.name(), width, height)
        await checkLayout(page, width, height)
      }
      if (mobile) await cookBowl(page)
      else await serveFirstGuest(page)
      await page.close()
    }
    await checkDayClose(browser, url)
    await checkDelivery(browser, url, false)
    await checkDelivery(browser, url, true)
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
