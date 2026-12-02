export const STORAGE_KEY = 'lifedashboard.v1'

const currency = new Intl.NumberFormat('tr-TR', {
  style: 'currency', currency: 'TRY', minimumFractionDigits: 2, maximumFractionDigits: 2, trailingZeroDisplay: 'stripIfInteger',
})

export function dateKey(date) {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function todayKey() {
  return dateKey(new Date())
}

// Öğlen saatini kullanarak tarihi yerel takvimde tutarız.
function localDate(key) {
  return new Date(`${key}T12:00:00`)
}

export function shiftDay(key, days) {
  const date = localDate(key)
  date.setDate(date.getDate() + days)
  return dateKey(date)
}

export function dayRange(end, count) {
  return Array.from({ length: count }, (_, index) => shiftDay(end, index - count + 1))
}

export function formatDate(key, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  return localDate(key).toLocaleDateString('tr-TR', options)
}

export function money(amount) {
  return currency.format(amount)
}

export function newId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

export function periodBounds(kind, anchor = todayKey()) {
  const date = localDate(anchor)
  if (kind === 'week') {
    const daysAfterMonday = (date.getDay() + 6) % 7
    const start = shiftDay(anchor, -daysAfterMonday)
    return { start, end: shiftDay(start, 6) }
  }
  if (kind === 'month') {
    date.setDate(1)
    const start = dateKey(date)
    date.setMonth(date.getMonth() + 1, 0)
    return { start, end: dateKey(date) }
  }
  throw new RangeError('Dönem hafta veya ay olmalı.')
}

export function makeEmpty() {
  return {
    version: 1, demo: false, tasks: [], habits: [], goals: [], transactions: [], sessions: [],
    timer: { mode: 'focus', remaining: 1500, endsAt: null, duration: 1500 },
  }
}

export function makeSeed() {
  const state = makeEmpty()
  const today = todayKey()
  const dateFromToday = days => shiftDay(today, days)
  state.demo = true
  state.tasks = [
    ['Haftalık çalışma planını hazırla', 'Yüksek', false],
    ['Portföy tasarımını gözden geçir', 'Orta', false],
    ['Marketten eksikleri al', 'Düşük', false],
    ['Ders notlarını düzenle', 'Orta', true],
    ['Sabah yürüyüşüne çık', 'Düşük', true],
  ].map(([title, priority, done]) => ({ id: newId(), title, priority, done, date: today }))
  const pastTitles = ['Notları tekrar et', 'E-postaları yanıtla', 'Haftalık planı güncelle', 'Alışveriş listesini hazırla', 'Proje üzerinde çalış']
  for (let daysAgo = 1; daysAgo <= 35; daysAgo++) {
    const date = dateFromToday(-daysAgo)
    const count = 2 + daysAgo % 4
    for (let index = 0; index < count; index++) {
      state.tasks.push({
        id: newId(), date, title: pastTitles[(index + daysAgo) % pastTitles.length],
        priority: ['Yüksek', 'Orta', 'Düşük'][index % 3], done: (index + daysAgo) % 4 !== 0,
      })
    }
    if (daysAgo % 5 !== 0) {
      state.sessions.push({ id: newId(), date, minutes: 25 })
      if (daysAgo % 3 === 0) state.sessions.push({ id: newId(), date, minutes: 25 })
    }
  }
  state.sessions.unshift({ id: newId(), date: today, minutes: 25 }, { id: newId(), date: today, minutes: 25 })
  state.habits = [
    ['Kitap oku', 'book'], ['Su iç', 'water'], ['Yürüyüş yap', 'walk'], ['Meditasyon yap', 'leaf'],
  ].map(([title, icon], index) => {
    const age = 35 - index * 3
    const checks = dayRange(dateFromToday(-1), age).filter((_, day) => (day + 2 * index) % 5 !== 0)
    if (index < 3) checks.push(today)
    return { id: newId(), title, icon, createdAt: dateFromToday(-age), checks }
  })
  state.goals = [
    { title: '12 kitap bitir', current: 7, target: 12, unit: 'kitap', due: dateFromToday(90) },
    { title: 'Seyahat için biriktir', current: 8500, target: 20000, unit: 'TL', due: dateFromToday(120) },
    { title: 'React eğitimini tamamla', current: 14, target: 20, unit: 'ders', due: dateFromToday(30) },
  ].map(goal => ({ id: newId(), ...goal }))
  state.transactions = [
    ['Tasarım projesi', 'income', 4500, 'Serbest çalışma', 0],
    ['Market alışverişi', 'expense', 680.5, 'Market', 0],
    ['İstanbulkart yüklemesi', 'expense', 200, 'Ulaşım', 1],
    ['Kitap alışverişi', 'expense', 320, 'Eğitim', 4],
    ['Aylık maaş', 'income', 28000, 'Maaş', 7],
    ['Kira ödemesi', 'expense', 8200, 'Ev', 8],
    ['Haftalık market', 'expense', 720, 'Market', 12],
    ['Tasarım danışmanlığı', 'income', 3000, 'Serbest çalışma', 20],
    ['İnternet faturası', 'expense', 450, 'Fatura', 25],
    ['Aylık maaş', 'income', 28000, 'Maaş', 35],
  ].map(([title, kind, amount, category, daysAgo]) => ({ id: newId(), title, kind, amount, category, date: dateFromToday(-daysAgo) }))
  return state
}

// Yerel saat değişimlerinde de takvim günlerinin sayısı aynı kalır.
function calendarDaysInclusive(start, end) {
  return (Date.parse(end) - Date.parse(start)) / 86400000 + 1
}

export function rangeStats(state, start, end) {
  const today = todayKey()
  const until = end < today ? end : today
  const stats = { tasksDone: 0, tasksTotal: 0, habitsDone: 0, habitsTotal: 0, focusMinutes: 0, income: 0, expense: 0 }
  if (start > until) return stats
  const inRange = date => date >= start && date <= until
  for (const task of state.tasks) {
    if (!inRange(task.date)) continue
    stats.tasksTotal++
    if (task.done) stats.tasksDone++
  }
  for (const habit of state.habits) {
    const since = habit.createdAt > start ? habit.createdAt : start
    if (since > until) continue
    stats.habitsTotal += calendarDaysInclusive(since, until)
    stats.habitsDone += new Set(habit.checks.filter(date => date >= since && date <= until)).size
  }
  for (const session of state.sessions) {
    if (inRange(session.date)) stats.focusMinutes += session.minutes
  }
  let incomeKurus = 0
  let expenseKurus = 0
  for (const item of state.transactions) {
    if (!inRange(item.date)) continue
    const kurus = Math.round(item.amount * 100)
    if (item.kind === 'income') incomeKurus += kurus
    else expenseKurus += kurus
  }
  stats.income = incomeKurus / 100
  stats.expense = expenseKurus / 100
  return stats
}

function validDay(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && dateKey(localDate(value)) === value
}

function validNumber(value) {
  return Number.isFinite(value) && value >= 0
}

function validText(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function validRows(rows, check) {
  return Array.isArray(rows) && rows.every(row => row && validText(row.id) && check(row))
    && new Set(rows.map(row => row.id)).size === rows.length
}

function validState(state) {
  if (!state || state.version !== 1 || typeof state.demo !== 'boolean') return false
  const timer = state.timer
  return validRows(state.tasks, task => validText(task.title) && validDay(task.date)
      && ['Yüksek', 'Orta', 'Düşük'].includes(task.priority) && typeof task.done === 'boolean')
    && validRows(state.habits, habit => validText(habit.title) && ['book', 'water', 'walk', 'leaf', 'heart'].includes(habit.icon)
      && validDay(habit.createdAt) && Array.isArray(habit.checks) && habit.checks.every(validDay))
    && validRows(state.goals, goal => validText(goal.title) && validNumber(goal.current) && validNumber(goal.target)
      && goal.target > 0 && typeof goal.unit === 'string' && (goal.due === '' || validDay(goal.due)))
    && validRows(state.transactions, item => validText(item.title) && ['income', 'expense'].includes(item.kind)
      && validNumber(item.amount) && item.amount > 0 && validText(item.category) && validDay(item.date))
    && validRows(state.sessions, session => validDay(session.date) && validNumber(session.minutes) && session.minutes > 0)
    && timer && ['focus', 'short', 'long'].includes(timer.mode) && validNumber(timer.remaining)
    && validNumber(timer.duration) && timer.duration > 0 && (timer.endsAt === null || validNumber(timer.endsAt))
}

export function loadData(storage) {
  const raw = storage.getItem(STORAGE_KEY)
  if (raw === null) return makeSeed()
  let state
  try {
    state = JSON.parse(raw)
  } catch {
    throw new Error('Kayıtlı veriler okunamadı.')
  }
  if (!validState(state)) throw new Error('Kayıtlı veriler beklenen biçimde değil.')
  return state
}

export function saveData(storage, state) {
  storage.setItem(STORAGE_KEY, JSON.stringify(state))
}
