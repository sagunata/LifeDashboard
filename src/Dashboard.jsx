import { Icon } from './Icon.jsx';
import { ActivityChart, TimerPanel } from './Insights.jsx';
import { dayRange, formatDate, money, periodBounds, rangeStats, todayKey } from './model.js';

function MiniBars({ values }) {
  const max = Math.max(1, ...values.map(Math.abs));
  return <span className="mini-bars" aria-hidden="true">{values.map((v, i) => <i key={i} style={{ height: (3 + Math.abs(v) / max * 20) + 'px' }} />)}</span>;
}

function Metric({ label, value, unit, hint, tone, icon, values, page }) {
  return <a href={'#' + page} className={'metric ' + tone}>
    <span className="metric-label"><span className="metric-icon"><Icon name={icon} size={17} /></span>{label}</span>
    <strong>{value}{unit && <small>{unit}</small>}</strong>
    <span className="metric-meta">{hint}<MiniBars values={values} /></span>
  </a>;
}

function CardHeading({ icon, title, page }) {
  return <header className="card-heading"><span className="heading-icon"><Icon name={icon} size={20} /></span><h2>{title}</h2><a href={'#' + page} aria-label={title + ' bölümünü aç'}>Tümünü gör</a></header>;
}

function TodayTasks({ data, setData, edit, today }) {
  const tasks = data.tasks.filter(task => task.date === today);
  const done = tasks.filter(task => task.done).length;
  function toggle(id) {
    setData(previous => ({ ...previous, tasks: previous.tasks.map(task => task.id === id ? { ...task, done: !task.done } : task) }));
  }
  return <section className="panel-card today-card">
    <CardHeading title="Bugünkü görevler" icon="list" page="tasks" />
    <div className="task-progress"><span>{done} / {tasks.length} tamamlandı</span><progress value={done} max={tasks.length || 1} aria-label="Bugünkü görevlerin ilerlemesi" /></div>
    {tasks.length ? <ul className="compact-tasks">{tasks.slice(0, 5).map(task => <li key={task.id}>
      <label><input type="checkbox" checked={task.done} onChange={() => toggle(task.id)} /><span className="checkbox-shape" aria-hidden="true">{task.done && <Icon name="check" size={13} />}</span><span>{task.title}</span></label>
      <span className={'priority ' + ({Yüksek:'high',Orta:'medium',Düşük:'low'}[task.priority])}>{task.priority}</span>
    </li>)}</ul> : <p className="empty-note">Bugün için henüz görev eklemedin.</p>}
    <button className="inline-action" onClick={() => edit('task')}><Icon name="plus" size={15} />Görev ekle</button>
  </section>;
}

function HabitPreview({ data, setData, today, edit }) {
  const days = dayRange(today, 7);
  function toggle(id, day) {
    setData(previous => ({ ...previous, habits: previous.habits.map(habit => {
      if (habit.id !== id || day < habit.createdAt) return habit;
      return { ...habit, checks: habit.checks.includes(day) ? habit.checks.filter(date => date !== day) : [...habit.checks, day] };
    }) }));
  }
  return <section className="panel-card habit-preview">
    <CardHeading title="Alışkanlık takibi" icon="leaf" page="habits" />
    {data.habits.length ? <table><caption className="sr-only">Son yedi günün alışkanlıkları</caption>
      <thead><tr><th scope="col">Son 7 gün</th>{days.map(day => <th key={day} className={day === today ? 'today-col' : ''} scope="col"><abbr title={formatDate(day)}>{formatDate(day,{weekday:'short'}).slice(0,2)}</abbr></th>)}</tr></thead>
      <tbody>{data.habits.slice(0, 4).map(habit => <tr key={habit.id}><th scope="row"><span className={'habit-symbol ' + habit.icon}><Icon name={habit.icon} size={17} /></span>{habit.title}</th>{days.map(day => <td key={day}><button type="button" disabled={day < habit.createdAt} onClick={() => toggle(habit.id,day)} aria-pressed={habit.checks.includes(day)} aria-label={habit.title + ', ' + formatDate(day)} title={formatDate(day)}>{habit.checks.includes(day) ? <Icon name="check" size={13} /> : '·'}</button></td>)}</tr>)}</tbody>
    </table> : <><p className="empty-note">Günlük olarak takip etmek istediğin ilk alışkanlığı ekle.</p><button className="inline-action" onClick={() => edit('habit')}><Icon name="plus" size={15} />Alışkanlık ekle</button></>}
  </section>;
}

export function Dashboard({ data, setData, edit }) {
  const today = todayKey();
  const daily = rangeStats(data,today,today);
  const week = dayRange(today,7).map(day => rangeStats(data,day,day));
  const month = rangeStats(data,periodBounds('month',today).start,today);
  const balance = month.income - month.expense;
  const remaining = daily.tasksTotal - daily.tasksDone;
  const next = remaining ? 'Bugün seni bekleyen ' + remaining + ' görevin var.' : daily.tasksTotal ? 'Bugünkü tüm görevlerini tamamladın.' : 'Bugün için ilk görevini ekleyebilirsin.';
  return <div className="dashboard">
    <section className="hero">
      <div className="hero-copy"><span className="hero-date"><Icon name="sun" size={16} />{formatDate(today,{ weekday:'long',day:'numeric',month:'long',year:'numeric' })}</span>
      <h1>Gününe genel bakış<span>.</span></h1><p>{next} İşte günlük özetin.</p></div>
    </section>
    <div className="metrics">
      <Metric page="tasks" label="Günlük görevler" icon="circleCheck" tone="sage" value={daily.tasksDone} unit={'/ ' + daily.tasksTotal} hint="Görev tamamlandı" values={week.map(s=>s.tasksDone)} />
      <Metric page="habits" label="Alışkanlıklar" icon="leaf" tone="ochre" value={daily.habitsDone} unit={'/ ' + daily.habitsTotal} hint="Bugün işaretlendi" values={week.map(s=>s.habitsDone)} />
      <Metric page="pomodoro" label="Odak süresi" icon="timer" tone="lilac" value={daily.focusMinutes} unit="dk" hint="Bugünkü toplam" values={week.map(s=>s.focusMinutes)} />
      <Metric page="finance" label="Aylık bakiye" icon="wallet" tone="blue" value={money(balance)} hint="Gelir − gider" values={week.map(s=>s.income-s.expense)} />
    </div>
    <div className="dashboard-grid"><ActivityChart data={data} compact /><TodayTasks data={data} setData={setData} edit={edit} today={today} />
      <HabitPreview data={data} setData={setData} today={today} edit={edit} /><TimerPanel data={data} setData={setData} compact /></div>
  </div>;
}
