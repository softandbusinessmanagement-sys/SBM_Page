/* SBM TECH · MARKETING AI · Branding */
(function () {
  'use strict';
  const M = window.SBM_MKT;
  const { F, register, trim, mdTable, csv, esc, kpi, stamp } = M;

  register('generador-nombres', {
    label: 'Generador de nombres', short: 'Combinaciones de nombre por estilo, con recordatorio de verificación.', category: 'branding', icon: 'fa-tag',
    fields: [
      F('idea', 'Describe el negocio o producto', 'textarea', '', { required: true, full: true, rows: 2, placeholder: 'Ej: taller de reparación de computadoras para pequeñas empresas' }),
      F('palabras', 'Palabras clave o conceptos (separados por coma)', 'text', '', { full: true, placeholder: 'Ej: tecnología, confianza, Huancayo' }),
      F('estilo', 'Estilo del nombre', 'select', 'tecnologico', { options: [['tecnologico', 'Tecnológico'], ['andino', 'Andino / local'], ['minimalista', 'Minimalista'], ['clasico', 'Clásico / corporativo'], ['divertido', 'Cercano / divertido']] }),
      F('evitar', 'Palabras o sonidos a evitar', 'text', '', { full: true, placeholder: 'Ej: genérico, difícil de pronunciar, nombres de competidores' }),
    ],
    build(v) {
      const STOP = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'para', 'y', 'en', 'con', 'por', 'un', 'una', 'al', 'que', 'como', 'más', 'mas', 'tu', 'su']);
      const words = (s) => trim(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w));
      const cap = (w) => w ? w[0].toUpperCase() + w.slice(1) : w;
      const styles = {
        tecnologico: { label: 'Tecnológico', prefixes: ['Nexo', 'Neo', 'Data', 'Kode', 'Nova', 'Órbita'], suffixes: ['Tech', 'Lab', 'Sys', 'Cloud', 'Digital', 'Go'] },
        andino: { label: 'Andino / local', prefixes: ['Andes', 'Wari', 'Inka', 'Yaku', 'Sumaq', 'Pacha'], suffixes: ['Andes', 'Wasi', 'Kuna', 'Perú', 'Altiplano', 'Raymi'] },
        minimalista: { label: 'Minimalista', prefixes: ['Base', 'Norte', 'Punto', 'Uno', 'Simple', 'Claro'], suffixes: ['Studio', 'Co', 'Uno', 'Norte', 'Casa', 'Espacio'] },
        clasico: { label: 'Clásico / corporativo', prefixes: ['Casa', 'Grupo', 'Estudio', 'Hermanos', 'Corporación', 'Taller'], suffixes: ['Consultores', 'Servicios', '& Cía', 'Hermanos', 'Asociados', 'Perú'] },
        divertido: { label: 'Cercano / divertido', prefixes: ['Kusi', 'Chispa', 'Brillo', 'Salta', 'Riko', 'Wink'], suffixes: ['Lab', 'Club', 'Go', 'Plus', 'House', 'Time'] },
      };
      const style = styles[v.estilo] || styles.tecnologico;
      const baseWords = words(`${v.idea} ${v.palabras}`);
      if (!baseWords.length) throw new Error('Describe el negocio con al menos una palabra útil para generar nombres.');
      const avoid = words(v.evitar);
      const main = baseWords[0], second = baseWords[1];
      const found = [];
      const seen = new Set();
      const add = (name, construction) => {
        const clean = trim(name).replace(/\s+/g, ' ');
        if (clean.length < 3 || clean.length > 26) return;
        if (avoid.some((word) => clean.toLowerCase().includes(word))) return;
        if (seen.has(clean.toLowerCase())) return;
        seen.add(clean.toLowerCase());
        found.push({ name: clean, construction });
      };
      style.suffixes.forEach((suffix) => {
        add(`${cap(main)} ${suffix}`, `Palabra principal + sufijo ${style.label.toLowerCase()}`);
        add(`${style.prefixes[style.suffixes.indexOf(suffix) % style.prefixes.length]} ${cap(main)}`, 'Prefijo de estilo + palabra principal');
      });
      if (second) {
        add(`${cap(main)} ${cap(second)}`, 'Dos palabras tomadas de tu descripción');
        add(`${cap(second)} ${style.suffixes[0]}`, 'Segunda palabra + sufijo de estilo');
        add(`${style.prefixes[0]} ${cap(second)}`, 'Prefijo de estilo + segunda palabra');
      }
      const baseWordsExtra = baseWords.slice(2, 5);
      baseWordsExtra.forEach((word, i) => {
        add(`${cap(word)} ${style.suffixes[(i + 2) % style.suffixes.length]}`, 'Palabra clave adicional + sufijo de estilo');
      });
      const results = found.slice(0, 16);
      if (!results.length) throw new Error('No se generaron nombres con esas palabras. Prueba con otra descripción o elimina restricciones.');
      const rows = results.map((r) => [r.name, r.construction, 'Verificar disponibilidad']);
      const html = `<div class="sbm-table-wrap"><table class="sbm-table"><thead><tr><th>Nombre</th><th>Construcción</th><th>Siguiente paso</th></tr></thead><tbody>${rows.map((r) => `<tr><td><strong>${esc(r[0])}</strong></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table></div><p class="sbm-app-footer-note">Ideas locales. Antes de usar un nombre verifica marca registrada, dominio y disponibilidad en redes.</p>`;
      const text = [
        '# Ideas de nombre',
        `Estilo: ${style.label} · Basado en: ${trim(v.idea)}`,
        '',
        '> Sugerencias generadas localmente combinando palabras y estilos. No se verifica si el nombre existe, está registrado o tiene dominio disponible.',
        '',
        mdTable(['Nombre', 'Construcción', 'Siguiente paso'], rows),
        '',
        '## Antes de elegir',
        '- Busca el nombre en Indecopi (marcas) y en registros de dominios .pe y .com.',
        '- Revisa redes sociales, tiendas y buscadores para detectar usos existentes.',
        '- Pronúncialo en voz alta, escríbelo en un logo de prueba y pide opinión a personas de tu público.',
        '- Confirma que no induzca a error sobre el origen, tamaño o respaldo del negocio.',
        '- Consulta a un abogado antes de registrar una marca.',
        '',
        `Nota: ${stamp()}.`,
      ].join('\n');
      return {
        title: 'Ideas de nombre',
        text,
        html,
        csv: csv(['Nombre', 'Construcción', 'Siguiente paso'], rows),
        csvName: 'ideas-nombre.csv',
      };
    },
  });

  function hslToHex(h, s, l) {
    const hue = ((h % 360) + 360) % 360;
    const sat = Math.max(0, Math.min(100, s)) / 100;
    const light = Math.max(0, Math.min(100, l)) / 100;
    const c = (1 - Math.abs(2 * light - 1)) * sat;
    const x = c * (1 - Math.abs((hue / 60) % 2 - 1));
    const m = light - c / 2;
    let r = 0, g = 0, b = 0;
    if (hue < 60) { r = c; g = x; } else if (hue < 120) { r = x; g = c; } else if (hue < 180) { g = c; b = x; } else if (hue < 240) { g = x; b = c; } else if (hue < 300) { r = x; b = c; } else { r = c; b = x; }
    return `#${[r, g, b].map((value) => Math.round((value + m) * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  }

  register('identidad-visual', {
    label: 'Sugerencia de paleta', short: 'Genera una paleta con contraste, variables CSS y tipografía sugerida.', category: 'branding', icon: 'fa-palette',
    fields: [
      F('marca', 'Marca o proyecto', 'text', '', { required: true, placeholder: 'Ej: SBM TECH' }),
      F('personalidad', 'Personalidad de marca', 'select', 'confiable', { options: [['confiable', 'Confiable y profesional'], ['energetica', 'Enérgica y moderna'], ['elegante', 'Elegante y editorial'], ['cercana', 'Cercana y amable'], ['tecnica', 'Técnica y precisa']] }),
      F('colorBase', 'Color base', 'color', '#0E7490'),
      F('publico', 'Público objetivo (opcional)', 'text', '', { placeholder: 'Ej: pequeñas empresas' }),
      F('evitar', 'Colores o sensaciones a evitar (opcional)', 'text', '', { full: true, placeholder: 'Ej: rojo intenso, aspecto infantil' }),
    ],
    build(v) {
      const base = window.SBMToolLogic.convertColor(v.colorBase);
      const [h, s, l] = base.hsl;
      const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
      const shiftMap = { confiable: 160, energetica: 140, elegante: 35, cercana: 25, tecnica: 190 };
      const accentHue = h + (shiftMap[v.personalidad] || 160);
      const accentLight = clamp(l > 55 ? l - 12 : l + 10, 38, 62);
      const palette = [
        { role: 'Principal', name: 'Color de marca', hex: base.hex, uso: 'Marca, botones primarios y enlaces.' },
        { role: 'Profundo', name: 'Fondo oscuro', hex: hslToHex(h, clamp(s, 20, 65), 16), uso: 'Texto principal, encabezados y fondos oscuros.' },
        { role: 'Acento', name: 'Color de apoyo', hex: hslToHex(accentHue, clamp(s + 10, 45, 90), accentLight), uso: 'Llamadas a la acción secundarias, gráficos e íconos.' },
        { role: 'Suave', name: 'Fondo suave', hex: hslToHex(h, clamp(s, 25, 70), 92), uso: 'Fondos de secciones, tarjetas y avisos.' },
        { role: 'Neutro', name: 'Neutro de texto', hex: hslToHex(h, 12, 35), uso: 'Texto secundario, bordes y metadatos.' },
        { role: 'Fondo', name: 'Fondo claro', hex: hslToHex(h, 20, 98), uso: 'Fondo general en piezas claras e impresas.' },
      ];
      const white = '#FFFFFF', dark = '#0B1220';
      const ratio = (a, b) => Math.round(window.SBMToolLogic.contrastRatio(window.SBMToolLogic.convertColor(a).rgb, window.SBMToolLogic.convertColor(b).rgb) * 10) / 10;
      palette.forEach((color) => {
        color.whiteRatio = ratio(color.hex, white);
        color.darkRatio = ratio(color.hex, dark);
        color.text = color.whiteRatio >= color.darkRatio ? white : dark;
        color.best = Math.max(color.whiteRatio, color.darkRatio);
      });
      const principal = palette[0], profundo = palette[1], acento = palette[2], suave = palette[3], neutro = palette[4], fondo = palette[5];
      const typography = {
        confiable: 'Source Sans 3 o Inter para textos; Merriweather opcional para titulares. Máximo dos familias.',
        energetica: 'Poppins o Montserrat para titulares; Inter para textos. Usa mayúsculas con moderación.',
        elegante: 'Playfair Display o Lora para titulares; Source Sans 3 para textos. Prioriza espacios amplios.',
        cercana: 'Nunito o DM Sans para titulares y textos; evita una apariencia demasiado rígida.',
        tecnica: 'Inter o IBM Plex Sans para interfaz; JetBrains Mono solo para datos y códigos.',
      };
      const accentNote = acento.best < 4.5 ? `El acento ${acento.hex} no alcanza 4.5:1 con texto blanco ni oscuro (${acento.best.toFixed(1)}:1). Úsalo en superficies o íconos grandes, no en texto pequeño.` : `El acento ${acento.hex} alcanza ${acento.best.toFixed(1)}:1 con texto ${acento.text === white ? 'blanco' : 'oscuro'}.`;
      const principalNote = principal.best < 4.5 ? `El color principal necesita ajuste para texto pequeño; usa la variante profunda o cambia el tono.` : `Para botones principales, usa texto ${principal.text === white ? 'blanco' : 'oscuro'} sobre ${principal.hex} (${principal.best.toFixed(1)}:1).`;
      const swatchHtml = `<div class="sbm-grid-3">${palette.map((color) => `<div class="sbm-panel sbm-panel-soft" style="padding:.7rem">
        <div class="swatch-preview" style="min-height:74px;background:${color.hex};color:${color.text};border-color:${color.hex}">Aa</div>
        <strong style="display:block;margin-top:.45rem;font-size:.8rem">${esc(color.name)}</strong>
        <div style="color:var(--sbm-muted);font:.72rem var(--sbm-mono)">${color.hex}</div>
        <div style="color:var(--sbm-muted);font-size:.68rem;line-height:1.4">${esc(color.uso)}</div>
        <div style="margin-top:.3rem;font-size:.67rem;color:${color.best < 4.5 ? 'var(--sbm-amber)' : 'var(--sbm-green)'}">Contraste ${color.best.toFixed(1)}:1</div>
      </div>`).join('')}</div>`;
      const html = `${kpi([['Base', base.hex], ['Acento', acento.hex], ['Contraste principal', `${principal.best.toFixed(1)}:1`], ['Personalidad', v.personalidad || 'confiable']])}${swatchHtml}<p class="sbm-app-footer-note">Paleta de punto de partida generada localmente. Verifica contraste en textos reales, impresión y pantallas antes de adoptarla.</p>`;
      const css = [
        ':root {',
        `  --color-primario: ${principal.hex};`,
        `  --color-profundo: ${profundo.hex};`,
        `  --color-acento: ${acento.hex};`,
        `  --color-suave: ${suave.hex};`,
        `  --color-neutro: ${neutro.hex};`,
        `  --color-fondo: ${fondo.hex};`,
        `  --color-texto: ${profundo.hex};`,
        '  --color-texto-inverso: #FFFFFF;',
        '}',
      ].join('\n');
      const text = [
        `# Paleta inicial · ${trim(v.marca)}`,
        `Personalidad: ${v.personalidad || 'confiable'}${trim(v.publico) ? ` · Público: ${trim(v.publico)}` : ''} · Color base: ${base.hex}`,
        '',
        '> Punto de partida generado localmente. No verifica disponibilidad de colores registrados ni sustituye un manual de marca. Prueba la paleta en pantalla, impresión y con personas reales.',
        '',
        mdTable(['Rol', 'HEX', 'Uso', 'Contraste con blanco', 'Contraste con oscuro'], palette.map((color) => [color.name, color.hex, color.uso, `${color.whiteRatio.toFixed(1)}:1`, `${color.darkRatio.toFixed(1)}:1`])),
        '',
        '## Variables CSS',
        '```css',
        css,
        '```',
        '',
        '## Tipografía sugerida',
        typography[v.personalidad] || typography.confiable,
        '',
        '## Accesibilidad y uso',
        `- ${principalNote}`,
        `- ${accentNote}`,
        `- Texto secundario sobre fondo claro: usa ${neutro.hex} o ${profundo.hex}; verifica que el contraste final sea al menos 4.5:1.`,
        `- Proporción sugerida: 60% fondos neutros, 30% color principal o profundo, 10% acento.`,
        '- No uses el color como único medio para comunicar un estado; acompaña con texto o íconos.',
        '- Revisa cómo se ven los colores en impresión y en pantallas con brillo bajo.',
        trim(v.evitar) ? `- Evitar según tu indicación: ${trim(v.evitar)}. Confirma que la paleta no transmita esa sensación.` : '',
        '',
        `Nota: ${stamp()}.`,
      ].filter(Boolean).join('\n');
      return {
        title: `Paleta inicial · ${trim(v.marca)}`,
        text,
        html,
        csv: csv(['Rol', 'HEX', 'Uso', 'Contraste blanco', 'Contraste oscuro'], palette.map((color) => [color.name, color.hex, color.uso, `${color.whiteRatio.toFixed(1)}:1`, `${color.darkRatio.toFixed(1)}:1`])),
        csvName: 'paleta-marca.csv',
      };
    },
  });
})();
