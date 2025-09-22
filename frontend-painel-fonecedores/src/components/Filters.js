import React, { useState, useRef, useEffect } from 'react';

function useOutsideClick(refs, handler){
  useEffect(()=>{
    const listener = (e) => {
      const inside = refs.some(r => r.current && r.current.contains(e.target));
      if(!inside) handler(e);
    };
    document.addEventListener('mousedown', listener);
    return ()=> document.removeEventListener('mousedown', listener);
  }, [refs, handler]);
}

export default function Filters({ empresas, filiaisOptions, fornecedoresOptions, selected, onChange }){
  const { empresa, filiais, fornecedores } = selected;

  const [openFilial, setOpenFilial] = useState(false);
  const [openFornecedor, setOpenFornecedor] = useState(false);

  const refFil = useRef(null);
  const refFor = useRef(null);

  useOutsideClick([refFil, refFor], () => {
    setOpenFilial(false);
    setOpenFornecedor(false);
  });

  const toggleFilial = (f) => {
    const next = filiais.includes(f) ? filiais.filter(x=>x!==f) : [...filiais, f];
    onChange({ ...selected, filiais: next });
  }

  const toggleFornecedor = (id) => {
    const next = fornecedores.includes(id) ? fornecedores.filter(x=>x!==id) : [...fornecedores, id];
    onChange({ ...selected, fornecedores: next });
  }

  const formatFiliais = (list) => list.map(x => String(x).padStart(2,'0')).join(',');

  // fornecedoresOptions are objects {id, name, empresa, filial}
  const selectedFornecedoresObjs = fornecedoresOptions.filter(f => fornecedores.includes(f.id));

  // compute fornecedoresOptions filtered by selected empresa and filiais
  const fornecedoresOptionsFiltered = fornecedoresOptions.filter(f => {
    if(selected.empresa && String(f.empresa) !== String(selected.empresa)) return false;
    if(selected.filiais.length>0 && !selected.filiais.includes(f.filial)) return false;
    return true;
  });

  // keep selected fornecedores only if they are still valid (when empresa/filiais change)
  useEffect(() => {
    const validIds = fornecedoresOptionsFiltered.map(f => f.id);
    const next = fornecedores.filter(id => validIds.includes(id));
    if(next.length !== fornecedores.length){
      onChange({...selected, fornecedores: next});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected.empresa, selected.filiais, fornecedoresOptions]);

  const btnStyle = { minWidth: 200, textAlign: 'left' };

  const anyFilterApplied = (empresa && String(empresa) !== '') || (filiais && filiais.length>0) || (fornecedores && fornecedores.length>0);

  return (
    <div className="d-flex gap-3 align-items-start mb-3">
      <div>
        <label className="form-label mb-1">Empresa</label>
        <select className="form-select" value={empresa} onChange={e => onChange({...selected, empresa: e.target.value, filiais: [], fornecedores: []})}>
          <option value="">Todas</option>
          {empresas.map(e => <option key={e} value={e}>Empresa {String(e).padStart(2,'0')}</option>)}
        </select>
      </div>

      <div style={{position:'relative'}} ref={refFil}>
        <label className="form-label mb-1">Filial</label>
        <div>
          <button className="btn btn-outline-primary" style={btnStyle} onClick={() => setOpenFilial(s=>!s)}>
            {filiais.length===0 ? 'Filial' : formatFiliais(filiais)}
          </button>
        </div>
        {openFilial && (
          <div style={{position:'absolute', zIndex:2100, marginTop:6, background:'var(--color-bg)', border:'1px solid rgba(15,23,42,0.06)', borderRadius:8, padding:8, width:240, maxHeight:220, overflowY:'auto'}}>
            {(filiaisOptions.length===0) && <div className="text-muted">Nenhuma filial</div>}
            {filiaisOptions.map(f => (
              <div key={f} className="form-check">
                <input className="form-check-input" type="checkbox" id={`fil-${f}`} checked={filiais.includes(f)} onChange={() => toggleFilial(f)} />
                <label className="form-check-label" htmlFor={`fil-${f}`}>Filial {String(f).padStart(2,'0')}</label>
              </div>
            ))}
            <div className="mt-2 text-end">
              <button className="btn btn-sm btn-primary" onClick={() => setOpenFilial(false)}>Feito</button>
            </div>
          </div>
        )}
      </div>

      <div style={{position:'relative'}} ref={refFor}>
        <label className="form-label mb-1">Fornecedores</label>
        <div>
          <button className="btn btn-outline-primary" style={btnStyle} onClick={() => setOpenFornecedor(s=>!s)}>
            {fornecedores.length===0 ? 'Fornecedores' : selectedFornecedoresObjs.map(f => f.name).join(', ')}
          </button>
        </div>
        {openFornecedor && (
          <div style={{position:'absolute', zIndex:2100, marginTop:6, background:'var(--color-bg)', border:'1px solid rgba(15,23,42,0.06)', borderRadius:8, padding:8, width:320, maxHeight:280, overflowY:'auto'}}>
            {(fornecedoresOptionsFiltered.length===0) && <div className="text-muted">Nenhum fornecedor</div>}
            {fornecedoresOptionsFiltered.map(f => (
              <div key={f.id} className="form-check">
                <input className="form-check-input" type="checkbox" id={`for-${f.id}`} checked={fornecedores.includes(f.id)} onChange={() => toggleFornecedor(f.id)} />
                <label className="form-check-label" htmlFor={`for-${f.id}`}>{f.name}</label>
              </div>
            ))}
            <div className="mt-2 text-end">
              <button className="btn btn-sm btn-primary" onClick={() => setOpenFornecedor(false)}>Feito</button>
            </div>
          </div>
        )}
      </div>
      {anyFilterApplied && (
        <div style={{alignSelf:'flex-end'}}>
          <button className="btn btn-outline-primary" style={{minWidth:160}} onClick={() => { onChange({ empresa:'', filiais:[], fornecedores:[] }); setOpenFilial(false); setOpenFornecedor(false); }}>Limpar filtros</button>
        </div>
      )}
    </div>
  )
}
