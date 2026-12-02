import test from 'node:test'
import assert from 'node:assert/strict'
import {
  dateKey, todayKey, shiftDay, dayRange, formatDate, money, periodBounds,
  makeEmpty, makeSeed, rangeStats, loadData, saveData, STORAGE_KEY,
} from '../src/model.js'

const emptyTotals = {
  tasksDone: 0, tasksTotal: 0, habitsDone: 0, habitsTotal: 0, focusMinutes: 0, income: 0, expense: 0,
}

function memoryStorage() {
  const entries = new Map()
  return {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  }
}

test('yerel takvimde ay ve yıl değişir, artık yıl günü korunur', () => {
  assert.equal(dateKey(new Date(2025, 11, 31, 23, 50)), '2025-12-31')
  assert.equal(shiftDay('2024-03-01', -1), '2024-02-29')
  assert.deepEqual(dayRange('2025-01-01', 3), ['2024-12-30', '2024-12-31', '2025-01-01'])
  assert.deepEqual(dayRange('2025-01-01', 0), [])
  assert.match(formatDate('2024-02-29'), /29 Şubat 2024/)
  assert.match(money(10.25), /10,25/)
})

test('hafta pazartesi başlar ve ay sonu doğru bulunur', () => {
  assert.deepEqual(periodBounds('week', '2025-01-05'), { start: '2024-12-30', end: '2025-01-05' })
  assert.deepEqual(periodBounds('month', '2024-02-12'), { start: '2024-02-01', end: '2024-02-29' })
  assert.deepEqual(periodBounds('month', '2025-12-01'), { start: '2025-12-01', end: '2025-12-31' })
})

test('gösterim kayıtları güncel ve kendi içinde tutarlıdır', () => {
  const state = makeSeed()
  const today = todayKey()
  const stats = rangeStats(state, today, today)
  assert.equal(stats.tasksDone, 2)
  assert.equal(stats.tasksTotal, 5)
  assert.equal(stats.habitsDone, 3)
  assert.equal(stats.habitsTotal, 4)
  assert.equal(stats.focusMinutes, 50)
  assert.equal(state.goals.length, 3)
  assert.equal(state.demo, true)
  assert.ok(rangeStats(state, shiftDay(today, -30), shiftDay(today, -1)).tasksDone > 0)
})

test('başlangıç tarihinden önceki ve gelecekteki günler alışkanlık oranına katılmaz', () => {
  const state = makeEmpty()
  const today = todayKey()
  const yesterday = shiftDay(today, -1)
  const tomorrow = shiftDay(today, 1)
  state.habits.push(
    { id: '1', title: 'Oku', icon: 'book', createdAt: yesterday, checks: [shiftDay(today, -2), yesterday, yesterday, today, tomorrow] },
    { id: '2', title: 'Yürü', icon: 'walk', createdAt: tomorrow, checks: [] },
  )
  assert.deepEqual(rangeStats(state, shiftDay(today, -5), tomorrow), { ...emptyTotals, habitsDone: 2, habitsTotal: 2 })
  assert.deepEqual(rangeStats(state, tomorrow, tomorrow), emptyTotals)
})

test('tarih sınırları dahildir ve kuruş toplamları tekrarlanabilir', () => {
  const state = makeEmpty()
  const current = todayKey()
  const prior = shiftDay(current, -1)
  const future = shiftDay(current, 1)
  state.tasks = [{ date: prior, done: false }, { date: current, done: true }, { date: future, done: true }]
  state.sessions = [{ date: prior, minutes: 25 }, { date: current, minutes: 15 }, { date: future, minutes: 25 }]
  state.transactions = [
    { date: prior, kind: 'income', amount: 0.1 }, { date: current, kind: 'income', amount: 0.2 },
    { date: current, kind: 'expense', amount: 1.75 }, { date: future, kind: 'income', amount: 800 },
  ]
  assert.deepEqual(rangeStats(state, prior, future), {
    ...emptyTotals, tasksDone: 1, tasksTotal: 2, focusMinutes: 40, income: 0.3, expense: 1.75,
  })
})

test('kayıt mevcutsa yeniden örnek üretilmez ve boş panel boş kalır', () => {
  const storage = memoryStorage()
  const demo = loadData(storage)
  assert.equal(demo.demo, true)
  demo.tasks[0].done = true
  saveData(storage, demo)
  assert.deepEqual(loadData(storage), demo)
  const empty = makeEmpty()
  saveData(storage, empty)
  assert.deepEqual(loadData(storage), empty)
  assert.deepEqual(rangeStats(empty, todayKey(), todayKey()), emptyTotals)
})

test('bozuk kayıt, şema ve depolama hataları çağırana iletilir', () => {
  const storage = memoryStorage()
  for (const value of ['{', '{}', 'null', '{"version":2}']) {
    storage.setItem(STORAGE_KEY, value)
    assert.throws(() => loadData(storage))
    assert.equal(storage.getItem(STORAGE_KEY), value)
  }
  const malformed = makeEmpty()
  malformed.tasks = [{ id: 'test', title: 'Örnek', date: '2025-02-30', done: false, priority: 'Orta' }]
  saveData(storage, malformed)
  assert.throws(() => loadData(storage))
  const denied = { getItem() { throw new Error('Erişim') }, setItem() { throw new Error('Kota') } }
  assert.throws(() => loadData(denied), /Erişim/)
  assert.throws(() => saveData(denied, makeEmpty()), /Kota/)
})
