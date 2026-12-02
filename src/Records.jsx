import React, { useState } from 'react'
import { Icon } from './Icon.jsx'
import { todayKey, dayRange, shiftDay, formatDate, money, newId } from './model.js'
import './records.css'

const habitSymbols = { book: 'Okuma', water: 'Su', walk: 'Hareket', leaf: 'Doğa', heart: 'Sağlık' }
const categories = {
  income: ['Maaş', 'Serbest çalışma', 'Hediye', 'Diğer'],
  expense: ['Market', 'Yemek', 'Ulaşım', 'Ev', 'Fatura', 'Eğitim', 'Sağlık', 'Eğlence', 'Diğer']
}
const collections = { task: 'tasks', habit: 'habits', goal: 'goals', transaction: 'transactions' }
const recordNames = { task: 'Görev', habit: 'Alışkanlık', goal: 'Hedef', transaction: 'İşlem' }
const humanNumber = value => new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 }).format(value)
const shortDate = value => formatDate(value, { day: 'numeric', month: 'short' })
const longDate = value => formatDate(value, { day: 'numeric', month: 'long', year: 'numeric' })

function AddButton({ children, onClick }) {
  return <button type="button" className="rec-btn rec-primary" onClick={onClick}><Icon name="plus" size={17} />{children}</button>
}

function RecordActions({ type, item, edit, remove }) {
  return <div className="rec-actions">
    <button type="button" className="rec-icon-btn" title="Düzenle" aria-label={item.title + ' kaydını düzenle'} onClick={() => edit(type, item)}><Icon name="edit" size={16} /></button>
    <button type="button" className="rec-icon-btn rec-remove" title="Sil" aria-label={item.title + ' kaydını sil'} onClick={() => remove(type, item)}><Icon name="trash" size={16} /></button>
  </div>
}

function EmptyRecords({ icon, title, detail }) {
  return <div className="rec-empty"><span className="rec-empty-icon"><Icon name={icon} size={24} /></span><h3>{title}</h3><p>{detail}</p></div>
}

function Segments({ options, value, onChange, label }) {
  return <div className="rec-segments" role="group" aria-label={label}>{options.map(([key, title]) =>
    <button type="button" key={key} aria-pressed={value === key} onClick={() => onChange(key)}>{title}</button>
  )}</div>
}

function Tasks({ data, setData, edit, remove }) {
  const [period, setPeriod] = useState('today')
  const [status, setStatus] = useState('all')
  const today = todayKey()
  const tasks = data.tasks.filter(task =>
    (period === 'all' || (period === 'today' ? task.date === today : task.date > today)) &&
    (status === 'all' || (status === 'done' ? task.done : !task.done))
  ).sort((a, b) => {
    const dateOrder = period === 'all' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)
    return dateOrder || Number(a.done) - Number(b.done)
  })
  const groups = new Map()
  for (const task of tasks) {
    if (!groups.has(task.date)) groups.set(task.date, [])
    groups.get(task.date).push(task)
  }
  function toggle(id) {
    setData(previous => ({ ...previous, tasks: previous.tasks.map(task => task.id === id ? { ...task, done: !task.done } : task) }))
  }
  return <section className="rec-page" aria-label="Görev listesi">
    <div className="rec-toolbar">
      <Segments label="Görev tarih aralığı" value={period} onChange={setPeriod} options={[[ 'today', 'Bugün' ], [ 'upcoming', 'Yaklaşan' ], [ 'all', 'Tüm tarihler' ]]} />
      <div className="rec-controls">
        <select aria-label="Görev durumu" className="rec-select" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="all">Tüm durumlar</option><option value="pending">Bekleyenler</option><option value="done">Tamamlananlar</option>
        </select>
        <AddButton onClick={() => edit('task')}>Görev ekle</AddButton>
      </div>
    </div>
    {groups.size === 0 ? <EmptyRecords icon="list" title="Bu görünümde görev yok" detail="Başka bir tarih aralığı seçebilir veya görev ekleyebilirsin." /> :
      [...groups.entries()].map(([date, items]) => <section className="rec-panel" key={date}>
        <header className="rec-section-head"><h2>{date === today ? 'Bugün' : longDate(date)}</h2><span>{items.filter(t => t.done).length} / {items.length} tamamlandı</span></header>
        <ul className="rec-rows">{items.map(task => <li key={task.id} className="rec-task">
          <label className="rec-task-label">
            <input type="checkbox" checked={task.done} onChange={() => toggle(task.id)} /><span className="rec-checkbox" aria-hidden="true">{task.done && <Icon name="check" size={15} />}</span>
            <span className={task.done ? 'rec-done-text' : ''}>{task.title}</span>
          </label>
          <span className={'rec-pill rec-priority-' + ({ Yüksek: 'high', Orta: 'mid', Düşük: 'low' }[task.priority])}>{task.priority}</span>
          <RecordActions type="task" item={task} edit={edit} remove={remove} />
        </li>)}</ul>
      </section>)}
  </section>
}

function currentStreak(habit, today) {
  const checks = new Set(habit.checks)
  let cursor = checks.has(today) ? today : shiftDay(today, -1)
  let days = 0
  while (checks.has(cursor)) {
    days += 1
    cursor = shiftDay(cursor, -1)
  }
  return days
}

function Habits({ data, setData, edit, remove }) {
  const [weekOffset, setWeekOffset] = useState(0)
  const today = todayKey()
  const weekdayIndex = (new Date(today + 'T12:00:00').getDay() + 6) % 7
  const days = dayRange(shiftDay(today, 6 - weekdayIndex + weekOffset * 7), 7)
  function toggle(id, day) {
    setData(previous => ({ ...previous, habits: previous.habits.map(habit => {
      if (habit.id !== id || day > today || day < habit.createdAt) return habit
      const checks = habit.checks.includes(day) ? habit.checks.filter(value => value !== day) : [...habit.checks, day].sort()
      return { ...habit, checks }
    }) }))
  }
  return <section className="rec-page" aria-label="Alışkanlık kaydı">
    <div className="rec-toolbar">
      <div className="rec-week-nav">
        <button className="rec-icon-btn" type="button" aria-label="Önceki hafta" onClick={() => setWeekOffset(n => n - 1)}><Icon name="chevronLeft" size={18} /></button>
        <span>{shortDate(days[0])} – {formatDate(days[6], { day: 'numeric', month: 'short', year: 'numeric' })}</span>
        <button className="rec-icon-btn" type="button" aria-label="Sonraki hafta" disabled={weekOffset === 0} onClick={() => setWeekOffset(n => n + 1)}><Icon name="chevronRight" size={18} /></button>
      </div>
      <AddButton onClick={() => edit('habit')}>Alışkanlık ekle</AddButton>
    </div>
    {!data.habits.length ? <EmptyRecords icon="leaf" title="İlk alışkanlığını ekle" detail="Alışkanlığını her uyguladığında takvimde o günü işaretleyebilirsin." /> :
      <div className="rec-grid">{data.habits.map(habit => <article className="rec-panel rec-habit" key={habit.id}>
        <div className="rec-card-heading"><span className={'rec-symbol rec-symbol-' + habit.icon}><Icon name={habit.icon} size={21} /></span><h2>{habit.title}</h2>
          <RecordActions type="habit" item={habit} edit={edit} remove={remove} /></div>
        <div className="rec-habit-week">{days.map(day => {
          const checked = habit.checks.includes(day)
          const unavailable = day > today || day < habit.createdAt
          return <button type="button" key={day} disabled={unavailable} aria-pressed={checked} aria-label={habit.title + ', ' + longDate(day)} title={longDate(day)}
            data-today={day === today} className="rec-day" onClick={() => toggle(habit.id, day)}>
            <span>{formatDate(day, { weekday: 'short' })}</span>
            <span className="rec-day-value">{checked ? <Icon name="check" size={17} /> : Number(day.slice(-2))}</span>
          </button>
        })}</div>
        <div className="rec-card-foot"><span><Icon name="repeat" size={15} />Güncel seri</span><strong>{currentStreak(habit, today)} gün</strong></div>
      </article>)}</div>}
  </section>
}

function Goals({ data, edit, remove }) {
  const [status, setStatus] = useState('all')
  const goals = data.goals.filter(goal => status === 'all' || (status === 'done' ? goal.current >= goal.target : goal.current < goal.target))
  const today = todayKey()
  return <section className="rec-page" aria-label="Kişisel hedefler">
    <div className="rec-toolbar">
      <Segments label="Hedef durumu" value={status} onChange={setStatus} options={[[ 'all', 'Tümü' ], [ 'active', 'Sürenler' ], [ 'done', 'Tamamlananlar' ]]} />
      <AddButton onClick={() => edit('goal')}>Hedef ekle</AddButton>
    </div>
    {!goals.length ? <EmptyRecords icon="target" title="Bu görünümde hedef yok" detail="Bir hedef ekleyip ilerledikçe ulaştığın değeri güncelleyebilirsin." /> :
      <div className="rec-grid">{goals.map(goal => {
        const percent = Math.min(100, Math.floor(goal.current / goal.target * 100))
        const complete = goal.current >= goal.target
        const overdue = Boolean(goal.due && goal.due < today)
        return <article key={goal.id} className="rec-panel rec-goal">
          <div className="rec-card-heading"><span className="rec-symbol rec-symbol-goal"><Icon name="target" size={21} /></span>
            <span className={'rec-pill ' + (complete ? 'rec-priority-low' : overdue ? 'rec-priority-high' : 'rec-priority-mid')}>{complete ? 'Tamamlandı' : overdue ? 'Süresi doldu' : 'Devam ediyor'}</span>
            <RecordActions type="goal" item={goal} edit={edit} remove={remove} /></div>
          <h2 className="rec-goal-title">{goal.title}</h2>
          <div className="rec-progress-label"><span>{humanNumber(goal.current)} / {humanNumber(goal.target)} {goal.unit}</span><strong>%{percent}</strong></div>
          <progress className="rec-progress" max={goal.target} value={Math.min(goal.current, goal.target)} aria-label={goal.title + ' ilerlemesi'} />
          <div className="rec-card-foot"><span><Icon name="calendar" size={15} />{goal.due ? longDate(goal.due) : 'Tarih belirtilmedi'}</span><button type="button" className="rec-link" onClick={() => edit('goal', goal)}>İlerlemeyi güncelle</button></div>
        </article>
      })}</div>}
  </section>
}

function Finance({ data, edit, remove }) {
  const todayMonth = todayKey().slice(0, 7)
  const [month, setMonth] = useState(todayMonth)
  const [kind, setKind] = useState('all')
  const months = [...new Set([todayMonth, month, ...data.transactions.map(t => t.date.slice(0, 7))])].filter(value => value !== 'all').sort().reverse()
  const entries = data.transactions.filter(entry => month === 'all' || entry.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date))
  const visible = entries.filter(entry => kind === 'all' || entry.kind === kind)
  const totals = { income: 0, expense: 0 }
  for (const entry of entries) totals[entry.kind] += Math.round(entry.amount * 100)
  const stats = [
    ['income', 'up', 'Gelir', totals.income / 100],
    ['expense', 'down', 'Gider', totals.expense / 100],
    ['balance', 'wallet', 'Net bakiye', (totals.income - totals.expense) / 100]
  ]
  return <section className="rec-page" aria-label="Gelir ve giderler">
    <div className="rec-toolbar">
      <select className="rec-select" aria-label="Finans dönemi" value={month} onChange={e => setMonth(e.target.value)}>
        <option value="all">Tüm tarihler</option>
        {months.map(key => <option key={key} value={key}>{formatDate(key + '-01', { month: 'long', year: 'numeric' })}</option>)}
      </select>
      <AddButton onClick={() => edit('transaction')}>İşlem ekle</AddButton>
    </div>
    <div className="rec-finance-summary">{stats.map(([key, icon, title, value]) => <div key={key} className={'rec-panel rec-stat rec-stat-' + key}>
      <div><span className="rec-symbol"><Icon name={icon} size={18} /></span><span>{title}</span></div><strong>{money(value)}</strong>
    </div>)}</div>
    <section className="rec-panel">
      <header className="rec-section-head"><h2>İşlem geçmişi</h2>
        <Segments label="İşlem türü" value={kind} onChange={setKind} options={[[ 'all', 'Tümü' ], [ 'income', 'Gelir' ], [ 'expense', 'Gider' ]]} /></header>
      {!visible.length ? <EmptyRecords icon="wallet" title="Bu görünümde işlem yok" detail="Bir gelir veya gider kaydı ekleyebilir ya da seçili dönemi değiştirebilirsin." /> :
        <ul className="rec-rows">{visible.map(item => <li key={item.id} className={'rec-transaction rec-' + item.kind}>
          <span className="rec-symbol"><Icon name={item.kind === 'income' ? 'up' : 'down'} size={19} /></span>
          <div className="rec-transaction-main"><strong>{item.title}</strong><span>{item.category} · {longDate(item.date)}</span></div>
          <strong className="rec-amount">{item.kind === 'income' ? '+' : '−'}{money(item.amount)}</strong><RecordActions type="transaction" item={item} edit={edit} remove={remove} />
        </li>)}</ul>}
    </section>
  </section>
}

export function Records({ page, data, setData, edit, askDelete, notify }) {
  function remove(type, item) {
    askDelete('“' + item.title + '” kaydı silinsin mi?', () => {
      const key = collections[type]
      setData(previous => ({ ...previous, [key]: previous[key].filter(entry => entry.id !== item.id) }))
      notify(recordNames[type] + ' silindi.')
    })
  }
  const Screen = { tasks: Tasks, habits: Habits, goals: Goals, finance: Finance }[page]
  return Screen ? <Screen {...{ data, setData, edit, remove }} /> : null
}

function initialValues(type, item) {
  if (item) return { ...item }
  const today = todayKey()
  switch (type) {
    case 'task': return { title: '', date: today, priority: 'Orta', done: false }
    case 'habit': return { title: '', icon: 'leaf', createdAt: today, checks: [] }
    case 'goal': return { title: '', current: '0', target: '', unit: '', due: shiftDay(today, 30) }
    case 'transaction': return { title: '', kind: 'expense', amount: '', category: categories.expense[0], date: today }
    default: throw new Error('Bilinmeyen kayıt türü.')
  }
}

const titleLabels = { task: 'Görev adı', habit: 'Alışkanlık adı', goal: 'Hedef adı', transaction: 'Açıklama' }
const placeholders = { task: 'Örn. Haftalık planı hazırla', habit: 'Örn. 20 dakika yürü', goal: 'Örn. Yıl içinde 12 kitap oku', transaction: 'Örn. Haftalık market alışverişi' }

function RecordForm({ editor, setData, close, notify }) {
  const { type, item } = editor
  const [values, setValues] = useState(() => initialValues(type, item))
  const [error, setError] = useState('')
  const set = (key, value) => {
    setError('')
    setValues(v => ({ ...v, [key]: value }))
  }
  const bind = key => ({ value: values[key], onChange: e => set(key, e.target.value) })
  function submit(event) {
    event.preventDefault()
    const title = values.title.trim()
    if (!title) { setError('Bir ad veya açıklama gir.'); return }
    const entry = { ...values, id: item?.id ?? newId(), title }
    if (type === 'goal') {
      entry.unit = values.unit.trim()
      entry.current = Number(values.current)
      entry.target = Number(values.target)
      if (!entry.unit || !Number.isFinite(entry.current) || !Number.isFinite(entry.target) || entry.current < 0 || entry.target <= 0) {
        setError('Bir ölçü birimi, sıfırdan büyük hedef ve geçerli ilerleme değeri gir.'); return
      }
    }
    if (type === 'transaction') {
      entry.amount = Math.round(Number(values.amount) * 100) / 100
      if (!Number.isFinite(entry.amount) || entry.amount <= 0) { setError('Sıfırdan büyük bir tutar gir.'); return }
    }
    const key = collections[type]
    setData(previous => {
      if (!item) return { ...previous, [key]: [entry, ...previous[key]] }
      const records = previous[key].map(record => {
        if (record.id !== item.id) return record
        if (type === 'task') return { ...entry, done: record.done }
        if (type === 'habit') return { ...entry, checks: record.checks }
        return entry
      })
      return { ...previous, [key]: records }
    })
    close()
    notify(recordNames[type] + (item ? ' güncellendi.' : ' eklendi.'))
  }
  return <form className="rec-form" onSubmit={submit}>
    {type === 'transaction' && <fieldset className="rec-fieldset"><legend>İşlem türü</legend>
      <div className="rec-kind">{[['expense', 'Gider', 'down'], ['income', 'Gelir', 'up']].map(([key, label, icon]) =>
        <label key={key}><input type="radio" name="kind" value={key} checked={values.kind === key} onChange={() => setValues(v => ({ ...v, kind: key, category: categories[key][0] }))} /><span><Icon name={icon} size={17} />{label}</span></label>)}</div>
    </fieldset>}
    <label className="rec-field">{titleLabels[type]}<input required maxLength={100} placeholder={placeholders[type]} {...bind('title')} /></label>
    {type === 'task' && <div className="rec-form-grid">
      <label className="rec-field">Tarih<input required type="date" min="0001-01-01" max="9999-12-31" {...bind('date')} /></label>
      <label className="rec-field">Öncelik<select {...bind('priority')}>{['Düşük', 'Orta', 'Yüksek'].map(priority => <option key={priority}>{priority}</option>)}</select></label>
    </div>}
    {type === 'habit' && <fieldset className="rec-fieldset"><legend>Simge</legend>
      <div className="rec-symbol-options">{Object.entries(habitSymbols).map(([key, label]) =>
        <label key={key}><input type="radio" name="habitSymbol" value={key} checked={values.icon === key} onChange={() => set('icon', key)} /><span><Icon name={key} size={19} />{label}</span></label>
      )}</div></fieldset>}
    {type === 'goal' && <>
      <div className="rec-form-grid">
        <label className="rec-field">Hedef değer<input required type="number" inputMode="decimal" min="0.01" max="999999999999" step="0.01" placeholder="12" {...bind('target')} /></label>
        <label className="rec-field">Şu anki değer<input required type="number" inputMode="decimal" min="0" max="999999999999" step="0.01" {...bind('current')} /></label>
      </div>
      <div className="rec-form-grid">
        <label className="rec-field">Ölçü birimi<input required maxLength={24} placeholder="Örn. kitap" {...bind('unit')} /></label>
        <label className="rec-field">Bitiş tarihi (isteğe bağlı)<input type="date" min="0001-01-01" max="9999-12-31" {...bind('due')} /></label>
      </div>
    </>}
    {type === 'transaction' && <>
      <div className="rec-form-grid">
        <label className="rec-field">Tutar (₺)<input required type="number" inputMode="decimal" min="0.01" max="999999999999" step="0.01" placeholder="0,00" {...bind('amount')} /></label>
        <label className="rec-field">Tarih<input required type="date" min="0001-01-01" max="9999-12-31" {...bind('date')} /></label>
      </div>
      <label className="rec-field">Kategori<select {...bind('category')}>{[...new Set([...categories[values.kind], values.category])].map(c => <option key={c}>{c}</option>)}</select></label>
    </>}
    {error && <p className="rec-error" role="alert">{error}</p>}
    <div className="rec-form-actions"><button type="button" className="rec-btn rec-secondary" onClick={close}>İptal</button><button type="submit" className="rec-btn rec-primary"><Icon name="check" size={16} />Kaydet</button></div>
  </form>
}

export function Editor(props) {
  return <RecordForm key={props.editor.type + '-' + (props.editor.item?.id ?? 'new')} {...props} />
}
