
import React from 'react';
import { Layer, ProcessedSlot } from '../types.ts';
import { Ruler, ShieldCheck } from 'lucide-react';

interface Props {
  layers: Layer[];
  maxWidth: number;
  spacing: number;
}

export const TruckView: React.FC<Props> = ({ layers, maxWidth, spacing }) => {
  const scaleX = 2.8;

  return (
    <div className="space-y-12 print:break-inside-avoid">
      <div className="bg-white p-10 rounded-[40px] shadow-[0_8px_40px_rgb(0,0,0,0.03)] border border-slate-100 print:shadow-none print:p-4">
        <div className="flex justify-between items-center mb-10 print:mb-4">
          <div>
            <h3 className="text-lg font-black text-slate-800 tracking-tighter">Vista Transversal (Corte A-A)</h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Geometria Técnica Gerdau — Safe-LIFO v14.0</p>
          </div>
          <div className="flex gap-4 print:hidden">
            <div className="bg-blue-50 px-4 py-2 rounded-full border border-blue-100 flex items-center gap-2">
               <ShieldCheck size={14} className="text-blue-600" />
               <span className="text-[9px] font-black text-blue-700 uppercase tracking-widest">Soberania Geométrica Ativa</span>
            </div>
          </div>
        </div>

        <div className="relative w-full overflow-x-auto pb-72 flex flex-col items-center custom-scrollbar print:pb-20">
          <div 
            style={{ width: `${maxWidth * scaleX}px` }} 
            className="flex justify-between text-[10px] text-slate-600 font-black mb-6 border-b-2 border-slate-300 pb-2 uppercase tracking-tighter print:mb-2"
          >
            <span>-{maxWidth/2}</span>
            <span>Limite Interno ({maxWidth}cm)</span>
            <span>+{maxWidth/2}</span>
          </div>

          {/* O container interno agora usa box-sizing content-box para garantir que maxWidth seja o espaço INTERNO real */}
          <div 
            style={{ 
              width: `${maxWidth * scaleX}px`,
              boxSizing: 'content-box'
            }} 
            className="border-x-[20px] border-slate-400 relative bg-[#fcfdfe] min-h-[500px] flex flex-col-reverse items-center pt-8 pb-0 shadow-inner print:min-h-[350px]"
          >
            {/* Base Estrutural */}
            <div className="absolute bottom-0 left-[-20px] right-[-20px] h-[32px] bg-slate-500 shadow-md"></div>

            {layers.map((layer, lIdx) => (
              <div key={lIdx} className="flex flex-col items-center shrink-0 w-full mb-0.5">
                <div 
                  style={{ width: `${layer.totalWidth * scaleX}px` }} 
                  className="flex justify-center items-end"
                >
                  {layer.effectiveSpacing > 0 && spacing > 0 && (
                    <div 
                      style={{ width: `${layer.effectiveSpacing * scaleX}px` }}
                      className="flex flex-col items-center justify-center relative h-1"
                    />
                  )}

                  {layer.slots.map((slot, sIdx) => {
                    const shimHeight = layer.maxHeight - slot.height;
                    return (
                      <React.Fragment key={sIdx}>
                        <div className="flex flex-col items-center">
                          {shimHeight > 0 && (
                            <div 
                              style={{ 
                                width: `${(slot.width * 0.96) * scaleX}px`, 
                                height: `${shimHeight * scaleX}px` 
                              }}
                              className="bg-[#3d2414] border border-black/40 flex items-center justify-center relative z-10"
                            >
                              <span className="text-[7px] font-black text-white">+{shimHeight.toFixed(1)}</span>
                            </div>
                          )}

                          <div 
                            style={{ 
                              width: `${slot.width * scaleX}px`, 
                              height: `${slot.height * scaleX}px` 
                            }}
                            className="relative border-[2.5px] border-slate-800 bg-gradient-to-br from-slate-300 via-slate-500 to-slate-600 flex flex-col items-center justify-center shrink-0 shadow-lg z-20"
                          >
                            <div className="flex flex-col items-center justify-center p-1">
                              <span className="text-[8px] font-black text-black leading-none mb-0.5 truncate w-full text-center">
                                {slot.beams[0].bitola}
                              </span>
                              <span className="text-[7px] font-black text-black/60 uppercase tracking-tighter">P{slot.priority}</span>
                            </div>
                          </div>
                        </div>
                        
                        {((sIdx < layer.slots.length - 1) || (layer.effectiveSpacing > 0 && spacing > 0)) && (
                          <div 
                            style={{ width: `${layer.effectiveSpacing * scaleX}px` }}
                            className="flex flex-col items-center justify-center relative h-1 border-b border-indigo-500/30 border-dashed"
                          >
                             {sIdx < layer.slots.length - 1 && (
                               <span className="absolute -top-4 text-[7px] font-black text-black/90 whitespace-nowrap bg-white/80 px-1 z-20 print:text-[6px]">
                                 {layer.effectiveSpacing.toFixed(1)}cm
                               </span>
                             )}
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
                <div 
                  style={{ width: `${layer.totalWidth * scaleX}px` }}
                  className="h-4 bg-[#54301d] border-y border-black/30 z-0 shadow-sm"
                />
              </div>
            ))}
            
            {/* Rodagem Técnica */}
            <div className="absolute -bottom-64 left-10 w-16 h-40 bg-[#0a0a0a] border-x-[12px] border-slate-900 shadow-2xl print:hidden"></div>
            <div className="absolute -bottom-64 right-10 w-16 h-40 bg-[#0a0a0a] border-x-[12px] border-slate-900 shadow-2xl print:hidden"></div>
          </div>
        </div>
      </div>
    </div>
  );
};
