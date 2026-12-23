import { def, tt } from '../lib/def';
import { r2 } from '../lib/calc/base';
import { sueldoNeto } from '../lib/calc/laboral';

const eu = (n: number) => `${n.toLocaleString('es-ES', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2, useGrouping: 'always' })} €`;

export default def({
  id: 'salario-minimo',
  anual: true,
  oficiales: [2027],
  campos: [
    { id: 'horas', tipo: 'numero', def: 40, min: 1, max: 40, paso: 0.5, etiqueta: tt('Horas semanales de tu contrato', 'Hores setmanals del teu contracte') },
    { id: 'mio', tipo: 'numero', def: 0, min: 0, paso: 10, sufijo: '€', etiqueta: tt('Tu salario bruto anual (opcional, para comprobarlo)', 'El teu salari brut anual (opcional, per comprovar-ho)') },
  ],
  calcular(v, { P }) {
    const S = P.laboral.smi;
    const k = v.horas / 40;
    const anual = S.anual * k;
    // Neto del SMI: contrato indefinido, una persona sin hijos ni discapacidad
    const neto = (pagas: 12 | 14) => sueldoNeto({ brutoAnual: anual, pagas, parcial: v.horas < 40 }, P);
    const n14 = neto(14);
    const avisos = [tt(`El SMI es de ${eu(S.mensual14)} al mes en 14 pagas a jornada completa. Las empleadas de hogar por horas cobran como mínimo ${eu(S.hora_empleo_hogar)} por hora trabajada.`, `El SMI és de ${eu(S.mensual14)} al mes en 14 pagues a jornada completa. Les treballadores de la llar per hores cobren com a mínim ${eu(S.hora_empleo_hogar)} per hora treballada.`)];
    if (v.mio > 0) avisos.unshift(v.mio + 0.005 >= anual ? tt('Tu salario cumple el salario mínimo para tu jornada.', 'El teu salari compleix el salari mínim per a la teva jornada.') : tt(`Cobras ${eu(r2(anual - v.mio))} al año menos del mínimo legal para tu jornada: reclama la diferencia.`, `Cobres ${eu(r2(anual - v.mio))} l’any menys del mínim legal per a la teva jornada: reclama la diferència.`));
    avisos.push(tt('El neto es para un contrato indefinido, sin hijos ni discapacidad. Con un contrato temporal de menos de un año te retienen al menos un 2 % de IRPF.', 'El net és per a un contracte indefinit, sense fills ni discapacitat. Amb un contracte temporal de menys d’un any et retenen com a mínim un 2 % d’IRPF.'));
    return {
      destacado: { e: tt('Salario mínimo anual para tu jornada', 'Salari mínim anual per a la teva jornada'), v: r2(anual) },
      secundarios: [{ e: tt('Al mes (14 pagas)', 'Al mes (14 pagues)'), v: r2(S.mensual14 * k) }, { e: tt('Al mes (12 pagas)', 'Al mes (12 pagues)'), v: r2(anual / 12) }],
      filas: [
        { e: tt('Neto al mes (12 pagas)', 'Net al mes (12 pagues)'), v: neto(12).netoOrdinaria, fuerte: true },
        { e: tt('Neto al mes (14 pagas)', 'Net al mes (14 pagues)'), v: n14.netoOrdinaria },
        { e: tt('Neto de cada paga extra (14 pagas)', 'Net de cada paga extra (14 pagues)'), v: n14.netoExtra },
        { e: tt('Neto al año', 'Net a l’any'), v: n14.netoAnual },
        { e: tt('Retención de IRPF', 'Retenció d’IRPF'), v: n14.ret.tipo, f: 'pct' },
        { e: tt('Por día', 'Per dia'), v: r2(S.diario * k) },
        { e: tt('Por hora (jornada de 1.792 h)', 'Per hora (jornada de 1.792 h)'), v: r2(S.anual / 1792) },
        { e: tt('Empleo de hogar, por hora', 'Treball de la llar, per hora'), v: S.hora_empleo_hogar },
        ...(S.eventuales_temporeros_jornada ? [{ e: tt('Eventuales y temporeros, por jornada', 'Eventuals i temporers, per jornada'), v: S.eventuales_temporeros_jornada }] : []),
      ],
      avisos,
    };
  },
});
