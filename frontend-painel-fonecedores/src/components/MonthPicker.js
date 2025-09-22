import React, { useState, useEffect, useRef } from 'react';

const MONTHS = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

export default function MonthPicker({ onChange }){
  const today = new Date();
  const initialMonth = String(today.getMonth()+1).padStart(2,'0');
  const initialYear = today.getFullYear();

  const [value, setValue] = useState(`${initialYear}-${initialMonth}`); // YYYY-MM
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(initialYear);

  const buttonRef = useRef(null);
  const popRef = useRef(null);

  useEffect(()=>{
    // emitir valor inicial
    if(typeof onChange === 'function'){
      const [y, m] = value.split('-').map(Number);
      onChange({ year: y, month: m });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(()=>{
    if(!open) return;
    const onDocClick = (e) => {
      if(popRef.current && !popRef.current.contains(e.target) && buttonRef.current && !buttonRef.current.contains(e.target)){
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return ()=> document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const toggle = ()=> setOpen(v=>!v);

  const decYear = ()=> setYear(y=>y-1);
  const incYear = ()=> setYear(y=>y+1);

  const handleMonthClick = (mIndex)=>{
    const newVal = `${year}-${String(mIndex+1).padStart(2,'0')}`;
    setValue(newVal);
    if(typeof onChange === 'function') onChange({ year, month: mIndex+1 });
    setOpen(false);
  }

  const label = () => {
    const [y, m] = value.split('-').map(Number);
    const longMonth = new Date(y, m-1).toLocaleString('pt-BR', { month: 'long' });
    return `${longMonth.charAt(0).toUpperCase() + longMonth.slice(1)} / ${y}`;
  }

  const popStyle = () => {
    // posicionar relativo ao wrapper: abaixo do botão, alinhado à direita
    return { position: 'absolute', top: 'calc(100% + 8px)', right: 0, zIndex: 1050 };
  }

  const resetToday = ()=>{
    const ty = today.getFullYear();
    const tm = today.getMonth()+1;
    setValue(`${ty}-${String(tm).padStart(2,'0')}`);
    setYear(ty);
    if(typeof onChange === 'function') onChange({ year: ty, month: tm });
    setOpen(false);
  }

  return (
    <div className="month-picker-wrapper" style={{position:'relative', display:'inline-block'}}>
      <button ref={buttonRef} className="btn btn-outline-primary d-flex align-items-center" onClick={toggle}>
        <span style={{marginRight:8}}>{label()}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M7 10l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </button>

      {open && (
        <div ref={popRef} className="month-popover shadow-sm bg-white rounded" style={popStyle()}>
          <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom">
            <div className="d-flex align-items-center" style={{gap:8}}>
              <button className="btn btn-sm btn-outline-primary" onClick={decYear} aria-label="Ano anterior">◀</button>
              <input className="form-control form-control-sm text-center" style={{width:80, borderRadius:8}} value={year} onChange={e=>setYear(Number(e.target.value)||year)} />
              <button className="btn btn-sm btn-outline-primary" onClick={incYear} aria-label="Próximo ano">▶</button>
            </div>
            <button className="btn btn-sm btn-link text-secondary" onClick={resetToday}>Hoje</button>
          </div>

          <div className="p-3">
            <div className="d-grid" style={{gridTemplateColumns:'repeat(4,1fr)', display:'grid', gap:8}}>
              {MONTHS.map((m, idx)=> (
                <button key={m} className={`month-btn btn ${ (String(year) === value.split('-')[0] && String(idx+1).padStart(2,'0') === value.split('-')[1]) ? 'btn-primary' : 'btn-light' } btn-sm`} onClick={()=>handleMonthClick(idx)}>
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
