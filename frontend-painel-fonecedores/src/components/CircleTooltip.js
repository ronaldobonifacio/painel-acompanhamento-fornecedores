import React, { useState, useRef } from 'react';

export default function CircleTooltip({ value }){
  const [show, setShow] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const wrapRef = useRef(null);

  let bg = 'var(--color-future)';
  let content = '';

  if(value && typeof value === 'object' && value.sent){
  bg = 'var(--color-sent)';
    const rotina = value.meta?.rotina || '';
    const hora = value.meta?.hora || '';
    content = `<strong>Enviado</strong>${rotina ? ' — ' + rotina : ''}${hora ? ' — ' + hora : ''}`;
  } else if(value === true){
  bg = 'var(--color-sent)';
    content = '<strong>Enviado</strong>';
  } else if(value === false){
  bg = 'var(--color-missing)';
    content = '<strong>Falta</strong>';
  } else {
  bg = 'var(--color-future)';
    content = 'Futuro';
  }

  const handleEnter = () => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if(rect){
      const top = rect.top + rect.height / 2; // center
      const left = rect.right + 8; // right side
      setPos({ top, left });
    }
    setShow(true);
  };

  const handleLeave = () => setShow(false);

  return (
    <div ref={wrapRef} className="circle-tooltip-wrapper" style={{position:'relative', display:'inline-block'}} onMouseEnter={handleEnter} onMouseLeave={handleLeave}>
      <div className="status-circle" style={{width:20,height:20,borderRadius:20,background:bg}} />
      {show && (
        <div className="tooltip-custom" role="tooltip" style={{position:'fixed', top: pos.top + 'px', left: pos.left + 'px', transform:'translateY(-50%)', zIndex: 2147483647, background:'var(--color-header-text)'}}>
          <div dangerouslySetInnerHTML={{__html: content}} />
        </div>
      )}
    </div>
  )
}
