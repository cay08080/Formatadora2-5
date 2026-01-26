
import React from 'react';
import { CalculationResult, Config, VehicleType } from '../types.ts';
import { FileText, Printer, ShieldX, Terminal } from 'lucide-react';

interface Props {
  result: CalculationResult;
  config: Config;
}

export const LoadReport: React.FC<Props> = ({ result, config }) => {
  const date = new Date().toLocaleDateString('pt-BR');
  const time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  const summaryItems = result.layers.reduce((acc, layer) => {
    layer.slots.forEach(slot => {
      slot.beams.forEach(beam => {
        const key = `${beam.bitola}_${beam.length}`;
        if (!acc[key]) acc[key] = { bitola: beam.bitola, length: beam.length, qty: 0, weight: 0 };
        acc[key].qty += 1;
        acc[key].weight += beam.weight;
      });
    });
    return acc;
  }, {} as Record<string, any>);

  return (
    <div className="space-y-12 print:space-y-6">
      <style>{`
        @media print {
          @page { size: portrait; margin: 0.8cm; }
          body { background: white; -webkit-print-color-adjust: exact; }
          .print-compact { padding: 0 !important; border: none !important; box-shadow: none !important; }
          .no-print { display: none !important; }
          .break-avoid { break-inside: avoid; page-break-inside: avoid; }
          .print-title { font-size: 18px !important; }
        }
      `}</style>

      <div className="bg-white rounded-[40px] shadow-[0_8px_40px_rgb(0,0,0,0.03)] border border-slate-100 overflow-hidden print:shadow-none print:border-none print:p-0 break-avoid">
        <div className="p-10 print:p-0">
          <div className="flex justify-between items-start mb-8 border-b border-slate-100 pb-8 print:mb-4 print:pb-4">
            <div className="flex gap-4 items-center">
              <div className="bg-[#0033a0] p-4 rounded-2xl text-white print:bg-black print:p-2">
                <FileText size={24} />
              </div>
              <div>
                <h2 className="text-2xl font-black text-slate-800 tracking-tighter print:text-xl">Plano de Carga Gerdau</h2>
                <div className="flex items-center gap-4 mt-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">DT: <span className="text-blue-600 font-black text-xs">{config.dtNumber || 'NÃO INFORMADO'}</span></p>
                </div>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-black text-slate-800 print:text-xs">{date} {time}</p>
            </div>
          </div>

          {/* Erros Críticos com Alerta Visual Forte na Impressão */}
          {result.errors.length > 0 && (
            <div className="mb-8 p-6 bg-red-50 border-4 border-red-600 rounded-3xl print:mb-4 print:p-4 break-avoid">
              <div className="flex items-center gap-3 text-red-700 font-black text-sm uppercase mb-3">
                <ShieldX size={20} /> RECUSA TÉCNICA OBRIGATÓRIA
              </div>
              <ul className="space-y-2">
                {result.errors.map((e, idx) => (
                  <li key={idx} className="text-xs font-black text-red-900 leading-tight">• {e}</li>
                ))}
              </ul>
              <p className="mt-4 text-[9px] font-bold text-red-600 uppercase tracking-widest">Atenção: Esta carga viola protocolos de estabilidade Gerdau.</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-8 mb-8 print:mb-4 print:gap-4 break-avoid">
            <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 print:p-4">
              <h4 className="text-[10px] font-black text-slate-400 uppercase mb-4 tracking-widest print:mb-2">Configurações</h4>
              <div className="space-y-2 text-xs font-bold">
                <p>Veículo: {config.vehicleType}</p>
                <p>Largura Máx: {config.maxWidth}cm</p>
                <p>Espaçamento: {config.fixedGap || 0}cm</p>
              </div>
            </div>
            <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 print:p-4">
              <h4 className="text-[10px] font-black text-slate-400 uppercase mb-4 tracking-widest print:mb-2">Engenharia de Pesos</h4>
              <div className="space-y-2 text-xs font-bold">
                <p>Massa: {(result.totalWeight * 1000).toLocaleString('pt-BR')} kg</p>
                <p>Altura: {result.totalHeight.toFixed(1)} cm</p>
                <p>Camadas: {result.layers.length}</p>
              </div>
            </div>
          </div>

          <div className="space-y-4 mb-8 print:mb-4 break-avoid">
            <h4 className="text-[10px] font-black text-slate-800 uppercase tracking-widest">Resumo Consolidado de Materiais</h4>
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-[11px] print:text-[10px]">
                <thead className="bg-slate-800 text-white font-black uppercase tracking-widest">
                  <tr>
                    <th className="px-6 py-3 print:px-3 print:py-2">Bitola</th>
                    <th className="px-6 py-3 text-center print:px-3">Lng</th>
                    <th className="px-6 py-3 text-center print:px-3">Qtd</th>
                    <th className="px-6 py-3 text-right print:px-3">Peso Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {Object.values(summaryItems).map((item: any, idx) => (
                    <tr key={idx} className="print:bg-white">
                      <td className="px-6 py-3 font-black print:px-3 print:py-2">{item.bitola}</td>
                      <td className="px-6 py-3 text-center font-bold print:px-3">{item.length}m</td>
                      <td className="px-6 py-3 text-center font-black print:px-3">{item.qty}f</td>
                      <td className="px-6 py-3 text-right font-bold print:px-3">{(item.weight * 1000).toFixed(0)} kg</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-between items-center print:mt-2">
             <p className="text-[9px] text-slate-400 font-bold italic">Safe-LIFO ARG v14.0 — Gerdau Global Logistics</p>
             <button 
              onClick={() => window.print()}
              className="no-print bg-slate-900 text-white font-black text-[10px] uppercase tracking-widest px-8 py-4 rounded-xl shadow-lg flex items-center gap-3 hover:bg-slate-800 transition-all"
            >
              <Printer size={16} /> Imprimir Plano
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
