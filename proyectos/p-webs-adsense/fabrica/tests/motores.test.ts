import { describe, it, expect } from 'vitest';
import { params } from '../src/lib/params';
import { cuotaEscala } from '../src/lib/calc/base';
import { cotizacion } from '../src/lib/calc/ss';
import { retencion, cuotaAnual, reduccionTrabajo } from '../src/lib/calc/irpf';
import { sueldoNeto, indemnizacion, paro, porcentajePension, jubilacion, cuotaAutonomos, finiquito } from '../src/lib/calc/laboral';
import { recargoExtemporaneo, factura, modelo303, modelo130 } from '../src/lib/calc/fiscal';

const P = params('es', 2026);
const P27 = params('es', 2027);

describe('escalas', () => {
  it('escala estatal: cuota hasta 60.000 €', () => {
    // 12450*9.5% + 7750*12% + 15000*15% + 24800*18.5% = 1182.75+930+2250+4588 = 8950.75
    expect(cuotaEscala(60000, P.fiscal.irpf.escala_estatal)).toBeCloseTo(8950.75, 2);
  });
  it('Cataluña: cuota en 175.000 € coincide con la AEAT (36.415 €)', () => {
    expect(cuotaEscala(175000, P.fiscal.irpf.escalas_autonomicas.CT.escala)).toBeCloseTo(36415, 0);
  });
});

describe('Seguridad Social', () => {
  it('trabajador indefinido 2026: 6,50 %', () => {
    const r = cotizacion({ brutoAnual: 30000 }, P.laboral);
    expect(r.trabajador.tipo).toBeCloseTo(6.5, 2);
    expect(r.trabajador.mensual).toBeCloseTo(2500 * 0.065, 2);
  });
  it('base mínima y máxima', () => {
    expect(cotizacion({ brutoAnual: 10000 }, P.laboral).base).toBe(1424.4);
    expect(cotizacion({ brutoAnual: 90000 }, P.laboral).base).toBe(5101.2);
    expect(cotizacion({ brutoAnual: 90000 }, P.laboral).trabajador.solidaridadMensual).toBeGreaterThan(0);
  });
  it('MEI 2027 sube al 0,17 % del trabajador', () => {
    expect(cotizacion({ brutoAnual: 30000 }, P27.laboral).trabajador.tipo).toBeCloseTo(6.52, 2);
  });
});

describe('IRPF', () => {
  it('reducción por rendimientos del trabajo', () => {
    expect(reduccionTrabajo(14000, P.fiscal)).toBe(7302);
    expect(reduccionTrabajo(30000, P.fiscal)).toBe(0);
    expect(reduccionTrabajo(19747.5, P.fiscal)).toBeCloseTo(0, 0);
  });
  it('el SMI 2026 soporta unos 37 € de retención por paga (límite del 43 %), recuperables en la renta', () => {
    const ss = cotizacion({ brutoAnual: 17094 }, P.laboral).trabajador.anual;
    const r = retencion({ brutoAnual: 17094, ssAnual: ss }, P.fiscal);
    expect(r.limite43).toBe(true);
    expect(r.importe / 14).toBeGreaterThan(35);
    expect(r.importe / 14).toBeLessThan(39);
    expect(retencion({ brutoAnual: 15000, ssAnual: 975 }, P.fiscal).tipo).toBe(0);
  });
  it('30.000 € soltero sin hijos: retención entre 14 % y 17 %', () => {
    const ss = cotizacion({ brutoAnual: 30000 }, P.laboral).trabajador.anual;
    const r = retencion({ brutoAnual: 30000, ssAnual: ss }, P.fiscal);
    expect(r.tipo).toBeGreaterThan(14);
    expect(r.tipo).toBeLessThan(17);
  });
  it('los hijos bajan la retención', () => {
    const ss = cotizacion({ brutoAnual: 30000 }, P.laboral).trabajador.anual;
    const a = retencion({ brutoAnual: 30000, ssAnual: ss }, P.fiscal).tipo;
    const b = retencion({ brutoAnual: 30000, ssAnual: ss, hijos: 2 }, P.fiscal).tipo;
    expect(b).toBeLessThan(a);
  });
  it('cuota anual: Madrid paga menos que Cataluña a 40.000 €', () => {
    const md = cuotaAnual({ baseGeneral: 36000, ccaa: 'MD' }, P.fiscal).total;
    const ct = cuotaAnual({ baseGeneral: 36000, ccaa: 'CT' }, P.fiscal).total;
    expect(md).toBeLessThan(ct);
  });
  it('Ceuta y Melilla: bonificación del 60 %', () => {
    const ce = cuotaAnual({ baseGeneral: 30000, ccaa: 'CE_ML' }, P.fiscal).total;
    const cm = cuotaAnual({ baseGeneral: 30000, ccaa: 'CM' }, P.fiscal).total;
    expect(ce).toBeLessThan(cm * 0.45);
  });
  it('quien cobra el SMI no paga IRPF en la renta (deducción RDL 5/2026)', () => {
    const r = sueldoNeto({ brutoAnual: 17094, pagas: 14, ccaa: 'CT' }, P);
    expect(r.renta!.cuota).toBe(0);
  });
});

describe('neto', () => {
  it('neto coherente: bruto = neto + SS + IRPF', () => {
    const r = sueldoNeto({ brutoAnual: 35000, pagas: 14, ccaa: 'CT' }, P);
    expect(r.netoAnual + r.ss.trabajador.anual + r.ret.importe).toBeCloseTo(35000, 1);
    expect(r.netoOrdinaria * 12 + r.netoExtra * 2).toBeCloseTo(r.netoAnual, 0);
  });
});

describe('laboral', () => {
  it('despido improcedente 10 años exactos: 330 días', () => {
    const r = indemnizacion({ inicio: '2014-01-01', fin: '2023-12-31', brutoAnual: 36500, tipo: 'improcedente' }, P.laboral);
    expect(r.dias).toBeCloseTo(330, 1);
    expect(r.importe).toBeCloseTo(33000, 0);
  });
  it('despido improcedente con tramo anterior a 2012', () => {
    const r = indemnizacion({ inicio: '2002-02-12', fin: '2026-02-11', brutoAnual: 36500, tipo: 'improcedente' }, P.laboral);
    expect(r.tramos.length).toBe(2);
    expect(r.dias).toBeLessThanOrEqual(1260);
    expect(r.dias).toBeGreaterThanOrEqual(720);
  });
  it('objetivo con tope de 12 mensualidades', () => {
    const r = indemnizacion({ inicio: '2000-01-01', fin: '2026-01-01', brutoAnual: 36500, tipo: 'objetivo' }, P.laboral);
    expect(r.dias).toBe(360);
  });
  it('paro: 1.100 días → 360 días de prestación', () => {
    const r = paro({ diasCotizados: 1100, baseMensual: 1900, hijos: 0 }, P.laboral);
    expect(r.duracion).toBe(360);
    expect(r.periodos[0].mensualBruto).toBeCloseTo(1225, 0); // 70 % de 1.900 = 1.330 → tope 1.225
  });
  it('pensión: 37 años en 2027 = 100 %', () => {
    expect(porcentajePension(37 * 12, P27.laboral)).toBe(100);
    expect(porcentajePension(15 * 12, P27.laboral)).toBe(50);
  });
  it('jubilación: nacido en 1962 con 30 años cotizados → 67 años', () => {
    const r = jubilacion({ nacimiento: '1962-03-10', cotizadoMeses: 360, fechaCotizado: '2026-10-28', sigueCotizando: false });
    expect(r.edadAnios).toBe(67);
  });
  it('jubilación: con 40 años cotizados → 65', () => {
    expect(jubilacion({ nacimiento: '1962-03-10', cotizadoMeses: 480, fechaCotizado: '2026-10-28', sigueCotizando: false }).edadAnios).toBe(65);
  });
  it('autónomos: tramo 1 = 205,88 €', () => {
    expect(cuotaAutonomos({ rendimientoAnual: 6000 }, P.laboral).cuota).toBeCloseTo(205.88, 2);
  });
  it('finiquito sin pagas pendientes en 12 pagas', () => {
    const r = finiquito({ salarioMensual: 1500, pagas: 12, inicioContrato: '2025-01-01', fin: '2026-06-30', vacacionesDisfrutadas: 10 }, P.laboral);
    expect(r.extras.length).toBe(0);
    expect(r.vacacionesPendientes).toBeCloseTo(30 * 181 / 365 - 10, 1);
  });
});

describe('fiscal', () => {
  it('factura 1.000 € con 21 % IVA y 15 % retención = 1.060 €', () => {
    expect(factura({ base: 1000, tipoIva: 21, retencion: 15, recargo: false }, P.fiscal).total).toBe(1060);
  });
  it('303', () => {
    expect(modelo303({ ventas: [{ base: 10000, tipo: 21 }], soportado: 500, compensar: 0, trimestre: 1 }).resultado).toBe(1600);
  });
  it('recargo: 3 meses completos = 4 %', () => {
    const r = recargoExtemporaneo({ cuota: 1000, finPlazo: '2026-01-30', presentacion: '2026-05-15', reduccion: false }, P.fiscal);
    expect(r.pct).toBe(4);
  });
});

// Cifras publicadas en el BOE hasta el 23/12/2026 (RD 1013/2026 y RDL 38, 43 y 46/2026)
describe('parámetros de 2027', () => {
  const S = P27.laboral.smi;
  const hacia = (b: number, extra = {}) => sueldoNeto({ brutoAnual: b, pagas: 14, ...extra }, P27);
  it('SMI: 1.286 × 14 = 18.004 € y sube un 5,3 %', () => {
    expect(S.mensual14 * 14).toBe(18004);
    expect(S.anual).toBe(18004);
    expect((S.mensual14 / P.laboral.smi.mensual14 - 1) * 100).toBeCloseTo(5.32, 2);
    expect([S.diario, S.hora_empleo_hogar, S.eventuales_temporeros_jornada]).toEqual([42.87, 10.06, 60.88]);
  });
  it('el SMI no lleva retención: la rebaja es justo su cuota', () => {
    const n = hacia(18004);
    // SS = 18.004 × 6,52 % = 1.173,86; reducción = 7.302 − 1,75 × (16.830,14 − 14.852) = 3.840,26
    // cuota = (18.004 − 1.173,86 − 2.000 − 3.840,26 − 5.550) × 19 % = 1.033,58
    expect(n.ret.minoracion).toBeCloseTo(1033.58, 1);
    expect(n.ret.tipo).toBe(0);
    expect(n.netoAnual).toBeCloseTo(16830.14, 2);
    expect(n.netoOrdinaria).toBeCloseTo(1188.18, 2);
    expect(n.netoExtra).toBe(1286);
  });
  it('20.000 €: la rebaja se resta antes del límite del 43 % (7,04 %)', () => {
    const n = hacia(20000);
    expect(n.ret.minoracion).toBeCloseTo(1033.58 - 0.2 * (20000 - 18004), 2);
    expect(n.ret.tipo).toBeCloseTo(7.04, 2);
    expect(sueldoNeto({ brutoAnual: 20000, pagas: 14 }, P).ret.minoracion).toBe(0);
  });
  it('desde 23.171,89 € no hay rebaja, y el temporal conserva el 2 % mínimo', () => {
    expect(hacia(23172).ret.minoracion).toBe(0);
    expect(hacia(18004, { contrato: 'temporal' }).ret.tipo).toBe(2);
  });
  it('bases del proyecto de orden, tramos de autónomos y pensión máxima', () => {
    expect(cotizacion({ brutoAnual: 90000 }, P27.laboral).base).toBe(5341.2);
    expect(cotizacion({ brutoAnual: 10000 }, P27.laboral).base).toBe(1500.3);
    const t = P27.laboral.autonomos.tramos;
    expect(t[0].base_min * P27.laboral.autonomos.tipo_total_pct / 100).toBeCloseTo(206.53, 2);
    expect(t.filter((x: any) => x.base_max === 5341.2)).toHaveLength(2);
    expect(P27.laboral.jubilacion.pension_maxima_mensual * 14).toBe(48734);
  });
  it('modelo 130: 19 % en 2027, 20 % desde 250.000 € de cifra de negocios y en 2026', () => {
    const e = { ingresosAcum: 30000, gastosAcum: 9000, retencionesAcum: 0, pagosAnteriores: 0, trimestre: 3, rendAnterior: 20000 };
    expect(modelo130(e, P27.fiscal).pago).toBe(3990);
    expect(modelo130({ ...e, cifraAlta: true }, P27.fiscal).pago).toBe(4200);
    expect(modelo130(e, P.fiscal).pago).toBe(4200);
  });
  it('Verifactu en 2028 y gastos de difícil justificación: 10 % solo en 2026', () => {
    for (const F of [P.fiscal, P27.fiscal]) expect([F.verifactu.sociedades_desde, F.verifactu.resto_desde]).toEqual(['2028-10-06', '2028-10-06']);
    const d = (F: any) => [F.estimacion_directa_simplificada.gastos_dificil_justificacion_pct, F.estimacion_directa_simplificada.limite_euros];
    expect(d(P.fiscal)).toEqual([10, 3000]);
    expect(d(P27.fiscal)).toEqual([5, 2000]);
  });
});
