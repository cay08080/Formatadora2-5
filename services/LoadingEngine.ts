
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

  static calculate(items: LoadItem[], config: Config): CalculationResult {
    if (items.length === 0) {
      return { layers: [], totalWeight: 0, totalHeight: 0, maxWidthUsed: 0, errors: [], warnings: [], engineeringNotes: [] };
    }

    const engineeringNotes: string[] = ["Protocolo Gerdau v11.1: Enclausuramento Condicional"];
    const warnings: string[] = [];
    const errors: string[] = [];
    const mandatorySpacing = config.fixedGap || 0;

    let pool = this.flattenItemsToSlots(items);
    
    // LIFO: Prioridade maior embaixo
    pool.sort((a, b) => b.priority - a.priority);

    // 3. Construção Inicial das Camadas
    let layers = this.buildInitialLayers(pool, config, mandatorySpacing);

    // 4. --- SISTEMA DE ESTABILIZAÇÃO DE PIRÂMIDE ---
    let stable = false;
    let attempts = 0;
    while (!stable && attempts < 15) {
      stable = true;
      for (let i = 0; i < layers.length - 1; i++) {
        const base = layers[i];
        const top = layers[i + 1];

        if (top.totalWidth > base.totalWidth) {
          stable = false;
          
          // Tentativa A: Expandir base via espaçamento
          const itemsWidthBase = base.slots.reduce((s, slot) => s + slot.width, 0);
          
          // Se houver espaçamento, usamos a regra N+1 (bordas inclusas)
          // Se não houver, a largura é apenas a soma dos itens
          let newSpacing = 0;
          if (mandatorySpacing > 0) {
            newSpacing = (top.totalWidth - itemsWidthBase) / (base.slots.length + 1);
          } else if (base.slots.length > 1) {
            newSpacing = (top.totalWidth - itemsWidthBase) / (base.slots.length - 1);
          }

          const totalGaps = mandatorySpacing > 0 ? (base.slots.length + 1) : (base.slots.length - 1);
          const potentialBaseWidth = itemsWidthBase + (Math.max(0, totalGaps) * newSpacing);
          
          if (potentialBaseWidth <= config.maxWidth + 0.1) {
            base.effectiveSpacing = newSpacing;
            base.totalWidth = top.totalWidth;
            engineeringNotes.push(`Nível ${i+1}: Geometria ajustada para ${newSpacing.toFixed(1)}cm para suporte.`);
            continue;
          }

          // Tentativa B: Redistribuição (Descer feixe do topo para a base)
          const lastSlotTop = top.slots[top.slots.length - 1];
          const potentialBaseItemsWidth = itemsWidthBase + lastSlotTop.width;
          const potentialGaps = mandatorySpacing > 0 ? (base.slots.length + 2) : (base.slots.length);
          const potentialBaseTotalWidth = potentialBaseItemsWidth + (Math.max(0, potentialGaps) * base.effectiveSpacing);
          
          if (potentialBaseTotalWidth <= config.maxWidth) {
            top.slots.pop();
            base.slots.push(lastSlotTop);
            this.updateLayerDimensions(base, base.effectiveSpacing, mandatorySpacing > 0);
            if (top.slots.length === 0) {
              layers.splice(i + 1, 1);
            } else {
              this.updateLayerDimensions(top, top.effectiveSpacing, mandatorySpacing > 0);
            }
            engineeringNotes.push(`Nível ${i+1}: Item movido para base para garantir pirâmide.`);
          } else {
            errors.push(`BLOQUEIO DE SEGURANÇA: Base insuficiente para o Nível ${i+2}.`);
            stable = true;
          }
        }
      }
      attempts++;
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
      errors.push(`LIMITE DE ALTURA: ${totalHeight.toFixed(1)}cm excedido.`);
    }

    return {
      layers,
      totalWeight,
      totalHeight,
      maxWidthUsed,
      errors,
      warnings,
      engineeringNotes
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

  private static buildInitialLayers(pool: ProcessedSlot[], config: Config, spacing: number): Layer[] {
    let layers: Layer[] = [];
    let remainingPool = [...pool];
    const hasEnclausuramento = spacing > 0;

    while (remainingPool.length > 0) {
      let currentLayerSlots: ProcessedSlot[] = [];
      let currentItemsWidth = 0;
      let i = 0;

      while (i < remainingPool.length) {
        const slot = remainingPool[i];
        const nextItemsWidth = currentItemsWidth + slot.width;
        const nextTotalGaps = hasEnclausuramento ? (currentLayerSlots.length + 2) : (currentLayerSlots.length);
        const potentialTotalWidth = nextItemsWidth + (Math.max(0, nextTotalGaps) * spacing);
        
        const fitsWidth = potentialTotalWidth <= config.maxWidth;
        
        let fitsHeight = true;
        if (currentLayerSlots.length > 0) {
          const maxHeight = Math.max(...currentLayerSlots.map(s => s.height), slot.height);
          const minHeight = Math.min(...currentLayerSlots.map(s => s.height), slot.height);
          if (maxHeight - minHeight > this.MAX_SHIM_HEIGHT) fitsHeight = false;
        }

        if (fitsWidth && fitsHeight) {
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
        const item = remainingPool.shift()!;
        layers.push(this.createLayer(layers.length, [item], spacing));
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
    
    const heights = slots.map(s => s.height);
    const maxHeight = Math.max(...heights);
    const minHeight = Math.min(...heights);
    return { index, slots, totalWidth, effectiveSpacing: spacing, maxHeight, minHeight, heightDiff: maxHeight - minHeight,
      priority: slots.length > 0 ? Math.min(...slots.map(s => s.priority)) : 1
    };
  }
}
