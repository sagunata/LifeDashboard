import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/dm-sans/wght.css';
import '@fontsource-variable/bricolage-grotesque/wght.css';
import './style.css';
import { Dashboard } from './Dashboard.jsx';
import { Icon } from './Icon.jsx';
import { Records, Editor } from './Records.jsx';
import { StatsPage, TimerPanel, useTimerCompletion } from './Insights.jsx';
import { makeEmpty, todayKey } from './model.js';
import { getSnapshot, setData, subscribe } from './store.js';

const pages = {
  overview: ['Genel bakış','grid'],
  tasks: ['Görevler','list','Günün işlerini planla ve tamamlananları işaretle.'],
  habits: ['Alışkanlıklar','leaf','Günlük tekrarlarını kaydet ve serini takip et.'],
  goals: ['Hedefler','target','Ulaşmak istediğin hedeflere ne kadar yaklaştığını gör.'],
  finance: ['Finans','wallet','Gelirlerini, giderlerini ve dönem bakiyeni takip et.'],
  pomodoro: ['Pomodoro','timer','Bir odak oturumu başlat ve tamamladığın süreleri takip et.'],
  stats: ['İstatistikler','chart','Haftalık ve aylık sonuçlarını karşılaştır.'],
};
const forms = { task:['Görev','list'], habit:['Alışkanlık','leaf'], goal:['Hedef','target'], transaction:['İşlem','wallet'] };
const readPage = () => Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'overview';

function Modal({ title, close, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    const field = node.querySelector('input:not([type=checkbox]), select');
    field?.focus();
    return () => node.close();
  }, []);
  return <dialog ref={dialog} className="modal" aria-labelledby="modal-title" onCancel={close} onClick={e => {
    if (e.target === dialog.current) {
      const rect = dialog.current.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) close();
    }
  }}><header><h2 id="modal-title">{title}</h2><button type="button" className="icon-button" onClick={close} aria-label="Kapat"><Icon name="close" size={19} /></button></header>{children}</dialog>;
}

function Brand() {
  return <a href="#overview" className="brand" aria-label="LifeDashboard ana sayfa"><img alt="" src={import.meta.env.BASE_URL + 'favicon.svg'} /><span>LifeDashboard<span className="brand-period">.</span></span></a>;
}

function Navigation({ page, close, settings, demo }) {
  function item(id) {
    const [label,icon] = pages[id];
    return <a key={id} href={'#'+id} onClick={close} aria-current={page===id?'page':undefined}><Icon name={icon} size={19}/>{label}</a>;
  }
  return <><div className="side-brand"><Brand /></div>
    <nav className="sidebar-nav" aria-label="Ana menü"><div className="nav-caption">Çalışma alanı</div>{['overview','tasks','habits','goals','finance','pomodoro'].map(item)}
      <div className="nav-caption second">Raporlar</div>{item('stats')}</nav>
    <div className="nav-bottom"><button onClick={() => { close(); settings(); }}><Icon name="settings" size={19}/>Alan ayarları</button>
      <div className="workspace-id"><span className="personal-icon"><Icon name="layers" size={21}/></span><div><strong>Kişisel alanım</strong><small>{demo?'Örnek veriler':'Yerel çalışma alanı'}</small></div></div>
    </div></>;
}

function QuickAdd({ edit }) {
  const menu=useRef(null);
  useEffect(() => {
    const outside=e=>{ if (!menu.current?.contains(e.target)) menu.current.open=false; };
    const escape=e=>{ if(e.key==='Escape' && menu.current.open){ menu.current.open=false; menu.current.querySelector('summary').focus(); } };
    document.addEventListener('pointerdown',outside);
    document.addEventListener('keydown',escape);
    return () => { document.removeEventListener('pointerdown',outside); document.removeEventListener('keydown',escape); };
  },[]);
  return <details className="quick-add" ref={menu}><summary><Icon name="plus" size={17} />Hızlı ekle<Icon name="chevronDown" size={13} /></summary>
    <div className="quick-options">{Object.entries(forms).map(([key,[label,icon]]) => <button key={key} onClick={() => {menu.current.open=false;edit(key);}}><Icon name={icon} size={17} />{label} ekle</button>)}</div></details>;
}

function App() {
  const {data,warning} = useSyncExternalStore(subscribe,getSnapshot);
  const [page,setPage]=useState(readPage);
  const [editor,setEditor]=useState(null);
  const [confirm,setConfirm]=useState(null);
  const [settings,setSettings]=useState(false);
  const [menuOpen,setMenuOpen]=useState(false);
  const [toast,setToast]=useState(null);
  const [,setDay]=useState(todayKey);
  const main=useRef(null);
  useTimerCompletion(setData);
  useEffect(() => {
    function navigate(){setPage(readPage());setMenuOpen(false);setEditor(null);setConfirm(null);setSettings(false); window.scrollTo(0,0);main.current?.focus({preventScroll:true});}
    window.addEventListener('hashchange',navigate);
    const ticker=setInterval(()=>setDay(todayKey()),30000);
    return ()=>{window.removeEventListener('hashchange',navigate);clearInterval(ticker);};
  },[]);
  useEffect(()=>{document.title=pages[page][0]+' · LifeDashboard';},[page]);
  useEffect(()=>{if(!toast)return;const handle=setTimeout(()=>setToast(null),3000);return ()=>clearTimeout(handle);},[toast]);
  const notify=text=>setToast({text});
  const edit=(type,item)=>setEditor({type,item});
  const askDelete=(message,action)=>setConfirm({message,action});
  const nav=<Navigation page={page} close={()=>setMenuOpen(false)} settings={()=>setSettings(true)} demo={data.demo}/>;
  return <div className="shell"><a className="skip" href="#main" onClick={e=>{e.preventDefault();main.current.focus();}}>İçeriğe geç</a>
    <aside className="sidebar">{nav}</aside>
    <div className="workspace"><div className="topbar"><div className="breadcrumb"><button className="icon-button mobile-menu" aria-label="Menüyü aç" onClick={()=>setMenuOpen(true)}><Icon name="menu"/></button><span className="breadcrumb-home"><Icon name="layers" size={17}/>Çalışma alanım</span><span className="crumb-slash">/</span><strong>{pages[page][0]}</strong></div><QuickAdd edit={edit}/></div>
    <main id="main" ref={main} tabIndex={-1}>
      {warning && <div className="warning" role="alert">{warning}</div>}
      {page==='overview'?<Dashboard data={data} setData={setData} edit={edit}/>:<>
        <div className="page-heading"><h1>{pages[page][0]}<span>.</span></h1><p>{pages[page][2]}</p></div>
        {page==='stats'?<StatsPage data={data}/>:page==='pomodoro'?<TimerPanel data={data} setData={setData}/>:<Records key={page} page={page} data={data} setData={setData} edit={edit} askDelete={askDelete} notify={notify}/>}</>}
    </main></div>
    {menuOpen&&<Modal title="Menü" close={()=>setMenuOpen(false)}><div className="mobile-nav">{nav}</div></Modal>}
    {editor&&<Modal title={forms[editor.type][0]+(editor.item?' düzenle':' ekle')} close={()=>setEditor(null)}><Editor editor={editor} data={data} setData={setData} close={()=>setEditor(null)} notify={notify}/></Modal>}
    {settings&&<Modal title="Alan ayarları" close={()=>setSettings(false)}><div className="settings-info"><span className="setting-icon"><Icon name="shield"/></span><div><h3>Bu tarayıcıdaki veriler</h3><p>Görevler, alışkanlıklar, hedefler, işlemler ve odak kayıtları bu tarayıcıda saklanır.</p></div></div>
      <div className="settings-reset"><h3>Boş panelle başla</h3><p>Örnekler ve eklediğin kayıtlar dâhil, bu paneldeki tüm verileri temizler.</p><button className="danger-plain" onClick={()=>{setSettings(false);setConfirm({message:'Bu tarayıcıdaki tüm LifeDashboard kayıtları silinsin mi?',action:()=>{setData(makeEmpty(),true);notify('Boş panel hazır.');}});}}>Boş panelle başla</button></div></Modal>}
    {confirm&&<Modal title="Silme onayı" close={()=>setConfirm(null)}><p className="confirm-text">{confirm.message}</p><div className="dialog-actions"><button className="neutral-button" autoFocus onClick={()=>setConfirm(null)}>Vazgeç</button><button className="danger-button" onClick={()=>{confirm.action();setConfirm(null);}}>Sil</button></div></Modal>}
    <div className="toast-area" role="status">{toast&&<span><Icon name="circleCheck" size={17}/>{toast.text}</span>}</div>
  </div>;
}

createRoot(document.getElementById('root')).render(<App/>);
