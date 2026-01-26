
import { 
  Beam, 
  LoadItem, 
  Config, 
  CalculationResult, 
  ProcessedSlot, 
  Layer 
} from '../types.ts';
import { BEAM_CATALOG } from '../constants.ts';

export class LoadingEngine {
  private static MAX_SHIM_HEIGHT = 15; 
  private static MAX_AUTO_SPACING = 50; 

  static calculate(items: LoadItem[], config: Config): CalculationResult {
    if (items.length === 0) {
      return { layers: [], totalWeight: 0, totalHeight: 0, maxWidthUsed: 0, errors: [], warnings: [], engineeringNotes: [] };
    }

    const engineeringNotes: string[] = ["Soberania Geométrica v14.0 (Anti-Tombamento)"];
    const warnings: string[] = [];
    const errors: string[] = [];
    const mandatorySpacing = config.fixedGap || 0;

    // 1. Preparação do Pool LIFO
    let pool = this.flattenItemsToSlots(items);
    pool.sort((a, b) => b.priority - a.priority);

    // 2. Montagem Inicial por Prioridade Estrita
    let layers = this.buildInitialLayersStrict(pool, config, mandatorySpacing);

    // 3. --- ALGORITMO DE SINKING POR ESTABILIDADE (Eliminação do Formato em I) ---
    let stable = false;
    let safeguard = 0;
    while (!stable && safeguard < 100) {
      stable = true;
      safeguard++;

      for (let i = 0; i < layers.length - 1; i++) {
        let base = layers[i];
        let top = layers[i + 1];

        // Se o topo for mais largo que a base (Efeito Pescoço / I)
        if (top.totalWidth > base.totalWidth + 0.1) {
          stable = false;

          // TENTATIVA A: Expandir base via espaçamento (Limite 50cm)
          const baseItemsWidth = base.slots.reduce((acc, s) => acc + s.width, 0);
          const totalBaseGaps = (config.fixedGap || 0) > 0 ? (base.slots.length + 1) : (base.slots.length - 1);
          
          if (totalBaseGaps > 0) {
            const requiredSpacing = (top.totalWidth - baseItemsWidth) / totalBaseGaps;
            if (requiredSpacing <= this.MAX_AUTO_SPACING) {
              const potentialWidth = baseItemsWidth + (totalBaseGaps * requiredSpacing);
              if (potentialWidth <= config.maxWidth + 0.1) {
                base.effectiveSpacing = requiredSpacing;
                base.totalWidth = potentialWidth;
                engineeringNotes.push(`Nível ${i+1}: Base expandida para ${requiredSpacing.toFixed(1)}cm para suportar Nível ${i+2}.`);
                continue; 
              }
            }
          }

          // TENTATIVA B: Sinking - Descer o feixe mais largo do topo para a base
          const widestTopIdx = top.slots.reduce((max, s, idx, arr) => s.width > arr[max].width ? idx : max, 0);
          const candidate = top.slots[widestTopIdx];
          
          const currentBaseItemsWidth = base.slots.reduce((acc, s) => acc + s.width, 0);
          const nextBaseGaps = (config.fixedGap || 0) > 0 ? (base.slots.length + 2) : (base.slots.length);
          const potentialBaseWidthAfterSinking = currentBaseItemsWidth + candidate.width + (Math.max(0, nextBaseGaps) * base.effectiveSpacing);

          if (potentialBaseWidthAfterSinking <= config.maxWidth) {
            top.slots.splice(widestTopIdx, 1);
            base.slots.push(candidate);
            
            // Recalcula ambas as camadas
            this.updateLayerDimensions(base, base.effectiveSpacing, (config.fixedGap || 0) > 0);
            if (top.slots.length === 0) {
              layers.splice(i + 1, 1);
            } else {
              this.updateLayerDimensions(top, top.effectiveSpacing, (config.fixedGap || 0) > 0);
            }
            engineeringNotes.push(`Sinking: Item movido do Nível ${i+2} para Nível ${i+1} para eliminar estreitamento.`);
            break; // Reinicia verificação de estabilidade
          } else {
            // Se não couber na base nem com sinking, o sistema tenta criar uma nova camada intermediária ou expandir a base ao limite
            errors.push(`ERRO CRÍTICO: Impossível estabilizar Nível ${i+2}. Geometria de Pirâmide violada no limite de ${config.maxWidth}cm.`);
            stable = true;
          }
        }
      }
    }

    let totalWeight = 0;
    let totalHeight = 0;
    let maxWidthUsed = 0;

    layers.forEach((layer) => {
      totalWeight += layer.slots.reduce((s, slot) => s + slot.weight, 0);
      totalHeight += layer.maxHeight + config.woodHeight;
      if (layer.totalWidth > maxWidthUsed) maxWidthUsed = layer.totalWidth;
    });

    if (config.enableHeightLimit && totalHeight > config.maxHeightLimit) {
      errors.push(`RECUSA: Carga excede altura limite (${totalHeight.toFixed(1)}cm).`);
    }

    return {
      layers,
      totalWeight,
      totalHeight,
      maxWidthUsed,
      errors,
      warnings,
      engineeringNotes,
      dtNumber: config.dtNumber
    };
  }

  private static updateLayerDimensions(layer: Layer, spacing: number, hasEnclausuramento: boolean) {
    const itemsWidth = layer.slots.reduce((acc, s) => acc + s.width, 0);
    const totalGaps = hasEnclausuramento ? (layer.slots.length + 1) : (layer.slots.length - 1);
    layer.totalWidth = itemsWidth + (Math.max(0, totalGaps) * spacing);
    layer.effectiveSpacing = spacing;
    const heights = layer.slots.map(s => s.height);
    layer.maxHeight = Math.max(...heights);
    layer.minHeight = Math.min(...heights);
  }

  private static buildInitialLayersStrict(pool: ProcessedSlot[], config: Config, spacing: number): Layer[] {
    let layers: Layer[] = [];
    let remainingPool = [...pool];
    const hasEnclausuramento = spacing > 0;

    while (remainingPool.length > 0) {
      let currentLayerSlots: ProcessedSlot[] = [];
      let currentItemsWidth = 0;
      let i = 0;
      const currentPriority = remainingPool[0].priority;

      while (i < remainingPool.length) {
        const slot = remainingPool[i];
        if (slot.priority !== currentPriority) {
          i++;
          continue;
        }

        const nextItemsWidth = currentItemsWidth + slot.width;
        const nextTotalGaps = hasEnclausuramento ? (currentLayerSlots.length + 2) : (currentLayerSlots.length);
        const potentialTotalWidth = nextItemsWidth + (Math.max(0, nextTotalGaps) * spacing);
        
        if (potentialTotalWidth <= config.maxWidth) {
          currentLayerSlots.push(slot);
          currentItemsWidth += slot.width;
          remainingPool.splice(i, 1);
        } else {
          i++;
        }
      }

      if (currentLayerSlots.length > 0) {
        layers.push(this.createLayer(layers.length, currentLayerSlots, spacing));
      } else {
        remainingPool.shift();
      }
    }
    return layers;
  }

  private static flattenItemsToSlots(items: LoadItem[]): ProcessedSlot[] {
    const slots: ProcessedSlot[] = [];
    items.filter(i => i.length === 12).forEach(item => {
      const beam = BEAM_CATALOG.find(b => b.id === item.beamId)!;
      for (let i = 0; i < item.quantity; i++) {
        slots.push({
          width: beam.width, height: beam.height, weight: beam.weight12m, priority: item.priority,
          isPaired: false, beams: [{ bitola: beam.bitola, length: 12, weight: beam.weight12m }]
        });
      }
    });
    const items6m = items.filter(i => i.length === 6);
    const grouped6m: Record<string, LoadItem[]> = {};
    items6m.forEach(item => {
      const key = `${item.priority}_${item.beamId}`;
      if (!grouped6m[key]) grouped6m[key] = [];
      grouped6m[key].push(item);
    });
    for (const key in grouped6m) {
      const group = grouped6m[key];
      const beam = BEAM_CATALOG.find(b => b.id === group[0].beamId)!;
      let totalQty = group.reduce((sum, item) => sum + item.quantity, 0);
      while (totalQty >= 2) {
        slots.push({
          width: beam.width, height: beam.height, weight: beam.weight12m, priority: group[0].priority,
          isPaired: true, beams: [
            { bitola: beam.bitola, length: 6, weight: beam.weight12m / 2 },
            { bitola: beam.bitola, length: 6, weight: beam.weight12m / 2 }
          ]
        });
        totalQty -= 2;
      }
      if (totalQty === 1) {
        slots.push({
          width: beam.width, height: beam.height, weight: beam.weight12m / 2, priority: group[0].priority,
          isPaired: false, beams: [{ bitola: beam.bitola, length: 6, weight: beam.weight12m / 2 }]
        });
      }
    }
    return slots;
  }

  private static createLayer(index: number, slots: ProcessedSlot[], spacing: number): Layer {
    const itemsWidth = slots.reduce((acc, s) => acc + s.width, 0);
    const hasEnclausuramento = spacing > 0;
    const totalGaps = hasEnclausuramento ? (slots.length + 1) : (slots.length - 1);
    const totalWidth = itemsWidth + (Math.max(0, totalGaps) * spacing);
    
    return { 
      index, slots, totalWidth, effectiveSpacing: spacing, 
      maxHeight: Math.max(...slots.map(s => s.height)), 
      minHeight: Math.min(...slots.map(s => s.height)), 
      heightDiff: 0,
      priority: slots[0].priority
    };
  }
}
