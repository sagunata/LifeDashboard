import React, { useEffect, useId, useState } from 'react';
import { Icon } from './Icon.jsx';
import { dateKey, formatDate, money, periodBounds, rangeStats, shiftDay, todayKey } from './model.js';
import './insights.css';

const modes = {
  focus: { label: 'Odak', duration: 25 * 60 },
  short: { label: 'Kısa mola', duration: 5 * 60 },
  long: { label: 'Uzun mola', duration: 15 * 60 },
};

function freshTimer(mode) {
  const duration = modes[mode].duration;
  return { mode, duration, remaining: duration, endsAt: null };
}

function finishExpired(data, now) {
  const { timer } = data;
  if (!timer.endsAt || timer.endsAt > now) return data;
  const next = { ...data, timer: freshTimer(timer.mode) };
  if (timer.mode === 'focus') {
    const id = `pomodoro-${timer.endsAt}`;
    if (!data.sessions.some(session => session.id === id)) {
      next.sessions = [...data.sessions, {
        id,
        date: dateKey(new Date(timer.endsAt)),
        minutes: Math.max(1, Math.round(timer.duration / 60)),
      }];
    }
  }
  return next;
}

export function useTimerCompletion(setData) {
  useEffect(() => {
    const check = () => setData(previous => finishExpired(previous, Date.now()));
    check();
    const timer = window.setInterval(check, 1000);
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, [setData]);
}

function timerText(seconds) {
  return [Math.floor(seconds / 60), seconds % 60]
    .map(part => String(part).padStart(2, '0')).join(':');
}

function durationText(minutes) {
  if (minutes < 60) return `${minutes} dk`;
  const remaining = minutes % 60;
  return remaining ? `${Math.floor(minutes / 60)} sa ${remaining} dk` : `${minutes / 60} sa`;
}

function TimerCard({ data, setData, compact }) {
  const { timer } = data;
  const [now, setNow] = useState(() => Date.now());
  const running = Boolean(timer.endsAt);

  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    tick();
    const interval = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [running, timer.endsAt]);

  const seconds = running
    ? Math.max(0, Math.min(timer.duration, Math.ceil((timer.endsAt - now) / 1000)))
    : timer.remaining;
  const paused = !running && seconds < timer.duration;
  const status = running ? 'Çalışıyor' : paused ? 'Duraklatıldı' : 'Hazır';
  const label = running ? 'Duraklat' : paused ? 'Sürdür' : 'Başlat';

  function toggle() {
    const timestamp = Date.now();
    setNow(timestamp);
    setData(previous => {
      const reconciled = finishExpired(previous, timestamp);
      if (reconciled !== previous) return reconciled;
      const current = previous.timer;
      const update = current.endsAt
        ? { ...current, remaining: Math.ceil((current.endsAt - timestamp) / 1000), endsAt: null }
        : { ...current, endsAt: timestamp + current.remaining * 1000 };
      return { ...previous, timer: update };
    });
  }

  function reset(mode) {
    setData(previous => {
      const current = finishExpired(previous, Date.now());
      return { ...current, timer: freshTimer(mode) };
    });
  }

  return <section className={'ins-card ins-timer-card' + (compact ? ' is-compact' : '')}>
    <header className="ins-heading"><span className="ins-icon"><Icon name="timer" size={20} /></span>
      <h2>Pomodoro</h2><span className={'ins-status' + (running ? ' is-running' : '')}>{status}</span>
    </header>
    <div className="ins-modes" role="group" aria-label="Sayaç türü">
      {Object.entries(modes).map(([key, value]) =>
        <button type="button" key={key} aria-pressed={timer.mode === key} disabled={running && timer.mode !== key}
          onClick={() => timer.mode !== key && reset(key)}>{value.label}</button>)}
    </div>
    <div className="ins-dial" style={{ '--ins-progress': `${seconds / timer.duration * 100}%` }}>
      <div className="ins-dial-face">
        <span className="ins-timer-value" role="timer" aria-label="Kalan süre">{timerText(seconds)}</span>
        <span>{timer.mode === 'focus' ? 'Odak süresi' : 'Mola süresi'}</span>
      </div>
    </div>
    <div className="ins-playback">
      <button type="button" className="ins-start" onClick={toggle}><Icon name={running ? 'pause' : 'play'} size={17} />{label}</button>
      <button type="button" className="ins-reset" onClick={() => reset(timer.mode)}
        disabled={!running && !paused} aria-label="Sayacı sıfırla" title="Sayacı sıfırla"><Icon name="reset" size={18} /></button>
    </div>
  </section>;
}

export function TimerPanel({ data, setData, compact = false }) {
  const [showAll, setShowAll] = useState(false);
  const dailySessions = data.sessions.filter(session => session.date === todayKey());
  const todayMinutes = dailySessions.reduce((sum, session) => sum + session.minutes, 0);
  const sessions = data.sessions.slice().reverse().sort((a, b) => b.date.localeCompare(a.date));
  const shown = showAll ? sessions : sessions.slice(0, 6);
  const timer = <TimerCard data={data} setData={setData} compact={compact} />;
  if (compact) return timer;

  return <div className="ins-timer-layout">{timer}
    <section className="ins-card ins-history">
      <header className="ins-heading"><span className="ins-icon"><Icon name="clock" size={20} /></span><h2>Odak geçmişi</h2></header>
      <div className="ins-daily-focus"><div><span>Bugünkü odak süresi</span><strong>{durationText(todayMinutes)}</strong></div>
        <span>{dailySessions.length} oturum</span></div>
      {shown.length ? <ul className="ins-session-list">{shown.map(session =>
        <li key={session.id}><span className="ins-session-icon"><Icon name="check" size={16} /></span>
          <div><strong>Odak oturumu</strong><span>{formatDate(session.date, { day: 'numeric', month: 'long', year: 'numeric' })}</span></div>
          <b>{durationText(session.minutes)}</b></li>)}</ul>
        : <p className="ins-empty">İlk odak oturumunu tamamladığında burada göreceksin.</p>}
      {sessions.length > 6 && <button type="button" className="ins-more" onClick={() => setShowAll(!showAll)}>{showAll ? 'Daha az göster' : 'Tüm oturumları göster'}</button>}
    </section>
  </div>;
}

function PeriodSwitch({ period, onChange, rolling = false }) {
  return <div className="ins-switch" role="group" aria-label="İstatistik dönemi">
    {[['week', rolling ? '7 gün' : 'Haftalık'], ['month', rolling ? '30 gün' : 'Aylık']].map(([key, label]) =>
      <button type="button" key={key} onClick={() => onChange(key)} aria-pressed={period === key}>{label}</button>)}
  </div>;
}

function chartPoints(data, period, start, end, rolling) {
  const step = period === 'week' ? 1 : 7;
  const points = [];
  for (let from = start; from <= end; from = shiftDay(from, step)) {
    const limit = shiftDay(from, step - 1);
    const to = limit < end ? limit : end;
    const firstDay = Number(from.slice(-2));
    const lastDay = Number(to.slice(-2));
    const stats = rangeStats(data, from, to);
    let label = firstDay === lastDay ? String(firstDay) : `${firstDay}–${lastDay}`;
    if (period === 'week') label = formatDate(from, { weekday: 'short' });
    else if (rolling) label = formatDate(from, { day: 'numeric', month: 'short' });
    const date = period === 'week' ? formatDate(from, { day: 'numeric', month: 'long', weekday: 'long' })
      : shortRange(from, to);
    points.push({ from, label, date, tasks: stats.tasksDone, habits: stats.habitsDone });
  }
  return points;
}

function ActivityPlot({ data, period, start, end, rolling = false }) {
  const [selected, setSelected] = useState('');
  const id = useId();
  const points = chartPoints(data, period, start, end, rolling);
  const maximum = Math.max(3, ...points.flatMap(point => [point.tasks, point.habits]));
  const step = Math.ceil(maximum / 3);
  const ceiling = step * 3;
  const detail = points.find(point => point.from === selected);
  return <>
    <div className="ins-legend"><span>Görevler</span><span>Alışkanlıklar</span></div>
    <div className="ins-chart" role="group" aria-label="Tamamlanan görevler ve alışkanlık kayıtları">
      <div className="ins-axis" aria-hidden="true">{[3, 2, 1, 0].map(n => <span key={n}>{n * step}</span>)}</div>
      <div className="ins-plot">
        <div className="ins-grid-lines" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="ins-groups">{points.map(point => <div className="ins-column" key={point.from}>
          <button type="button" className="ins-bars" aria-pressed={point.from === selected} aria-controls={id}
            aria-label={`${point.date}, ${point.tasks} tamamlanan görev, ${point.habits} alışkanlık kaydı`}
            onClick={() => setSelected(selected === point.from ? '' : point.from)}>
            <span className="ins-bar ins-task-bar" style={{ height: `${point.tasks / ceiling * 100}%` }} />
            <span className="ins-bar ins-habit-bar" style={{ height: `${point.habits / ceiling * 100}%` }} />
          </button>
          <span className={'ins-x-label' + (point.from === todayKey() && period === 'week' ? ' is-today' : '')}>{point.label}</span>
        </div>)}</div>
      </div>
    </div>
    <div className="ins-chart-detail" id={id} role="status">{detail && <><b>{detail.date}</b><span>{detail.tasks} görev · {detail.habits} alışkanlık</span></>}</div>
  </>;
}

export function ActivityChart({ data, compact = false }) {
  const [period, setPeriod] = useState('week');
  const end = todayKey();
  const start = shiftDay(end, period === 'week' ? -6 : -29);
  return <section className={'ins-card ins-activity' + (compact ? ' is-compact' : '')}>
    <header className="ins-heading"><span className="ins-icon"><Icon name="chart" size={20} /></span>
      <h2>Aktivite özeti</h2><PeriodSwitch period={period} onChange={setPeriod} rolling /></header>
    <ActivityPlot key={period} data={data} period={period} start={start} end={end} rolling />
  </section>;
}

function shortRange(start, end) {
  return `${formatDate(start, { day: 'numeric', month: 'short' })} – ${formatDate(end, { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

function MetricTile({ icon, label, value, trend, baseline, unit }) {
  const delta = value - baseline;
  const text = delta === 0 ? 'Değişim yok' : `${delta > 0 ? '+' : '−'}${Math.abs(delta)} ${unit}`;
  return <article className="ins-card ins-metric"><div><span className="ins-icon"><Icon name={icon} size={19} /></span><h3>{label}</h3></div>
    <strong>{unit === 'dk' ? durationText(value) : value}</strong><span title={trend}>{text} · önceki döneme göre</span></article>;
}

export function StatsPage({ data }) {
  const [period, setPeriod] = useState('week');
  const [anchor, setAnchor] = useState(todayKey);
  const today = todayKey();
  const { start, end } = periodBounds(period, anchor);
  const actualEnd = today < end ? today : end;
  const stats = rangeStats(data, start, actualEnd);
  const previous = periodBounds(period, shiftDay(start, -1));
  let priorEnd = previous.end;
  if (end > today) {
    // Compare an unfinished period with the same number of elapsed calendar days.
    let current = start;
    priorEnd = previous.start;
    while (current < actualEnd && priorEnd < previous.end) {
      current = shiftDay(current, 1);
      priorEnd = shiftDay(priorEnd, 1);
    }
  }
  const baseline = rangeStats(data, previous.start, priorEnd);
  const comparedWith = shortRange(previous.start, priorEnd);
  const range = period === 'month' ? formatDate(start, { month: 'long', year: 'numeric' }) : shortRange(start, end);
  const isCurrent = today >= start && today <= end;
  const sessionCount = data.sessions.filter(session => session.date >= start && session.date <= actualEnd).length;
  const rate = stats.tasksTotal ? Math.round(100 * stats.tasksDone / stats.tasksTotal) : null;
  return <div className="ins-stats-page">
    <div className="ins-toolbar"><PeriodSwitch period={period} onChange={next => { setPeriod(next); setAnchor(today); }} />
      <div className="ins-date-nav"><button type="button" aria-label="Önceki dönem" onClick={() => setAnchor(shiftDay(start, -1))}><Icon name="chevronLeft" size={17} /></button>
        <strong>{range}</strong><button type="button" aria-label="Sonraki dönem" disabled={isCurrent} onClick={() => setAnchor(shiftDay(end, 1))}><Icon name="chevronRight" size={17} /></button></div>
    </div>
    <div className="ins-metrics">
      <MetricTile icon="check" label="Tamamlanan görev" value={stats.tasksDone} baseline={baseline.tasksDone} trend={comparedWith} unit="görev" />
      <MetricTile icon="repeat" label="Alışkanlık kaydı" value={stats.habitsDone} baseline={baseline.habitsDone} trend={comparedWith} unit="kayıt" />
      <MetricTile icon="timer" label="Odak süresi" value={stats.focusMinutes} baseline={baseline.focusMinutes} trend={comparedWith} unit="dk" />
    </div>
    <section className="ins-card ins-activity">
      <header className="ins-heading"><span className="ins-icon"><Icon name="chart" size={20} /></span><h2>Aktivite özeti</h2></header>
      <ActivityPlot key={start + period} data={data} period={period} start={start} end={end} />
    </section>
    <div className="ins-stats-bottom">
      <section className="ins-card ins-summary"><header className="ins-heading"><span className="ins-icon"><Icon name="list" size={20} /></span><h2>Dönem özeti</h2></header>
        <dl><div><dt>Planlanan görev</dt><dd>{stats.tasksTotal}</dd></div>
          <div><dt>Görev tamamlama oranı</dt><dd>{rate === null ? '—' : `%${rate}`}</dd></div>
          <div><dt>Tamamlanan odak oturumu</dt><dd>{sessionCount}</dd></div></dl></section>
      <section className="ins-card ins-summary"><header className="ins-heading"><span className="ins-icon"><Icon name="wallet" size={20} /></span><h2>Finans özeti</h2></header>
        <dl><div><dt>Gelir</dt><dd>{money(stats.income)}</dd></div><div><dt>Gider</dt><dd>{money(stats.expense)}</dd></div>
          <div><dt>Net bakiye</dt><dd>{money(stats.income - stats.expense)}</dd></div></dl></section>
    </div>
  </div>;
}
