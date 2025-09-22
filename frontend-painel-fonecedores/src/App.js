import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Board from './components/Board';
import MonthPicker from './components/MonthPicker';
import Filters from './components/Filters';

// App will fetch raw rows for the selected month and build filter options

export default function App(){
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth()+1);
  const [rows, setRows] = useState([]);

  // filters state
  const [selected, setSelected] = useState({ empresa: '', filiais: [], fornecedores: [] });
  const [empresas, setEmpresas] = useState([]);
  const [filiaisOptions, setFiliaisOptions] = useState([]);
  const [fornecedoresOptions, setFornecedoresOptions] = useState([]);

  const handleMonthChange = ({year:y, month:m}) => {
    setYear(y);
    setMonth(m);
  }

  useEffect(()=>{
    const fetch = async () => {
      try{
        const base = process.env.REACT_APP_API_BASE || 'http://192.168.0.181:8080/api';
        const resp = await axios.get(`${base}/relatorio/${year}/${month}`);
        const data = resp.data?.data || [];
        setRows(data);

        // build empresas/filiais/fornecedores options
        const setEmp = new Set();
        const setFil = new Set();
        const mapFor = new Map();
        data.forEach(r => {
          setEmp.add(r.EMPRESA);
          setFil.add(r.FILIAL);
          const key = `${r.FORNECEDOR}__${r.EMPRESA}__${r.FILIAL}`;
          if(!mapFor.has(key)) mapFor.set(key, { id: mapFor.size+1, name: r.FORNECEDOR, empresa: r.EMPRESA, filial: r.FILIAL });
        })
        setEmpresas(Array.from(setEmp).sort());
        setFiliaisOptions(Array.from(setFil).sort());
        setFornecedoresOptions(Array.from(mapFor.values()));
  }catch(err){
        console.warn('Erro ao buscar rows', err.message);
        setRows([]);
        setEmpresas([]);
        setFiliaisOptions([]);
        setFornecedoresOptions([]);
      }finally{
      }
    }
    fetch();
  }, [year, month]);

  // compute filtered fornecedores to pass to Board
  const filteredFornecedores = () => {
    // Build fornecedores structure similar to Board's expectations
    const days = new Date(year, month, 0).getDate();
    const map = {};
    // if fornecedor(s) selected, build allowed key set (name__empresa__filial) from fornecedoresOptions
    let allowedKeys = null;
    if(selected.fornecedores && selected.fornecedores.length>0){
      const keys = selected.fornecedores.map(id => {
        const f = fornecedoresOptions.find(x => x.id === id);
        if(!f) return null;
        return `${f.name}__${f.empresa}__${f.filial}`;
      }).filter(Boolean);
      allowedKeys = new Set(keys);
    }
    // use rows fetched in App to create list filtered by selected values
    rows.forEach(r => {
      if(selected.empresa && String(r.EMPRESA) !== String(selected.empresa)) return;
      if(selected.filiais.length>0 && !selected.filiais.includes(r.FILIAL)) return;
      // if fornecedores selected, only allow rows that match one of the selected fornecedores
      const key = `${r.FORNECEDOR}__${r.EMPRESA}__${r.FILIAL}`;
      if(allowedKeys && !allowedKeys.has(key)) return;
      if(!map[key]){
        map[key] = { id: Object.keys(map).length+1, name: r.FORNECEDOR, empresa: r.EMPRESA, filial: r.FILIAL, recordDaysMap: new Map(), records: {} };
      }
      const d = new Date(r.DATA_ARQUIVO);
      const day = d.getDate();
      map[key].recordDaysMap.set(day, { rotina: r.ROTINA || r.rotina, hora: r.HORA_ARQUIVO || r.HORA || r.hora });
    });
    // populate records (with d-1 logic)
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
    });

    return Object.values(map);
  }

  return (
    <div className="container-fluid p-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h3 className="m-0 brand-title"><span className="brand-asa">ASA</span><span className="brand-branca">BRANCA</span></h3>
        <div className="d-flex align-items-center">
          <MonthPicker onChange={handleMonthChange} />
        </div>
      </div>

      <Filters
        empresas={empresas}
        filiaisOptions={
          // if an empresa is selected, show only filiais that belong to that empresa
          selected.empresa ? Array.from(new Set(rows.filter(r => String(r.EMPRESA) === String(selected.empresa)).map(r => r.FILIAL))).sort() : filiaisOptions
        }
        fornecedoresOptions={
          // show only fornecedores that match selected empresa and filiais (if any)
          fornecedoresOptions.filter(f => {
            if(selected.empresa && String(f.empresa) !== String(selected.empresa)) return false;
            if(selected.filiais.length>0 && !selected.filiais.includes(f.filial)) return false;
            return true;
          })
        }
        selected={selected}
        onChange={setSelected}
      />

      <Board year={year} month={month} fornecedoresProp={filteredFornecedores()} />
    </div>
  )
}
