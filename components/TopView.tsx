
import React from 'react';
import { Layer } from '../types.ts';
import { MoveRight, Anchor } from 'lucide-react';

interface Props {
  layers: Layer[];
  maxWidth: number;
}

export const TopView: React.FC<Props> = ({ layers, maxWidth }) => {
  const scaleX = 0.5; // Escala reduzida para o comprimento de 12m caber na tela
  const scaleY = 2.8; // Mesma escala da TruckView para a largura

  // Vamos mostrar apenas a camada selecionada ou um resumo? 
  // Para carregamento, a visão da base e do topo combinadas (ou por camada) é melhor.
  // Vamos mostrar a camada que tiver mais itens (geralmente a base) como referência de ocupação de piso.

  return (
    <div className="space-y-8 print:break-inside-avoid">
      <div className="bg-white p-10 rounded-[40px] shadow-[0_8px_40px_rgb(0,0,0,0.03)] border border-slate-100 print:shadow-none print:p-4">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h3 className="text-lg font-black text-slate-800 tracking-tighter">Vista Superior (Planta Baixa)</h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Distribuição Longitudinal — 12 Metros</p>
          </div>
          <div className="flex items-center gap-6 text-[10px] font-black text-slate-400 uppercase">
             <div className="flex items-center gap-2"><div className="w-3 h-3 bg-slate-400 border border-slate-600"></div> 12m</div>
             <div className="flex items-center gap-2"><div className="w-3 h-3 bg-slate-200 border border-slate-600 border-dashed"></div> 6m</div>
          </div>
        </div>

        <div className="relative w-full overflow-x-auto pb-10 custom-scrollbar">
          <div className="flex flex-col items-center">
            {/* Régua de Comprimento */}
            <div 
              style={{ width: `${1200 * scaleX}px` }} 
              className="flex justify-between text-[9px] font-black text-slate-400 uppercase mb-2 border-b border-slate-200 pb-1"
            >
              <span>Frente (Cabine)</span>
              <span>6m</span>
              <span>12m (Traseira)</span>
            </div>

            <div 
              style={{ 
                width: `${1200 * scaleX}px`, 
                height: `${maxWidth * scaleY}px`,
                position: 'relative'
              }}
              className="bg-slate-50 border-2 border-slate-300 rounded-sm overflow-hidden"
            >
              {/* Linha central de 6m */}
              <div className="absolute top-0 bottom-0 left-1/2 w-px border-l border-dashed border-slate-300 z-10"></div>

              {/* Renderização das Camadas (Simplificada para Planta) */}
              {layers.map((layer, lIdx) => (
                <div key={lIdx} className="absolute inset-0 flex flex-col justify-center items-center pointer-events-none">
                   <div 
                    style={{ width: '100%', height: `${layer.totalWidth * scaleY}px` }} 
                    className="flex justify-center items-center relative"
                   >
                     {/* Aqui desenhamos os slots da camada lIdx */}
                     {/* Para não poluir, vamos desenhar com opacidade baixa se não for a última/primeira */}
                     <div className="flex h-full items-center">
                        {layer.slots.map((slot, sIdx) => (
                          <div 
                            key={sIdx}
                            style={{ 
                              width: `${slot.beams[0].length === 12 ? 1200 * scaleX : 600 * scaleX}px`,
                              height: `${slot.width * scaleY}px`,
                              // Fix: Use layer.effectiveSpacing since the property does not exist on slot, and only apply for sIdx > 0
                              marginLeft: (sIdx > 0 && layer.effectiveSpacing) ? `${layer.effectiveSpacing * scaleY}px` : '0'
                            }}
                            className={`border border-slate-800/30 flex items-center justify-center ${
                              slot.beams[0].length === 12 
                                ? 'bg-slate-400/20' 
                                : 'bg-blue-400/10 border-dashed'
                            }`}
                          >
                             {slot.isPaired && (
                               <div className="w-full h-full flex">
                                  <div className="flex-1 border-r border-dashed border-slate-800/30 flex items-center justify-center">
                                    <span className="text-[6px] font-black opacity-30 rotate-90">6m</span>
                                  </div>
                                  <div className="flex-1 flex items-center justify-center">
                                    <span className="text-[6px] font-black opacity-30 rotate-90">6m</span>
                                  </div>
                               </div>
                             )}
                             {!slot.isPaired && (
                               <span className="text-[6px] font-black opacity-30">
                                 {slot.beams[0].length}m
                               </span>
                             )}
                          </div>
                        ))}
                     </div>
                   </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        <div className="mt-6 flex items-center gap-4 p-4 bg-amber-50 rounded-2xl border border-amber-100">
           <Anchor size={16} className="text-amber-600" />
           <p className="text-[10px] font-bold text-amber-800 uppercase leading-tight">
             Nota de Carregamento: Feixes de 6m pareados devem ser encostados um no outro no centro da carga para evitar deslocamento longitudinal.
           </p>
        </div>
      </div>
    </div>
  );
};
