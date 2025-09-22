import React, { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import CircleTooltip from './CircleTooltip';

// NOTE: colors shifted to CSS variables in src/styles.css

const getDaysInMonth = (year, month) => {
  return new Date(year, month, 0).getDate();
}

// Função que gera um mês com dados mock (caso API não esteja disponível)
const generateMockData = (year, month) => {
  const days = getDaysInMonth(year, month);
  const fornecedores = [];
  for(let i=0;i<20;i++){
    const f = {
      id: i+1,
      name: `FORNECEDOR ${i+1}`,
      empresa: (i%3)+1,
      filial: (i%5),
      records: {}
    }
    for(let d=1; d<=days; d++){
      // se dia já passou: 80% chance enviado
      const isPast = new Date(year, month-1, d) < new Date();
      if(isPast){
        f.records[d] = Math.random() < 0.8;
      } else {
        f.records[d] = null; // futuro
      }
    }
    fornecedores.push(f);
  }
  return fornecedores;
}

export default function Board({ year: propYear, month: propMonth, fornecedoresProp }){
  const today = new Date();
  const year = propYear || today.getFullYear();
  const month = propMonth || (today.getMonth()+1);
  const [fornecedores, setFornecedores] = useState(fornecedoresProp || []);
  const [loading, setLoading] = useState(!fornecedoresProp);

  useEffect(()=>{
    // if fornecedoresProp is provided by parent (filtered), use it and skip fetch
    if(fornecedoresProp){
      setFornecedores(fornecedoresProp);
      setLoading(false);
      return;
    }

    const fetchData = async ()=>{
      try{
        const base = process.env.REACT_APP_API_BASE || 'http://192.168.0.181:8080/api';
        // tentar requisitar o relatório para o mês/ano selecionado
        const resp = await axios.get(`${base}/relatorio/${year}/${month}`);
        const rows = resp.data?.data || [];
        // transformar rows em estrutura de fornecedores com records por dia
        const days = getDaysInMonth(year, month);
        const map = {};
        // coletar dias originais por fornecedor e guardar metadados (rotina, hora)
        rows.forEach(r => {
          const d = new Date(r.DATA_ARQUIVO);
          const day = d.getDate();
          const key = `${r.FORNECEDOR}__${r.EMPRESA}__${r.FILIAL}`;
          if(!map[key]){
            map[key] = {
              id: Object.keys(map).length+1,
              name: r.FORNECEDOR,
              empresa: r.EMPRESA,
              filial: r.FILIAL,
              recordDaysMap: new Map(),
              records: {}
            }
          }
          // armazenar metadados (se houver mais de um registro no mesmo dia, o último sobrescreve)
          map[key].recordDaysMap.set(day, { rotina: r.ROTINA || r.rotina, hora: r.HORA_ARQUIVO || r.HORA_ARQUIVO || r.hora || r.HORA });
        });

        // popular records: marcar enviado se existir registro no próprio dia OU no dia anterior (d-1)
        Object.values(map).forEach(f => {
          for(let d=1; d<=days; d++){
            const isPast = new Date(year, month-1, d) < new Date();
            const metaToday = f.recordDaysMap.get(d);
            const metaPrev = f.recordDaysMap.get(d-1);
            if(metaToday || metaPrev){
              const meta = metaToday || metaPrev;
              f.records[d] = { sent: true, meta };
            } else {
              f.records[d] = isPast ? false : null;
            }
          }
        })

        const list = Object.values(map);
        if(list.length===0){
          // fallback mock
          setFornecedores(generateMockData(year, month));
        } else {
          setFornecedores(list);
        }
      }catch(err){
        console.warn('API indisponível, usando mock', err.message);
        setFornecedores(generateMockData(year, month));
      }finally{
        setLoading(false);
      }
    }
    fetchData();
  }, [propYear, propMonth, year, month, fornecedoresProp]);

  const daysInMonth = getDaysInMonth(year, month);
  const tableRef = useRef(null);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const startScroll = useRef(0);

  useEffect(()=>{
    const el = tableRef.current;
    if(!el) return;

    const onMouseDown = (e) => {
      isDragging.current = true;
      startX.current = e.pageX - el.offsetLeft;
      startScroll.current = el.scrollLeft;
      el.classList.add('dragging');
      document.body.style.userSelect = 'none';
    }
    const onMouseMove = (e) => {
      if(!isDragging.current) return;
      const x = e.pageX - el.offsetLeft;
      const walk = (x - startX.current) * 1; // multiplier
      el.scrollLeft = startScroll.current - walk;
    }
    const onMouseUp = () => {
      isDragging.current = false;
      el.classList.remove('dragging');
      document.body.style.userSelect = '';
    }

    const onTouchStart = (e) => {
      isDragging.current = true;
      startX.current = e.touches[0].pageX - el.offsetLeft;
      startScroll.current = el.scrollLeft;
    }
    const onTouchMove = (e) => {
      if(!isDragging.current) return;
      const x = e.touches[0].pageX - el.offsetLeft;
      const walk = (x - startX.current) * 1;
      el.scrollLeft = startScroll.current - walk;
    }
    const onTouchEnd = () => { isDragging.current = false }

    el.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    el.addEventListener('touchstart', onTouchStart, {passive:true});
    el.addEventListener('touchmove', onTouchMove, {passive:true});
    el.addEventListener('touchend', onTouchEnd);

    return () => {
      el.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
    }
  }, []);

  // compute scrollbar width and header height to size the right-corner pseudo element
  useEffect(()=>{
    const el = tableRef.current;
    if(!el) return;

    const updateMetrics = () => {
      // scrollbar width: offsetWidth - clientWidth
      const sw = Math.max(0, el.offsetWidth - el.clientWidth);
      const thead = el.querySelector('thead');
      const hh = thead ? Math.ceil(thead.getBoundingClientRect().height) : 56;
      el.style.setProperty('--scrollbar-width', `${sw}px`);
      el.style.setProperty('--header-height', `${hh}px`);
    }

    updateMetrics();
    window.addEventListener('resize', updateMetrics);

    // small timeout to update after layout changes
    const t = setTimeout(updateMetrics, 200);

    return () => {
      window.removeEventListener('resize', updateMetrics);
      clearTimeout(t);
    }
  }, [daysInMonth, fornecedores.length]);

  if(loading) return <div>Carregando...</div>

  return (
    <div className="board card p-3" style={{background: 'var(--color-bg)'}}>
      <div ref={tableRef} className="table-responsive sticky-table">
        <table className="table table-borderless align-middle">
          <thead>
            <tr>
              <th style={{minWidth: 200}}>Fornecedor</th>
              {Array.from({length: daysInMonth}).map((_, idx) => (
                <th key={idx} className="text-center" style={{width: 40}}>{idx+1}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {fornecedores.map(f => (
              <tr key={f.id}>
                <td>
                  <div style={{fontWeight:700}}>{f.name}</div>
                  <div style={{fontSize:12,color:'var(--color-muted)'}}>Emp: {String(f.empresa).padStart(2,'0')} | Fil: {String(f.filial).padStart(2,'0')}</div>
                </td>
                {Array.from({length: daysInMonth}).map((_, dIdx) => {
                  const day = dIdx+1;
                  const val = f.records?.[day];

                  return (
                    <td key={day} className="text-center">
                      <CircleTooltip value={val} />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
