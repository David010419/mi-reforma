'use strict';
/* =========================================================
   Editor de planos (SVG). Unidades del mundo: centímetros.
   ========================================================= */
const Plan = (() => {
  const THEMES = {
    paper: {
      label: 'Papel', bg: '#fbfaf7', grid: '#ece8df', gridMajor: '#d9d3c5', wall: '#22262d', wallFill: '#555c68', wallNew: '#e8590c', wallDemo: '#d4a000',
      text: '#1f2937', dim: '#0b6bcb', sel: '#f97316', furn: '#5b6170', furnFill: '#ffffff', opening: '#22262d', glass: '#dbeafe', roomOpacity: 0.45,
    },
    blueprint: {
      label: 'Blueprint', bg: '#0e2a4b', grid: '#15375f', gridMajor: '#1f4877', wall: '#e8f1ff', wallFill: '#9fc0ea', wallNew: '#ffb066', wallDemo: '#ffd75e',
      text: '#eaf3ff', dim: '#7fd6ff', sel: '#ffb020', furn: '#cfe2ff', furnFill: '#123660', opening: '#e8f1ff', glass: '#1f5a94', roomOpacity: 0.16,
    },
    dark: {
      label: 'Oscuro', bg: '#14171d', grid: '#1d2129', gridMajor: '#272c36', wall: '#e5e7eb', wallFill: '#8b93a3', wallNew: '#fb8c3c', wallDemo: '#eab308',
      text: '#e5e7eb', dim: '#60a5fa', sel: '#f97316', furn: '#aab2c0', furnFill: '#1c2029', opening: '#e5e7eb', glass: '#1e3a5f', roomOpacity: 0.18,
    },
  };
  const ROOM_COLORS = ['#fde68a', '#bfdbfe', '#bbf7d0', '#fbcfe8', '#ddd6fe', '#fed7aa', '#a5f3fc', '#e5e7eb', '#fecaca', '#d9f99d'];
  const SYM_GROUPS = {
    elec: { label: 'Iluminación y electricidad', color: '#f59e0b' },
    fonta: { label: 'Fontanería y agua', color: '#0ea5e9' },
    clima: { label: 'Aire acondicionado y conductos', color: '#ef4444' },
    domo: { label: 'Domótica y control', color: '#8b5cf6' },
  };
  const SYMBOLS = {
    enchufe: { label: 'Enchufe', group: 'elec', g: 'E', h: 30, wall: true },
    enchufe2: { label: 'Enchufe doble', group: 'elec', g: 'E2', h: 30, wall: true },
    enchufeEnc: { label: 'Enchufe encimera', group: 'elec', g: 'EC', h: 110, wall: true },
    enchufeUsb: { label: 'Enchufe con USB', group: 'elec', g: 'U', h: 30, wall: true },
    interruptor: { label: 'Interruptor', group: 'elec', g: 'I', h: 110, wall: true },
    conmutador: { label: 'Conmutador', group: 'elec', g: 'C', h: 110, wall: true },
    luz: { label: 'Punto de luz (techo)', group: 'elec', g: '', h: 260, wall: false },
    foco: { label: 'Foco empotrado', group: 'elec', g: '•', h: 260, wall: false },
    tiraLed: { label: 'Tira LED / foseado', group: 'elec', g: 'LD', h: 255, wall: false },
    aplique: { label: 'Aplique de pared', group: 'elec', g: 'A', h: 180, wall: true },
    tv: { label: 'Toma TV', group: 'elec', g: 'TV', h: 30, wall: true },
    red: { label: 'Toma red / datos', group: 'elec', g: 'RJ', h: 30, wall: true },
    cuadro: { label: 'Cuadro eléctrico', group: 'elec', g: 'CE', h: 180, wall: true },
    montanteElec: { label: 'Montante vertical eléctrico / datos', group: 'elec', g: 'MV', h: 250, wall: false, riser: true },
    timbre: { label: 'Timbre / portero', group: 'elec', g: 'P', h: 150, wall: true },
    aguaFria: { label: 'Toma agua fría', group: 'fonta', g: 'AF', h: 55, wall: true },
    aguaCaliente: { label: 'Toma agua caliente', group: 'fonta', g: 'AC', h: 55, wall: true },
    desague: { label: 'Desagüe / bote sifónico', group: 'fonta', g: 'D', h: 0, wall: false },
    bajanteFecal: { label: 'Bajante vertical fecales (Ø110)', group: 'fonta', g: 'BF', h: 250, wall: false, riser: true },
    bajantePluv: { label: 'Bajante vertical pluviales (Ø110)', group: 'fonta', g: 'BP', h: 250, wall: false, riser: true },
    montanteAgua: { label: 'Montante vertical agua (AF/AC)', group: 'fonta', g: 'MA', h: 250, wall: false, riser: true },
    arqueta: { label: 'Arqueta de registro en suelo', group: 'fonta', g: 'AR', h: 10, wall: false, manhole: true },
    llave: { label: 'Llave de paso', group: 'fonta', g: 'LL', h: 40, wall: true },
    gas: { label: 'Toma de gas', group: 'fonta', g: 'G', h: 50, wall: true },
    calentador: { label: 'Termo / aerotermia', group: 'fonta', g: 'K', h: 150, wall: true },
    maqInt: { label: 'Máquina interior AA (conductos)', group: 'clima', g: 'MI', h: 245, wall: false },
    maqExt: { label: 'Máquina exterior AA (condensadora)', group: 'clima', g: 'ME', h: 100, wall: true },
    montanteClima: { label: 'Patinejo / subida vertical AA', group: 'clima', g: 'PA', h: 250, wall: false, riser: true },
    rejImp: { label: 'Rejilla de impulsión', group: 'clima', g: 'RI', h: 240, wall: true },
    rejRet: { label: 'Rejilla de retorno', group: 'clima', g: 'RR', h: 240, wall: false },
    compuerta: { label: 'Compuerta motorizada (Airzone)', group: 'clima', g: 'AZ', h: 245, wall: false },
    mandoCentral: { label: 'Mando centralizado AA', group: 'clima', g: 'MC', h: 150, wall: true },
    termostatoZona: { label: 'Termostato de zona', group: 'clima', g: 'TZ', h: 150, wall: true },
    aire: { label: 'Split AA pared', group: 'clima', g: 'AA', h: 220, wall: true },
    radiador: { label: 'Radiador', group: 'clima', g: 'R', h: 15, wall: true },
    termostato: { label: 'Termostato general', group: 'clima', g: 'T', h: 150, wall: true },
    extractor: { label: 'Extracción / ventilación', group: 'clima', g: 'V', h: 240, wall: false },
    detector: { label: 'Detector humo', group: 'clima', g: 'DH', h: 260, wall: false },
    domotica: { label: 'Central / Hub domótica', group: 'domo', g: 'DM', h: 150, wall: true },
    persiana: { label: 'Módulo / pulsador persiana eléc.', group: 'domo', g: 'PE', h: 110, wall: true },
    motorGaraje: { label: 'Motor puerta garaje', group: 'domo', g: 'MG', h: 240, wall: false },
    cargadorEV: { label: 'Cargador coche eléctrico', group: 'domo', g: 'EV', h: 120, wall: true },
    camara: { label: 'Cámara seguridad', group: 'domo', g: 'CM', h: 240, wall: true },
    sensorPres: { label: 'Sensor presencia / movimiento', group: 'domo', g: 'SP', h: 250, wall: false },
    videoportero: { label: 'Videoportero / pantalla control', group: 'domo', g: 'VP', h: 150, wall: true },
    wifi: { label: 'Punto acceso WiFi techo', group: 'domo', g: 'WF', h: 255, wall: false },
  };
  const DUCT_ROUTES = {
    techo: { label: 'Por techo / falso techo', short: 'Techo', z: 242 },
    suelo: { label: 'Por suelo / solera', short: 'Suelo', z: 5 },
    pared: { label: 'Por pared / roza', short: 'Pared', z: 110 },
  };
  const DUCT_VIS = {
    empotrado: 'Empotrado / oculto en obra (solo vista técnica)',
    visto: 'Visto / en superficie (visible en 3D)',
    oculto: 'No mostrar (ocultar en el plano)',
  };
  const DUCT_KINDS = {
    impulsion: { label: 'Conducto impulsión AA', group: 'clima', color: '#06b6d4', w: 26, h: 242, route: 'techo', dash: '' },
    retorno: { label: 'Conducto retorno AA', group: 'clima', color: '#10b981', w: 26, h: 242, route: 'techo', dash: '8 5' },
    tuboClima: { label: 'Línea frigorífica AA (cobre)', group: 'clima', color: '#0ea5e9', w: 6, h: 242, route: 'techo', dash: '6 3' },
    fria: { label: 'Tubería agua fría', group: 'fonta', color: '#0284c7', w: 5, h: 6, route: 'suelo', dash: '' },
    caliente: { label: 'Tubería agua caliente', group: 'fonta', color: '#ef4444', w: 5, h: 8, route: 'suelo', dash: '' },
    desague: { label: 'Tubería desagüe', group: 'fonta', color: '#64748b', w: 10, h: 4, route: 'suelo', dash: '6 4' },
    elec: { label: 'Línea iluminación / eléctrica', group: 'elec', color: '#f59e0b', w: 4, h: 245, route: 'techo', dash: '5 4' },
    domo: { label: 'Bus / cableado domótica', group: 'domo', color: '#8b5cf6', w: 4, h: 240, route: 'techo', dash: '3 4' },
    datos: { label: 'Cable red Ethernet / TV', group: 'domo', color: '#6366f1', w: 4, h: 6, route: 'suelo', dash: '2 4' },
  };
  const inferDuctRoute = (d) => d.route || ((d.height ?? (DUCT_KINDS[d.kind]?.h ?? 240)) <= 35 ? 'suelo' : (d.height ?? 240) >= 195 ? 'techo' : 'pared');
  const VIEW_PRESETS = {
    todo: { label: 'Vista: Todo', layers: { rooms: true, walls: true, openings: true, furn: true, elec: true, fonta: true, clima: true, domo: true, dims: true, text: true, pins: true } },
    distribucion: { label: 'Vista: Distribución y muebles', layers: { rooms: true, walls: true, openings: true, furn: true, elec: false, fonta: false, clima: false, domo: false, dims: true, text: true, pins: true } },
    clima: { label: 'Vista: Aire Acondicionado (conductos)', layers: { rooms: true, walls: true, openings: true, furn: false, elec: false, fonta: false, clima: true, domo: false, dims: true, text: true, pins: false } },
    elec: { label: 'Vista: Iluminación y Electricidad', layers: { rooms: true, walls: true, openings: true, furn: false, elec: true, fonta: false, clima: false, domo: false, dims: true, text: true, pins: false } },
    fonta: { label: 'Vista: Fontanería y Agua', layers: { rooms: true, walls: true, openings: true, furn: false, elec: false, fonta: true, clima: false, domo: false, dims: true, text: true, pins: false } },
    domo: { label: 'Vista: Domótica y Control', layers: { rooms: true, walls: true, openings: true, furn: false, elec: false, fonta: false, clima: false, domo: true, dims: true, text: true, pins: false } },
  };
  const FURN_CATS = [
    { id: 'all', label: 'Todos', ic: 'layers' },
    { id: 'salon', label: 'Salón y TV', ic: 'sofa' },
    { id: 'iluminacion', label: 'Iluminación', ic: 'hint' },
    { id: 'dormitorio', label: 'Dormitorio y armarios', ic: 'home' },
    { id: 'cocina', label: 'Cocina', ic: 'layers' },
    { id: 'bano', label: 'Baño y ducha', ic: 'drop' },
    { id: 'estructura', label: 'Estructura', ic: 'wall' },
    { id: 'exterior', label: 'Exterior y garaje', ic: 'tree' },
  ];
  let furnCat = 'all', furnQuery = '';
  const FURN = [
    { kind: 'cama', name: 'Cama 180', w: 180, h: 200, cat: 'dormitorio' }, { kind: 'cama', name: 'Cama 150', w: 150, h: 200, cat: 'dormitorio' }, { kind: 'cama', name: 'Cama 135', w: 135, h: 190, cat: 'dormitorio' }, { kind: 'cama', name: 'Cama 90', w: 90, h: 190, cat: 'dormitorio' },
    { kind: 'cabecero', name: 'Cabecero tapizado / listones', w: 190, h: 9, h3d: 115, z0: 0, frontColor: '#d6cfc4', cat: 'dormitorio' },
    { kind: 'cuna', name: 'Cuna', w: 70, h: 130, cat: 'dormitorio' }, { kind: 'mesita', name: 'Mesita de noche', w: 48, h: 40, h3d: 52, cat: 'dormitorio' }, { kind: 'comoda', name: 'Cómoda cajonera', w: 110, h: 48, h3d: 82, cat: 'dormitorio' }, { kind: 'tocador', name: 'Tocador con espejo', w: 100, h: 45, h3d: 76, cat: 'dormitorio' },
    { kind: 'armario', name: 'Armario puertas abatibles', w: 180, h: 60, h3d: 235, doorType: 'abatible', doorFinish: 'liso', frontColor: '#f8fafc', cat: 'dormitorio' },
    { kind: 'armarioCorredera', name: 'Armario puertas correderas', w: 200, h: 62, h3d: 235, doorType: 'corredera', doorFinish: 'espejo', frontColor: '#f1f5f9', cat: 'dormitorio' },
    { kind: 'armarioVitrina', name: 'Armario vitrina cristal + LED', w: 180, h: 60, h3d: 235, doorType: 'abatible', doorFinish: 'cristalAhumado', innerLed: true, frontColor: '#1e293b', cat: 'dormitorio' },
    { kind: 'vestidor', name: 'Vestidor abierto / modular', w: 240, h: 60, h3d: 235, doorType: 'abierto', doorFinish: 'madera', frontColor: '#c8a97e', cat: 'dormitorio' },
    { kind: 'zapatero', name: 'Zapatero / Recibidor', w: 100, h: 32, h3d: 95, doorType: 'abatible', doorFinish: 'liso', frontColor: '#f1ede6', cat: 'dormitorio' },
    { kind: 'escritorio', name: 'Escritorio', w: 130, h: 60, h3d: 75, cat: 'dormitorio' }, { kind: 'sillaOficina', name: 'Silla oficina ergonómica', w: 58, h: 58, h3d: 92, cat: 'dormitorio' },
    { kind: 'sofa', name: 'Sofá 3 plazas', w: 220, h: 95, h3d: 80, cat: 'salon' }, { kind: 'sofaL', name: 'Sofá chaise longue', w: 280, h: 165, h3d: 80, cat: 'salon' }, { kind: 'sillonRelax', name: 'Butaca / Sillón diseño', w: 82, h: 84, h3d: 82, cat: 'salon' }, { kind: 'puff', name: 'Puff / Reposapiés', w: 55, h: 55, h3d: 42, cat: 'salon' },
    { kind: 'mesaCentro', name: 'Mesa de centro', w: 115, h: 62, h3d: 40, cat: 'salon' }, { kind: 'alfombra', name: 'Alfombra salón', w: 250, h: 180, h3d: 2, cat: 'salon' },
    { kind: 'tv', name: 'Mueble TV + Televisor', w: 190, h: 42, h3d: 48, tvInches: 65, tvScreen: 'ambiente', ambilight: true, cat: 'salon' },
    { kind: 'muebleTvBajo', name: 'Mueble TV bajo (sin tele)', w: 200, h: 40, h3d: 42, z0: 15, doorType: 'abatible', doorFinish: 'alistonado', frontColor: '#c8a97e', cat: 'salon' },
    { kind: 'tvPared', name: 'TV colgada pared 65"', w: 145, h: 7, h3d: 83, z0: 105, tvScreen: 'ambiente', ambilight: true, cat: 'salon' },
    { kind: 'tvPared', name: 'TV colgada pared 55"', w: 123, h: 7, h3d: 71, z0: 110, tvScreen: 'ambiente', ambilight: false, cat: 'salon' },
    { kind: 'tvPared', name: 'TV colgada XXL 75"', w: 168, h: 7, h3d: 96, z0: 100, tvScreen: 'cine', ambilight: true, cat: 'salon' },
    { kind: 'tvPeana', name: 'TV sobre peana (sobre mueble)', w: 124, h: 22, h3d: 76, z0: 50, autoOnTop: true, tvScreen: 'cine', cat: 'salon' },
    { kind: 'proyectorPantalla', name: 'Pantalla proyector cine', w: 220, h: 10, h3d: 125, z0: 95, tvScreen: 'cine', cat: 'salon' },
    { kind: 'alistonado', name: 'Panel pared alistonado madera', w: 180, h: 5, h3d: 250, z0: 0, frontColor: '#b98b56', cat: 'salon' },
    { kind: 'aparador', name: 'Aparador / Buffet', w: 160, h: 44, h3d: 82, doorType: 'abatible', doorFinish: 'alistonado', frontColor: '#c8a97e', cat: 'salon' },
    { kind: 'estanteria', name: 'Estantería librería', w: 140, h: 35, h3d: 190, cat: 'salon' }, { kind: 'chimenea', name: 'Chimenea / Bioetanol', w: 120, h: 45, h3d: 95, cat: 'salon' },
    { kind: 'mesa', name: 'Mesa comedor', w: 180, h: 92, h3d: 76, cat: 'salon' }, { kind: 'mesaRedonda', name: 'Mesa comedor redonda', w: 120, h: 120, h3d: 76, cat: 'salon' },
    { kind: 'silla', name: 'Silla comedor', w: 46, h: 48, h3d: 82, cat: 'salon' }, { kind: 'taburete', name: 'Taburete alto isla/barra', w: 40, h: 40, h3d: 65, cat: 'salon' },
    { kind: 'lamparaColgante', name: 'Lámpara colgante lineal (isla/mesa)', w: 105, h: 18, h3d: 75, z0: 172, lightTemp: '2700', frontColor: '#18181b', cat: 'iluminacion' },
    { kind: 'lamparaGlobo', name: 'Lámpara colgante esferas cristal', w: 55, h: 55, h3d: 78, z0: 170, lightTemp: '2700', frontColor: '#d4af37', cat: 'iluminacion' },
    { kind: 'lamparaArana', name: 'Lámpara techo anillos LED', w: 78, h: 78, h3d: 42, z0: 205, lightTemp: '3000', frontColor: '#18181b', cat: 'iluminacion' },
    { kind: 'ventiladorTecho', name: 'Ventilador techo con luz LED', w: 122, h: 122, h3d: 34, z0: 214, lightTemp: '3000', frontColor: '#c8a97e', cat: 'iluminacion' },
    { kind: 'carrilMagnetico', name: 'Carril magnético techo + focos', w: 180, h: 8, h3d: 7, z0: 243, lightTemp: '3000', frontColor: '#18181b', cat: 'iluminacion' },
    { kind: 'lamparaPie', name: 'Lámpara de pie salón', w: 42, h: 42, h3d: 165, z0: 0, lightTemp: '2700', frontColor: '#18181b', cat: 'iluminacion' },
    { kind: 'lamparaArco', name: 'Lámpara de arco sobre sofá', w: 115, h: 42, h3d: 195, z0: 0, lightTemp: '2700', frontColor: '#cbd5e1', cat: 'iluminacion' },
    { kind: 'lamparaSobremesa', name: 'Lámpara mesita / sobremesa', w: 28, h: 28, h3d: 42, z0: 52, autoOnTop: true, lightTemp: '2700', frontColor: '#f8fafc', cat: 'iluminacion' },
    { kind: 'balizaSuelo', name: 'Baliza LED jardín / paso', w: 22, h: 22, h3d: 65, z0: 0, ext: true, lightTemp: '3000', frontColor: '#1e293b', cat: 'iluminacion' },
    { kind: 'moduloCocina', name: 'Módulo cocina a medida', w: 80, h: 60, h3d: 85, z0: 0, plinth: 10, handleType: 'gola', frontColor: '#f1ede6', cat: 'cocina', sections: [{ id: 's1', kind: 'cacerolero', h: 35, anim: true, cutlery: false }, { id: 's2', kind: 'cajon', h: 25, anim: true, cutlery: false }, { id: 's3', kind: 'cubertero', h: 15, anim: true, cutlery: true }] },
    { kind: 'encimera', name: 'Encimera', w: 240, h: 60, cat: 'cocina' }, { kind: 'fregadero', name: 'Fregadero', w: 80, h: 60, cat: 'cocina' }, { kind: 'placa', name: 'Placa cocción', w: 60, h: 60, cat: 'cocina' },
    { kind: 'muebleBajo', name: 'Mueble bajo cocina', w: 60, h: 60, cat: 'cocina' }, { kind: 'muebleCajon', name: 'Cajonero cocina', w: 80, h: 60, cat: 'cocina' }, { kind: 'muebleRincon', name: 'Rincón cocina', w: 90, h: 90, cat: 'cocina' },
    { kind: 'muebleAlto', name: 'Mueble alto colgado', w: 80, h: 35, z0: 145, h3d: 70, cat: 'cocina' }, { kind: 'campana', name: 'Campana extractora', w: 90, h: 50, z0: 155, h3d: 45, cat: 'cocina' },
    { kind: 'nevera', name: 'Frigorífico', w: 70, h: 65, cat: 'cocina' }, { kind: 'horno', name: 'Columna horno', w: 60, h: 60, cat: 'cocina' }, { kind: 'microondas', name: 'Columna horno+micro', w: 60, h: 60, h3d: 215, cat: 'cocina' },
    { kind: 'despensa', name: 'Columna despensa', w: 60, h: 60, h3d: 215, cat: 'cocina' }, { kind: 'vinoteca', name: 'Vinoteca', w: 60, h: 60, cat: 'cocina' }, { kind: 'lavavajillas', name: 'Lavavajillas', w: 60, h: 60, cat: 'cocina' },
    { kind: 'lavadora', name: 'Lavadora', w: 60, h: 60, cat: 'cocina' }, { kind: 'secadora', name: 'Secadora', w: 60, h: 60, cat: 'cocina' }, { kind: 'isla', name: 'Isla cocina', w: 180, h: 90, cat: 'cocina' }, { kind: 'peninsula', name: 'Península / barra', w: 200, h: 90, cat: 'cocina' },
    { kind: 'inodoro', name: 'Inodoro', w: 40, h: 65, cat: 'bano' }, { kind: 'lavabo', name: 'Lavabo', w: 60, h: 45, cat: 'bano' }, { kind: 'lavabo2', name: 'Lavabo doble', w: 120, h: 48, cat: 'bano' },
    { kind: 'muebleBano', name: 'Mueble baño lavabo', w: 90, h: 48, h3d: 82, z0: 0, plinth: 0, handleType: 'unero', frontColor: '#e7dfd5', cat: 'bano', sections: [{ id: 'b1', kind: 'cajon', h: 40, anim: true }, { id: 'b2', kind: 'cajon', h: 40, anim: true }] },
    { kind: 'ducha', name: 'Plato ducha', w: 120, h: 80, cat: 'bano' }, { kind: 'mampara', name: 'Mampara fija cristal', w: 100, h: 6, h3d: 200, cat: 'bano' },
    { kind: 'mamparaCorredera', name: 'Mampara corredera', w: 120, h: 8, h3d: 200, cat: 'bano' }, { kind: 'mamparaAbatible', name: 'Mampara abatible', w: 80, h: 6, h3d: 200, cat: 'bano' },
    { kind: 'columnaDucha', name: 'Columna de ducha', w: 30, h: 35, h3d: 215, cat: 'bano' }, { kind: 'espejoLed', name: 'Espejo baño LED', w: 90, h: 5, h3d: 80, z0: 120, cat: 'bano' },
    { kind: 'hornacina', name: 'Hornacina ducha', w: 60, h: 15, h3d: 35, z0: 115, cat: 'bano' },
    { kind: 'banera', name: 'Bañera', w: 170, h: 75, cat: 'bano' }, { kind: 'baneraExenta', name: 'Bañera exenta', w: 170, h: 80, h3d: 58, cat: 'bano' }, { kind: 'bide', name: 'Bidé', w: 38, h: 55, cat: 'bano' },
    { kind: 'toallero', name: 'Toallero', w: 60, h: 12, cat: 'bano' },
    { kind: 'generico', name: 'Mueble genérico', w: 100, h: 50, cat: 'estructura' }, { kind: 'escalera', name: 'Escalera', w: 280, h: 100, cat: 'estructura' }, { kind: 'pilar', name: 'Pilar', w: 35, h: 35, cat: 'estructura' },
    { kind: 'bajante', name: 'Bajante', w: 20, h: 20, cat: 'estructura' }, { kind: 'norte', name: 'Norte (N)', w: 70, h: 70, cat: 'estructura' },
    { kind: 'piscina', name: 'Piscina', w: 600, h: 300, ext: true, cat: 'exterior' }, { kind: 'pergola', name: 'Pérgola', w: 400, h: 300, ext: true, cat: 'exterior' },
    { kind: 'coche', name: 'Coche / plaza', w: 450, h: 200, ext: true, cat: 'exterior' }, { kind: 'moto', name: 'Moto', w: 210, h: 85, ext: true, cat: 'exterior' }, { kind: 'bici', name: 'Bicicleta', w: 180, h: 60, ext: true, cat: 'exterior' },
    { kind: 'arbol', name: 'Árbol / planta', w: 140, h: 140, ext: true, cat: 'exterior' }, { kind: 'huerto', name: 'Huerto / jardinera', w: 200, h: 80, ext: true, cat: 'exterior' },
    { kind: 'barbacoa', name: 'Barbacoa', w: 140, h: 70, ext: true, cat: 'exterior' }, { kind: 'tumbona', name: 'Tumbona', w: 195, h: 70, ext: true, cat: 'exterior' },
    { kind: 'duchaExt', name: 'Ducha exterior', w: 90, h: 90, ext: true, cat: 'exterior' }, { kind: 'tendedero', name: 'Tendedero', w: 180, h: 70, ext: true, cat: 'exterior' },
    { kind: 'trastero', name: 'Caseta / trastero', w: 240, h: 200, ext: true, cat: 'exterior' },
  ];
  const WALL_STATUS = { existente: 'Existente', nuevo: 'Nuevo (a construir)', demoler: 'A demoler' };
  const DOOR_KINDS = {
    abatible: 'Abatible', corredera: 'Corredera', doble: 'Doble hoja',
    balconera: 'Balconera abatible (2 hojas)', correderaDoble: 'Balconera corredera doble',
    garaje: 'Puerta de garaje eléctrica', blindada: 'Puerta entrada / acorazada', hueco: 'Hueco sin puerta',
  };
  const DOOR_COLORS = [
    { id: '#f8fafc', label: 'Blanco lacado' },
    { id: '#ebe5dc', label: 'Blanco roto / Arena' },
    { id: '#c49060', label: 'Roble natural' },
    { id: '#7c4a24', label: 'Nogal oscuro' },
    { id: '#475569', label: 'Gris antracita' },
    { id: '#18181b', label: 'Negro mate' },
    { id: '#7f9c96', label: 'Verde salvia' },
  ];
  const DOOR_STYLES = {
    lisa: 'Lisa minimalista',
    ranurada: 'Fresada (4 rayas horizontales)',
    plafones: 'Clásica con plafones en relieve',
    vidriera: 'Con cristalera / cuarterones',
    cristal: 'Hoja íntegra de cristal templado',
  };
  const HANDLE_FINISHES = {
    '#18181b': 'Negro mate',
    '#cbd5e1': 'Cromo / Inox',
    '#d4af37': 'Latón / Dorado',
    '#f8fafc': 'Blanco',
  };
  const WARDROBE_SET = new Set(['armario', 'armarioCorredera', 'armarioVitrina', 'vestidor', 'zapatero', 'aparador', 'muebleTvBajo']);
  const WARDROBE_DOORS = {
    abatible: 'Puertas abatibles con bisagra',
    corredera: 'Puertas correderas (carril)',
    plegable: 'Puertas plegables en libro',
    abierto: 'Abierto sin puertas (interior visto)',
  };
  const WARDROBE_FINISHES = {
    liso: 'Lacado / Melamina lisa',
    madera: 'Madera / Roble veteado',
    espejo: 'Con espejo frontal',
    cristalAhumado: 'Cristal ahumado + perfil negro',
    alistonado: 'Palillería / listones verticales',
  };
  const TV_SET = new Set(['tv', 'tvPared', 'tvPeana', 'proyectorPantalla']);
  const TV_SCREENS = {
    ambiente: 'Modo Arte / Cuadro (The Frame)',
    cine: 'Pantalla encendida (Cine / TV)',
    apagada: 'Pantalla apagada (Negro cristal)',
  };
  const LIGHT_FURN_SET = new Set([
    'espejoLed', 'lamparaColgante', 'lamparaGlobo', 'lamparaArana',
    'ventiladorTecho', 'carrilMagnetico', 'lamparaPie', 'lamparaArco',
    'lamparaSobremesa', 'balizaSuelo', 'armarioVitrina',
  ]);
  const MECH_COLORS = {
    blanco: { label: 'Blanco polar', hex: '#f8fafc' },
    arena: { label: 'Arena / Cálido', hex: '#e2dcd3' },
    aluminio: { label: 'Aluminio / Inox', hex: '#94a3b8' },
    antracita: { label: 'Gris antracita', hex: '#334155' },
    negro: { label: 'Negro mate', hex: '#18181b' },
    champagne: { label: 'Champagne / Dorado', hex: '#d4af37' },
    cristal: { label: 'Cristal táctil negro', hex: '#0f172a' },
  };
  const SWITCH_MODES = {
    tecla1: '1 tecla ancha',
    tecla2: 'Doble tecla (2 encendidos)',
    tecla3: 'Triple tecla (3 encendidos)',
    regulable: 'Regulador giratorio (Dimmer LED)',
    tactil: 'Táctil domótico con piloto LED',
    palanca: 'Palanca de diseño / retro',
  };
  const SOCKET_TYPES = {
    schuko: 'Base enchufe Schuko estándar',
    usb: 'Enchufe Schuko + doble USB-C',
    multimedia: 'Kit TV + Red RJ45 + Enchufes',
    estanco: 'Con tapa estanca IP44 (baño/ext.)',
    potencia: 'Toma fuerza 25A (horno/clima)',
  };
  const GANG_OPTS = {
    1: '1 elemento (marco simple)',
    2: '2 elementos (marco doble)',
    3: '3 elementos (marco triple)',
    4: '4 elementos (marco cuádruple)',
  };
  const LIGHT_FIXTURE_STYLES = {
    auto: 'Automático según símbolo',
    plafon: 'Plafón circular techo',
    downlight: 'Foco empotrado aro fino',
    cilindro: 'Foco superficie cilíndrico (tubo)',
    dobleFoco: 'Doble foco empotrado orientable',
    lineal: 'Perfil lineal LED minimalista',
    colgante: 'Luminaria suspendida puntual',
    updown: 'Aplique pared haz arriba/abajo',
    esfera: 'Globo cristal opal',
  };
  const LIGHT_TEMPS = {
    '2700': { label: 'Cálida acogedora (2700K)', hex: '#ffd88a', num: 0xffd88a },
    '3000': { label: 'Blanco cálido (3000K)', hex: '#ffe9b8', num: 0xffe9b8 },
    '4000': { label: 'Blanco neutro natural (4000K)', hex: '#fff9eb', num: 0xfff9eb },
    '6000': { label: 'Blanco frío técnico (6000K)', hex: '#dbeafe', num: 0xdbeafe },
  };
  const STACK_LAYERS = {
    auto: 'Automático por tipo y altura',
    '-2': 'Fondo / Suelo (bajo todo, ej. alfombra)',
    '-1': 'Debajo de mesa / encimera (ej. silla)',
    '0': 'Nivel medio estándar',
    '1': 'Encima de otro mueble (ej. TV, lámpara)',
    '2': 'Suspendido / Techo (sobre todo)',
  };
  const WIN_KINDS = {
    corredera: 'Corredera', abatible: 'Abatible (1 hoja)', abatible2: 'Abatible (2 hojas)',
    oscilobatiente: 'Oscilobatiente', balconera: 'Balconera acristalada', fija: 'Fija',
  };
  const SHUTTER_KINDS = { none: 'Sin persiana', manual: 'Persiana manual', electric: 'Persiana eléctrica' };
  const HANDLE_KINDS = { gola: 'Perfil Gola', unero: 'Uñero fresado', push: 'Sistema Push (sin tirador)', tirador: 'Tirador exterior', abierto: 'Hueco abierto (sin frente)' };
  const SECTION_KINDS = {
    cajon: 'Cajón estándar', cacerolero: 'Cajón cacerolero', cubertero: 'Cajón con cubertero',
    cajonInt: 'Cajón interior oculto', puerta: 'Puerta abatible', puerta2: 'Doble puerta abatible',
    elevable: 'Puerta elevable (alto)', hueco: 'Hueco abierto / estante', horno: 'Hueco electrodoméstico',
  };
  const MODULAR_KITCHEN = new Set(['moduloCocina', 'muebleBajo', 'muebleCajon', 'muebleAlto', 'despensa', 'isla', 'peninsula', 'muebleBano']);
  const TEXTURES = {
    liso: 'Color liso',
    madera: 'Madera / Roble',
    marmol: 'Mármol / Silestone',
    azulejo: 'Azulejo / Porcelánico',
    metro: 'Azulejo Metro / Ladrillo',
    microcemento: 'Microcemento / Hormigón',
    piedra: 'Piedra natural',
    cesped: 'Césped / Jardín',
  };
  const TOOLS = [
    { id: 'select', icon: 'pointer', label: 'Seleccionar y mover', key: 'V' },
    { id: 'pan', icon: 'move', label: 'Desplazar vista', key: 'H' },
    { sep: true },
    { id: 'wall', icon: 'wall', label: 'Muro', key: 'W' },
    { id: 'quick', icon: 'quickwall', label: 'Construcción rápida (pared + medida interior)', key: 'Q' },
    { id: 'wallrect', icon: 'wallrect', label: 'Estancia con muros', key: 'B' },
    { id: 'room', icon: 'roomrect', label: 'Habitación rectangular', key: 'M' },
    { id: 'poly', icon: 'polygon', label: 'Habitación poligonal', key: 'P' },
    { sep: true },
    { id: 'door', icon: 'door', label: 'Puerta', key: 'D' },
    { id: 'window', icon: 'window', label: 'Ventana', key: 'N' },
    { sep: true },
    { id: 'furn', icon: 'sofa', label: 'Mobiliario', key: 'F' },
    { id: 'sym', icon: 'bolt', label: 'AA, luz, agua y domótica', key: 'E' },
    { id: 'duct', icon: 'trend', label: 'Trazar conductos / tuberías', key: 'K' },
    { sep: true },
    { id: 'dim', icon: 'dim', label: 'Cota', key: 'C' },
    { id: 'text', icon: 'text', label: 'Texto', key: 'T' },
    { id: 'pin', icon: 'pin', label: 'Pin de tarea / incidencia', key: 'I' },
    { id: 'sketch', icon: 'edit', label: 'Boceto / nota a mano (Apple Pencil)', key: 'S' },
    { id: 'measure', icon: 'ruler', label: 'Medir distancia', key: 'L' },
  ];
  const HINTS = {
    select: 'Clic para seleccionar · arrastra para mover · arrastra el fondo para desplazar · rueda para zoom · Supr para borrar · Alt al arrastrar un muro lo despega',
    pan: 'Arrastra para desplazar la vista · rueda del ratón para zoom',
    wall: 'Clic para empezar y clic en cada esquina · escribe la medida interior en cm y pulsa Enter · toca cualquier cota de pared para editar su medida interior',
    quick: 'Construcción rápida: escribe la medida interior (cm) y pulsa una flecha de dirección (o crea una estancia completa) · toca el plano para elegir inicio o toca una cota para editarla',
    wallrect: 'Arrastra para crear una estancia rectangular con sus 4 muros · también puedes crearla con medidas exactas en Construcción rápida (Q)',
    room: 'Arrastra para dibujar una habitación rectangular (superficie sin muros)',
    poly: 'Clic en cada vértice · clic en el primer punto, doble clic o Enter para cerrar · Esc cancela',
    door: 'Acerca el cursor a un muro y haz clic para colocar la puerta · R gira la apertura tras colocarla',
    window: 'Acerca el cursor a un muro y haz clic para colocar la ventana',
    furn: 'Elige un mueble en el panel derecho y haz clic en el plano para colocarlo · R gira 90°',
    sym: 'Elige un elemento (AA, luz, agua, domótica) y toca el plano para colocarlo',
    duct: 'Elige tipo de conducto/tubería en el panel y haz clic en inicio y cada esquina · Esc o Terminar para finalizar',
    dim: 'Clic en el punto inicial, clic en el final y un tercer clic para separar la cota',
    text: 'Haz clic donde quieras añadir un texto',
    pin: 'Haz clic en el plano para colocar un pin de tarea o incidencia',
    sketch: 'Dibuja a mano alzada con el Apple Pencil o ratón · en iPad: 2 dedos = deshacer, 3 dedos = rehacer',
    measure: 'Arrastra para medir una distancia (no se guarda)',
  };
  const PUIKEY = 'mi-reforma:ui:plan';
  const DEF_LAYERS = { grid: true, rooms: true, walls: true, openings: true, furn: true, elec: true, fonta: true, clima: true, domo: true, instTecho: true, instSuelo: true, instEmpotrado: true, dims: true, text: true, pins: true, sketch: true };
  const savedPui = safeJSON(localStorage.getItem(PUIKEY)) || {};
  const pui = Object.assign({ grid: 5, snap: true, ortho: true, autoDims: true, wallThick: 15, wallStatus: 'existente', doorColor: '', doorStyle: 'lisa', mechColor: 'blanco', mechMode: 'tecla1', socketGangs: 1, socketType: 'schuko', viewPreset: 'todo', ductKind: 'impulsion', ductWidth: 26, ductHeight: 242, ductRoute: 'techo', ductVis: 'empotrado', pencilOnly: false, sketchColor: '#ef4444', sketchSize: 4, panelHidden: false, onionOn: false, onionPlanId: 'auto', onionOpacity: 0.34, onionSnap: true }, savedPui);
  pui.layers = Object.assign({}, DEF_LAYERS, savedPui.layers || {});
  const savePui = () => localStorage.setItem(PUIKEY, JSON.stringify(pui));

  let root, svg, world, defs, panel;
  let view = { x: 80, y: 80, s: 0.8 };
  let tool = 'select', sel = null, draft = null, placing = null, drag = null;
  let cursor = null, lastShift = false, snapInd = null, hoverOpen = null, spaceDown = false;
  let undoStack = [], redoStack = [], fitted = false, raf = 0, pinch = null;
  let compareId = null, compareOpacity = 0.35, calib = null, tapGesture = null, pencilHintShown = false;
  let linkSwitchId = null, pendingDiaryPinId = null;
  let alignFloor = { active: false, twoPt: false, ptA: null, snapMatch: null, step: 1, moveBg: true };
  let multiSel = new Set(), multiMode = false;
  let quickState = { pt: null, chainIds: [], turnSign: 0, len: 350, angle: 0, roomName: '', roomW: 360, roomH: 300 };
  let sim2d = { doors: 0, windows: 0, shutters: 0, kitchen: 0, lights: false };
  let inline3d = {
    active: false, transitioning: false, camMode: 'fp',
    yaw: -32, pitch: 42, zoom: 1, wallCut: 0.92, hideDemo: true,
    fpX: 0, fpY: 0, fpYaw: 0, fpPitch: -3, eyeZ: 170,
    nightMode: false, editable: true, sel3dId: null, multiFloor: 'single', _hitList: [],
  };
  const pointers = new Map();
  const MIN_S = 0.04, MAX_S = 8;

  const S = () => Store.state;
  const plan = () => S().plans.find((p) => p.id === S().activePlan) || S().plans[0];
  const els = () => plan().elements;
  const byId = (id) => els().find((e) => e.id === id);
  const T = () => THEMES[S().settings.planTheme] || THEMES.paper;

  /* ---------- Geometría ---------- */
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const wlen = (w) => Math.hypot(w.x2 - w.x1, w.y2 - w.y1);
  const deg = (r) => (r * 180) / Math.PI;
  function projT(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy;
    return L2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2 : 0;
  }
  function readable(a) { a = ((a % 360) + 360) % 360; return a > 90 && a <= 270 ? a - 180 : a; }
  function polyArea(pts) { let s = 0; for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; s += x1 * y2 - x2 * y1; } return Math.abs(s) / 2; }
  function polyPerim(pts) { let s = 0; for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; s += Math.hypot(x2 - x1, y2 - y1); } return s; }
  function centroid(pts) {
    let a = 0, cx = 0, cy = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
      const f = x1 * y2 - x2 * y1; a += f; cx += (x1 + x2) * f; cy += (y1 + y2) * f;
    }
    if (Math.abs(a) < 1e-6) { const n = pts.length; return { x: pts.reduce((s, p) => s + p[0], 0) / n, y: pts.reduce((s, p) => s + p[1], 0) / n }; }
    a *= 0.5; return { x: cx / (6 * a), y: cy / (6 * a) };
  }
  function openingGeom(o, w) {
    return { x: w.x1 + (w.x2 - w.x1) * o.t, y: w.y1 + (w.y2 - w.y1) * o.t, a: deg(Math.atan2(w.y2 - w.y1, w.x2 - w.x1)), thick: w.thick, L: wlen(w) };
  }
  function rotPt(x, y, a) { const r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); return { x: x * c - y * s, y: x * s + y * c }; }

  function fmtLen(cm) {
    const u = S().settings.units;
    if (u === 'cm') return fmtNum(cm, Math.abs(cm - Math.round(cm)) > 0.05 ? 1 : 0);
    if (u === 'mm') return fmtNum(cm * 10, 0);
    return fmtNum(cm / 100, 2);
  }
  function fmtLenU(cm) { const u = S().settings.units; return fmtLen(cm) + ' ' + (u === 'm' ? 'm' : u); }

  /* ---------- Medición real de muros: cara interior (luz) vs cara exterior ---------- */
  function wallMetrics(w, list = els()) {
    const L = wlen(w);
    if (L < 0.01) return { axis: 0, int: 0, ext: 0, intDelta: 0, extDelta: 0, intSide: 1, isPartition: false };
    const ux = (w.x2 - w.x1) / L, uy = (w.y2 - w.y1) / L, nx = -uy, ny = ux;
    const t1 = w.thick || 15;
    const walls = list.filter((e) => e.type === 'wall' && e.id !== w.id && e.status !== 'demoler');
    const endTrim = (px0, py0, ix, iy) => {
      let hasPlus = false, hasMinus = false, trimPlus = 0, trimMinus = 0;
      for (const o of walls) {
        const Lo = wlen(o); if (Lo < 1) continue;
        const oux = (o.x2 - o.x1) / Lo, ouy = (o.y2 - o.y1) / Lo;
        const t2 = o.thick || 15, capTol = t2 / 2 + 1.5;
        const along = (px0 - o.x1) * oux + (py0 - o.y1) * ouy;
        const perp = Math.abs(-(px0 - o.x1) * ouy + (py0 - o.y1) * oux);
        if (perp > capTol || along < -capTol || along > Lo + capTol) continue;
        const dirs = [];
        if (along > t1 / 2 + 1) dirs.push([-oux, -ouy]);
        if (Lo - along > t1 / 2 + 1) dirs.push([oux, ouy]);
        for (const [vx, vy] of dirs) {
          const sinT = vx * nx + vy * ny, cosT = vx * ix + vy * iy;
          const absSin = Math.abs(sinT);
          if (absSin < 0.2) continue;
          const miter = clamp(((t2 / 2) + (t1 / 2) * cosT) / absSin, -t1 * 1.5, Math.max(t1, t2) * 2.2);
          if (sinT >= 0.2) { hasPlus = true; trimPlus = Math.max(trimPlus, miter); }
          else if (sinT <= -0.2) { hasMinus = true; trimMinus = Math.max(trimMinus, miter); }
        }
      }
      return {
        plus: hasPlus ? trimPlus : (hasMinus ? -trimMinus : 0),
        minus: hasMinus ? trimMinus : (hasPlus ? -trimPlus : 0),
      };
    };
    const d1 = endTrim(w.x1, w.y1, ux, uy);
    const d2 = endTrim(w.x2, w.y2, -ux, -uy);
    const sidePlus = Math.max(0, r1(L - d1.plus - d2.plus));
    const sideMinus = Math.max(0, r1(L - d1.minus - d2.minus));

    const mx = (w.x1 + w.x2) / 2, my = (w.y1 + w.y2) / 2, probe = t1 / 2 + 8;
    const pPlus = { x: mx + nx * probe, y: my + ny * probe };
    const pMinus = { x: mx - nx * probe, y: my - ny * probe };
    const rooms = list.filter((e) => e.type === 'room' && e.points && e.points.length >= 3);
    const roomsPlus = rooms.filter((r) => pointInPoly(pPlus.x, pPlus.y, r.points));
    const roomsMinus = rooms.filter((r) => pointInPoly(pMinus.x, pMinus.y, r.points));
    const inPlus = roomsPlus.length > 0, inMinus = roomsMinus.length > 0;

    const rayInfo = (pt) => {
      let dirs = 0, distSum = 0;
      const rays = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [rx, ry] of rays) {
        const ex = pt.x + rx * 9000, ey = pt.y + ry * 9000;
        let bestT = Infinity;
        for (const o of walls) {
          const h = segIntersect(pt.x, pt.y, ex, ey, o.x1, o.y1, o.x2, o.y2);
          if (h && h.t < bestT) bestT = h.t;
        }
        const hw = segIntersect(pt.x, pt.y, ex, ey, w.x1, w.y1, w.x2, w.y2);
        if (hw && hw.t < bestT) bestT = hw.t;
        if (bestT < Infinity) { dirs++; distSum += bestT * 9000; }
      }
      return { dirs, distSum };
    };
    const rPlus = walls.length >= 2 ? rayInfo(pPlus) : { dirs: 0, distSum: 0 };
    const rMinus = walls.length >= 2 ? rayInfo(pMinus) : { dirs: 0, distSum: 0 };
    const isPartition = (inPlus && inMinus) || (rPlus.dirs >= 3 && rMinus.dirs >= 3);

    let intSide = w.intSideManual && (w.intSide === 1 || w.intSide === -1) ? w.intSide : 0;
    if (!intSide) {
      // Si las esquinas recortan un lado más que el otro, el lado cóncavo (más corto) es SIEMPRE la cara interior real de esa esquina/estancia
      if (Math.abs(sidePlus - sideMinus) > 0.3) {
        intSide = sidePlus < sideMinus ? 1 : -1;
      } else if (inPlus !== inMinus) {
        intSide = inPlus ? 1 : -1;
      } else if (inPlus && inMinus) {
        const minAPlus = Math.min(...roomsPlus.map((r) => polyArea(r.points)));
        const minAMinus = Math.min(...roomsMinus.map((r) => polyArea(r.points)));
        intSide = minAPlus <= minAMinus ? 1 : -1;
      } else if (rPlus.dirs !== rMinus.dirs) {
        intSide = rPlus.dirs > rMinus.dirs ? 1 : -1;
      } else if (rPlus.dirs >= 2 && Math.abs(rPlus.distSum - rMinus.distSum) > 5) {
        intSide = rPlus.distSum <= rMinus.distSum ? 1 : -1;
      } else if (walls.length) {
        const cx = walls.reduce((s, o) => s + (o.x1 + o.x2) / 2, mx) / (walls.length + 1);
        const cy = walls.reduce((s, o) => s + (o.y1 + o.y2) / 2, my) / (walls.length + 1);
        intSide = ((cx - mx) * nx + (cy - my) * ny) >= 0 ? 1 : -1;
      } else intSide = 1;
    }
    const intLen = intSide > 0 ? sidePlus : sideMinus;
    const extLen = intSide > 0 ? sideMinus : sidePlus;
    return {
      axis: r1(L),
      int: intLen,
      ext: extLen,
      intDelta: intLen - L,
      extDelta: extLen - L,
      intSide,
      isPartition,
    };
  }

  /* ---------- Capas verticales y superposición inteligente de mobiliario ---------- */
  const SURFACE_HOLDERS = new Set(['mesa', 'mesaRedonda', 'escritorio', 'isla', 'peninsula', 'encimera', 'mesita', 'comoda', 'tocador', 'tv', 'muebleTvBajo', 'aparador', 'muebleBajo', 'muebleCajon', 'moduloCocina', 'muebleBano', 'mesaCentro']);
  const UNDER_TABLE_SET = new Set(['silla', 'sillaOficina', 'taburete', 'puff']);

  function furnStackRank(f) {
    if (f && f.stackOrder !== undefined && f.stackOrder !== null && f.stackOrder !== '' && f.stackOrder !== 'auto') {
      return num(f.stackOrder, 0);
    }
    const k = f?.kind || '';
    const z0 = num(f?.z0, 0);
    if (k === 'alfombra' || k === 'ducha' || k === 'piscina') return -2;
    if (UNDER_TABLE_SET.has(k) && z0 <= 10) return -1;
    if (['lamparaColgante', 'lamparaGlobo', 'lamparaArana', 'ventiladorTecho', 'carrilMagnetico', 'lamparaArco'].includes(k) || z0 >= 160) return 2;
    if (['tvPared', 'tvPeana', 'lamparaSobremesa', 'muebleAlto', 'campana', 'espejoLed', 'proyectorPantalla'].includes(k) || z0 >= 42) return 1;
    if (['mesa', 'mesaRedonda', 'escritorio', 'isla', 'peninsula', 'encimera'].includes(k)) return 0.5;
    return 0;
  }

  function pointInFurn(p, f, pad = 0) {
    if (!f || f.type !== 'furn') return false;
    const loc = rotPt(p.x - f.x, p.y - f.y, -(f.angle || 0));
    return Math.abs(loc.x) <= (f.w || 40) / 2 + pad && Math.abs(loc.y) <= (f.h || 40) / 2 + pad;
  }

  function furnBoxesOverlap(a, b) {
    if (!a || !b || a.id === b.id || a.type !== 'furn' || b.type !== 'furn') return false;
    const ra = Math.hypot(a.w || 40, a.h || 40) / 2, rb = Math.hypot(b.w || 40, b.h || 40) / 2;
    if (Math.hypot(a.x - b.x, a.y - b.y) > ra + rb) return false;
    const corners = (f) => {
      const hw = (f.w || 40) / 2, hh = (f.h || 40) / 2;
      return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([lx, ly]) => {
        const q = rotPt(lx, ly, f.angle || 0);
        return { x: f.x + q.x, y: f.y + q.y };
      });
    };
    const ca = corners(a), cb = corners(b);
    if (ca.some((pt) => pointInFurn(pt, b, -1)) || cb.some((pt) => pointInFurn(pt, a, -1))) return true;
    return pointInFurn({ x: a.x, y: a.y }, b) || pointInFurn({ x: b.x, y: b.y }, a);
  }

  function furnOverlapsOf(f, list = els()) {
    if (!f || f.type !== 'furn') return [];
    return list.filter((o) => o.type === 'furn' && o.id !== f.id && furnBoxesOverlap(f, o))
      .sort((a, b) => furnStackRank(b) - furnStackRank(a));
  }

  function autoPlaceOnSurface(f, list = els()) {
    if (!f || f.type !== 'furn' || f.z0Manual) return;
    if (!['tvPeana', 'lamparaSobremesa', 'lavabo'].includes(f.kind) && !f.autoOnTop) return;
    const hits = list.filter((o) => o.type === 'furn' && o.id !== f.id && SURFACE_HOLDERS.has(o.kind) && pointInFurn({ x: f.x, y: f.y }, o, 4));
    if (hits.length) {
      hits.sort((a, b) => ((b.z0 || 0) + (b.h3d || furn3DStyle(b.kind).h)) - ((a.z0 || 0) + (a.h3d || furn3DStyle(a.kind).h)));
      const top = hits[0];
      f.z0 = r1((top.z0 || 0) + (top.h3d || furn3DStyle(top.kind).h));
    } else if (f.kind === 'tvPeana' || f.kind === 'lamparaSobremesa') {
      f.z0 = 50;
    }
  }

  /* ---------- Render de elementos (compartido editor / exportación / miniatura) ---------- */
  function furnShape(f, s, th, opts = {}) {
    const px = (v) => v / s, w = f.w, h = f.h, x0 = -w / 2, y0 = -h / 2, sw = px(1.2);
    if (opts.ghostUnder) {
      const gSt = `fill="none" stroke="${th.furn}" stroke-width="${px(1.15)}" stroke-dasharray="${px(4)} ${px(3)}" opacity=".6"`;
      if (f.kind === 'taburete' || f.kind === 'sillaOficina') return `<circle r="${Math.min(w, h) / 2}" ${gSt}/>`;
      return `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="${Math.min(w, h) * 0.08}" ${gSt}/>`;
    }
    const st = `stroke="${th.furn}" stroke-width="${sw}" fill="none"`;
    const fillCol = f.frontColor || th.furnFill;
    const base = `fill="${fillCol}" stroke="${th.furn}" stroke-width="${sw}"`;
    const R = (x, y, ww, hh, rx = 0, extra = st) => `<rect x="${x}" y="${y}" width="${Math.max(0, ww)}" height="${Math.max(0, hh)}" rx="${rx}" ${extra}/>`;
    let o = '';
    switch (f.kind) {
      case 'mesaRedonda': case 'puff': o += `<ellipse rx="${w / 2}" ry="${h / 2}" ${base}/><ellipse rx="${w / 2 - 6}" ry="${h / 2 - 6}" ${st}/>`; break;
      case 'baneraExenta': o += `<ellipse rx="${w / 2}" ry="${h / 2}" ${base}/><ellipse rx="${w / 2 - 8}" ry="${h / 2 - 8}" ${st}/><circle cx="${x0 + 20}" cy="0" r="3" ${st}/>`; break;
      case 'mampara': o += R(x0, y0, w, h, 1, `fill="#38bdf8" fill-opacity=".45" stroke="#0284c7" stroke-width="${sw * 1.4}"`); break;
      case 'mamparaCorredera': o += R(x0, y0, w * 0.56, h * 0.5, 1, `fill="#38bdf8" fill-opacity=".45" stroke="#0284c7" stroke-width="${sw}"`) + R(x0 + w * 0.44, 0, w * 0.56, h * 0.5, 1, `fill="#38bdf8" fill-opacity=".45" stroke="#0284c7" stroke-width="${sw}"`); break;
      case 'mamparaAbatible': {
        const ang = (sim2d.doors || 0) * 75;
        o += `<g transform="translate(${x0} 0) rotate(${ang}) translate(${-x0} 0)">${R(x0, y0, w, h, 1, `fill="#38bdf8" fill-opacity=".48" stroke="#0284c7" stroke-width="${sw * 1.4}"`)}</g>
          <path d="M${-x0} 0 A${w} ${w} 0 0 1 ${x0} ${w}" fill="none" stroke="#0284c7" stroke-width="${sw}" stroke-dasharray="${px(4)} ${px(3)}" opacity=".6"/>`;
        break;
      }
      case 'taburete': o += `<circle r="${Math.min(w, h) / 2}" ${base}/><circle r="${Math.min(w, h) * 0.28}" ${st}/>`; break;
      case 'lamparaGlobo': case 'lamparaPie': case 'lamparaSobremesa': case 'balizaSuelo': {
        const rr = Math.min(w, h) / 2;
        o += `<circle r="${rr}" fill="${f.frontColor || '#fef3c7'}" fill-opacity=".85" stroke="#d97706" stroke-width="${sw * 1.3}"/><circle r="${rr * 0.42}" fill="#fbbf24" fill-opacity=".55" stroke="#b45309" stroke-width="${sw}"/>`;
        break;
      }
      case 'lamparaArana': {
        const rr = Math.min(w, h) / 2;
        o += `<circle r="${rr}" fill="none" stroke="${f.frontColor || '#18181b'}" stroke-width="${sw * 2.2}"/><circle r="${rr * 0.65}" fill="none" stroke="#f59e0b" stroke-width="${sw * 1.8}"/><circle r="${rr * 0.22}" fill="${f.frontColor || '#18181b'}"/>`;
        break;
      }
      case 'ventiladorTecho': {
        const rr = Math.min(w, h) / 2;
        o += `<circle r="${rr}" fill="none" stroke="${th.furn}" stroke-width="${px(0.9)}" stroke-dasharray="${px(4)} ${px(3)}" opacity=".5"/>`;
        for (let b = 0; b < 4; b++) {
          o += `<g transform="rotate(${b * 90 + 25})"><rect x="${rr * 0.18}" y="${-rr * 0.11}" width="${rr * 0.76}" height="${rr * 0.22}" rx="${rr * 0.09}" ${base}/></g>`;
        }
        o += `<circle r="${rr * 0.23}" fill="#fef3c7" stroke="#d97706" stroke-width="${sw * 1.3}"/>`;
        break;
      }
      case 'lamparaArco': {
        const rr = Math.min(h * 0.42, 18);
        o += `<circle cx="${x0 + rr}" cy="0" r="${rr * 0.65}" fill="${f.frontColor || '#64748b'}" stroke="${th.furn}" stroke-width="${sw}"/>`
          + `<line x1="${x0 + rr}" y1="0" x2="${-x0 - rr}" y2="0" stroke="${th.furn}" stroke-width="${sw * 1.8}"/>`
          + `<circle cx="${-x0 - rr}" cy="0" r="${rr}" fill="#fef3c7" stroke="#d97706" stroke-width="${sw * 1.3}"/>`;
        break;
      }
      case 'lamparaColgante': case 'carrilMagnetico': {
        o += R(x0, y0, w, h, Math.min(h / 2, 4), `fill="${f.frontColor || '#18181b'}" stroke="#d97706" stroke-width="${sw * 1.2}"`);
        const spots = f.kind === 'carrilMagnetico' ? Math.max(3, Math.round(w / 45)) : 2;
        for (let k = 0; k < spots; k++) {
          const sx = x0 + (w / (spots + 1)) * (k + 1);
          o += `<circle cx="${sx}" cy="0" r="${Math.min(h * 0.32, 3.5)}" fill="#fde047"/>`;
        }
        break;
      }
      case 'tvPared':
        o += R(x0, y0, w, h, 1.5, `fill="#0f172a" stroke="#38bdf8" stroke-width="${sw * 1.1}"`)
          + `<line x1="${x0 + 6}" y1="${-y0 + 2}" x2="${-x0 - 6}" y2="${-y0 + 2}" stroke="#38bdf8" stroke-opacity=".55" stroke-width="${px(1)}"/>`;
        break;
      case 'tvPeana':
        o += `<ellipse cx="0" cy="0" rx="${Math.min(24, w * 0.22)}" ry="${h * 0.44}" fill="#334155" stroke="${th.furn}" stroke-width="${sw}"/>`
          + R(x0, -2.5, w, 5, 1.5, `fill="#0f172a" stroke="#38bdf8" stroke-width="${sw}"`);
        break;
      case 'proyectorPantalla':
        o += R(x0, y0, w, h, 2, `fill="#f8fafc" stroke="#334155" stroke-width="${sw * 1.3}"`) + `<line x1="${x0 + 4}" y1="${-y0 - 1.5}" x2="${-x0 - 4}" y2="${-y0 - 1.5}" stroke="#0284c7" stroke-width="${sw * 1.5}"/>`;
        break;
      case 'sofaL': {
        const d1 = Math.min(90, h * 0.55), d2 = Math.min(95, w * 0.36);
        o += `<path d="M${x0} ${y0} H${-x0} V${-y0} H${-x0 - d2} V${y0 + d1} H${x0} Z" ${base}/>`;
        o += `<path d="M${x0} ${y0 + 18} H${-x0} M${-x0 - d2} ${y0 + 18} V${-y0}" ${st}/>`;
        break;
      }
      case 'bajante': o += `<circle r="${Math.min(w, h) / 2}" fill="#0ea5e9" fill-opacity=".28" stroke="#0284c7" stroke-width="${sw * 1.4}"/><path d="M${-w * 0.3} ${-h * 0.3} L${w * 0.3} ${h * 0.3} M${w * 0.3} ${-h * 0.3} L${-w * 0.3} ${h * 0.3}" stroke="#0284c7" stroke-width="${sw}"/>`; break;
      case 'norte': { const rr = Math.min(w, h) / 2; o += `<circle r="${rr * 0.85}" ${base}/><polygon points="0,${-rr * 0.85} ${rr * 0.32},${rr * 0.25} 0,0 ${-rr * 0.32},${rr * 0.25}" fill="${th.wall}"/><text y="${-rr * 0.96}" text-anchor="middle" font-size="${px(11)}" font-weight="800" fill="${th.text}">N</text>`; break; }
      case 'arbol': o += `<ellipse rx="${w / 2}" ry="${h / 2}" fill="#bbf7d0" fill-opacity=".45" stroke="#16a34a" stroke-width="${sw}"/><ellipse rx="${w * 0.34}" ry="${h * 0.34}" fill="none" stroke="#16a34a" stroke-width="${sw}" stroke-dasharray="${px(4)} ${px(3)}"/><circle r="${Math.min(w, h) * 0.08}" fill="#16a34a"/>`; break;
      case 'inodoro': { const tk = h * 0.28; o += R(x0, y0, w, tk, 3, base) + `<ellipse cx="0" cy="${y0 + tk + (h - tk) / 2}" rx="${w * 0.42}" ry="${(h - tk) / 2}" ${base}/><ellipse cx="0" cy="${y0 + tk + (h - tk) / 2 + 2}" rx="${w * 0.28}" ry="${(h - tk) / 2 - 7}" ${st}/>`; break; }
      case 'bide': o += `<ellipse rx="${w / 2}" ry="${h / 2}" ${base}/><ellipse rx="${w * 0.3}" ry="${h * 0.32}" ${st}/><circle cx="0" cy="${y0 + 6}" r="2" ${st}/>`; break;
      default: o += R(x0, y0, w, h, Math.min(w, h) * 0.04, base);
    }
    switch (f.kind) {
      case 'cama': {
        const n = w >= 120 ? 2 : 1, gap = 10, pw = (w - gap * (n + 1)) / n;
        for (let i = 0; i < n; i++) o += R(x0 + gap + i * (pw + gap), y0 + 8, pw, 24, 6);
        o += `<path d="M${x0} ${y0 + 42} H${-x0}" ${st}/><path d="M${x0} ${y0 + 42} L${x0 + w * 0.22} ${y0 + 62} H${-x0}" ${st} stroke-opacity=".5"/>`;
        break;
      }
      case 'cabecero': case 'alistonado': {
        const slats = Math.max(6, Math.round(w / 10));
        for (let i = 1; i < slats; i++) { const xx = x0 + (w / slats) * i; o += `<line x1="${xx}" y1="${y0}" x2="${xx}" y2="${-y0}" ${st} stroke-opacity=".55"/>`; }
        break;
      }
      case 'sofa': case 'sillonRelax': {
        const a = Math.max(10, Math.min(22, w * 0.12)), b = Math.max(15, h * 0.25);
        o += R(x0, y0, w, b, 4) + R(x0, y0, a, h, 4) + R(-x0 - a, y0, a, h, 4);
        const n = w > 160 ? 3 : w > 110 ? 2 : 1, cw = (w - 2 * a) / n;
        for (let i = 1; i < n; i++) o += `<path d="M${x0 + a + i * cw} ${y0 + b} V${-y0}" ${st}/>`;
        break;
      }
      case 'silla': o += R(x0 + 3, y0, w - 6, h * 0.18, 3); break;
      case 'mesa': case 'isla': case 'escritorio': case 'tocador': o += R(x0 + 5, y0 + 5, w - 10, h - 10, 2, `${st} stroke-opacity=".45"`); break;
      case 'mesita': o += `<circle r="${Math.min(w, h) * 0.22}" ${st} stroke-opacity=".6"/>`; break;
      case 'armario': case 'armarioCorredera': case 'armarioVitrina': case 'vestidor': case 'zapatero': case 'aparador': case 'muebleTvBajo': {
        const dType = f.doorType || (f.kind === 'armarioCorredera' ? 'corredera' : f.kind === 'vestidor' ? 'abierto' : 'abatible');
        const nDoors = Math.max(1, num(f.doorCount, 0) || Math.max(2, Math.round(w / 52)));
        const dw = w / nDoors;
        if (h >= 48) o += `<path d="M${x0 + 5} 0 H${-x0 - 5}" ${st} stroke-dasharray="${px(5)} ${px(3)}" stroke-opacity=".55"/>`;
        if (dType === 'abierto') {
          for (let i = 1; i < nDoors; i++) { const xx = x0 + dw * i; o += `<line x1="${xx}" y1="${y0}" x2="${xx}" y2="${-y0}" ${st} stroke-opacity=".55"/>`; }
        } else if (dType === 'corredera') {
          const nSl = Math.max(2, Math.min(4, Math.round(w / 85)));
          const slW = (w - 6) / nSl + 6;
          const animS = Math.max(sim2d.doors || 0, sim2d.kitchen || 0);
          for (let i = 0; i < nSl; i++) {
            const baseX = x0 + 3 + i * ((w - 6 - slW) / Math.max(1, nSl - 1));
            const shift = i % 2 === 1 ? -animS * slW * 0.65 : 0;
            const yy = -y0 - (i % 2 === 0 ? 5.5 : 2.5);
            o += R(baseX + shift, yy, slW, 2.4, 0.5, `fill="${th.furn}" stroke="none"`);
          }
        } else {
          // Puertas abatibles / plegables con frentes y arco sutil de apertura
          const animA = Math.max(sim2d.doors || 0, sim2d.kitchen || 0);
          for (let i = 0; i < nDoors; i++) {
            const lx = x0 + i * dw;
            if (i > 0) o += `<line x1="${lx}" y1="${-y0 - 5}" x2="${lx}" y2="${-y0}" ${st}/>`;
            const hingeRight = i % 2 === 1 && nDoors > 1;
            const hx = hingeRight ? lx + dw : lx;
            const dir = hingeRight ? -1 : 1;
            const openAng = (Math.PI / 2) * (0.08 + animA * 0.88);
            const ex = hx + Math.cos(openAng) * dw * dir, ey = -y0 + Math.sin(openAng) * dw;
            o += `<line x1="${hx}" y1="${-y0}" x2="${ex}" y2="${ey}" stroke="${th.furn}" stroke-width="${sw * 1.4}"/>`;
            if (animA > 0.05 || s > 0.55) {
              o += `<path d="M${hx + dw * dir} ${-y0} A${dw} ${dw} 0 0 ${hingeRight ? 0 : 1} ${ex} ${ey}" fill="none" stroke="${th.furn}" stroke-width="${px(0.8)}" stroke-dasharray="${px(3)} ${px(2.5)}" opacity=".45"/>`;
            }
          }
        }
        if (f.doorFinish === 'espejo' || f.doorFinish === 'cristalAhumado') {
          o += `<line x1="${x0 + 8}" y1="${-y0 - 2}" x2="${-x0 - 8}" y2="${-y0 - 2}" stroke="#38bdf8" stroke-width="${sw * 1.5}"/>`;
        }
        break;
      }
      case 'encimera': o += `<path d="M${x0} ${-y0 - 4} H${-x0}" ${st}/>`; break;
      case 'fregadero': { const n = w >= 70 ? 2 : 1, bw = (w - 8 * (n + 1)) / n; for (let i = 0; i < n; i++) o += R(x0 + 8 + i * (bw + 8), y0 + 14, bw, h - 22, 6); o += `<circle cx="0" cy="${y0 + 7}" r="3" ${st}/>`; break; }
      case 'placa': { const r = Math.min(w, h) * 0.15; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { o += `<circle cx="${(a * w) / 4}" cy="${(b * h) / 4}" r="${r}" ${st}/>`; }); break; }
      case 'nevera': o += `<path d="M${x0} ${-y0 - 8} H${-x0}" ${st}/><path d="M${x0 + 6} ${y0 + 6} L${-x0 - 6} ${-y0 - 14}" ${st} stroke-opacity=".35"/>`; break;
      case 'lavadora': o += `<circle r="${Math.min(w, h) * 0.32}" ${st}/><circle r="${Math.min(w, h) * 0.2}" ${st}/>`; break;
      case 'lavabo': o += `<ellipse cx="0" cy="${h * 0.06}" rx="${w * 0.36}" ry="${h * 0.3}" ${st}/><circle cx="0" cy="${y0 + 6}" r="2.5" ${st}/>`; break;
      case 'ducha': o += `<path d="M${x0} ${y0} L${-x0} ${-y0} M${-x0} ${y0} L${x0} ${-y0}" ${st} stroke-opacity=".4"/><circle r="${Math.max(3, Math.min(w, h) * 0.06)}" ${st}/>`; break;
      case 'banera': o += R(x0 + 7, y0 + 7, w - 14, h - 14, Math.min(w, h) * 0.35) + `<circle cx="${x0 + 18}" cy="0" r="3" ${st}/>`; break;
      case 'tv': o += R(x0 + w * 0.15, y0 + 3, w * 0.7, 5, 1, `fill="${th.furn}"`); break;
      case 'piscina':
        o += R(x0, y0, w, h, 8, `fill="#38bdf8" fill-opacity=".28" stroke="#0284c7" stroke-width="${sw * 1.4}"`)
          + R(x0 + 12, y0 + 12, w - 24, h - 24, 4, `fill="none" stroke="#0284c7" stroke-width="${sw}" stroke-opacity=".55"`)
          + `<path d="M${x0 + 14} ${y0 + 26} H${x0 + 44} M${x0 + 14} ${y0 + 42} H${x0 + 44} M${x0 + 14} ${y0 + 58} H${x0 + 44}" stroke="#0284c7" stroke-width="${sw}"/>`;
        break;
      case 'pergola': {
        const n = Math.max(3, Math.round(w / 45));
        for (let i = 1; i < n; i++) { const xx = x0 + (w / n) * i; o += `<line x1="${xx}" y1="${y0}" x2="${xx}" y2="${-y0}" ${st} stroke-opacity=".55"/>`; }
        o += `<circle cx="${x0 + 6}" cy="${y0 + 6}" r="4" fill="${th.furn}"/><circle cx="${-x0 - 6}" cy="${y0 + 6}" r="4" fill="${th.furn}"/><circle cx="${x0 + 6}" cy="${-y0 - 6}" r="4" fill="${th.furn}"/><circle cx="${-x0 - 6}" cy="${-y0 - 6}" r="4" fill="${th.furn}"/>`;
        break;
      }
      case 'coche':
        o += R(x0 + w * 0.18, y0 + h * 0.12, w * 0.62, h * 0.76, 12, st)
          + `<line x1="${x0 + w * 0.3}" y1="${y0 + h * 0.12}" x2="${x0 + w * 0.3}" y2="${-y0 - h * 0.12}" ${st}/>`
          + `<line x1="${x0 + w * 0.66}" y1="${y0 + h * 0.12}" x2="${x0 + w * 0.66}" y2="${-y0 - h * 0.12}" ${st}/>`;
        break;
      case 'barbacoa':
        o += R(x0 + 8, y0 + 8, w * 0.55, h - 16, 4, st) + `<path d="M${x0 + 14} ${y0 + 14} H${x0 + w * 0.52} M${x0 + 14} 0 H${x0 + w * 0.52} M${x0 + 14} ${-y0 - 14} H${x0 + w * 0.52}" ${st}/>`;
        break;
      case 'tumbona': o += `<line x1="${x0 + w * 0.32}" y1="${y0}" x2="${x0 + w * 0.32}" y2="${-y0}" ${st}/>` + R(x0 + 8, y0 + 8, w * 0.2, h - 16, 4, st); break;
      case 'trastero': o += `<path d="M${x0} ${y0} L${-x0} ${-y0} M${-x0} ${y0} L${x0} ${-y0}" ${st} stroke-opacity=".35"/>`; break;
      case 'escalera': {
        const steps = Math.max(4, Math.round(w / 28));
        for (let i = 1; i < steps; i++) { const xx = x0 + (w / steps) * i; o += `<line x1="${xx}" y1="${y0}" x2="${xx}" y2="${-y0}" ${st}/>`; }
        o += `<path d="M${x0 + 10} 0 H${-x0 - 10} M${-x0 - 24} -12 L${-x0 - 10} 0 L${-x0 - 24} 12" stroke="${th.wall}" stroke-width="${sw * 1.4}" fill="none"/>`;
        break;
      }
      case 'pilar': o += R(x0, y0, w, h, 0, `fill="${th.wall}" stroke="${th.wall}" stroke-width="${sw}"`) + `<path d="M${x0} ${y0} L${-x0} ${-y0} M${-x0} ${y0} L${x0} ${-y0}" stroke="${th.bg}" stroke-width="${sw}"/>`; break;
      case 'alfombra': o += R(x0 + 8, y0 + 8, w - 16, h - 16, 2, `${st} stroke-dasharray="${px(5)} ${px(3)}" stroke-opacity=".6"`); break;
      case 'mesaCentro': o += R(x0 + 6, y0 + 6, w - 12, h - 12, 4, `${st} stroke-opacity=".5"`); break;
      case 'estanteria': case 'comoda': { const n = Math.max(2, Math.round(w / 45)); for (let i = 1; i < n; i++) { const xx = x0 + (w / n) * i; o += `<line x1="${xx}" y1="${y0}" x2="${xx}" y2="${-y0}" ${st} stroke-opacity=".6"/>`; } break; }
      case 'chimenea': o += R(x0 + 12, y0 + 8, w - 24, h - 18, 3, `fill="#f97316" fill-opacity=".22" stroke="#ea580c" stroke-width="${sw}"`); break;
      case 'cuna': o += R(x0 + 6, y0 + 6, w - 12, h - 12, 6, st) + `<line x1="${x0 + 6}" y1="${y0 + 26}" x2="${-x0 - 6}" y2="${y0 + 26}" ${st}/>`; break;
      case 'sillaOficina': o += `<circle r="${Math.min(w, h) * 0.35}" ${st}/>` + R(x0 + 6, y0 + 2, w - 12, h * 0.2, 4, st); break;
      case 'lavavajillas': case 'secadora': o += `<circle r="${Math.min(w, h) * 0.25}" ${st}/><line x1="${x0 + 6}" y1="${y0 + 8}" x2="${-x0 - 6}" y2="${y0 + 8}" ${st}/>`; break;
      case 'horno': case 'microondas': o += R(x0 + 8, y0 + 10, w - 16, h - 20, 3, st) + `<line x1="${x0 + 10}" y1="${-y0 - 6}" x2="${-x0 - 10}" y2="${-y0 - 6}" ${st} stroke-width="${sw * 1.5}"/>`; break;
      case 'muebleBajo': case 'muebleRincon': case 'despensa': case 'vinoteca': o += `<line x1="${x0 + 6}" y1="${-y0 - 5}" x2="${-x0 - 6}" y2="${-y0 - 5}" ${st}/>`; break;
      case 'muebleCajon': case 'moduloCocina': o += `<line x1="${x0 + 6}" y1="${-y0 - 5}" x2="${-x0 - 6}" y2="${-y0 - 5}" ${st}/><line x1="${-w * 0.2}" y1="${-y0 - 9}" x2="${w * 0.2}" y2="${-y0 - 9}" ${st} stroke-width="${sw * 1.6}"/>`; break;
      case 'muebleAlto': o += R(x0 + 3, y0 + 3, w - 6, h - 6, 2, `${st} stroke-dasharray="${px(5)} ${px(3)}"`); break;
      case 'campana': o += `<path d="M${x0} ${y0} L${-x0} ${-y0} M${-x0} ${y0} L${x0} ${-y0}" ${st} stroke-dasharray="${px(4)} ${px(3)}"/><circle r="${Math.min(w, h) * 0.16}" ${st}/>`; break;
      case 'peninsula': o += `<line x1="${x0}" y1="0" x2="${-x0}" y2="0" ${st} stroke-dasharray="${px(5)} ${px(3)}"/>`; break;
      case 'lavabo2': o += `<ellipse cx="${-w * 0.25}" cy="2" rx="${w * 0.19}" ry="${h * 0.3}" ${st}/><ellipse cx="${w * 0.25}" cy="2" rx="${w * 0.19}" ry="${h * 0.3}" ${st}/>`; break;
      case 'muebleBano': o += `<ellipse cx="0" cy="2" rx="${Math.min(26, w * 0.32)}" ry="${h * 0.32}" ${st}/><circle cx="0" cy="${y0 + 7}" r="2.5" ${st}/>`; break;
      case 'columnaDucha': o += `<circle cx="0" cy="4" r="${Math.min(w, h) * 0.35}" fill="#bae6fd" stroke="#0284c7" stroke-width="${sw}"/><circle cx="0" cy="4" r="3" fill="#0284c7"/>`; break;
      case 'espejoLed': o += R(x0, y0, w, h, 1, `fill="#fef08a" fill-opacity=".7" stroke="#eab308" stroke-width="${sw * 1.4}"`); break;
      case 'hornacina': o += R(x0 + 3, y0 + 3, w - 6, h - 6, 1, `${st} stroke-dasharray="${px(3)} ${px(2)}"`); break;
      case 'toallero': o += `<line x1="${x0 + 6}" y1="0" x2="${-x0 - 6}" y2="0" stroke="#ef4444" stroke-width="${sw * 1.6}"/>`; break;
      case 'moto': case 'bici': o += `<ellipse cx="${-w * 0.3}" cy="0" rx="${w * 0.14}" ry="${h * 0.16}" ${st}/><ellipse cx="${w * 0.3}" cy="0" rx="${w * 0.14}" ry="${h * 0.16}" ${st}/><line x1="${-w * 0.3}" y1="0" x2="${w * 0.3}" y2="0" ${st} stroke-width="${sw * 1.5}"/>`; break;
      case 'huerto': o += R(x0 + 6, y0 + 6, w - 12, h - 12, 4, `fill="#86efac" fill-opacity=".35" stroke="#16a34a" stroke-width="${sw}"`); break;
      case 'duchaExt': o += `<path d="M${x0} ${y0} L${-x0} ${-y0} M${-x0} ${y0} L${x0} ${-y0}" stroke="#0284c7" stroke-width="${sw}" stroke-opacity=".5"/><circle r="5" stroke="#0284c7" stroke-width="${sw}" fill="none"/>`; break;
      case 'tendedero': for (let i = 1; i <= 4; i++) { const yy = y0 + (h / 5) * i; o += `<line x1="${x0 + 6}" y1="${yy}" x2="${-x0 - 6}" y2="${yy}" ${st} stroke-opacity=".65"/>`; } break;
    }
    if (!opts.noLabel && f.name && Math.min(w, h) * s > 22 && w * s > 46) {
      const a = f.angle || 0;
      o += `<text transform="rotate(${readable(a) - a})" text-anchor="middle" dominant-baseline="central" font-size="${px(10)}" fill="${th.furn}" font-weight="600" pointer-events="none">${esc(f.name)}</text>`;
    }
    return o;
  }

  function symShape(y, s, th) {
    const px = (v) => v / s, d = SYMBOLS[y.kind] || SYMBOLS.enchufe, col = SYM_GROUPS[d.group].color, r = px(9);
    const mcHex = y.mechCustomHex || (y.mechColor && MECH_COLORS[y.mechColor]?.hex) || '';
    const gangs = Math.max(1, num(y.gangs, y.kind === 'enchufe2' ? 2 : 1));
    let o = '';
    if (d.wall) { const a = ((y.angle || 0) * Math.PI) / 180; o += `<line x1="0" y1="0" x2="${-Math.cos(a) * 8}" y2="${-Math.sin(a) * 8}" stroke="${col}" stroke-width="${px(2)}"/>`; }
    if (y.kind === 'luz') {
      o += `<circle r="${r}" fill="${th.bg}" stroke="${col}" stroke-width="${px(2)}"/><path d="M${-r * 0.7} ${-r * 0.7} L${r * 0.7} ${r * 0.7} M${r * 0.7} ${-r * 0.7} L${-r * 0.7} ${r * 0.7}" stroke="${col}" stroke-width="${px(2)}"/>`;
      if (mcHex && y.mechColor && y.mechColor !== 'blanco') o += `<circle r="${r * 0.34}" fill="${mcHex}" stroke="${th.bg}" stroke-width="${px(0.9)}"/>`;
    } else if (y.kind === 'foco') {
      o += `<circle r="${r * 0.75}" fill="${th.bg}" stroke="${col}" stroke-width="${px(2)}"/><circle r="${r * 0.3}" fill="${mcHex && y.mechColor && y.mechColor !== 'blanco' ? mcHex : col}"/>`;
    } else if (d.riser) {
      const rr = px(11.5);
      o += `<circle r="${rr}" fill="${th.bg}" stroke="${col}" stroke-width="${px(2.2)}"/><circle r="${rr * 0.68}" fill="${col}"/><text text-anchor="middle" dominant-baseline="central" font-size="${px(6.8)}" font-weight="800" fill="#fff" pointer-events="none">${esc(d.g)}</text>`;
    } else if (d.manhole) {
      const hs = px(10.5);
      o += `<rect x="${-hs}" y="${-hs}" width="${hs * 2}" height="${hs * 2}" rx="${px(2)}" fill="${th.bg}" stroke="${col}" stroke-width="${px(2.2)}"/><rect x="${-hs * 0.72}" y="${-hs * 0.72}" width="${hs * 1.44}" height="${hs * 1.44}" fill="${col}"/><text text-anchor="middle" dominant-baseline="central" font-size="${px(7)}" font-weight="800" fill="#fff" pointer-events="none">${esc(d.g)}</text>`;
    } else {
      const ringStroke = mcHex && y.mechColor && y.mechColor !== 'blanco' ? mcHex : th.bg;
      const ringW = mcHex && y.mechColor && y.mechColor !== 'blanco' ? px(2.3) : px(1.5);
      let badgeTxt = d.g;
      if (['interruptor', 'conmutador'].includes(y.kind) && y.mechMode === 'tecla2') badgeTxt = d.g + '2';
      else if (['interruptor', 'conmutador'].includes(y.kind) && y.mechMode === 'regulable') badgeTxt = 'DM';
      else if (y.kind === 'enchufe' && gangs > 1) badgeTxt = 'E' + gangs;
      o += `<circle r="${r}" fill="${col}" stroke="${ringStroke}" stroke-width="${ringW}"/><text text-anchor="middle" dominant-baseline="central" font-size="${px(badgeTxt.length > 1 ? 7.3 : 9.5)}" font-weight="800" fill="#fff" pointer-events="none">${esc(badgeTxt)}</text>`;
      if (gangs > 1 && y.kind !== 'enchufe2') {
        o += `<text x="${r * 0.92}" y="${-r * 0.78}" text-anchor="middle" font-size="${px(7.2)}" font-weight="800" fill="${th.text}" paint-order="stroke" stroke="${th.bg}" stroke-width="${px(2.5)}" pointer-events="none">×${gangs}</text>`;
      }
    }
    if (s > 1.1) o += `<text y="${r + px(9)}" text-anchor="middle" font-size="${px(8.5)}" fill="${th.text}" opacity=".75" pointer-events="none" paint-order="stroke" stroke="${th.bg}" stroke-width="${px(3)}">h${Math.round(y.height || 0)}</text>`;
    return o;
  }

  function dimShape(d, s, th, label) {
    const px = (v) => v / s;
    const a = { x: d.x1, y: d.y1 }, b = { x: d.x2, y: d.y2 }, L = dist(a, b);
    if (L < 0.01) return '';
    const ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, nx = -uy, ny = ux, off = d.offset || 0, sg = off >= 0 ? 1 : -1;
    const a2 = { x: a.x + nx * off, y: a.y + ny * off }, b2 = { x: b.x + nx * off, y: b.y + ny * off };
    const ext = px(6) * sg, gap = Math.abs(off) > px(4) ? px(3) * sg : 0;
    const tk = px(5), tx = (ux + nx) * tk / Math.SQRT2, ty = (uy + ny) * tk / Math.SQRT2;
    const ang = deg(Math.atan2(uy, ux)), ra = readable(ang), rr = (ra * Math.PI) / 180;
    const upx = Math.sin(rr), upy = -Math.cos(rr);
    const mx = (a2.x + b2.x) / 2 + upx * px(4), my = (a2.y + b2.y) / 2 + upy * px(4);
    const c = th.dim, w = px(1);
    return `<line x1="${a.x + nx * gap}" y1="${a.y + ny * gap}" x2="${a2.x + nx * ext}" y2="${a2.y + ny * ext}" stroke="${c}" stroke-width="${w}"/>
      <line x1="${b.x + nx * gap}" y1="${b.y + ny * gap}" x2="${b2.x + nx * ext}" y2="${b2.y + ny * ext}" stroke="${c}" stroke-width="${w}"/>
      <line x1="${a2.x}" y1="${a2.y}" x2="${b2.x}" y2="${b2.y}" stroke="${c}" stroke-width="${w}"/>
      <line x1="${a2.x - tx}" y1="${a2.y - ty}" x2="${a2.x + tx}" y2="${a2.y + ty}" stroke="${c}" stroke-width="${px(1.8)}"/>
      <line x1="${b2.x - tx}" y1="${b2.y - ty}" x2="${b2.x + tx}" y2="${b2.y + ty}" stroke="${c}" stroke-width="${px(1.8)}"/>
      <text x="${mx}" y="${my}" transform="rotate(${ra} ${mx} ${my})" text-anchor="middle" font-size="${px(11)}" font-weight="700" fill="${c}" paint-order="stroke" stroke="${th.bg}" stroke-width="${px(3)}" stroke-linejoin="round">${esc(label != null ? label : (d.text || fmtLen(L)))}</text>
      <line x1="${a2.x}" y1="${a2.y}" x2="${b2.x}" y2="${b2.y}" stroke="transparent" stroke-width="${px(12)}"/>`;
  }

  function openingShape(o, g, s, th) {
    const px = (v) => v / s, hw = o.width / 2, ht = g.thick / 2, c = th.opening;
    const fCol = o.frameColor || c;
    const dCol = o.doorStyle === 'cristal' ? '#38bdf8' : (o.doorColor || c);
    let inner = `<rect x="${-hw}" y="${-ht - px(2)}" width="${o.width}" height="${g.thick + px(4)}" fill="${th.bg}"/>`;
    const jamb = `<path d="M${-hw} ${-ht} V${ht} M${hw} ${-ht} V${ht}" stroke="${fCol}" stroke-width="${px(1.8)}"/>`;
    if (o.type === 'door') {
      inner += jamb;
      const sd = o.side || 1, y0 = sd * ht;
      const aOpen = sim2d.doors || 0;
      const leaf = (hx, ox, len) => {
        const sweep = ((hx > ox) !== (sd < 0)) ? 1 : 0;
        const dir = ox > hx ? 1 : -1;
        const ang = (Math.PI / 2) * (0.15 + aOpen * 0.85);
        const ex = hx + Math.cos(ang) * len * dir, ey = y0 + Math.sin(ang) * len * sd;
        const hasCustom = !!(o.doorColor || o.doorStyle === 'cristal');
        const halo = hasCustom ? `<path d="M${hx} ${y0} L${ex} ${ey}" stroke="${c}" stroke-width="${px(4.2)}" stroke-linecap="round"/>` : '';
        return `${halo}<path d="M${hx} ${y0} L${ex} ${ey}" stroke="${dCol}" stroke-width="${px(2.6)}" stroke-linecap="round"/>
          <path d="M${hx} ${y0 + sd * len} A${len} ${len} 0 0 ${sweep} ${ox} ${y0}" fill="none" stroke="${c}" stroke-width="${px(1)}" stroke-dasharray="${px(4)} ${px(3)}"/>`;
      };
      if (o.kind === 'corredera') {
        const yy = sd > 0 ? ht + px(1) : -ht - px(1) - 4;
        const shift = aOpen * o.width * 0.75 * (o.hinge === 'right' ? 1 : -1);
        inner += `<rect x="${(o.hinge === 'right' ? -hw + o.width * 0.15 : -hw - o.width * 0.15) + shift}" y="${yy}" width="${o.width}" height="4.5" fill="${o.doorColor || th.furnFill}" stroke="${c}" stroke-width="${px(1.4)}"/>`;
      } else if (o.kind === 'correderaDoble') {
        inner += `<rect x="${-hw}" y="${-ht}" width="${o.width}" height="${g.thick}" fill="${th.glass}" stroke="${fCol}" stroke-width="${px(1.3)}"/>
          <line x1="${-hw + aOpen * hw * 0.6}" y1="${-ht / 3}" x2="${px(6) + aOpen * hw * 0.6}" y2="${-ht / 3}" stroke="${dCol}" stroke-width="${px(1.6)}"/>
          <line x1="${-px(6) - aOpen * hw * 0.6}" y1="${ht / 3}" x2="${hw - aOpen * hw * 0.6}" y2="${ht / 3}" stroke="${dCol}" stroke-width="${px(1.6)}"/>`;
      } else if (o.kind === 'doble') {
        inner += leaf(-hw, 0, hw) + leaf(hw, 0, hw);
      } else if (o.kind === 'balconera') {
        inner += `<rect x="${-hw}" y="${-ht}" width="${o.width}" height="${g.thick}" fill="${th.glass}" stroke="${fCol}" stroke-width="${px(1.2)}"/>` + leaf(-hw, 0, hw) + leaf(hw, 0, hw);
      } else if (o.kind === 'garaje') {
        inner += `<rect x="${-hw}" y="${-ht}" width="${o.width}" height="${g.thick}" fill="${aOpen > 0.5 ? 'transparent' : (o.doorColor || th.furnFill)}" stroke="${c}" stroke-width="${px(1.8)}" ${aOpen > 0.5 ? `stroke-dasharray="${px(5)} ${px(4)}"` : ''}/>`;
        const segs = Math.max(4, Math.round(o.width / 45));
        if (aOpen < 0.5) for (let i = 1; i < segs; i++) { const xx = -hw + (o.width / segs) * i; inner += `<line x1="${xx}" y1="${-ht}" x2="${xx}" y2="${ht}" stroke="${c}" stroke-width="${px(1)}"/>`; }
        inner += `<line x1="${-hw}" y1="${sd * (ht + 12)}" x2="${hw}" y2="${sd * (ht + 12)}" stroke="${c}" stroke-width="${px(1)}" stroke-dasharray="${px(5)} ${px(3)}"/>
          <circle cx="0" cy="${sd * (ht + 12)}" r="${px(7)}" fill="${aOpen > 0.5 ? '#10b981' : '#f59e0b'}" stroke="${th.bg}" stroke-width="${px(1.2)}"/>
          <text x="0" y="${sd * (ht + 12)}" text-anchor="middle" dominant-baseline="central" font-size="${px(8)}" font-weight="800" fill="#fff">M</text>`;
      } else if (o.kind === 'blindada') {
        const hx = o.hinge === 'right' ? hw : -hw;
        const dir = hx < 0 ? 1 : -1, ang = (Math.PI / 2) * (0.15 + aOpen * 0.85);
        inner += `<path d="M${hx} ${y0} L${hx + Math.cos(ang) * o.width * dir} ${y0 + Math.sin(ang) * o.width * sd}" stroke="${c}" stroke-width="${px(4.8)}"/>
          <path d="M${hx} ${y0} L${hx + Math.cos(ang) * o.width * dir} ${y0 + Math.sin(ang) * o.width * sd}" stroke="${dCol}" stroke-width="${px(3.2)}"/>
          <path d="M${hx} ${y0 + sd * o.width} A${o.width} ${o.width} 0 0 ${((hx > -hx) !== (sd < 0)) ? 1 : 0} ${-hx} ${y0}" fill="none" stroke="${c}" stroke-width="${px(1.1)}" stroke-dasharray="${px(4)} ${px(3)}"/>`;
      } else if (o.kind !== 'hueco') {
        const hx = o.hinge === 'right' ? hw : -hw;
        inner += leaf(hx, -hx, o.width);
      }
    } else {
      const aWin = sim2d.windows || 0, aShut = sim2d.shutters || 0;
      inner += `<rect x="${-hw}" y="${-ht}" width="${o.width}" height="${g.thick}" fill="${aShut > 0.5 && o.shutter && o.shutter !== 'none' ? '#64748b' : th.glass}" stroke="${fCol}" stroke-width="${px(1.4)}"/>
        <line x1="${-hw}" y1="0" x2="${hw}" y2="0" stroke="${fCol}" stroke-width="${px(1)}"/>`;
      const sd = o.side || 1, y0 = sd * ht;
      if (o.kind === 'corredera') {
        inner += `<line x1="${-hw}" y1="${-ht / 3}" x2="${px(4)}" y2="${-ht / 3}" stroke="${c}" stroke-width="${px(1)}"/><line x1="${-px(4)}" y1="${ht / 3}" x2="${hw}" y2="${ht / 3}" stroke="${c}" stroke-width="${px(1)}"/>`;
      } else if (o.kind === 'abatible' || o.kind === 'oscilobatiente') {
        const swing = Math.min(o.width * 0.55, 65), ang = (Math.PI / 2) * (0.2 + aWin * 0.8);
        inner += `<path d="M${-hw} ${y0} L${-hw + Math.cos(ang) * swing} ${y0 + Math.sin(ang) * swing * sd}" stroke="${c}" stroke-width="${px(1.6)}" ${aWin > 0.05 ? '' : `opacity=".4"`}/>
          <path d="M${-hw} ${y0 + sd * swing} A${swing} ${swing} 0 0 ${sd > 0 ? 0 : 1} ${-hw + swing} ${y0}" fill="none" stroke="${c}" stroke-width="${px(1)}" stroke-dasharray="${px(3)} ${px(2.5)}"/>`;
      } else if (o.kind === 'abatible2' || o.kind === 'balconera') {
        const swing = Math.min(hw * 0.85, 65), ang = (Math.PI / 2) * (0.2 + aWin * 0.8);
        inner += `<path d="M${-hw} ${y0} L${-hw + Math.cos(ang) * swing} ${y0 + Math.sin(ang) * swing * sd} M${hw} ${y0} L${hw - Math.cos(ang) * swing} ${y0 + Math.sin(ang) * swing * sd}" stroke="${c}" stroke-width="${px(1.6)}" ${aWin > 0.05 ? '' : `opacity=".4"`}/>
          <path d="M${-hw} ${y0 + sd * swing} A${swing} ${swing} 0 0 ${sd > 0 ? 0 : 1} ${-hw + swing} ${y0}" fill="none" stroke="${c}" stroke-width="${px(1)}" stroke-dasharray="${px(3)} ${px(2.5)}"/>
          <path d="M${hw} ${y0 + sd * swing} A${swing} ${swing} 0 0 ${sd > 0 ? 1 : 0} ${hw - swing} ${y0}" fill="none" stroke="${c}" stroke-width="${px(1)}" stroke-dasharray="${px(3)} ${px(2.5)}"/>`;
      }
      if (o.shutter === 'manual' || o.shutter === 'electric') {
        const sy = -sd * (ht + px(4));
        inner += `<rect x="${-hw}" y="${sy - px(2)}" width="${o.width}" height="${px(4)}" fill="${o.shutter === 'electric' ? '#f59e0b' : c}" opacity=".85"/>`;
        if (o.shutter === 'electric') inner += `<circle cx="${hw - px(6)}" cy="${sy}" r="${px(6)}" fill="#f59e0b" stroke="${th.bg}" stroke-width="${px(1)}"/><text x="${hw - px(6)}" y="${sy}" text-anchor="middle" dominant-baseline="central" font-size="${px(7.5)}" font-weight="800" fill="#fff">E</text>`;
      }
    }
    inner += `<rect x="${-hw}" y="${-ht - px(5)}" width="${o.width}" height="${g.thick + px(10)}" fill="transparent"/>`;
    return inner;
  }

  function layerOn(e, L) {
    if (e.installVis === 'oculto') return false;
    switch (e.type) {
      case 'room': return L.rooms; case 'wall': return L.walls; case 'door': case 'window': return L.openings;
      case 'furn': return L.furn;
      case 'sym': {
        const d = SYMBOLS[e.kind] || SYMBOLS.enchufe;
        if (L[d.group] === false) return false;
        const rt = e.route || ((e.height ?? d.h ?? 110) >= 195 ? 'techo' : 'suelo');
        if (rt === 'techo' && L.instTecho === false) return false;
        if (rt !== 'techo' && L.instSuelo === false) return false;
        if (e.installVis === 'empotrado' && L.instEmpotrado === false) return false;
        return true;
      }
      case 'duct': {
        const g = (DUCT_KINDS[e.kind] || DUCT_KINDS.impulsion).group;
        if (L[g] === false) return false;
        const rt = inferDuctRoute(e);
        if (rt === 'techo' && L.instTecho === false) return false;
        if (rt !== 'techo' && L.instSuelo === false) return false;
        if ((e.installVis || 'empotrado') === 'empotrado' && L.instEmpotrado === false) return false;
        return true;
      }
      case 'dim': return L.dims; case 'text': return L.text; case 'pin': return L.pins; case 'sketch': return L.sketch !== false; default: return true;
    }
  }

  function renderElements(list, s, th, L, autoDims) {
    const px = (v) => v / s;
    const vis = list.filter((e) => layerOn(e, L));
    const wallMap = new Map(list.filter((e) => e.type === 'wall').map((w) => [w.id, w]));
    const walls = vis.filter((e) => e.type === 'wall');
    let out = '';
    // Habitaciones (con textura opcional en 2D)
    vis.filter((e) => e.type === 'room' && e.points.length >= 3).forEach((r) => {
      const pts = r.points.map((p) => p.join(',')).join(' ');
      out += `<polygon data-id="${r.id}" points="${pts}" fill="${r.color || ROOM_COLORS[0]}" fill-opacity="${th.roomOpacity}" stroke="${r.color || ROOM_COLORS[0]}" stroke-opacity=".9" stroke-width="${px(1)}"/>`;
      if (r.floorTexture && r.floorTexture !== 'liso') {
        out += `<polygon points="${pts}" fill="url(#tex-${r.floorTexture})" pointer-events="none"/>`;
      }
    });
    // Muros: contorno arquitectónico fusionado + relleno/textura (sin filtros SVG pesados para 60fps en iPad)
    const solid = walls.filter((w) => w.status !== 'demoler');
    out += solid.map((w) => `<line x1="${w.x1}" y1="${w.y1}" x2="${w.x2}" y2="${w.y2}" stroke="${th.wall}" stroke-width="${w.thick + px(2.6)}" stroke-linecap="square"/>`).join('');
    out += solid.map((w) => {
      const fillC = w.status === 'nuevo' ? th.wallNew : (w.wallColor && w.wallColor !== '#e2e8f0' ? w.wallColor : th.wallFill);
      return `<line x1="${w.x1}" y1="${w.y1}" x2="${w.x2}" y2="${w.y2}" stroke="${fillC}" stroke-width="${w.thick}" stroke-linecap="square"/>`
        + (w.wallTexture && w.wallTexture !== 'liso' ? `<line x1="${w.x1}" y1="${w.y1}" x2="${w.x2}" y2="${w.y2}" stroke="url(#tex-${w.wallTexture})" stroke-width="${w.thick}" stroke-linecap="square" pointer-events="none"/>` : '');
    }).join('');
    walls.filter((w) => w.status === 'demoler').forEach((w) => {
      const Lw = wlen(w); if (Lw < 0.01) return;
      const nx = (-(w.y2 - w.y1) / Lw) * (w.thick / 2), ny = ((w.x2 - w.x1) / Lw) * (w.thick / 2);
      out += `<polygon points="${w.x1 + nx},${w.y1 + ny} ${w.x2 + nx},${w.y2 + ny} ${w.x2 - nx},${w.y2 - ny} ${w.x1 - nx},${w.y1 - ny}" fill="${th.wallDemo}" fill-opacity=".22" stroke="${th.wallDemo}" stroke-width="${px(1.6)}" stroke-dasharray="${px(6)} ${px(4)}"/>`;
    });
    out += walls.map((w) => `<line data-id="${w.id}" x1="${w.x1}" y1="${w.y1}" x2="${w.x2}" y2="${w.y2}" stroke="transparent" stroke-width="${Math.max(w.thick, px(12))}"/>`).join('');
    // Huecos
    vis.filter((e) => e.type === 'door' || e.type === 'window').forEach((o) => {
      const w = wallMap.get(o.wallId); if (!w) return;
      const g = openingGeom(o, w);
      out += `<g data-id="${o.id}" transform="translate(${g.x} ${g.y}) rotate(${g.a})">${openingShape(o, g, s, th)}</g>`;
    });
    // Medidas automáticas de muros: cara interior real (clicable para editar al vuelo) + cara exterior
    if (autoDims && L.dims) {
      walls.forEach((w) => {
        const Lw = wlen(w); if (Lw * s < 34) return;
        const wm = wallMetrics(w, list);
        const ux = (w.x2 - w.x1) / Lw, uy = (w.y2 - w.y1) / Lw, nx = -uy, ny = ux;
        const ra = readable(deg(Math.atan2(uy, ux)));
        const offInt = w.thick / 2 + px(11);
        const ix = (w.x1 + w.x2) / 2 + nx * wm.intSide * offInt, iy = (w.y1 + w.y2) / 2 + ny * wm.intSide * offInt;
        const intTxt = fmtLen(wm.int);
        const bw = px(Math.max(26, intTxt.length * 6.4 + 10)), bh = px(15);
        out += `<g class="wall-dim-hit" data-wall-dim="${w.id}" transform="translate(${ix} ${iy}) rotate(${ra})">
          <rect x="${-bw / 2}" y="${-bh / 2}" width="${bw}" height="${bh}" rx="${px(4)}" fill="${th.bg}" fill-opacity=".86" stroke="${th.dim}" stroke-opacity=".28" stroke-width="${px(0.9)}"/>
          <text text-anchor="middle" dominant-baseline="central" font-size="${px(10)}" font-weight="700" fill="${th.dim}">${esc(intTxt)}</text>
        </g>`;
        if (Math.abs(wm.ext - wm.int) >= 0.8 && Lw * s >= 48) {
          const offExt = w.thick / 2 + px(10);
          const ex = (w.x1 + w.x2) / 2 - nx * wm.intSide * offExt, ey = (w.y1 + w.y2) / 2 - ny * wm.intSide * offExt;
          const extLbl = (wm.isPartition ? '' : 'ext ') + fmtLen(wm.ext);
          out += `<text x="${ex}" y="${ey}" transform="rotate(${ra} ${ex} ${ey})" text-anchor="middle" dominant-baseline="central" font-size="${px(8.8)}" font-weight="600" fill="${th.dim}" opacity=".62" paint-order="stroke" stroke="${th.bg}" stroke-width="${px(2.8)}" stroke-linejoin="round" pointer-events="none">${esc(extLbl)}</text>`;
        }
      });
    }
    // Mobiliario ordenado por capa vertical (alfombra -> silla bajo mesa -> mesa -> TV/lámpara sobremesa -> lámpara techo)
    const visFurn = vis.filter((e) => e.type === 'furn').slice().sort((a, b) => furnStackRank(a) - furnStackRank(b));
    const tuckedGhosts = [];
    visFurn.forEach((f, idx) => {
      let extra = '';
      if (f.texture && f.texture !== 'liso') {
        extra += `<rect x="${-f.w / 2}" y="${-f.h / 2}" width="${f.w}" height="${f.h}" fill="url(#tex-${f.texture})" pointer-events="none"/>`;
      }
      if (sim2d.kitchen > 0.05 && (MODULAR_KITCHEN.has(f.kind) || ['horno', 'microondas', 'nevera', 'lavavajillas'].includes(f.kind))) {
        const pull = 34 * sim2d.kitchen;
        extra += `<rect x="${-f.w / 2 + 3}" y="${f.h / 2}" width="${f.w - 6}" height="${pull}" fill="#f97316" fill-opacity=".22" stroke="#ea580c" stroke-width="${px(1.3)}" stroke-dasharray="${px(4)} ${px(3)}" pointer-events="none"/>`;
      }
      if (sim2d.lights && LIGHT_FURN_SET.has(f.kind) && Obra.isElementLive(f, list)) {
        const rx = Math.max(55, f.w * 0.95), ry = Math.max(55, (f.kind === 'espejoLed' || f.kind === 'carrilMagnetico' ? f.w * 0.55 : f.h * 0.95));
        extra += `<ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="url(#lightGlow2d)" pointer-events="none"/>`;
      }
      out += `<g data-id="${f.id}" transform="translate(${f.x} ${f.y}) rotate(${f.angle || 0})">${furnShape(f, s, th)}${extra}</g>`;
      // Si este mueble (ej. silla o taburete) queda oculto debajo de otro superior (ej. mesa o isla), dibujar silueta discontinua encima
      const myRank = furnStackRank(f);
      if (myRank < 0.2 && f.kind !== 'alfombra' && f.kind !== 'ducha' && f.kind !== 'piscina') {
        const covered = visFurn.slice(idx + 1).some((top) => furnStackRank(top) > myRank && furnBoxesOverlap(f, top));
        if (covered) tuckedGhosts.push(f);
      }
    });
    tuckedGhosts.forEach((f) => {
      out += `<g transform="translate(${f.x} ${f.y}) rotate(${f.angle || 0})" pointer-events="none">${furnShape(f, s, th, { ghostUnder: true, noLabel: true })}</g>`;
    });
    // Etiquetas de habitaciones
    vis.filter((e) => e.type === 'room' && e.points.length >= 3).forEach((r) => {
      const c = centroid(r.points), area = polyArea(r.points) / 10000;
      const halo = `paint-order="stroke" stroke="${th.bg}" stroke-width="${px(3.5)}" stroke-linejoin="round" stroke-opacity=".9"`;
      out += `<g pointer-events="none" text-anchor="middle"><text x="${c.x}" y="${c.y - px(4)}" font-size="${px(13)}" font-weight="800" fill="${th.text}" ${halo}>${esc(r.name || '')}</text>
        <text x="${c.x}" y="${c.y + px(11)}" font-size="${px(11)}" font-weight="700" fill="${th.text}" opacity=".82" ${halo}>${fmtNum(area, 2)} m²${r.floor ? ' · ' + esc(r.floor) : ''}</text></g>`;
    });
    // Conductos, tuberías y cableados (con distinción visual Techo/Suelo y Visto/Empotrado)
    vis.filter((e) => e.type === 'duct').forEach((d) => {
      const dk = DUCT_KINDS[d.kind] || DUCT_KINDS.impulsion;
      const w = Math.max(px(2.5), d.width || dk.w);
      const isBig = (d.width || dk.w) >= 14;
      const rt = inferDuctRoute(d);
      const isVisto = d.installVis === 'visto';
      const dashPat = isVisto ? '' : (dk.dash || (rt === 'techo' ? `${px(7)} ${px(4)}` : `${px(3)} ${px(3)}`));
      if (isBig) {
        out += `<line x1="${d.x1}" y1="${d.y1}" x2="${d.x2}" y2="${d.y2}" stroke="${dk.color}" stroke-opacity="${isVisto ? '.42' : '.22'}" stroke-width="${w}" stroke-linecap="butt" pointer-events="none"/>`;
        out += `<line x1="${d.x1}" y1="${d.y1}" x2="${d.x2}" y2="${d.y2}" stroke="${dk.color}" stroke-width="${px(isVisto ? 2.6 : 1.8)}" ${dashPat ? `stroke-dasharray="${dashPat}"` : ''} pointer-events="none"/>`;
      } else {
        if (isVisto) out += `<line x1="${d.x1}" y1="${d.y1}" x2="${d.x2}" y2="${d.y2}" stroke="#0f172a" stroke-opacity=".28" stroke-width="${px(5.2)}" stroke-linecap="round" pointer-events="none"/>`;
        out += `<line x1="${d.x1}" y1="${d.y1}" x2="${d.x2}" y2="${d.y2}" stroke="${dk.color}" stroke-width="${px(isVisto ? 3.4 : 2.6)}" stroke-linecap="round" ${dashPat ? `stroke-dasharray="${dashPat}"` : ''} pointer-events="none"/>`;
      }
      const Lw = wlen(d);
      if (Lw * s > 68) {
        const mx = (d.x1 + d.x2) / 2, my = (d.y1 + d.y2) / 2;
        const tag = (rt === 'techo' ? 'Techo' : rt === 'suelo' ? 'Suelo' : 'Pared') + (isVisto ? ' · Visto' : '');
        const ra = readable(deg(Math.atan2(d.y2 - d.y1, d.x2 - d.x1)));
        out += `<text x="${mx}" y="${my}" transform="rotate(${ra} ${mx} ${my})" text-anchor="middle" dominant-baseline="central" font-size="${px(9)}" font-weight="700" fill="${dk.color}" paint-order="stroke" stroke="${th.bg}" stroke-width="${px(3)}" stroke-linejoin="round" pointer-events="none">${tag}</text>`;
      }
      out += `<line data-id="${d.id}" x1="${d.x1}" y1="${d.y1}" x2="${d.x2}" y2="${d.y2}" stroke="transparent" stroke-width="${Math.max(w, px(12))}"/>`;
    });
    // Nudos de cambio de cota vertical (techo <-> suelo) entre tramos conectados
    const visDucts = vis.filter((e) => e.type === 'duct');
    for (let i = 0; i < visDucts.length; i++) {
      for (let j = i + 1; j < visDucts.length; j++) {
        const a = visDucts[i], b = visDucts[j];
        const za = a.height ?? (DUCT_KINDS[a.kind]?.h ?? 240), zb = b.height ?? (DUCT_KINDS[b.kind]?.h ?? 240);
        if (Math.abs(za - zb) < 25) continue;
        const ptsA = [[a.x1, a.y1], [a.x2, a.y2]], ptsB = [[b.x1, b.y1], [b.x2, b.y2]];
        ptsA.forEach(([ax, ay]) => ptsB.forEach(([bx, by]) => {
          if (Math.hypot(ax - bx, ay - by) < 5) {
            const col = (DUCT_KINDS[a.kind] || DUCT_KINDS.impulsion).color;
            out += `<g transform="translate(${ax} ${ay})" pointer-events="none"><circle r="${px(7)}" fill="${th.bg}" stroke="${col}" stroke-width="${px(2)}"/><circle r="${px(3)}" fill="${col}"/></g>`;
          }
        }));
      }
    }
    // Líneas curvas discontinuas de encendido eléctrico (interruptor / conmutador -> puntos de luz / espejo LED)
    if (L.elec !== false) {
      const byAnyId = new Map(list.map((x) => [x.id, x]));
      vis.filter((e) => e.type === 'sym' && Array.isArray(e.switchTargets) && e.switchTargets.length).forEach((sw) => {
        const swOff = sw.switchOn === false;
        sw.switchTargets.forEach((tid) => {
          const tg = byAnyId.get(tid);
          if (!tg || tg.x === undefined || tg.y === undefined) return;
          const dx = tg.x - sw.x, dy = tg.y - sw.y, d = Math.hypot(dx, dy);
          if (d < 2) return;
          const bend = Math.min(48, d * 0.24);
          const cx0 = (sw.x + tg.x) / 2 - (dy / d) * bend;
          const cy0 = (sw.y + tg.y) / 2 + (dx / d) * bend;
          out += `<path d="M${sw.x} ${sw.y} Q${cx0} ${cy0} ${tg.x} ${tg.y}" fill="none" stroke="${swOff ? '#94a3b8' : '#d97706'}" stroke-opacity="${swOff ? '.55' : '.85'}" stroke-width="${px(1.5)}" stroke-dasharray="${px(5)} ${px(3.5)}" pointer-events="none"/>`;
        });
      });
      const blockedSw = findDoorBlockedSwitches(list);
      blockedSw.forEach((info) => {
        const y = byAnyId.get(info.switchId);
        if (y) out += `<circle cx="${y.x}" cy="${y.y}" r="${px(14)}" fill="none" stroke="#ef4444" stroke-width="${px(2)}" stroke-dasharray="${px(3)} ${px(2.5)}" pointer-events="none"/>`;
      });
    }
    // Instalaciones (con simulación de halos de luz en 2D respetando Cuadro Eléctrico e interruptores)
    if (sim2d.lights) {
      vis.filter((e) => e.type === 'sym' && ['luz', 'foco', 'tiraLed', 'aplique'].includes(e.kind)).forEach((y) => {
        if (Obra.isElementLive(y, list)) {
          const rad = y.kind === 'foco' ? 95 : 155;
          out += `<circle cx="${y.x}" cy="${y.y}" r="${rad}" fill="url(#lightGlow2d)" pointer-events="none"/>`;
        }
      });
    }
    vis.filter((e) => e.type === 'sym').forEach((y) => {
      const offBadge = (['interruptor', 'conmutador', 'sensorPres'].includes(y.kind) && y.switchOn === false)
        ? `<circle cx="${px(7)}" cy="${-px(7)}" r="${px(3.5)}" fill="#ef4444" stroke="${th.bg}" stroke-width="${px(1)}"/>` : '';
      out += `<g data-id="${y.id}" transform="translate(${y.x} ${y.y})">${symShape(y, s, th)}${offBadge}</g>`;
    });
    // Cotas
    vis.filter((e) => e.type === 'dim').forEach((d) => { out += `<g data-id="${d.id}">${dimShape(d, s, th)}</g>`; });
    // Textos
    vis.filter((e) => e.type === 'text').forEach((t) => {
      out += `<text data-id="${t.id}" x="${t.x}" y="${t.y}" font-size="${t.size || 20}" font-weight="600" fill="${t.color || th.text}" text-anchor="middle" dominant-baseline="central" paint-order="stroke" stroke="${th.bg}" stroke-width="${(t.size || 20) * 0.18}" stroke-linejoin="round">${esc(t.text)}</text>`;
    });
    // Bocetos a mano alzada (Apple Pencil)
    vis.filter((e) => e.type === 'sketch' && Array.isArray(e.points) && e.points.length >= 2).forEach((k) => {
      const pts = k.points.map((p) => p[0] + ',' + p[1]).join(' ');
      out += `<polyline points="${pts}" fill="none" stroke="${k.color || '#ef4444'}" stroke-width="${Math.max(px(1.5), k.size || 4)}" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>`;
      out += `<polyline data-id="${k.id}" points="${pts}" fill="none" stroke="transparent" stroke-width="${Math.max(px(14), (k.size || 4) * 2.5)}"/>`;
    });
    // Pines de tareas / incidencias / chinchetas de fotos de rozas
    vis.filter((e) => e.type === 'pin').forEach((p) => {
      const task = p.taskId ? S().tasks.find((x) => x.id === p.taskId) : null;
      const diaryIt = p.diaryId ? (S().diary || []).find((x) => x.id === p.diaryId) : null;
      const hasPhoto = !!(p.photo || (diaryIt && diaryIt.photo));
      const col = hasPhoto ? '#0284c7' : task ? Tasks.statusOf(task.status).color : (p.color || '#ef4444');
      const r = px(11.5);
      const lbl = p.label || (diaryIt ? diaryIt.title : (task ? task.title : (hasPhoto ? 'Foto rozas' : 'Incidencia')));
      let cone = '';
      if (hasPhoto && p.showCone !== false) {
        const ca = ((p.camAngle ?? 0) * Math.PI) / 180, sp = 0.48, cl = Math.max(48, px(36));
        const x1c = Math.cos(ca - sp) * cl, y1c = Math.sin(ca - sp) * cl;
        const x2c = Math.cos(ca + sp) * cl, y2c = Math.sin(ca + sp) * cl;
        cone = `<path d="M0 0 L${x1c} ${y1c} A${cl} ${cl} 0 0 1 ${x2c} ${y2c} Z" fill="#0ea5e9" fill-opacity=".22" stroke="#0284c7" stroke-opacity=".55" stroke-width="${px(1)}" pointer-events="none"/>`;
      }
      out += `<g data-id="${p.id}" data-photo-pin="${hasPhoto ? '1' : ''}" transform="translate(${p.x} ${p.y})">
        ${cone}
        <path d="M0 0 C${-r * 0.9} ${-r * 1.1} ${-r} ${-r * 1.9} 0 ${-r * 2.4} C${r} ${-r * 1.9} ${r * 0.9} ${-r * 1.1} 0 0 Z" fill="${col}" stroke="${th.bg}" stroke-width="${px(1.8)}"/>
        ${hasPhoto
          ? `<rect x="${-r * 0.48}" y="${-r * 1.82}" width="${r * 0.96}" height="${r * 0.66}" rx="${r * 0.14}" fill="#fff"/><circle cy="${-r * 1.49}" r="${r * 0.2}" fill="${col}"/>`
          : `<circle cy="${-r * 1.5}" r="${r * 0.36}" fill="#fff"/>`}
        <text y="${px(11)}" text-anchor="middle" font-size="${px(9.5)}" font-weight="700" fill="${th.text}" paint-order="stroke" stroke="${th.bg}" stroke-width="${px(3)}" stroke-linejoin="round" pointer-events="none">${esc(lbl.length > 22 ? lbl.slice(0, 21) + '…' : lbl)}</text>
      </g>`;
    });
    return out;
  }

  function bbox(list) {
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    const add = (x, y, m = 0) => { x1 = Math.min(x1, x - m); y1 = Math.min(y1, y - m); x2 = Math.max(x2, x + m); y2 = Math.max(y2, y + m); };
    list.forEach((e) => {
      switch (e.type) {
        case 'wall': add(e.x1, e.y1, e.thick / 2); add(e.x2, e.y2, e.thick / 2); break;
        case 'duct': add(e.x1, e.y1, (e.width || 10) / 2); add(e.x2, e.y2, (e.width || 10) / 2); break;
        case 'room': case 'sketch': (e.points || []).forEach((p) => add(p[0], p[1])); break;
        case 'furn': add(e.x, e.y, Math.hypot(e.w, e.h) / 2); break;
        case 'sym': case 'text': case 'pin': add(e.x, e.y, 15); break;
        case 'dim': { const L = Math.hypot(e.x2 - e.x1, e.y2 - e.y1) || 1, nx = -(e.y2 - e.y1) / L, ny = (e.x2 - e.x1) / L, o = (e.offset || 0) * 1.3; add(e.x1, e.y1); add(e.x2, e.y2); add(e.x1 + nx * o, e.y1 + ny * o); add(e.x2 + nx * o, e.y2 + ny * o); break; }
      }
    });
    return Number.isFinite(x1) ? { x1, y1, x2, y2 } : null;
  }

  function ptSegDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    if (L2 < 1e-6) return Math.hypot(px - ax, py - ay);
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / L2, 0, 1);
    return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
  }

  function roomNetMetrics(r, list) {
    const pts = r.points || [];
    const area = pts.length >= 3 ? polyArea(pts) / 10000 : 0;
    const perim = pts.length >= 3 ? polyPerim(pts) / 100 : 0;
    const ceiling = r.ceiling || 250;
    const wallMap = new Map(list.filter((e) => e.type === 'wall').map((w) => [w.id, w]));
    let doorWidthM = 0, openingsAreaM2 = 0, doorsCount = 0, windowsCount = 0;
    if (pts.length >= 3) {
      list.forEach((o) => {
        if (o.type !== 'door' && o.type !== 'window') return;
        const w = wallMap.get(o.wallId);
        if (!w) return;
        const gx = w.x1 + (w.x2 - w.x1) * o.t;
        const gy = w.y1 + (w.y2 - w.y1) * o.t;
        const tol = Math.max(28, (w.thick || 15) / 2 + 18);
        let touches = false;
        for (let i = 0; i < pts.length; i++) {
          const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
          if (ptSegDist(gx, gy, ax, ay, bx, by) <= tol) { touches = true; break; }
        }
        if (!touches) return;
        const ow = (o.width || 80) / 100;
        const oh = Math.min(ceiling, o.height || (o.type === 'door' ? 210 : 120)) / 100;
        openingsAreaM2 += ow * oh;
        if (o.type === 'door') { doorWidthM += ow; doorsCount++; }
        else windowsCount++;
      });
    }
    const wallsGross = perim * (ceiling / 100);
    return {
      area,
      perim,
      ceiling,
      skirtingNet: Math.max(0, perim - doorWidthM),
      wallsGross,
      wallsNet: Math.max(0, wallsGross - openingsAreaM2),
      openingsArea: openingsAreaM2,
      doorWidthM,
      doorsCount,
      windowsCount,
    };
  }

  function stats(p) {
    const list = p.elements || [];
    const rooms = list.filter((e) => e.type === 'room' && e.points.length >= 3).map((r) => {
      const m = roomNetMetrics(r, list);
      return Object.assign({ id: r.id, name: r.name, color: r.color, floor: r.floor, ceiling: m.ceiling }, m);
    });
    const walls = {};
    list.filter((e) => e.type === 'wall').forEach((w) => {
      const k = w.status || 'existente';
      walls[k] = walls[k] || { len: 0, area: 0, n: 0 };
      walls[k].len += wlen(w) / 100; walls[k].area += (wlen(w) * (w.height || 250)) / 10000; walls[k].n++;
    });
    const syms = {};
    list.filter((e) => e.type === 'sym').forEach((y) => { syms[y.kind] = (syms[y.kind] || 0) + 1; });
    return {
      rooms, walls, syms,
      area: rooms.reduce((s, r) => s + r.area, 0),
      doors: list.filter((e) => e.type === 'door').length,
      windows: list.filter((e) => e.type === 'window').length,
      furn: list.filter((e) => e.type === 'furn').length,
    };
  }

  function getOnionPlan(cur = plan()) {
    if (!pui.onionOn) return null;
    const interiors = S().plans.filter((p) => p.id !== cur.id);
    if (!interiors.length) return null;
    if (pui.onionPlanId && pui.onionPlanId !== 'auto') {
      return interiors.find((p) => p.id === pui.onionPlanId) || null;
    }
    const all = S().plans;
    const idx = all.findIndex((p) => p.id === cur.id);
    if (idx > 0) return all[idx - 1];
    return all[idx + 1] || interiors[0];
  }

  function renderOnionFloor(refPlan, s) {
    if (!refPlan || !Array.isArray(refPlan.elements)) return '';
    const px = (v) => v / s;
    const op = clamp(num(pui.onionOpacity, 0.34), 0.08, 0.85);
    const cWall = '#0284c7', cFill = '#38bdf8', cRiser = '#ef4444';
    let o = `<g class="onion-layer" opacity="${op}" pointer-events="none">`;
    refPlan.elements.forEach((e) => {
      if (e.type === 'wall' && e.status !== 'demoler') {
        o += `<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="${cFill}" stroke-opacity=".35" stroke-width="${e.thick || 15}" stroke-linecap="square"/>`;
        o += `<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="${cWall}" stroke-width="${px(1.6)}" stroke-dasharray="${px(6)} ${px(4)}"/>`;
      } else if (e.type === 'furn' && (e.kind === 'escalera' || e.kind === 'pilar' || e.kind === 'bajante')) {
        o += `<g transform="translate(${e.x} ${e.y}) rotate(${e.angle || 0})">
          <rect x="${-e.w / 2}" y="${-e.h / 2}" width="${e.w}" height="${e.h}" fill="${cFill}" fill-opacity=".22" stroke="${cWall}" stroke-width="${px(1.8)}" stroke-dasharray="${px(5)} ${px(3)}"/>
          <line x1="${-e.w / 2}" y1="${-e.h / 2}" x2="${e.w / 2}" y2="${e.h / 2}" stroke="${cWall}" stroke-width="${px(1.1)}"/>
        </g>`;
      } else if (e.type === 'sym' && (SYMBOLS[e.kind]?.riser || SYMBOLS[e.kind]?.manhole)) {
        const rr = px(12);
        o += `<g transform="translate(${e.x} ${e.y})">
          <circle r="${rr}" fill="none" stroke="${cRiser}" stroke-width="${px(2)}"/>
          <line x1="${-rr * 1.4}" y1="0" x2="${rr * 1.4}" y2="0" stroke="${cRiser}" stroke-width="${px(1.3)}"/>
          <line x1="0" y1="${-rr * 1.4}" x2="0" y2="${rr * 1.4}" stroke="${cRiser}" stroke-width="${px(1.3)}"/>
          <text y="${-rr - px(4)}" text-anchor="middle" font-size="${px(8.5)}" font-weight="800" fill="${cRiser}">${esc(SYMBOLS[e.kind].g)}</text>
        </g>`;
      }
    });
    const bb = bbox(refPlan.elements);
    if (bb) {
      o += `<text x="${bb.x1}" y="${bb.y1 - px(10)}" font-size="${px(10.5)}" font-weight="700" fill="${cWall}">Calco: ${esc(refPlan.name)}</text>`;
    }
    o += `</g>`;
    return o;
  }

  function autoDetectRooms() {
    const rawWalls = els().filter((e) => e.type === 'wall' && e.status !== 'demoler' && wlen(e) >= 8);
    if (rawWalls.length < 3) {
      toast('Dibuja al menos 3 muros cerrados para detectar estancias automáticamente', 'warn');
      return;
    }
    // 1. Recopilar puntos de corte (extremos + uniones en T + cruces) con tolerancia de unión <= 8 cm
    const verts = [];
    const getVert = (x, y) => {
      let idx = verts.findIndex((v) => Math.hypot(v.x - x, v.y - y) <= 8);
      if (idx < 0) { idx = verts.length; verts.push({ x: r1(x), y: r1(y) }); }
      return idx;
    };
    rawWalls.forEach((w) => { getVert(w.x1, w.y1); getVert(w.x2, w.y2); });
    for (let i = 0; i < rawWalls.length; i++) {
      for (let j = i + 1; j < rawWalls.length; j++) {
        const a = rawWalls[i], b = rawWalls[j];
        const hit = segIntersect(a.x1, a.y1, a.x2, a.y2, b.x1, b.y1, b.x2, b.y2);
        if (hit) getVert(hit.x, hit.y);
      }
    }

    // 2. Dividir cada muro en sub-segmentos limpios entre los vértices que pasan sobre su eje
    const segMap = new Map();
    rawWalls.forEach((w) => {
      const L = wlen(w);
      const ux = (w.x2 - w.x1) / L, uy = (w.y2 - w.y1) / L;
      const capTol = Math.max(8.5, (w.thick || 15) / 2 + 2.5);
      const onWall = [];
      verts.forEach((v, idx) => {
        const along = (v.x - w.x1) * ux + (v.y - w.y1) * uy;
        const perp = Math.abs(-(v.x - w.x1) * uy + (v.y - w.y1) * ux);
        if (perp <= capTol && along >= -capTol && along <= L + capTol) {
          onWall.push({ idx, t: clamp(along / L, 0, 1) });
        }
      });
      onWall.sort((a, b) => a.t - b.t);
      const uniq = [];
      onWall.forEach((it) => { if (!uniq.length || uniq[uniq.length - 1].idx !== it.idx) uniq.push(it); });
      for (let k = 0; k < uniq.length - 1; k++) {
        const u = uniq[k].idx, v = uniq[k + 1].idx;
        if (u === v) continue;
        const key = u < v ? `${u}:${v}` : `${v}:${u}`;
        const prev = segMap.get(key);
        if (!prev || (w.thick || 15) > prev.thick) segMap.set(key, { u, v, thick: w.thick || 15 });
      }
    });

    // 3. Podar ramales abiertos (grado < 2) iterativamente
    let edges = [...segMap.values()];
    let changed = true;
    while (changed) {
      changed = false;
      const degMap = new Map();
      edges.forEach((e) => { degMap.set(e.u, (degMap.get(e.u) || 0) + 1); degMap.set(e.v, (degMap.get(e.v) || 0) + 1); });
      const next = edges.filter((e) => (degMap.get(e.u) || 0) >= 2 && (degMap.get(e.v) || 0) >= 2);
      if (next.length !== edges.length) { edges = next; changed = true; }
    }
    if (edges.length < 3) {
      toast('No se encontraron recintos cerrados por muros', 'warn');
      return;
    }

    // 4. Semiaristas dirigidas ordenadas por ángulo alrededor de cada vértice para extraer caras interiores mínimas
    const halfEdges = [];
    const outByV = new Map();
    const addHE = (from, to, thick) => {
      const id = halfEdges.length;
      const ang = Math.atan2(verts[to].y - verts[from].y, verts[to].x - verts[from].x);
      halfEdges.push({ id, from, to, thick, ang });
      if (!outByV.has(from)) outByV.set(from, []);
      outByV.get(from).push(id);
      return id;
    };
    edges.forEach((e) => {
      const h1 = addHE(e.u, e.v, e.thick);
      const h2 = addHE(e.v, e.u, e.thick);
      halfEdges[h1].twin = h2;
      halfEdges[h2].twin = h1;
    });
    outByV.forEach((list) => list.sort((a, b) => halfEdges[a].ang - halfEdges[b].ang));

    const visited = new Set();
    const innerFaces = [];
    for (let i = 0; i < halfEdges.length; i++) {
      if (visited.has(i)) continue;
      const cycle = [];
      let cur = i, guard = 0;
      while (!visited.has(cur) && guard++ < 500) {
        visited.add(cur);
        cycle.push(halfEdges[cur]);
        const v = halfEdges[cur].to;
        const outs = outByV.get(v) || [];
        const twinIdx = outs.indexOf(halfEdges[cur].twin);
        if (twinIdx < 0) break;
        cur = outs[(twinIdx - 1 + outs.length) % outs.length];
      }
      if (cur !== i || cycle.length < 3) continue;
      // Área con signo sobre los ejes: > 0 en coordenadas pantalla (Y hacia abajo) = cara interior acotada
      let signed2 = 0;
      for (let k = 0; k < cycle.length; k++) {
        const p1 = verts[cycle[k].from], p2 = verts[cycle[k].to];
        signed2 += p1.x * p2.y - p2.x * p1.y;
      }
      if (signed2 <= 12000) continue; // descartar cara exterior (< 0) y huecos minúsculos (< 0.6 m²)

      // 5. Desplazar cada lado hacia el interior (+normal izquierda = (-uy, ux) para signed2 > 0) la mitad de su grosor
      const lines = [];
      cycle.forEach((he) => {
        const a = verts[he.from], b = verts[he.to];
        const L = Math.hypot(b.x - a.x, b.y - a.y);
        if (L < 1) return;
        const ux = (b.x - a.x) / L, uy = (b.y - a.y) / L;
        if (lines.length) {
          const prev = lines[lines.length - 1];
          if (Math.abs(prev.ux * uy - prev.uy * ux) < 0.04 && (prev.ux * ux + prev.uy * uy) > 0.95) return;
        }
        const nx = -uy, ny = ux, ht = (he.thick || 15) / 2;
        lines.push({ px: a.x + nx * ht, py: a.y + ny * ht, ex: b.x + nx * ht, ey: b.y + ny * ht, ux, uy });
      });
      if (lines.length >= 2) {
        const f0 = lines[0], fL = lines[lines.length - 1];
        if (Math.abs(f0.ux * fL.uy - f0.uy * fL.ux) < 0.04 && (f0.ux * fL.ux + f0.uy * fL.uy) > 0.95) lines.pop();
      }
      if (lines.length < 3) continue;
      const pts = [];
      for (let k = 0; k < lines.length; k++) {
        const la = lines[(k - 1 + lines.length) % lines.length], lb = lines[k];
        const det = la.ux * lb.uy - la.uy * lb.ux;
        if (Math.abs(det) < 0.08) {
          pts.push([r1(lb.px), r1(lb.py)]);
        } else {
          const dx = lb.px - la.px, dy = lb.py - la.py;
          const t = clamp((dx * lb.uy - dy * lb.ux) / det, -5000, 5000);
          pts.push([r1(la.px + la.ux * t), r1(la.py + la.uy * t)]);
        }
      }
      const areaCm2 = polyArea(pts);
      if (areaCm2 >= 6000 && areaCm2 <= 5000000) innerFaces.push(pts);
    }

    if (!innerFaces.length) {
      toast('No se encontraron recintos cerrados mayores de 0,6 m²', 'warn');
      return;
    }

    pushUndo();
    const existingRooms = els().filter((e) => e.type === 'room' && Array.isArray(e.points) && e.points.length >= 3);
    const usedRoomIds = new Set();
    let updatedN = 0, createdN = 0;

    innerFaces.forEach((pts) => {
      const fc = centroid(pts);
      let match = existingRooms.find((r) => !usedRoomIds.has(r.id) && pointInPoly(rCentroidX(r), rCentroidY(r), pts));
      if (!match) match = existingRooms.find((r) => !usedRoomIds.has(r.id) && pointInPoly(fc.x, fc.y, r.points));
      if (match) {
        usedRoomIds.add(match.id);
        match.points = pts;
        updatedN++;
      } else {
        els().push({
          id: uid(),
          type: 'room',
          name: nextRoomName(),
          points: pts,
          color: nextRoomColor(),
          floor: '',
          ceiling: 250,
          note: '',
        });
        createdN++;
      }
    });

    function rCentroidX(r) { return centroid(r.points).x; }
    function rCentroidY(r) { return centroid(r.points).y; }

    commit();
    toast(`Estancias listas: ${createdN} nueva(s) y ${updatedN} ajustada(s) a las caras interiores reales`, 'success');
  }

  /* ---------- Editor: estructura ---------- */
  let gridG, staticG, overG, lastDefsKey = '', lastStaticKey = '';
  function init() {
    root = $('#view-plano');
    root.innerHTML = `
      <div class="plan-top">
        <div class="pt-group">
          <span class="pt-ic">${icon('layers', 16)}</span>
          <select id="pPlanSel" title="Planta / versión del plano"></select>
          <span class="scope-badge" id="pScopeBadge">Interior</span>
          <button class="icon-btn" data-pa="addPlan" title="Nuevo plano (planta o exterior)">${icon('plus', 17)}</button>
          <button class="icon-btn" data-pa="undo" id="pUndo" title="Deshacer (Ctrl+Z / 2 dedos)">${icon('undo', 17)}</button>
          <button class="icon-btn" data-pa="redo" id="pRedo" title="Rehacer (Ctrl+Y / 3 dedos)">${icon('redo', 17)}</button>
        </div>
        <div class="pt-group pt-3d-grp">
          <button class="tgl pt-accent-tgl" id="pEdit3dBtn" data-pa="edit3d" title="Alternar entre plano 2D cenital y editor 3D interactivo">${icon('walk', 15)}<span>Editar 3D</span></button>
          <button class="btn sm" data-pa="walk3d" title="Pasear en primera persona a 1,70 m de altura">${icon('walk', 15)}<span>Pasear 1,70m</span></button>
          <button class="btn sm" data-pa="render3d" title="Render 3D: edificio completo, maqueta, animaciones e IA">${icon('box', 15)}<span>Render 3D</span></button>
          <details class="dropdown">
            <summary class="tgl" id="pSimBtn" title="Animar puertas, ventanas, persianas, cocina y luces en 2D y 3D">${icon('bolt', 15)}<span>Simular</span></summary>
            <div class="dd-menu" id="pSimMenu">
              <button data-pa="sim2dDoors">${icon('door', 15)} Abrir / cerrar puertas y garaje</button>
              <button data-pa="sim2dWindows">${icon('window', 15)} Abrir / cerrar ventanas</button>
              <button data-pa="sim2dShutters">${icon('sliders', 15)} Bajar / subir persianas</button>
              <button data-pa="sim2dKitchen">${icon('layers', 15)} Abrir cajones y cocina</button>
              <button data-pa="sim2dLights">${icon('hint', 15)} Encender / apagar luces (Cuadro CGE)</button>
            </div>
          </details>
        </div>
        <div class="pt-group">
          <select id="pViewPreset" title="Vista por especialidad">${Object.entries(VIEW_PRESETS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}<option value="custom">Vista: Personalizada</option></select>
          <details class="dropdown">
            <summary class="tgl">${icon('eye', 15)}<span>Capas</span></summary>
            <div class="dd-menu" id="pLayers"></div>
          </details>
          <details class="dropdown" id="pOnionDrop">
            <summary class="tgl" id="pOnionBtn" title="Papel cebolla: ver planta inferior/superior semitransparente para alinear muros y bajantes">${icon('onion', 15)}<span>Cebolla</span></summary>
            <div class="dd-menu dd-opts" id="pOnionMenu"></div>
          </details>
          <button class="tgl" data-pt="snap" title="Imán: ajustar a rejilla y esquinas">${icon('magnet', 15)}<span>Imán</span></button>
          <button class="tgl" data-pt="ortho" title="Modo ortogonal">${icon('ortho', 15)}<span>Orto</span></button>
          <button class="tgl" data-pt="autoDims" title="Mostrar medidas de muros">${icon('dim', 15)}<span>Cotas</span></button>
          <button class="tgl" id="pMultiBtn" data-pa="toggleMulti" title="Multiselección">${icon('checksq', 15)}<span>Multi</span></button>
          <button class="tgl" data-pt="pencilOnly" title="Modo Apple Pencil (evita toques con la palma)">${icon('edit', 15)}<span>Pencil</span></button>
        </div>
        <div class="pt-group">
          <button class="icon-btn" data-pa="zoomOut" title="Alejar (-)">${icon('zoomout', 16)}</button>
          <button class="zoom-lbl" data-pa="zoom100" id="pZoom" title="Zoom 1:1">100%</button>
          <button class="icon-btn" data-pa="zoomIn" title="Acercar (+)">${icon('zoomin', 16)}</button>
          <button class="icon-btn" data-pa="fit" title="Encuadrar todo (0)">${icon('fit', 16)}</button>
          <details class="dropdown right">
            <summary class="tgl" title="Más opciones del plano (calcar, comparar, rejilla, estilo)">${icon('settings', 15)}<span>Opciones</span></summary>
            <div class="dd-menu dd-opts">
              <button data-pa="startAlignFloor">${icon('move', 15)} Alinear / cuadrar esta planta con otra…</button>
              <button data-pa="autoRooms">${icon('wand', 15)} Detectar estancias automáticamente</button>
              <button data-pa="squareWalls">${icon('ortho', 15)} Enderezar y escuadrar muros a 90°</button>
              <button data-pa="ghHistory">${icon('clock', 15)} Recuperar versión anterior (GitHub)…</button>
              <button data-pa="copyRefsModal">${icon('layers', 15)} Clonar estructura y bajantes de otra planta…</button>
              <button data-pa="bgModal" id="pBgBtn">${icon('image', 15)} Calcar imagen de fondo…</button>
              <button data-pa="compareModal" id="pCmpBtn">${icon('compare', 15)} Comparar Antes / Después…</button>
              <button data-pa="dupPlan">${icon('copy', 15)} Duplicar este plano…</button>
              <button data-pa="delPlan">${icon('trash', 15)} Eliminar este plano…</button>
              <div class="dd-sep"></div>
              <label class="dd-row"><span>Paso rejilla</span><select id="pGrid">${[1, 2, 5, 10, 25, 50].map((g) => `<option value="${g}">${g} cm</option>`).join('')}</select></label>
              <label class="dd-row"><span>Estilo plano</span><select id="pTheme">${Object.entries(THEMES).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select></label>
            </div>
          </details>
          <button class="tgl" id="pDeskPanelBtn" data-pa="toggleDeskPanel" title="Mostrar u ocultar panel derecho">${icon('sliders', 15)}<span>Panel</span></button>
          <details class="dropdown right">
            <summary class="btn sm primary">${icon('download', 15)}<span>Exportar</span></summary>
            <div class="dd-menu">
              <button data-pa="exportTradePdf">${icon('hammer', 15)} Pack PDF por gremios (obra)…</button>
              <button data-pa="exportPdf">${icon('receipt', 15)} Memoria Técnica completa (PDF)…</button>
              <button data-pa="exportPng">${icon('image', 15)} Imagen PNG (alta resolución)</button>
              <button data-pa="exportSvg">${icon('file', 15)} Vectorial SVG</button>
            </div>
          </details>
        </div>
      </div>
      <div class="plan-body">
        <div class="plan-tools" id="pTools">${TOOLS.map((t) => t.sep ? '<span class="tsep"></span>' : `<button data-tool="${t.id}" title="${t.label} (${t.key})">${icon(t.icon, 20)}<kbd>${t.key}</kbd></button>`).join('')}</div>
        <div class="plan-canvas">
          <svg id="planSvg" xmlns="http://www.w3.org/2000/svg"><defs id="planDefs"></defs><g id="planWorld"><g id="planGrid"></g><g id="planStatic"></g><g id="planOverlay"></g></g></svg>
          <div class="plan-3d-stage" id="plan3dStage" aria-hidden="true">
            <canvas id="plan3dCanvas"></canvas>
            <div class="p3d-mini-hud">
              <button class="btn xs" id="p3dCamToggle" title="Cambiar entre 1ª persona y Maqueta 3D">${icon('walk', 13)}<span>1ª persona</span></button>
              <button class="btn xs" id="p3dNightBtn" title="Encender o apagar luces del Cuadro Eléctrico">${icon('moon', 13)}<span>Luces</span></button>
            </div>
            <div class="r3d-dpad" id="p3dDpad" aria-label="Controles de desplazamiento">
              <button type="button" class="dp-btn dp-up" data-move="fwd" title="Avanzar (W / Flecha arriba)">▲</button>
              <button type="button" class="dp-btn dp-left" data-move="left" title="Izquierda (A / Flecha izquierda)">◀</button>
              <button type="button" class="dp-btn dp-down" data-move="back" title="Retroceder (S / Flecha abajo)">▼</button>
              <button type="button" class="dp-btn dp-right" data-move="right" title="Derecha (D / Flecha derecha)">▶</button>
            </div>
          </div>
          <div class="plan-hud">
            <div class="scale-bar" id="pScale"><i></i><span></span></div>
          </div>
          <div class="quick-pad" id="pQuickPad" aria-hidden="true"></div>
          <div class="plan-fab-bar" id="pSelBar"></div>
          <button class="plan-panel-fab" id="pPanelToggle" data-pa="togglePanel">${icon('sliders', 17)}<span>Panel</span></button>
          <div class="plan-status"><span id="psCoords">X 0 · Y 0</span><span id="psHint"></span></div>
        </div>
        <aside class="plan-panel" id="planPanel"></aside>
      </div>`;
    svg = $('#planSvg'); world = $('#planWorld'); defs = $('#planDefs');
    gridG = $('#planGrid'); staticG = $('#planStatic'); overG = $('#planOverlay');
    panel = $('#planPanel');
    lastDefsKey = ''; lastStaticKey = '';
    bind();
    setTool('select', true);
  }

  function setMobilePanel(open) {
    if (!root) return;
    root.classList.toggle('panel-open', !!open);
  }

  function syncTop() {
    const cur = plan();
    const ints = S().plans.filter((p) => (p.scope || 'interior') !== 'exterior');
    const exts = S().plans.filter((p) => p.scope === 'exterior');
    const optHTML = (p) => `<option value="${p.id}" ${p.id === cur.id ? 'selected' : ''}>${esc((p.level ? p.level + ' · ' : '') + p.name)}</option>`;
    let html = '';
    if (ints.length) html += `<optgroup label="Interiores">${ints.map(optHTML).join('')}</optgroup>`;
    if (exts.length) html += `<optgroup label="Exteriores">${exts.map(optHTML).join('')}</optgroup>`;
    $('#pPlanSel').innerHTML = html;
    const sb = $('#pScopeBadge');
    if (sb) {
      const isExt = cur.scope === 'exterior';
      sb.textContent = isExt ? 'Exterior' : 'Interior';
      sb.classList.toggle('ext', isExt);
    }
    $$('[data-pt]', root).forEach((b) => b.classList.toggle('on', !!pui[b.dataset.pt]));
    $('#pGrid').value = String(pui.grid);
    $('#pTheme').value = S().settings.planTheme in THEMES ? S().settings.planTheme : 'paper';
    const names = { grid: 'Rejilla', rooms: 'Habitaciones', walls: 'Muros', openings: 'Puertas y ventanas', furn: 'Mobiliario', elec: 'Iluminación y electricidad', fonta: 'Fontanería y agua', clima: 'Aire acondicionado y conductos', domo: 'Domótica y control', instTecho: 'Instalaciones por techo', instSuelo: 'Instalaciones por suelo / pared', instEmpotrado: 'Ver tramos empotrados (ocultos)', dims: 'Cotas y medidas', text: 'Textos', pins: 'Pines y tareas', sketch: 'Bocetos (Apple Pencil)' };
    $('#pLayers').innerHTML = Object.keys(DEF_LAYERS).map((k) => `<label class="chk"><input type="checkbox" data-layer="${k}" ${pui.layers[k] ? 'checked' : ''}> ${names[k]}</label>`).join('');
    const vp = $('#pViewPreset'); if (vp) vp.value = pui.viewPreset || 'todo';
    const bgB = $('#pBgBtn'); if (bgB) bgB.classList.toggle('on', !!cur.bgImage);
    const cmpB = $('#pCmpBtn'); if (cmpB) cmpB.classList.toggle('on', !!compareId);
    const onB = $('#pOnionBtn'); if (onB) onB.classList.toggle('on', !!(pui.onionOn || alignFloor.active));
    const onM = $('#pOnionMenu');
    if (onM) {
      const others = S().plans.filter((p) => p.id !== cur.id);
      const activeRef = getOnionPlan(cur);
      onM.innerHTML = others.length ? `
        <label class="chk"><input type="checkbox" id="pOnionChk" ${pui.onionOn ? 'checked' : ''}> <b>Ver papel cebolla</b></label>
        <label class="dd-row"><span>Planta base</span><select id="pOnionSel">
          <option value="auto" ${(!pui.onionPlanId || pui.onionPlanId === 'auto') ? 'selected' : ''}>Auto (${esc(others[Math.max(0, S().plans.findIndex((p) => p.id === cur.id) - 1)]?.name || others[0].name)})</option>
          ${others.map((p) => `<option value="${p.id}" ${pui.onionPlanId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
        </select></label>
        <label class="dd-row"><span>Opacidad</span><input type="range" id="pOnionOp" min="0.1" max="0.75" step="0.05" value="${pui.onionOpacity ?? 0.34}" style="width:95px"></label>
        <label class="chk"><input type="checkbox" id="pOnionSnapChk" ${pui.onionSnap !== false ? 'checked' : ''}> Imantar a muros/bajantes</label>
        ${activeRef ? `<div class="muted small" style="padding:2px 8px">Referencia abajo: <b>${esc(activeRef.name)}</b></div>` : ''}
        <div class="dd-sep"></div>
        <button data-pa="startAlignFloor" style="font-weight:700;color:var(--accent)">${icon('move', 14)} ${alignFloor.active ? 'Salir de alinear planta' : 'Alinear / mover planta actual encima…'}</button>
        <button data-pa="copyRefsModal">${icon('copy', 14)} Clonar estructura / bajantes aquí…</button>
      ` : '<div class="muted small" style="padding:8px">Crea otra planta para usar el papel cebolla.</div>';
    }
    const dpb = $('#pDeskPanelBtn'); if (dpb) dpb.classList.toggle('on', !pui.panelHidden);
    const mb = $('#pMultiBtn'); if (mb) mb.classList.toggle('on', !!multiMode);
    const simB = $('#pSimBtn'); if (simB) simB.classList.toggle('on', !!(sim2d.doors > 0 || sim2d.windows > 0 || sim2d.shutters > 0 || sim2d.kitchen > 0 || sim2d.lights));
    const e3B = $('#pEdit3dBtn'); if (e3B) e3B.classList.toggle('on', !!inline3d.active);
    if (root) {
      root.classList.toggle('panel-hidden', !!pui.panelHidden);
      root.classList.toggle('mode-3d', !!inline3d.active);
    }
    $('#pUndo').disabled = !undoStack.length; $('#pRedo').disabled = !redoStack.length;
    updateSelBar();
    syncQuickPad();
  }

  function updateSelBar() {
    const bar = $('#pSelBar');
    if (!bar) return;
    if (alignFloor.active) {
      const refP = getOnionPlan();
      const twoMsg = alignFloor.twoPt
        ? (!alignFloor.ptA ? '1/2: Toca esquina o bajante de ESTA planta' : `2/2: Toca la misma esquina en «${esc(refP ? refP.name : 'planta base')}»`)
        : `Alineando «${esc(plan().name)}» (mueve todo, incl. bloqueados)`;
      bar.innerHTML = `<span class="small" style="font-weight:700;padding:0 6px">${icon('move', 14)} ${twoMsg}</span>
        <button class="btn sm ${alignFloor.twoPt ? 'primary' : ''}" data-pa="alignTwoPt" title="Toca una esquina de esta planta y luego su pareja en la planta inferior">${icon('pin', 14)} ${alignFloor.twoPt ? 'Cancelar 2 ptos' : 'Encajar 2 puntos'}</button>
        <button class="btn sm" data-pa="alignSnapCorner" title="Superponer esquina superior-izquierda sobre la planta inferior">${icon('fit', 14)} Traer encima</button>
        <button class="btn sm" data-pa="alignNudgeL" title="Mover izquierda (${alignFloor.step} cm)">${icon('arrowL', 14)}</button>
        <button class="btn sm" data-pa="alignNudgeU" title="Mover arriba (${alignFloor.step} cm)">${icon('arrowU', 14)}</button>
        <button class="btn sm" data-pa="alignNudgeD" title="Mover abajo (${alignFloor.step} cm)">${icon('arrowD', 14)}</button>
        <button class="btn sm" data-pa="alignNudgeR" title="Mover derecha (${alignFloor.step} cm)">${icon('arrowR', 14)}</button>
        <button class="btn sm" data-pa="alignRot90" title="Girar toda la planta 90°">${icon('rotate', 14)} 90°</button>
        <button class="btn sm primary" data-pa="stopAlignFloor">${icon('check', 15)} Listo</button>`;
      bar.classList.add('show');
      return;
    }
    if (linkSwitchId) {
      const sw = byId(linkSwitchId);
      if (!sw) { linkSwitchId = null; }
      else {
        const cnt = (sw.switchTargets || []).length;
        bar.innerHTML = `<span class="small" style="font-weight:700;padding:0 8px">${icon('bolt', 14)} Toca luces o espejos LED para vincular (${cnt})</span>
          <button class="btn sm primary" data-pa="stopLinkSwitch">${icon('check', 15)} Listo</button>`;
        bar.classList.add('show');
        return;
      }
    }
    const el = sel && byId(sel);
    if (draft && (draft.type === 'wall' || draft.type === 'poly' || draft.type === 'duct')) {
      bar.innerHTML = (draft.type === 'wall' ? `<button class="btn sm" data-pa="wallLenPrompt">${icon('ruler', 15)} Medida (cm)</button>` : '')
        + `<button class="btn sm primary" data-pa="finishDraft">${icon('check', 15)} Terminar</button><button class="btn sm" data-pa="cancelDraft">${icon('x', 15)} Cancelar</button>`;
      bar.classList.add('show');
      return;
    }
    if (placing) {
      bar.innerHTML = (placing.t === 'furn' ? `<button class="btn sm" data-pa="rotPlacing">${icon('rotate', 15)} Girar</button>` : '')
        + `<button class="btn sm" data-pa="togglePanel">${icon('layers', 15)} Cambiar</button>`
        + `<button class="btn sm" data-pa="cancelDraft">${icon('x', 15)} Listo</button>`;
      bar.classList.add('show');
      return;
    }
    if (multiSel.size > 1) {
      bar.innerHTML = `<span class="small" style="font-weight:700;padding:0 6px">${multiSel.size} sel.</span>
        <button class="btn sm" data-pa="lockSel" title="Bloquear / desbloquear">${icon('lock', 15)}</button>
        <button class="btn sm" data-pa="dupSel">${icon('copy', 15)}</button>
        <button class="btn sm danger" data-pa="delSel">${icon('trash', 15)}</button>
        <button class="btn sm" data-pa="clearSel">${icon('x', 15)}</button>`;
      bar.classList.add('show');
      return;
    }
    if (!el) { bar.innerHTML = ''; bar.classList.remove('show'); return; }
    const canRot = el.type === 'furn' || el.type === 'sym' || el.type === 'door';
    bar.innerHTML = `
      <button class="btn sm primary" data-pa="openPanel">${icon('sliders', 15)} Editar</button>
      ${inline3d.active && el.type === 'furn' && !el.locked ? `<button class="btn sm" data-pa="zDown" title="Bajar 10 cm">Z-</button><button class="btn sm" data-pa="zUp" title="Subir 10 cm">Z+</button>` : ''}
      <button class="btn sm" data-pa="lockSel" title="${el.locked ? 'Desbloquear' : 'Bloquear'}">${icon(el.locked ? 'unlock' : 'lock', 15)}</button>
      ${canRot && !el.locked ? `<button class="btn sm" data-pa="rotSel">${icon('rotate', 15)}</button>` : ''}
      <button class="btn sm" data-pa="dupSel">${icon('copy', 15)}</button>
      ${!el.locked ? `<button class="btn sm danger" data-pa="delSel">${icon('trash', 15)}</button>` : ''}`;
    bar.classList.add('show');
  }

  function setTool(id, silent) {
    tool = id; draft = null; placing = null; hoverOpen = null; snapInd = null;
    if (id !== 'select') sel = null;
    if (id === 'quick' && !quickState.pt) {
      const ws = els().filter((e) => e.type === 'wall');
      quickState.pt = ws.length ? { x: ws[ws.length - 1].x2, y: ws[ws.length - 1].y2 } : { x: 100, y: 100 };
      quickState.chainIds = [];
      quickState.turnSign = 0;
    }
    if (!svg) return;
    $$('#pTools button').forEach((b) => b.classList.toggle('active', b.dataset.tool === id));
    svg.setAttribute('class', 'tool-' + id);
    $('#psHint').textContent = HINTS[id] || '';
    syncQuickPad();
    if (!silent) {
      renderPanel();
      requestRender();
      if (window.innerWidth <= 900 && (id === 'furn' || id === 'sym')) setMobilePanel(true);
    }
  }

  /* ---------- Historial ---------- */
  function pushUndo(snapshot) {
    undoStack.push(snapshot || JSON.stringify(els()));
    if (undoStack.length > 150) undoStack.shift();
    redoStack = [];
    syncUndo();
  }
  function syncUndo() { if (!root) return; $('#pUndo').disabled = !undoStack.length; $('#pRedo').disabled = !redoStack.length; }
  function doUndo() {
    if (!undoStack.length) return;
    redoStack.push(JSON.stringify(els()));
    plan().elements = JSON.parse(undoStack.pop());
    afterHistory();
  }
  function doRedo() {
    if (!redoStack.length) return;
    undoStack.push(JSON.stringify(els()));
    plan().elements = JSON.parse(redoStack.pop());
    afterHistory();
  }
  function afterHistory() { if (sel && !byId(sel)) sel = null; draft = null; Store.save(); syncUndo(); renderPanel(); requestRender(); }
  function commit() { Store.save(); syncUndo(); renderPanel(); requestRender(); }

  /* ---------- Vista ---------- */
  function requestRender() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); }
  function toWorld(e) { const r = svg.getBoundingClientRect(); return { x: (e.clientX - r.left - view.x) / view.s, y: (e.clientY - r.top - view.y) / view.s }; }
  function zoomAt(sx, sy, f) {
    const ns = clamp(view.s * f, MIN_S, MAX_S);
    const wx = (sx - view.x) / view.s, wy = (sy - view.y) / view.s;
    view.s = ns; view.x = sx - wx * ns; view.y = sy - wy * ns;
    requestRender();
  }
  function zoomBy(f) { const r = svg.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, f); }
  function fit() {
    const r = svg.getBoundingClientRect(); if (!r.width || !r.height) return;
    const b = bbox(els()) || { x1: -50, y1: -50, x2: 650, y2: 450 };
    const pad = 70, bw = Math.max(b.x2 - b.x1, 50), bh = Math.max(b.y2 - b.y1, 50);
    view.s = clamp(Math.min((r.width - pad * 2) / bw, (r.height - pad * 2) / bh), MIN_S, MAX_S);
    view.x = r.width / 2 - (b.x1 + bw / 2) * view.s;
    view.y = r.height / 2 - (b.y1 + bh / 2) * view.s;
    requestRender();
  }

  function drawInline3D() {
    if (!inline3d.active || !root) return;
    const c = $('#plan3dCanvas', root), wrap = $('#plan3dStage', root);
    if (!c || !wrap) return;
    const rect = wrap.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width)), h = Math.max(240, Math.round(rect.height));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    inline3d.showFurn = pui.layers.furn !== false;
    inline3d.showClima = !!pui.layers.clima;
    inline3d.showElec = !!pui.layers.elec;
    inline3d.showFonta = !!pui.layers.fonta;
    inline3d.showDomo = !!pui.layers.domo;
    inline3d.showTecho = pui.layers.instTecho !== false;
    inline3d.showSuelo = pui.layers.instSuelo !== false;
    inline3d.showEmpotrado = pui.layers.instEmpotrado !== false;
    inline3d.showNotes = !!pui.layers.text || !!pui.layers.pins;
    inline3d.showLegend = false;
    inline3d.animDoors = sim2d.doors || 0;
    inline3d.animGarage = sim2d.doors || 0;
    inline3d.animWindows = sim2d.windows || 0;
    inline3d.animShutters = sim2d.shutters || 0;
    inline3d.animKitchen = sim2d.kitchen || 0;
    inline3d.nightMode = !!(inline3d.nightMode || sim2d.lights);
    inline3d.sel3dId = sel;
    render3DCanvas(c, inline3d);
  }

  function syncInline3DHud() {
    if (!root) return;
    const dpad = $('#p3dDpad', root);
    if (dpad) dpad.style.display = inline3d.camMode === 'fp' ? 'grid' : 'none';
    const camBtn = $('#p3dCamToggle', root);
    if (camBtn) {
      const isFP = inline3d.camMode === 'fp';
      camBtn.innerHTML = `${icon(isFP ? 'box' : 'walk', 13)}<span>${isFP ? 'Maqueta' : '1ª pers.'}</span>`;
      camBtn.title = isFP ? 'Cambiar a Maqueta 3D' : 'Cambiar a Primera persona';
    }
    const nb = $('#p3dNightBtn', root);
    if (nb) nb.classList.toggle('on', !!(inline3d.nightMode || sim2d.lights));
  }

  function toggleInline3D() {
    if (!root || inline3d.transitioning) return;
    const stage = $('#plan3dStage', root);
    if (!inline3d.active) {
      const list0 = els(), b0 = bbox(list0) || { x1: 0, y1: 0, x2: 800, y2: 600 };
      const rooms = list0.filter((e) => e.type === 'room' && e.points.length >= 3);
      const startPt = rooms.length ? centroid(rooms[0].points) : { x: (b0.x1 + b0.x2) / 2, y: (b0.y1 + b0.y2) / 2 };
      Object.assign(inline3d, {
        active: true, transitioning: true, camMode: 'orbit',
        yaw: 0, pitch: 86, zoom: 1, wallCut: 0.06,
        fpX: startPt.x, fpY: startPt.y, fpYaw: 0, fpPitch: -3, eyeZ: 165,
      });
      if (stage) stage.setAttribute('aria-hidden', 'false');
      syncTop(); syncInline3DHud();
      const t0 = performance.now(), dur = 460;
      const step = (now) => {
        const u = clamp((now - t0) / dur, 0, 1);
        const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        inline3d.pitch = 86 - 44 * e;
        inline3d.yaw = -32 * e;
        inline3d.wallCut = 0.06 + 0.88 * e;
        drawInline3D();
        if (u < 1) requestAnimationFrame(step);
        else {
          inline3d.camMode = 'fp';
          inline3d.transitioning = false;
          syncInline3DHud();
          drawInline3D();
        }
      };
      requestAnimationFrame(step);
    } else {
      inline3d.transitioning = true;
      inline3d.camMode = 'orbit';
      const p0 = inline3d.pitch || 42, y0 = inline3d.yaw || -32, w0 = inline3d.wallCut || 0.92;
      const t0 = performance.now(), dur = 260;
      const step = (now) => {
        const u = clamp((now - t0) / dur, 0, 1);
        const e = u * u;
        inline3d.pitch = p0 + (86 - p0) * e;
        inline3d.yaw = y0 * (1 - e);
        inline3d.wallCut = w0 * (1 - e) + 0.05 * e;
        drawInline3D();
        if (u < 1) requestAnimationFrame(step);
        else {
          inline3d.active = false;
          inline3d.transitioning = false;
          if (stage) stage.setAttribute('aria-hidden', 'true');
          syncTop();
          requestRender();
        }
      };
      requestAnimationFrame(step);
    }
  }

  function render() {
    if (!svg || !svg.isConnected) return;
    if (inline3d.active) { drawInline3D(); return; }
    const th = T(), s = view.s, r = svg.getBoundingClientRect();
    svg.style.background = th.bg;
    world.setAttribute('transform', `translate(${view.x} ${view.y}) scale(${s})`);

    // 1. Actualizar <defs> y rejilla solo cuando cambie escala/tema (evita recompilar patrones SVG en cada gesto en iPad)
    let m = 0, M = 100;
    if (pui.layers.grid) {
      m = 10; if (m * s < 7) m = 50; if (m * s < 7) m = 0;
      M = 100; if (M * s < 10) M = 500; if (M * s < 10) M = 1000;
    }
    const sBucket = Math.round(Math.log2(Math.max(0.02, s)) * 6);
    const defsKey = `${S().settings.planTheme}:${pui.layers.grid ? `${m}:${M}:${sBucket}` : '0'}`;
    if (defsKey !== lastDefsKey) {
      lastDefsKey = defsKey;
      const texDefs = `
        <radialGradient id="lightGlow2d"><stop offset="0%" stop-color="#fde047" stop-opacity=".75"/><stop offset="45%" stop-color="#fbbf24" stop-opacity=".28"/><stop offset="100%" stop-color="#fbbf24" stop-opacity="0"/></radialGradient>
        <pattern id="tex-madera" width="40" height="14" patternUnits="userSpaceOnUse"><path d="M0 7H40 M15 0V7 M35 7V14" stroke="rgba(120,72,24,0.22)" stroke-width="1" fill="none"/></pattern>
        <pattern id="tex-azulejo" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" stroke="rgba(15,23,42,0.2)" stroke-width="1" fill="none"/></pattern>
        <pattern id="tex-metro" width="30" height="15" patternUnits="userSpaceOnUse"><path d="M0 0H30 M0 7.5H30 M0 0V7.5 M15 7.5V15" stroke="rgba(15,23,42,0.2)" stroke-width="1" fill="none"/></pattern>
        <pattern id="tex-marmol" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M0 20 Q20 5 45 25 T60 40 M10 55 Q35 35 60 50" stroke="rgba(100,116,139,0.24)" stroke-width="1.2" fill="none"/></pattern>
        <pattern id="tex-microcemento" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="5" cy="7" r="1" fill="rgba(15,23,42,0.14)"/><circle cx="17" cy="15" r="1.2" fill="rgba(15,23,42,0.12)"/><circle cx="12" cy="21" r=".8" fill="rgba(15,23,42,0.14)"/></pattern>
        <pattern id="tex-piedra" width="40" height="30" patternUnits="userSpaceOnUse"><path d="M0 15L14 12L28 17L40 14 M14 0V12 M28 17V30" stroke="rgba(15,23,42,0.22)" stroke-width="1" fill="none"/></pattern>
        <pattern id="tex-cesped" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M4 10L6 6M14 16L16 12M10 18L11 14" stroke="rgba(22,163,74,0.35)" stroke-width="1.2" stroke-linecap="round"/></pattern>`;
      defs.innerHTML = texDefs + (pui.layers.grid
        ? (m ? `<pattern id="gMinor" width="${m}" height="${m}" patternUnits="userSpaceOnUse"><path d="M${m} 0H0V${m}" fill="none" stroke="${th.grid}" stroke-width="${1.6 / s}"/></pattern>` : '')
          + `<pattern id="gMajor" width="${M}" height="${M}" patternUnits="userSpaceOnUse"><path d="M${M} 0H0V${M}" fill="none" stroke="${th.gridMajor}" stroke-width="${1.8 / s}"/></pattern>`
        : '');
    }

    if (pui.layers.grid) {
      const x0 = -view.x / s, y0 = -view.y / s, w = r.width / s, h = r.height / s;
      gridG.innerHTML = (m ? `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="url(#gMinor)" pointer-events="none"/>` : '')
        + `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="url(#gMajor)" pointer-events="none"/>`;
    } else if (gridG.innerHTML) gridG.innerHTML = '';

    // 2. No regenerar los elementos estáticos del plano durante el paneo puro o movimiento de cursor (fluidez instantánea 120Hz)
    const isPurePan = !!(drag && drag.mode === 'pan');
    if (!isPurePan) {
      const bgi = plan().bgImage;
      const onionP = getOnionPlan();
      const onionKey = onionP ? `${onionP.id}:${pui.onionOpacity}:${onionP.elements.length}` : '';
      const staticKey = `${plan().id}:${sBucket}:${S().settings.planTheme}:${pui.autoDims}:${compareId || ''}:${compareOpacity}:${onionKey}:${linkSwitchId || ''}:${JSON.stringify(pui.layers)}:${JSON.stringify(sim2d)}:${bgi ? `${bgi.x},${bgi.y},${bgi.w},${bgi.h},${bgi.opacity}` : ''}:${JSON.stringify(els())}`;
      if (staticKey !== lastStaticKey) {
        lastStaticKey = staticKey;
        let bg = '';
        if (bgi && bgi.src) {
          bg = `<image href="${bgi.src}" x="${bgi.x || 0}" y="${bgi.y || 0}" width="${bgi.w || 1000}" height="${bgi.h || 800}" opacity="${bgi.opacity ?? 0.45}" preserveAspectRatio="none" pointer-events="none"/>`;
        }
        let onionSvg = onionP ? renderOnionFloor(onionP, s) : '';
        let cmp = '';
        if (compareId && compareId !== plan().id) {
          const cp = S().plans.find((x) => x.id === compareId);
          if (cp) cmp = `<g opacity="${compareOpacity}" pointer-events="none">${renderElements(cp.elements, s, th, pui.layers, false).replace(/ data-id="[^"]*"/g, '').replace(/ data-wall-dim="[^"]*"/g, '')}</g>`;
        }
        staticG.innerHTML = bg + onionSvg + cmp + renderElements(els(), s, th, pui.layers, pui.autoDims);
      }
    }

    // 3. Superposición ligera (selección, cursores y borradores en vivo)
    let calibSvg = '';
    if (calib && calib.a && cursor) {
      const px = (v) => v / s;
      calibSvg = `<line x1="${calib.a.x}" y1="${calib.a.y}" x2="${cursor.x}" y2="${cursor.y}" stroke="#ef4444" stroke-width="${px(2.5)}" stroke-dasharray="${px(6)} ${px(4)}" pointer-events="none"/><circle cx="${calib.a.x}" cy="${calib.a.y}" r="${px(5)}" fill="#ef4444"/>`;
    }
    overG.innerHTML = overlay(s, th) + calibSvg;

    $('#pZoom').textContent = Math.round(s * 100) + '%';
    const cands = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000];
    const len = cands.find((c) => c * s >= 70) || 5000;
    const sb = $('#pScale'); sb.querySelector('i').style.width = len * s + 'px'; sb.querySelector('span').textContent = len >= 100 ? `${len / 100} m` : `${len} cm`;
  }

  /* ---------- Superposición: selección y borradores ---------- */
  function overlay(s, th) {
    const px = (v) => v / s, sc = th.sel;
    let o = '';
    const coarse = matchMedia('(pointer: coarse)').matches;
    const hr = coarse ? 9 : 6.5, hsq = coarse ? 12 : 9;
    const handle = (x, y, h, sq) => sq
      ? `<rect class="handle" data-handle="${h}" x="${x - px(hsq / 2)}" y="${y - px(hsq / 2)}" width="${px(hsq)}" height="${px(hsq)}" fill="${sc}" stroke="#fff" stroke-width="${px(1.8)}"/>`
      : `<circle class="handle" data-handle="${h}" cx="${x}" cy="${y}" r="${px(hr)}" fill="#fff" stroke="${sc}" stroke-width="${px(2.5)}"/>`;
    const label = (x, y, txt, ang = 0) => `<g transform="translate(${x} ${y}) rotate(${readable(ang)})" pointer-events="none"><rect x="${-px(txt.length * 3.6 + 8)}" y="${-px(10)}" width="${px(txt.length * 7.2 + 16)}" height="${px(20)}" rx="${px(6)}" fill="${sc}"/><text text-anchor="middle" dominant-baseline="central" font-size="${px(11.5)}" font-weight="700" fill="#fff">${esc(txt)}</text></g>`;
    const el = sel && byId(sel);
    if (alignFloor.active) {
      const ab = bbox(els());
      if (ab) {
        o += `<rect x="${ab.x1 - px(8)}" y="${ab.y1 - px(8)}" width="${ab.x2 - ab.x1 + px(16)}" height="${ab.y2 - ab.y1 + px(16)}" rx="${px(8)}" fill="${sc}" fill-opacity=".04" stroke="${sc}" stroke-width="${px(2.2)}" stroke-dasharray="${px(8)} ${px(5)}" pointer-events="none"/>`;
        o += label((ab.x1 + ab.x2) / 2, ab.y1 - px(20), `Mover conjunto «${plan().name}» (arrastra para cuadrar)`);
      }
      if (alignFloor.snapMatch) {
        const sm = alignFloor.snapMatch;
        o += `<circle cx="${sm.x}" cy="${sm.y}" r="${px(13)}" fill="#10b981" fill-opacity=".2" stroke="#10b981" stroke-width="${px(2.5)}" pointer-events="none"/>`;
        o += `<line x1="${sm.x - px(18)}" y1="${sm.y}" x2="${sm.x + px(18)}" y2="${sm.y}" stroke="#10b981" stroke-width="${px(2)}" pointer-events="none"/>`;
        o += `<line x1="${sm.x}" y1="${sm.y - px(18)}" x2="${sm.x}" y2="${sm.y + px(18)}" stroke="#10b981" stroke-width="${px(2)}" pointer-events="none"/>`;
        o += label(sm.x, sm.y - px(22), 'Esquina encajada');
      }
      if (alignFloor.twoPt && alignFloor.ptA) {
        const pa = alignFloor.ptA;
        o += `<circle cx="${pa.x}" cy="${pa.y}" r="${px(9)}" fill="#f97316" fill-opacity=".28" stroke="#f97316" stroke-width="${px(2.5)}" pointer-events="none"/>`;
        if (cursor) {
          const refP = getOnionPlan();
          const qb = refP ? snapToPlanAnchors(cursor, refP.elements) : cursor;
          o += `<line x1="${pa.x}" y1="${pa.y}" x2="${qb.x}" y2="${qb.y}" stroke="#10b981" stroke-width="${px(2.2)}" stroke-dasharray="${px(6)} ${px(4)}" pointer-events="none"/>`;
          o += `<circle cx="${qb.x}" cy="${qb.y}" r="${px(8)}" fill="none" stroke="#10b981" stroke-width="${px(2.4)}" pointer-events="none"/>`;
        }
      } else if (alignFloor.twoPt && cursor) {
        const qa = snapToPlanAnchors(cursor, els());
        o += `<circle cx="${qa.x}" cy="${qa.y}" r="${px(8)}" fill="none" stroke="#f97316" stroke-width="${px(2.4)}" pointer-events="none"/>`;
      }
    }
    // Resaltado de multiselección y recuadro de marquesina
    if (multiSel.size > 0) {
      multiSel.forEach((mid) => {
        const me = byId(mid); if (!me) return;
        const mb = bbox([me]); if (!mb) return;
        o += `<rect x="${mb.x1 - px(4)}" y="${mb.y1 - px(4)}" width="${mb.x2 - mb.x1 + px(8)}" height="${mb.y2 - mb.y1 + px(8)}" rx="${px(4)}" fill="${sc}" fill-opacity=".08" stroke="${sc}" stroke-width="${px(1.8)}" stroke-dasharray="${px(5)} ${px(3)}" pointer-events="none"/>`;
      });
    }
    if (drag && drag.mode === 'marquee' && drag.cur) {
      const mx = Math.min(drag.start.x, drag.cur.x), my = Math.min(drag.start.y, drag.cur.y);
      const mw = Math.abs(drag.cur.x - drag.start.x), mh = Math.abs(drag.cur.y - drag.start.y);
      o += `<rect x="${mx}" y="${my}" width="${mw}" height="${mh}" fill="${sc}" fill-opacity=".12" stroke="${sc}" stroke-width="${px(1.6)}" stroke-dasharray="${px(6)} ${px(3)}" pointer-events="none"/>`;
    }
    if (el && multiSel.size <= 1) {
      if (el.locked) {
        const lb = bbox([el]);
        if (lb) o += label((lb.x1 + lb.x2) / 2, lb.y1 - px(14), 'Bloqueado');
      }
      switch (el.type) {
        case 'wall': {
          const wm = wallMetrics(el, els());
          const wLbl = Math.abs(wm.ext - wm.int) >= 0.5 ? `Int ${fmtLenU(wm.int)} · Ext ${fmtLenU(wm.ext)}` : fmtLenU(wm.int);
          o += `<line x1="${el.x1}" y1="${el.y1}" x2="${el.x2}" y2="${el.y2}" stroke="${sc}" stroke-opacity=".35" stroke-width="${el.thick + px(8)}" stroke-linecap="square" pointer-events="none"/>`;
          o += label((el.x1 + el.x2) / 2, (el.y1 + el.y2) / 2, wLbl, deg(Math.atan2(el.y2 - el.y1, el.x2 - el.x1)));
          o += handle(el.x1, el.y1, 'p1') + handle(el.x2, el.y2, 'p2');
          break;
        }
        case 'duct':
          o += `<line x1="${el.x1}" y1="${el.y1}" x2="${el.x2}" y2="${el.y2}" stroke="${sc}" stroke-opacity=".4" stroke-width="${Math.max(el.width || 10, px(8))}" pointer-events="none"/>`;
          o += label((el.x1 + el.x2) / 2, (el.y1 + el.y2) / 2, fmtLenU(wlen(el)), deg(Math.atan2(el.y2 - el.y1, el.x2 - el.x1)));
          o += handle(el.x1, el.y1, 'p1') + handle(el.x2, el.y2, 'p2');
          break;
        case 'room': {
          o += `<polygon points="${el.points.map((p) => p.join(',')).join(' ')}" fill="${sc}" fill-opacity=".06" stroke="${sc}" stroke-width="${px(2)}" stroke-dasharray="${px(6)} ${px(4)}" pointer-events="none"/>`;
          el.points.forEach((p, i) => {
            const q = el.points[(i + 1) % el.points.length];
            const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
            if (L * s > 60) o += label((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, fmtLen(L), deg(Math.atan2(q[1] - p[1], q[0] - p[0])));
            o += handle((p[0] + q[0]) / 2 + (L * s > 60 ? 0 : 0), (p[1] + q[1]) / 2, 'm' + i, true);
          });
          el.points.forEach((p, i) => { o += handle(p[0], p[1], 'v' + i); });
          break;
        }
        case 'door': case 'window': {
          const w = byId(el.wallId); if (!w) break;
          const g = openingGeom(el, w), hw = el.width / 2, ht = g.thick / 2;
          const left = el.t * g.L - hw, right = g.L - el.t * g.L - hw, ra = readable(g.a) - g.a;
          const yy = -(ht + px(16));
          o += `<g transform="translate(${g.x} ${g.y}) rotate(${g.a})" pointer-events="none">
            <rect x="${-hw - px(3)}" y="${-ht - px(3)}" width="${el.width + px(6)}" height="${g.thick + px(6)}" fill="none" stroke="${sc}" stroke-width="${px(2)}"/>
            <line x1="${-el.t * g.L}" y1="${yy}" x2="${-hw}" y2="${yy}" stroke="${sc}" stroke-width="${px(1)}" stroke-dasharray="${px(3)} ${px(2)}"/>
            <line x1="${hw}" y1="${yy}" x2="${g.L - el.t * g.L}" y2="${yy}" stroke="${sc}" stroke-width="${px(1)}" stroke-dasharray="${px(3)} ${px(2)}"/>
            ${left * s > 30 ? `<text transform="translate(${(-el.t * g.L - hw) / 2} ${yy - px(6)}) rotate(${ra})" text-anchor="middle" font-size="${px(10.5)}" font-weight="700" fill="${sc}">${fmtLen(left)}</text>` : ''}
            ${right * s > 30 ? `<text transform="translate(${(g.L - el.t * g.L + hw) / 2} ${yy - px(6)}) rotate(${ra})" text-anchor="middle" font-size="${px(10.5)}" font-weight="700" fill="${sc}">${fmtLen(right)}</text>` : ''}
            <text transform="translate(0 ${ht + px(16)}) rotate(${ra})" text-anchor="middle" font-size="${px(10.5)}" font-weight="700" fill="${sc}">${fmtLen(el.width)}</text>
          </g>`;
          break;
        }
        case 'furn': {
          const a = el.angle || 0, hw = el.w / 2, hh = el.h / 2;
          const rp = rotPt(0, -hh - px(24), a), rs = rotPt(hw, hh, a), top = rotPt(0, -hh, a);
          o += `<g transform="translate(${el.x} ${el.y}) rotate(${a})" pointer-events="none"><rect x="${-hw - px(3)}" y="${-hh - px(3)}" width="${el.w + px(6)}" height="${el.h + px(6)}" fill="none" stroke="${sc}" stroke-width="${px(2)}" stroke-dasharray="${px(5)} ${px(3)}"/></g>`;
          o += `<line x1="${el.x + top.x}" y1="${el.y + top.y}" x2="${el.x + rp.x}" y2="${el.y + rp.y}" stroke="${sc}" stroke-width="${px(1.5)}" pointer-events="none"/>`;
          o += handle(el.x + rp.x, el.y + rp.y, 'rot') + handle(el.x + rs.x, el.y + rs.y, 'rs', true);
          break;
        }
        case 'sym': o += `<circle cx="${el.x}" cy="${el.y}" r="${px(14)}" fill="none" stroke="${sc}" stroke-width="${px(2.5)}" pointer-events="none"/>`; break;
        case 'dim': {
          const L = dist({ x: el.x1, y: el.y1 }, { x: el.x2, y: el.y2 }) || 1, nx = -(el.y2 - el.y1) / L, ny = (el.x2 - el.x1) / L, off = el.offset || 0;
          o += handle(el.x1, el.y1, 'p1') + handle(el.x2, el.y2, 'p2') + handle((el.x1 + el.x2) / 2 + nx * off, (el.y1 + el.y2) / 2 + ny * off, 'off', true);
          break;
        }
        case 'text': {
          const fs = el.size || 20, w = Math.max(1, String(el.text).length) * fs * 0.58 + px(10), h = fs * 1.3;
          o += `<rect x="${el.x - w / 2}" y="${el.y - h / 2}" width="${w}" height="${h}" rx="${px(4)}" fill="none" stroke="${sc}" stroke-width="${px(2)}" stroke-dasharray="${px(5)} ${px(3)}" pointer-events="none"/>`;
          break;
        }
      }
    }
    // Borradores
    if (draft && cursor) {
      switch (draft.type) {
        case 'wall': {
          const b = draftWallEnd();
          const L = dist(draft.a, b);
          o += `<line x1="${draft.a.x}" y1="${draft.a.y}" x2="${b.x}" y2="${b.y}" stroke="${pui.wallStatus === 'nuevo' ? th.wallNew : th.wallFill}" stroke-opacity=".75" stroke-width="${pui.wallThick}" stroke-linecap="square" pointer-events="none"/>`;
          o += `<line x1="${draft.a.x}" y1="${draft.a.y}" x2="${b.x}" y2="${b.y}" stroke="${sc}" stroke-width="${px(1.5)}" stroke-dasharray="${px(6)} ${px(4)}" pointer-events="none"/>`;
          if (L > 0.5) {
            const tmpW = { id: '_draft', type: 'wall', x1: draft.a.x, y1: draft.a.y, x2: b.x, y2: b.y, thick: pui.wallThick };
            const wm = wallMetrics(tmpW, [...els(), tmpW]);
            const ang = deg(Math.atan2(b.y - draft.a.y, b.x - draft.a.x));
            const txt = (draft.typed ? `Int ${draft.typed} cm` : `Int ${fmtLenU(wm.int)}` + (Math.abs(wm.ext - wm.int) >= 0.8 ? ` · Ext ${fmtLenU(wm.ext)}` : '')) + `  ·  ${Math.round(((-ang % 360) + 360) % 360)}°`;
            const nx = -(b.y - draft.a.y) / L, ny = (b.x - draft.a.x) / L;
            o += label((draft.a.x + b.x) / 2 + nx * (pui.wallThick / 2 + px(18)), (draft.a.y + b.y) / 2 + ny * (pui.wallThick / 2 + px(18)), txt, ang);
          }
          o += `<circle cx="${draft.a.x}" cy="${draft.a.y}" r="${px(4)}" fill="${sc}" pointer-events="none"/>`;
          break;
        }
        case 'duct': {
          let b = snap(cursor); if (orthoOn()) b = ortho(draft.a, b);
          const dk = DUCT_KINDS[pui.ductKind] || DUCT_KINDS.impulsion, L = dist(draft.a, b);
          o += `<line x1="${draft.a.x}" y1="${draft.a.y}" x2="${b.x}" y2="${b.y}" stroke="${dk.color}" stroke-opacity=".45" stroke-width="${Math.max(pui.ductWidth || dk.w, px(4))}" pointer-events="none"/>`;
          o += `<line x1="${draft.a.x}" y1="${draft.a.y}" x2="${b.x}" y2="${b.y}" stroke="${dk.color}" stroke-width="${px(2)}" stroke-dasharray="${px(6)} ${px(4)}" pointer-events="none"/>`;
          if (L > 0.5) o += label((draft.a.x + b.x) / 2, (draft.a.y + b.y) / 2 - px(14), fmtLenU(L), deg(Math.atan2(b.y - draft.a.y, b.x - draft.a.x)));
          o += `<circle cx="${draft.a.x}" cy="${draft.a.y}" r="${px(4)}" fill="${dk.color}" pointer-events="none"/>`;
          break;
        }
        case 'room': case 'wallrect': {
          const a = draft.a, b = draft.b || a;
          const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y);
          const wt = draft.type === 'wallrect' ? pui.wallThick : 0;
          const iw = Math.max(0, w - wt), ih = Math.max(0, h - wt);
          if (draft.type === 'wallrect') o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${th.wallFill}" stroke-opacity=".7" stroke-width="${pui.wallThick}" stroke-linejoin="miter" pointer-events="none"/>`;
          o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${sc}" fill-opacity=".08" stroke="${sc}" stroke-width="${px(1.5)}" stroke-dasharray="${px(6)} ${px(4)}" pointer-events="none"/>`;
          if (w * s > 30) o += label(x + w / 2, y - px(16), draft.type === 'wallrect' ? `Int ${fmtLenU(iw)} · Ext ${fmtLenU(w + wt)}` : fmtLenU(w));
          if (h * s > 30) o += label(x - px(16), y + h / 2, draft.type === 'wallrect' ? `Int ${fmtLenU(ih)} · Ext ${fmtLenU(h + wt)}` : fmtLenU(h), -90);
          if (w * s > 80 && h * s > 40) o += label(x + w / 2, y + h / 2, fmtNum((iw * ih) / 10000, 2) + ' m² útiles');
          break;
        }
        case 'poly': {
          const last = draft.pts[draft.pts.length - 1];
          let c = snap(cursor); if (orthoOn() && !c.snapped) c = ortho(last, c);
          const pts = [...draft.pts, c];
          o += `<polygon points="${pts.map((p) => p.x + ',' + p.y).join(' ')}" fill="${sc}" fill-opacity=".08" stroke="none" pointer-events="none"/>`;
          o += `<polyline points="${pts.map((p) => p.x + ',' + p.y).join(' ')}" fill="none" stroke="${sc}" stroke-width="${px(2)}" pointer-events="none"/>`;
          draft.pts.forEach((p, i) => { o += `<circle cx="${p.x}" cy="${p.y}" r="${px(i === 0 ? 6 : 4)}" fill="${i === 0 ? '#fff' : sc}" stroke="${sc}" stroke-width="${px(2)}" pointer-events="none"/>`; });
          const L = dist(last, c); if (L * s > 30) o += label((last.x + c.x) / 2, (last.y + c.y) / 2, fmtLenU(L), deg(Math.atan2(c.y - last.y, c.x - last.x)));
          break;
        }
        case 'dim': {
          if (!draft.b) {
            let c = snap(cursor); if (orthoOn()) c = ortho(draft.a, c);
            o += `<g pointer-events="none" opacity=".85">${dimShape({ x1: draft.a.x, y1: draft.a.y, x2: c.x, y2: c.y, offset: 0 }, s, th)}</g>`;
          } else {
            const off = dimOffset(draft.a, draft.b, cursor);
            o += `<g pointer-events="none" opacity=".85">${dimShape({ x1: draft.a.x, y1: draft.a.y, x2: draft.b.x, y2: draft.b.y, offset: off }, s, th)}</g>`;
          }
          break;
        }
        case 'measure': {
          const a = draft.a, b = draft.b || a, L = dist(a, b);
          o += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${sc}" stroke-width="${px(2)}" pointer-events="none"/>`;
          o += `<circle cx="${a.x}" cy="${a.y}" r="${px(4)}" fill="${sc}"/><circle cx="${b.x}" cy="${b.y}" r="${px(4)}" fill="${sc}"/>`;
          if (L > 0.5) o += label((a.x + b.x) / 2, (a.y + b.y) / 2 - px(16), fmtLenU(L) + `  ·  Δx ${fmtLen(Math.abs(b.x - a.x))}  Δy ${fmtLen(Math.abs(b.y - a.y))}`);
          break;
        }
        case 'sketch': {
          if (draft.pts && draft.pts.length >= 2) {
            o += `<polyline points="${draft.pts.map((p) => p[0] + ',' + p[1]).join(' ')}" fill="none" stroke="${pui.sketchColor || '#ef4444'}" stroke-width="${Math.max(px(1.5), draft.size || pui.sketchSize || 4)}" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>`;
          }
          break;
        }
      }
    }
    // Previsualización de huecos
    if ((tool === 'door' || tool === 'window') && hoverOpen) {
      const ghost = newOpening(hoverOpen);
      const g = openingGeom(ghost, hoverOpen.w);
      o += `<g transform="translate(${g.x} ${g.y}) rotate(${g.a})" opacity=".7" pointer-events="none">${openingShape(ghost, g, s, th)}<rect x="${-ghost.width / 2}" y="${-g.thick / 2}" width="${ghost.width}" height="${g.thick}" fill="none" stroke="${sc}" stroke-width="${px(2)}"/></g>`;
    }
    // Fantasma de colocación
    if (placing && cursor) {
      if (placing.t === 'furn') {
        const q = snap(cursor), d = placing.def;
        o += `<g transform="translate(${q.x} ${q.y}) rotate(${placing.angle || 0})" opacity=".65" pointer-events="none">${furnShape(Object.assign({}, d, { angle: placing.angle || 0 }), s, th)}</g>`;
      } else {
        const p = symPlacement(cursor);
        o += `<g transform="translate(${p.x} ${p.y})" opacity=".7" pointer-events="none">${symShape({ kind: placing.kind, angle: p.angle, height: SYMBOLS[placing.kind].h }, s, th)}</g>`;
      }
    }
    if (tool === 'quick' && quickState.pt) {
      const qp = quickState.pt;
      const chainWalls = (quickState.chainIds || []).map(byId).filter(Boolean);
      if (chainWalls.length >= 2) {
        const w0 = chainWalls[0];
        o += `<line x1="${qp.x}" y1="${qp.y}" x2="${w0.x1}" y2="${w0.y1}" stroke="#10b981" stroke-width="${px(1.6)}" stroke-dasharray="${px(5)} ${px(4)}" pointer-events="none"/>`;
        o += `<circle cx="${w0.x1}" cy="${w0.y1}" r="${px(6)}" fill="#10b981" fill-opacity=".22" stroke="#10b981" stroke-width="${px(2)}" pointer-events="none"/>`;
      }
      o += `<circle cx="${qp.x}" cy="${qp.y}" r="${px(11)}" fill="${sc}" fill-opacity=".16" stroke="${sc}" stroke-width="${px(2)}" pointer-events="none"/>`;
      o += `<circle cx="${qp.x}" cy="${qp.y}" r="${px(4.2)}" fill="${sc}" stroke="#fff" stroke-width="${px(1.5)}" pointer-events="none"/>`;
    }
    if (snapInd) {
      o += snapInd.kind === 'line'
        ? `<path d="M${snapInd.x - px(6)} ${snapInd.y - px(6)} L${snapInd.x + px(6)} ${snapInd.y + px(6)} M${snapInd.x + px(6)} ${snapInd.y - px(6)} L${snapInd.x - px(6)} ${snapInd.y + px(6)}" stroke="${sc}" stroke-width="${px(2)}" pointer-events="none"/>`
        : `<rect x="${snapInd.x - px(6)}" y="${snapInd.y - px(6)}" width="${px(12)}" height="${px(12)}" fill="none" stroke="${sc}" stroke-width="${px(2)}" pointer-events="none"/>`;
    }
    return o;
  }

  /* ---------- Ajustes (snap) ---------- */
  function snap(p, opt = {}) {
    if (!pui.snap) return { x: r1(p.x), y: r1(p.y), snapped: false };
    const R = 12 / view.s;
    let best = null, bd = R;
    const consider = (x, y) => { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = { x, y, snapped: true, kind: 'end' }; } };
    els().forEach((e) => {
      if (e.id === opt.exclude) return;
      if (e.type === 'wall' || e.type === 'duct') { consider(e.x1, e.y1); consider(e.x2, e.y2); }
      else if (e.type === 'sym') consider(e.x, e.y);
      else if (e.type === 'furn' && (e.kind === 'bajante' || e.kind === 'pilar')) consider(e.x, e.y);
      else if (e.type === 'room') e.points.forEach((q) => consider(q[0], q[1]));
    });
    if (draft && draft.type === 'poly') draft.pts.forEach((q) => consider(q.x, q.y));
    if (best) return best;
    // Imán magnético a la planta de referencia (Papel cebolla): alinea muros de carga, escaleras y bajantes entre pisos
    const onionP = pui.onionOn && pui.onionSnap ? getOnionPlan() : null;
    if (onionP && Array.isArray(onionP.elements)) {
      onionP.elements.forEach((e) => {
        if (e.type === 'wall' && e.status !== 'demoler') { consider(e.x1, e.y1); consider(e.x2, e.y2); }
        else if (e.type === 'furn' && (e.kind === 'pilar' || e.kind === 'bajante' || e.kind === 'escalera')) {
          consider(e.x, e.y);
          if (e.kind === 'escalera' || e.kind === 'pilar') {
            const hw = (e.w || 40) / 2, hh = (e.h || 40) / 2;
            consider(e.x - hw, e.y - hh); consider(e.x + hw, e.y - hh);
            consider(e.x + hw, e.y + hh); consider(e.x - hw, e.y + hh);
          }
        } else if (e.type === 'sym' && (SYMBOLS[e.kind]?.riser || SYMBOLS[e.kind]?.manhole)) consider(e.x, e.y);
      });
      if (best) return best;
    }
    const g = pui.grid;
    els().forEach((w) => {
      if ((w.type !== 'wall' && w.type !== 'duct') || w.id === opt.exclude) return;
      const a = { x: w.x1, y: w.y1 }, b = { x: w.x2, y: w.y2 }, t = projT(p, a, b);
      if (t < 0 || t > 1) return;
      const q = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      if (Math.abs(b.y - a.y) < 0.01) q.x = Math.round(q.x / g) * g;
      else if (Math.abs(b.x - a.x) < 0.01) q.y = Math.round(q.y / g) * g;
      const d = dist(p, q);
      if (d < bd) { bd = d; best = { x: q.x, y: q.y, snapped: true, kind: 'line' }; }
    });
    if (best) return best;
    // Alineación ortogonal magnética con esquinas de muros existentes (permite cerrar cuadrados exactos incluso fuera de múltiplos de 5 cm)
    let gx = Math.round(p.x / g) * g, gy = Math.round(p.y / g) * g, aligned = false;
    const aTol = 8 / view.s;
    let bestAx = aTol, bestAy = aTol;
    els().forEach((w) => {
      if (w.type !== 'wall' || w.id === opt.exclude) return;
      for (const [wx, wy] of [[w.x1, w.y1], [w.x2, w.y2]]) {
        const dx = Math.abs(p.x - wx), dy = Math.abs(p.y - wy);
        if (dx < bestAx) { bestAx = dx; gx = wx; aligned = true; }
        if (dy < bestAy) { bestAy = dy; gy = wy; aligned = true; }
      }
    });
    return { x: gx, y: gy, snapped: aligned, kind: 'align' };
  }
  const orthoOn = (e) => pui.ortho !== !!(e ? e.shiftKey : lastShift);
  function ortho(from, q) { return Math.abs(q.x - from.x) >= Math.abs(q.y - from.y) ? Object.assign({}, q, { y: from.y }) : Object.assign({}, q, { x: from.x }); }
  function dimOffset(a, b, p) { const L = dist(a, b) || 1; const nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L; return Math.round((p.x - a.x) * nx + (p.y - a.y) * ny); }
  function linksAt(pt, excludeId) {
    const res = [];
    els().forEach((w) => {
      if (w.type !== 'wall' || w.id === excludeId) return;
      if (Math.hypot(w.x1 - pt.x, w.y1 - pt.y) < 0.5) res.push({ id: w.id, end: 1, ox: w.x1, oy: w.y1 });
      if (Math.hypot(w.x2 - pt.x, w.y2 - pt.y) < 0.5) res.push({ id: w.id, end: 2, ox: w.x2, oy: w.y2 });
    });
    return res;
  }
  function findWallNear(p) {
    let best = null, bd = Infinity;
    els().forEach((w) => {
      if (w.type !== 'wall') return;
      const a = { x: w.x1, y: w.y1 }, b = { x: w.x2, y: w.y2 }, L = dist(a, b); if (L < 20) return;
      const t = clamp(projT(p, a, b), 0, 1), q = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, d = dist(p, q);
      if (d < w.thick / 2 + 30 / view.s && d < bd) {
        const nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L;
        bd = d; best = { w, t, L, side: (p.x - q.x) * nx + (p.y - q.y) * ny >= 0 ? 1 : -1 };
      }
    });
    return best;
  }
  function newOpening(h) {
    const isDoor = tool === 'door';
    const width = Math.min(isDoor ? 80 : 120, h.L - 4);
    let along = h.t * h.L;
    if (pui.snap) along = Math.round(along / pui.grid) * pui.grid;
    along = clamp(along, width / 2, h.L - width / 2);
    return isDoor
      ? { type: 'door', wallId: h.w.id, t: along / h.L, width, height: 210, kind: 'abatible', hinge: 'left', side: h.side, doorColor: pui.doorColor || '', doorStyle: pui.doorStyle || 'lisa', frameColor: pui.doorColor || '', handleColor: '#18181b', note: '' }
      : { type: 'window', wallId: h.w.id, t: along / h.L, width, height: 120, sill: 90, kind: 'corredera', frameColor: pui.doorColor || '', note: '' };
  }
  function segIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
    const rX = bx - ax, rY = by - ay, sX = dx - cx, sY = dy - cy;
    const denom = rX * sY - rY * sX;
    if (Math.abs(denom) < 1e-6) return null;
    const t = ((cx - ax) * sY - (cy - ay) * sX) / denom;
    const u = ((cx - ax) * rY - (cy - ay) * rX) / denom;
    return (t >= 0 && t <= 1 && u >= 0 && u <= 1) ? { t, u, x: ax + t * rX, y: ay + t * rY } : null;
  }

  function resolveWallCollision(f, refPt = null, opts = {}) {
    if (!f || f.type !== 'furn' || f.kind === 'hornacina' || f.kind === 'norte') return;
    const walls = els().filter((e) => e.type === 'wall' && e.status !== 'demoler');
    // 1. Evitar que el mueble cruce al otro lado de un muro respecto al punto de referencia (cámara o posición previa)
    if (refPt && (Math.hypot(f.x - refPt.x, f.y - refPt.y) > 0.5)) {
      let bestHit = null;
      for (const w of walls) {
        const hit = segIntersect(refPt.x, refPt.y, f.x, f.y, w.x1, w.y1, w.x2, w.y2);
        if (hit && (!bestHit || hit.t < bestHit.t)) bestHit = { t: hit.t, x: hit.x, y: hit.y, w };
      }
      if (bestHit) {
        const w = bestHit.w, L = wlen(w) || 1;
        const ux = (w.x2 - w.x1) / L, uy = (w.y2 - w.y1) / L, nx = -uy, ny = ux;
        const side = ((refPt.x - w.x1) * nx + (refPt.y - w.y1) * ny) >= 0 ? 1 : -1;
        if (opts.alignToWall) {
          // Orientar la trasera (-hh) apoyada contra el muro mirando hacia el interior
          f.angle = ((Math.round((deg(Math.atan2(ny * side, nx * side)) - 90) / 90) * 90) % 360 + 360) % 360;
        }
        const backDist = (w.thick || 15) / 2 + Math.max(f.w || 40, f.h || 40) / 2 + 1;
        f.x = r1(bestHit.x + nx * side * backDist);
        f.y = r1(bestHit.y + ny * side * backDist);
      }
    }
    // 2. Separar caja orientada (OBB) de todos los muros cercanos manteniendo siempre el lado interior
    const a = ((f.angle || 0) * Math.PI) / 180;
    const ca = Math.cos(a), sa = Math.sin(a);
    const hw = (f.w || 40) / 2, hh = (f.h || 40) / 2;
    for (let pass = 0; pass < 3; pass++) {
      for (const w of walls) {
        const L = wlen(w); if (L < 1) continue;
        const ux = (w.x2 - w.x1) / L, uy = (w.y2 - w.y1) / L;
        const nx = -uy, ny = ux;
        const dx = f.x - w.x1, dy = f.y - w.y1;
        const along = dx * ux + dy * uy;
        const perp = dx * nx + dy * ny;
        const projAlong = Math.abs(ux * ca + uy * sa) * hw + Math.abs(-ux * sa + uy * ca) * hh;
        if (along < -projAlong + 2 || along > L + projAlong - 2) continue;
        const projPerp = Math.abs(nx * ca + ny * sa) * hw + Math.abs(-nx * sa + ny * ca) * hh;
        const minDist = (w.thick || 15) / 2 + projPerp + 0.6;
        if (Math.abs(perp) < minDist) {
          const refPerp = refPt ? ((refPt.x - w.x1) * nx + (refPt.y - w.y1) * ny) : perp;
          const sign = refPerp >= 0 ? 1 : -1;
          f.x = r1(f.x + nx * (sign * minDist - perp));
          f.y = r1(f.y + ny * (sign * minDist - perp));
        }
      }
    }
  }

  function resolveWalkCollision(nx, ny, ox, oy) {
    const walls = els().filter((e) => e.type === 'wall' && e.status !== 'demoler');
    const doors = els().filter((e) => e.type === 'door');
    const R = 22;
    let x = nx, y = ny;
    for (const w of walls) {
      const L = wlen(w); if (L < 1) continue;
      const ux = (w.x2 - w.x1) / L, uy = (w.y2 - w.y1) / L;
      const wx = -uy, wy = ux;
      const along = (x - w.x1) * ux + (y - w.y1) * uy;
      if (along < -R || along > L + R) continue;
      // Permitir cruzar por huecos de puerta
      const inDoor = doors.some((d) => d.wallId === w.id && Math.abs(along - d.t * L) < Math.max(18, d.width / 2 - 8));
      if (inDoor) continue;
      const perp = (x - w.x1) * wx + (y - w.y1) * wy;
      const minD = (w.thick || 15) / 2 + R;
      if (Math.abs(perp) < minD) {
        const oPerp = (ox - w.x1) * wx + (oy - w.y1) * wy;
        const sign = oPerp >= 0 ? 1 : -1;
        x += wx * (sign * minD - perp);
        y += wy * (sign * minD - perp);
      }
    }
    return { x, y };
  }

  function wallFaceSnap(p) {
    let best = null, bd = Infinity;
    els().forEach((w) => {
      if (w.type !== 'wall') return;
      const a = { x: w.x1, y: w.y1 }, b = { x: w.x2, y: w.y2 }, L = dist(a, b); if (L < 1) return;
      const t = projT(p, a, b); if (t < 0 || t > 1) return;
      const q = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, d = dist(p, q);
      if (d < w.thick / 2 + 30 / view.s && d < bd) {
        const nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L;
        const sd = (p.x - q.x) * nx + (p.y - q.y) * ny >= 0 ? 1 : -1, off = w.thick / 2 + 8;
        bd = d; best = { x: r1(q.x + nx * sd * off), y: r1(q.y + ny * sd * off), angle: Math.round(deg(Math.atan2(ny * sd, nx * sd))) };
      }
    });
    return best;
  }
  function symPlacement(p) {
    const d = SYMBOLS[placing ? placing.kind : 'enchufe'];
    if (d.wall) { const f = wallFaceSnap(p); if (f) return f; }
    const q = snap(p); return { x: q.x, y: q.y, angle: 0 };
  }
  function draftWallEnd() {
    if (draft.typed) return typedEnd();
    let q = snap(cursor);
    if (orthoOn()) q = ortho(draft.a, q);
    return q;
  }
  function typedEnd() {
    const len = num(draft.typed);
    let dir = { x: 1, y: 0 };
    if (cursor) {
      let q = snap(cursor); if (orthoOn()) q = ortho(draft.a, q);
      const L = dist(draft.a, q); if (L > 0.01) dir = { x: (q.x - draft.a.x) / L, y: (q.y - draft.a.y) / L };
    }
    if (len <= 0) return { x: draft.a.x, y: draft.a.y };
    const tmp = { id: '_typed', type: 'wall', x1: draft.a.x, y1: draft.a.y, x2: draft.a.x + dir.x * len, y2: draft.a.y + dir.y * len, thick: pui.wallThick };
    const wm = wallMetrics(tmp, [...els(), tmp]);
    const axisLen = Math.max(2, len - wm.intDelta);
    return { x: r1(draft.a.x + dir.x * axisLen), y: r1(draft.a.y + dir.y * axisLen) };
  }

  /* ---------- Construcción rápida por medida interior + edición directa de cotas ---------- */
  function syncQuickPad() {
    const pad = root && $('#pQuickPad', root);
    if (!pad) return;
    const show = tool === 'quick' && !inline3d.active;
    pad.setAttribute('aria-hidden', show ? 'false' : 'true');
    pad.classList.toggle('show', show);
    if (!show) return;
    const chainWalls = (quickState.chainIds || []).map(byId).filter(Boolean);
    const canClose = chainWalls.length >= 2;
    const lenM = fmtNum((num(quickState.len, 350)) / 100, 2);
    pad.innerHTML = `
      <div class="qp-head">
        <span class="qp-title">${icon('quickwall', 15)} Construcción rápida <small>(luz interior)</small></span>
        <div class="qp-thicks">${[10, 15, 20, 25].map((t) => `<button type="button" class="qp-chip ${pui.wallThick === t ? 'on' : ''}" data-qa="thick" data-v="${t}">${t}</button>`).join('')}<em>cm</em></div>
      </div>
      <div class="qp-main">
        <label class="qp-len">
          <span>Medida interior</span>
          <div class="inp-suf"><input type="number" id="qpLenInp" inputmode="decimal" value="${r1(num(quickState.len, 350))}" min="5" step="1"><em>cm</em></div>
          <small id="qpLenMeters">= ${lenM} m útiles</small>
        </label>
        <div class="qp-dirs" title="Añadir muro con esa medida interior en la dirección elegida">
          <button type="button" class="qp-dir qp-up" data-qa="dir" data-dx="0" data-dy="-1" title="Arriba">${icon('arrowU', 17)}</button>
          <button type="button" class="qp-dir qp-left" data-qa="dir" data-dx="-1" data-dy="0" title="Izquierda">${icon('arrowL', 17)}</button>
          <button type="button" class="qp-dir qp-right" data-qa="dir" data-dx="1" data-dy="0" title="Derecha">${icon('arrowR', 17)}</button>
          <button type="button" class="qp-dir qp-down" data-qa="dir" data-dx="0" data-dy="1" title="Abajo">${icon('arrowD', 17)}</button>
        </div>
      </div>
      <div class="qp-foot">
        <button type="button" class="btn sm ${canClose ? 'primary' : ''}" data-qa="closeRoom" ${canClose ? '' : 'disabled'} title="Cerrar muros con el inicio y crear estancia">${icon('check', 14)} Cerrar</button>
        <button type="button" class="btn sm" data-qa="newChain" title="Reiniciar cadena (o toca otro punto del plano)">${icon('pin', 14)} Inicio</button>
        <button type="button" class="btn sm" data-qa="square" title="Enderezar y escuadrar todos los muros a 90°">${icon('ortho', 14)} 90°</button>
      </div>`;
  }

  function buildInnerPolyFromChain(walls, sign) {
    if (walls.length < 3) return null;
    const s = sign || 1;
    const lines = walls.map((w) => {
      const L = wlen(w) || 1, ux = (w.x2 - w.x1) / L, uy = (w.y2 - w.y1) / L;
      const nx = -uy * s, ny = ux * s, ht = (w.thick || 15) / 2;
      return { px: w.x1 + nx * ht, py: w.y1 + ny * ht, ux, uy };
    });
    const pts = [];
    for (let i = 0; i < lines.length; i++) {
      const a = lines[(i - 1 + lines.length) % lines.length], b = lines[i];
      const det = a.ux * b.uy - a.uy * b.ux;
      if (Math.abs(det) < 1e-4) pts.push([r1(b.px), r1(b.py)]);
      else {
        const dx = b.px - a.px, dy = b.py - a.py;
        const t = (dx * b.uy - dy * b.ux) / det;
        pts.push([r1(a.px + a.ux * t), r1(a.py + a.uy * t)]);
      }
    }
    return pts;
  }

  function quickAddSeg(dx, dy, rawLen) {
    const intLen = Math.max(5, num(rawLen, quickState.len || 350));
    quickState.len = intLen;
    const uL = Math.hypot(dx, dy) || 1;
    const ux = dx / uL, uy = dy / uL;
    if (!quickState.pt) {
      const ws = els().filter((e) => e.type === 'wall');
      quickState.pt = ws.length ? { x: ws[ws.length - 1].x2, y: ws[ws.length - 1].y2 } : { x: 100, y: 100 };
    }
    const chainWalls = (quickState.chainIds || []).map(byId).filter(Boolean);
    const prevChain = chainWalls.length ? chainWalls[chainWalls.length - 1] : null;
    const tNew = pui.wallThick || 15;
    pushUndo();

    let startX = quickState.pt.x, startY = quickState.pt.y;
    let axisLen = intLen;

    // Detectar tanto el tramo previo de la cadena como cualquier muro existente con extremo libre en ese punto (para NO restarle grosor al añadir pared)
    let prev = (prevChain && Math.hypot(prevChain.x2 - startX, prevChain.y2 - startY) < 2) ? prevChain : null;
    let prevEnd = 2;
    if (!prev) {
      const freeHits = [];
      els().forEach((w) => {
        if (w.type !== 'wall' || w.status === 'demoler' || w.locked) return;
        if (Math.hypot(w.x1 - startX, w.y1 - startY) < 2) freeHits.push({ w, end: 1 });
        else if (Math.hypot(w.x2 - startX, w.y2 - startY) < 2) freeHits.push({ w, end: 2 });
      });
      if (freeHits.length === 1) { prev = freeHits[0].w; prevEnd = freeHits[0].end; }
    }

    if (prev) {
      const Lp = wlen(prev) || 1;
      const pux = (prevEnd === 2 ? (prev.x2 - prev.x1) : (prev.x1 - prev.x2)) / Lp;
      const puy = (prevEnd === 2 ? (prev.y2 - prev.y1) : (prev.y1 - prev.y2)) / Lp;
      const cross = pux * uy - puy * ux;
      const dot = pux * ux + puy * uy;
      if (Math.abs(cross) > 0.2) {
        const turn = cross > 0 ? 1 : -1;
        if (!quickState.turnSign) quickState.turnSign = turn;
        const sameTurn = prevChain ? (turn === quickState.turnSign ? 1 : -1) : 1;
        const absSin = Math.abs(cross);
        const shiftPrev = sameTurn * (((tNew / 2) - (prev.thick / 2) * dot) / absSin);
        const shiftNew = sameTurn * ((((prev.thick || 15) / 2) - (tNew / 2) * dot) / absSin);
        prev['x' + prevEnd] = r1(prev['x' + prevEnd] + pux * shiftPrev);
        prev['y' + prevEnd] = r1(prev['y' + prevEnd] + puy * shiftPrev);
        startX = prev['x' + prevEnd];
        startY = prev['y' + prevEnd];
        axisLen = Math.max(5, intLen + shiftNew);
      }
    }

    const nw = {
      id: uid(), type: 'wall',
      x1: r1(startX), y1: r1(startY),
      x2: r1(startX + ux * axisLen), y2: r1(startY + uy * axisLen),
      thick: tNew, status: pui.wallStatus, height: 250, note: '',
    };

    // Si es el primer muro de la cadena y nace apoyado contra un muro perpendicular existente, compensar grosor inicial
    if (!prev) {
      const wm0 = wallMetrics(nw, [...els(), nw]);
      if (Math.abs(wm0.intDelta) > 0.2) {
        const adj = Math.max(5, axisLen - wm0.intDelta);
        nw.x2 = r1(nw.x1 + ux * adj);
        nw.y2 = r1(nw.y1 + uy * adj);
      }
    }

    els().push(nw);
    quickState.chainIds.push(nw.id);
    quickState.pt = { x: nw.x2, y: nw.y2 };

    // Auto-cierre limpio si el tramo vuelve al origen de la cadena (>= 3 muros), manteniendo FIJO el punto inicial (w0.x1, w0.y1)
    const allChain = quickState.chainIds.map(byId).filter(Boolean);
    if (allChain.length >= 3) {
      const w0 = allChain[0];
      const closeDist = Math.hypot(nw.x2 - w0.x1, nw.y2 - w0.y1);
      if (closeDist <= (w0.thick || 15) + tNew + 4) {
        const anchorX = w0.x1, anchorY = w0.y1;
        const L0 = wlen(w0) || 1, u0x = (w0.x2 - w0.x1) / L0, u0y = (w0.y2 - w0.y1) / L0;
        const crossClose = ux * u0y - uy * u0x;
        if (Math.abs(crossClose) > 0.2) {
          const signC = ((crossClose > 0 ? 1 : -1) === (quickState.turnSign || 1)) ? 1 : -1;
          const sx = u0x * signC * (tNew / 2), sy = u0y * signC * (tNew / 2);
          w0.x2 = r1(w0.x2 + sx); w0.y2 = r1(w0.y2 + sy);
          for (let i = 1; i < allChain.length; i++) {
            allChain[i].x1 = r1(allChain[i].x1 + sx); allChain[i].y1 = r1(allChain[i].y1 + sy);
            allChain[i].x2 = r1(allChain[i].x2 + sx); allChain[i].y2 = r1(allChain[i].y2 + sy);
          }
        }
        w0.x1 = anchorX; w0.y1 = anchorY;
        nw.x2 = anchorX; nw.y2 = anchorY;
        const pts = buildInnerPolyFromChain(allChain, quickState.turnSign || 1);
        if (pts && polyArea(pts) > 400) {
          const rName = (quickState.roomName || '').trim() || nextRoomName();
          els().push({ id: uid(), type: 'room', name: rName, points: pts, color: nextRoomColor(), floor: '', ceiling: 250, note: '' });
          quickState.roomName = '';
          toast(`Estancia «${rName}» cerrada con medidas interiores exactas`, 'success');
        }
        quickState.pt = { x: w0.x2, y: w0.y2 };
        quickState.chainIds = [];
        quickState.turnSign = 0;
      }
    }

    commit();
    syncQuickPad();
    const inp = root && $('#qpLenInp', root);
    if (inp) { inp.focus(); try { inp.select(); } catch (_) {} }
  }

  function quickCloseRoom() {
    const chainWalls = (quickState.chainIds || []).map(byId).filter(Boolean);
    if (chainWalls.length < 2) { toast('Añade al menos 2 tramos antes de cerrar la estancia', 'warn'); return; }
    pushUndo();
    const w0 = chainWalls[0], wLast = chainWalls[chainWalls.length - 1];
    const anchorX = w0.x1, anchorY = w0.y1;
    const tClose = pui.wallThick || 15;
    const L0 = wlen(w0) || 1, u0x = (w0.x2 - w0.x1) / L0, u0y = (w0.y2 - w0.y1) / L0;
    const LL = wlen(wLast) || 1, uLx = (wLast.x2 - wLast.x1) / LL, uLy = (wLast.y2 - wLast.y1) / LL;
    const sign = quickState.turnSign || 1;

    // Mantener FIJO el punto inicial (anchorX, anchorY) desplazando los vértices intermedios +tClose/2 en dirección u0
    const rawDx = anchorX - wLast.x2, rawDy = anchorY - wLast.y2, rawDist = Math.hypot(rawDx, rawDy);
    if (rawDist > 4) {
      const uCx = rawDx / rawDist, uCy = rawDy / rawDist;
      const cross0 = uCx * u0y - uCy * u0x;
      if (Math.abs(cross0) > 0.2) {
        const s0 = ((cross0 > 0 ? 1 : -1) === sign) ? 1 : -1;
        const sx = u0x * s0 * (tClose / 2), sy = u0y * s0 * (tClose / 2);
        w0.x2 = r1(w0.x2 + sx); w0.y2 = r1(w0.y2 + sy);
        for (let i = 1; i < chainWalls.length; i++) {
          chainWalls[i].x1 = r1(chainWalls[i].x1 + sx); chainWalls[i].y1 = r1(chainWalls[i].y1 + sy);
          chainWalls[i].x2 = r1(chainWalls[i].x2 + sx); chainWalls[i].y2 = r1(chainWalls[i].y2 + sy);
        }
      }
      const crossLast = uLx * uCx ? (uLx * uCy - uLy * uCx) : (uLx * uCy - uLy * uCx);
      if (Math.abs(crossLast) > 0.2) {
        const sL = ((crossLast > 0 ? 1 : -1) === sign) ? 1 : -1;
        wLast.x2 = r1(wLast.x2 + uLx * sL * (tClose / 2));
        wLast.y2 = r1(wLast.y2 + uLy * sL * (tClose / 2));
      }
      w0.x1 = anchorX; w0.y1 = anchorY;
      const wClose = {
        id: uid(), type: 'wall',
        x1: wLast.x2, y1: wLast.y2, x2: anchorX, y2: anchorY,
        thick: tClose, status: pui.wallStatus, height: 250, note: '',
      };
      els().push(wClose);
      chainWalls.push(wClose);
    } else {
      wLast.x2 = anchorX; wLast.y2 = anchorY;
    }

    const pts = buildInnerPolyFromChain(chainWalls, sign);
    const rName = (quickState.roomName || '').trim() || nextRoomName();
    if (pts && polyArea(pts) > 400) {
      els().push({ id: uid(), type: 'room', name: rName, points: pts, color: nextRoomColor(), floor: '', ceiling: 250, note: '' });
    }
    quickState.roomName = '';
    quickState.chainIds = [];
    quickState.turnSign = 0;
    quickState.pt = { x: w0.x2, y: w0.y2 };
    commit();
    syncQuickPad();
    toast(`Estancia «${rName}» cerrada con medidas interiores exactas`, 'success');
  }

  function quickCreateRoomBox(name, intW, intH) {
    const iw = Math.max(30, num(intW, 360)), ih = Math.max(30, num(intH, 300));
    const t = pui.wallThick || 15, ht = t / 2;
    let x1 = 100, y1 = 100;
    if (quickState.pt) {
      x1 = r1(quickState.pt.x); y1 = r1(quickState.pt.y);
    } else {
      const bb = bbox(els());
      if (bb) { x1 = r1(bb.x2 + 60); y1 = r1(bb.y1); }
    }
    // Ejes desde (x1, y1) con paso (iw + t) × (ih + t): sin medios centímetros y con luz interior exacta iw × ih
    const x2 = r1(x1 + iw + t), y2 = r1(y1 + ih + t);
    pushUndo();
    const hasDupWall = (ax, ay, bx, by) => els().some((e) => e.type === 'wall' && e.status !== 'demoler' && (
      (Math.hypot(e.x1 - ax, e.y1 - ay) < 2 && Math.hypot(e.x2 - bx, e.y2 - by) < 2) ||
      (Math.hypot(e.x1 - bx, e.y1 - by) < 2 && Math.hypot(e.x2 - ax, e.y2 - ay) < 2)
    ));
    const addEdge = (ax, ay, bx, by) => {
      if (!hasDupWall(ax, ay, bx, by)) els().push({ id: uid(), type: 'wall', x1: ax, y1: ay, x2: bx, y2: by, thick: t, status: pui.wallStatus, height: 250, note: '' });
    };
    addEdge(x1, y1, x2, y1);
    addEdge(x2, y1, x2, y2);
    addEdge(x2, y2, x1, y2);
    addEdge(x1, y2, x1, y1);
    const rName = (name || '').trim() || nextRoomName();
    const r = {
      id: uid(), type: 'room', name: rName,
      points: [[r1(x1 + ht), r1(y1 + ht)], [r1(x2 - ht), r1(y1 + ht)], [r1(x2 - ht), r1(y2 - ht)], [r1(x1 + ht), r1(y2 - ht)]],
      color: nextRoomColor(), floor: '', ceiling: 250, note: '',
    };
    els().push(r);
    // Siguiente estancia adosada compartiendo el eje derecho x2
    quickState.pt = { x: x2, y: y1 };
    quickState.chainIds = [];
    quickState.turnSign = 0;
    quickState.roomName = '';
    commit();
    syncQuickPad();
    toast(`«${rName}» creada (${fmtLenU(iw)} × ${fmtLenU(ih)} interiores = ${fmtNum((iw * ih) / 10000, 2)} m²)`, 'success');
  }

  function openWallDimModal(w) {
    if (!w || w.type !== 'wall') return;
    if (w.locked) { toast('Este muro está bloqueado (desbloquéalo primero para cambiar su medida)', 'warn'); return; }
    const wm = wallMetrics(w, els());
    Modal.open({
      title: 'Medida interior real del muro',
      body: `<form id="wallDimForm" class="grid2">
        <label class="field span2">
          <span>Medida cara interior útil (luz real en cm)</span>
          <div class="inp-suf"><input type="number" name="intLen" id="wdIntInp" inputmode="decimal" value="${r1(wm.int)}" min="5" step="0.5" required><em>cm</em></div>
          <small class="muted" id="wdPreview">Equivale a <b>${fmtNum(wm.int / 100, 2)} m</b> interiores · Cara exterior resultante: <b>${fmtLenU(wm.ext)}</b> (grosor ${w.thick} cm)</small>
        </label>
        <label class="field span2">
          <span>Punto fijo al redimensionar</span>
          <select name="anchor">
            <option value="auto">Automático (fijar muro principal / fachada)</option>
            <option value="start">Fijar extremo 1 y mover extremo 2</option>
            <option value="end">Fijar extremo 2 y mover extremo 1</option>
            <option value="both">Repartir por igual hacia ambos extremos</option>
          </select>
        </label>
        <label class="chk span2"><input type="checkbox" name="keepOrtho" checked> Respetar el resto de medidas y mantener ángulos rectos (90°)</label>
      </form>`,
      foot: `<button class="btn" data-modal-close>Cancelar</button><button class="btn primary" id="wdSaveBtn">${icon('check', 15)} Aplicar medida interior</button>`,
      onOpen(card) {
        const inp = $('#wdIntInp', card), prev = $('#wdPreview', card), form = $('#wallDimForm', card);
        setTimeout(() => { inp.focus(); inp.select(); }, 30);
        inp.addEventListener('input', () => {
          const v = Math.max(5, num(inp.value, wm.int));
          const newAxis = Math.max(2, v - wm.intDelta);
          const newExt = Math.max(0, r1(newAxis + wm.extDelta));
          prev.innerHTML = `Equivale a <b>${fmtNum(v / 100, 2)} m</b> interiores · Cara exterior resultante: <b>${fmtLenU(newExt)}</b> (grosor ${w.thick} cm)`;
        });
        const apply = () => {
          const v = num(inp.value, 0);
          if (v < 5) return;
          const anchor = form.querySelector('[name="anchor"]').value;
          const keepOrtho = form.querySelector('[name="keepOrtho"]').checked;
          pushUndo();
          resizeWallInterior(w, v, anchor, keepOrtho);
          Modal.close();
          commit();
          toast(`Medida interior ajustada a ${fmtLenU(v)}`, 'success');
        };
        $('#wdSaveBtn', card).addEventListener('click', apply);
        form.addEventListener('submit', (ev) => { ev.preventDefault(); apply(); });
      },
    });
  }

  /* ---------- Creación ---------- */
  function nextRoomName() { return 'Habitación ' + (els().filter((e) => e.type === 'room').length + 1); }
  function nextRoomColor() { return ROOM_COLORS[els().filter((e) => e.type === 'room').length % ROOM_COLORS.length]; }
  function addWall(a, b, opts = {}) {
    pushUndo();
    let ax = r1(a.x), ay = r1(a.y), bx = r1(b.x), by = r1(b.y);
    const L = Math.hypot(bx - ax, by - ay);
    if (L < 1) return null;
    const ux = (bx - ax) / L, uy = (by - ay) / L;
    const tNew = pui.wallThick || 15;

    // Si nace en el extremo libre de un único muro perpendicular existente, compensar tNew/2 para NO alterar la medida interior de ese muro previo
    const freeStart = [];
    els().forEach((w) => {
      if (w.type !== 'wall' || w.status === 'demoler' || w.locked) return;
      if (Math.hypot(w.x1 - ax, w.y1 - ay) < 2) freeStart.push({ w, end: 1 });
      else if (Math.hypot(w.x2 - ax, w.y2 - ay) < 2) freeStart.push({ w, end: 2 });
    });
    if (freeStart.length === 1) {
      const { w: wp, end: ep } = freeStart[0];
      const Lp = wlen(wp) || 1;
      const pux = (ep === 2 ? (wp.x2 - wp.x1) : (wp.x1 - wp.x2)) / Lp;
      const puy = (ep === 2 ? (wp.y2 - wp.y1) : (wp.y1 - wp.y2)) / Lp;
      const cross = Math.abs(pux * uy - puy * ux);
      const dot = pux * ux + puy * uy;
      if (cross > 0.25 && Math.abs(dot) < 0.85) {
        const shiftP = ((tNew / 2) - ((wp.thick || 15) / 2) * dot) / cross;
        wp['x' + ep] = r1(wp['x' + ep] + pux * shiftP);
        wp['y' + ep] = r1(wp['y' + ep] + puy * shiftP);
        ax = wp['x' + ep];
        ay = wp['y' + ep];
        if (opts.preserveTypedLen) {
          const shiftN = (((wp.thick || 15) / 2) - (tNew / 2) * dot) / cross;
          bx = r1(ax + ux * (opts.preserveTypedLen + shiftN));
          by = r1(ay + uy * (opts.preserveTypedLen + shiftN));
        } else if (Math.abs(ux) > 0.99) {
          ay = wp['y' + ep];
        } else if (Math.abs(uy) > 0.99) {
          ax = wp['x' + ep];
        }
      }
    }

    const nw = { id: uid(), type: 'wall', x1: ax, y1: ay, x2: bx, y2: by, thick: tNew, status: pui.wallStatus, height: 250, freeAngle: !!opts.freeAngle, note: '' };
    els().push(nw);
    Store.save();
    return nw;
  }
  function closePoly() {
    if (!draft || draft.type !== 'poly' || draft.pts.length < 3) { draft = null; requestRender(); return; }
    pushUndo();
    const r = { id: uid(), type: 'room', name: nextRoomName(), points: draft.pts.map((p) => [r1(p.x), r1(p.y)]), color: nextRoomColor(), floor: '', ceiling: 250, note: '' };
    els().push(r); draft = null; sel = r.id; tool = 'select'; setTool('select', true); commit();
  }
  function finishRect(kind) {
    const a = draft.a, b = draft.b || a; draft = null;
    const x1 = Math.min(a.x, b.x), y1 = Math.min(a.y, b.y), x2 = Math.max(a.x, b.x), y2 = Math.max(a.y, b.y);
    if (x2 - x1 < 10 || y2 - y1 < 10) { requestRender(); return; }
    pushUndo();
    let inset = 0;
    if (kind === 'wallrect') {
      const t = pui.wallThick; inset = t / 2;
      const W = (ax, ay, bx, by) => ({ id: uid(), type: 'wall', x1: ax, y1: ay, x2: bx, y2: by, thick: t, status: pui.wallStatus, height: 250, note: '' });
      els().push(W(x1, y1, x2, y1), W(x2, y1, x2, y2), W(x2, y2, x1, y2), W(x1, y2, x1, y1));
    }
    const r = { id: uid(), type: 'room', name: nextRoomName(), points: [[x1 + inset, y1 + inset], [x2 - inset, y1 + inset], [x2 - inset, y2 - inset], [x1 + inset, y2 - inset]].map((p) => p.map(r1)), color: nextRoomColor(), floor: '', ceiling: 250, note: '' };
    els().push(r);
    sel = r.id; setTool('select', true); commit();
    toast(kind === 'wallrect' ? 'Estancia creada con sus muros' : 'Habitación creada', 'success');
  }

  /* ---------- Eventos de puntero ---------- */
  function onDown(e) {
    if (e.pointerType === 'mouse' && e.button === 2) {
      e.preventDefault();
      if (draft && draft.type === 'poly') closePoly();
      else if (draft) draft = null;
      else if (placing) { placing = null; renderPanel(); }
      requestRender(); return;
    }
    svg.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
    // Auto-activar Modo Apple Pencil la primera vez que se usa el lápiz
    if (e.pointerType === 'pen' && !pui.pencilOnly && !pencilHintShown) {
      pencilHintShown = true;
      pui.pencilOnly = true; savePui(); syncTop();
      toast('Apple Pencil activo: el lápiz dibuja y el dedo mueve el plano', 'info');
    }
    // Detección de gestos multi-toque (2 dedos = Deshacer, 3 dedos = Rehacer, 2 dedos arrastre = Zoom)
    if (e.pointerType === 'touch') {
      const touchCount = [...pointers.values()].filter((pt) => pt.type === 'touch').length;
      if (touchCount >= 2) {
        if (!tapGesture) tapGesture = { t0: Date.now(), max: touchCount, moved: false, sx: e.clientX, sy: e.clientY };
        else tapGesture.max = Math.max(tapGesture.max, touchCount);
      }
    }
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, view: Object.assign({}, view) };
      if (drag && drag.mode === 'sketch') draft = null;
      drag = null; return;
    }
    // Modo Apple Pencil (rechazo de palma): el dedo solo desplaza la vista
    if (pui.pencilOnly && e.pointerType === 'touch') {
      startPan(e);
      return;
    }
    lastShift = e.shiftKey;
    const p = toWorld(e); cursor = p;
    if (calib) {
      if (!calib.a) { calib.a = p; toast('Ahora haz clic en el segundo punto de esa pared/medida', 'info'); requestRender(); return; }
      const dNow = dist(calib.a, p);
      calib = null;
      if (dNow > 1 && plan().bgImage) {
        const real = num(prompt('¿Cuánto mide realmente ese tramo en centímetros (ej. 420 para 4,20 m)?', '400'), 0);
        if (real > 0) {
          const factor = real / dNow;
          const bgi = plan().bgImage;
          bgi.w = r1(bgi.w * factor); bgi.h = r1(bgi.h * factor);
          bgi.x = r1(bgi.x * factor); bgi.y = r1(bgi.y * factor);
          Store.save(); fit(); toast('Escala del plano de fondo calibrada', 'success');
        }
      }
      requestRender(); return;
    }
    if (e.button === 1 || tool === 'pan' || spaceDown) { startPan(e); return; }
    if (alignFloor.active) {
      if (alignFloor.twoPt) {
        if (!alignFloor.ptA) {
          alignFloor.ptA = snapToPlanAnchors(p, els());
          updateSelBar(); renderPanel(); requestRender();
          toast('Punto 1 fijado. Ahora toca el punto equivalente en la planta cebolla inferior.', 'info');
        } else {
          const refP = getOnionPlan();
          const ptB = refP ? snapToPlanAnchors(p, refP.elements) : { x: r1(p.x), y: r1(p.y) };
          const dx = r1(ptB.x - alignFloor.ptA.x), dy = r1(ptB.y - alignFloor.ptA.y);
          alignFloor.twoPt = false;
          alignFloor.ptA = null;
          translateWholePlan(dx, dy);
          updateSelBar(); renderPanel();
          toast(`Planta encajada exactamente (Δx ${fmtLenU(dx)}, Δy ${fmtLenU(dy)})`, 'success');
        }
        return;
      }
      const refP = getOnionPlan();
      drag = {
        mode: 'alignFloor',
        start: p,
        snapshot: JSON.stringify(els()),
        origEls: clone(els()),
        origBg: plan().bgImage ? clone(plan().bgImage) : null,
        curAnchors: getPlanAnchors(els()),
        refAnchors: refP ? getPlanAnchors(refP.elements) : [],
        pushed: false,
      };
      return;
    }
    const dimHit = e.target.closest('[data-wall-dim]');
    if (dimHit && !draft && !placing) {
      const dw = byId(dimHit.dataset.wallDim);
      if (dw) { openWallDimModal(dw); return; }
    }
    switch (tool) {
      case 'select': selectDown(e, p); break;
      case 'quick': {
        const q = snap(p);
        quickState.pt = { x: q.x, y: q.y };
        quickState.chainIds = [];
        quickState.turnSign = 0;
        syncQuickPad();
        renderPanel();
        toast(`Origen fijado en X ${fmtLen(q.x)} · Y ${fmtLen(q.y)}`, 'info');
        break;
      }
      case 'wall': {
        const rawSnap = snap(p);
        let q = rawSnap;
        if (draft && draft.type === 'wall') {
          const isOrtho = orthoOn(e);
          const typedVal = draft.typed ? num(draft.typed, 0) : 0;
          if (draft.typed) q = typedEnd();
          else if (isOrtho) {
            // Si cierra sobre una esquina existente casi alineada (<= 25 cm), escuadrar la esquina previa para que ambos muros queden a 90° exactos
            if (rawSnap.kind === 'end' && dist(rawSnap, draft.a) > 20) {
              const dx = Math.abs(rawSnap.x - draft.a.x), dy = Math.abs(rawSnap.y - draft.a.y);
              if (dx > dy && dy > 0.05 && dy <= 25) {
                linksAt(draft.a).forEach((l) => { const ow = byId(l.id); if (ow && !ow.locked && Math.abs(ow.x1 - ow.x2) < 1) ow['y' + l.end] = rawSnap.y; });
                draft.a.y = rawSnap.y;
              } else if (dy >= dx && dx > 0.05 && dx <= 25) {
                linksAt(draft.a).forEach((l) => { const ow = byId(l.id); if (ow && !ow.locked && Math.abs(ow.y1 - ow.y2) < 1) ow['x' + l.end] = rawSnap.x; });
                draft.a.x = rawSnap.x;
              }
            }
            q = ortho(draft.a, rawSnap);
          }
          if (dist(q, draft.a) < 1) break;
          const created = addWall(draft.a, q, { freeAngle: !isOrtho, preserveTypedLen: typedVal > 0 ? typedVal : 0 });
          const nextPt = created ? { x: created.x2, y: created.y2 } : { x: q.x, y: q.y };
          if (dist(nextPt, draft.start) < (pui.wallThick || 15) + 2) { draft = null; renderPanel(); }
          else { draft.a = nextPt; draft.typed = ''; }
        } else draft = { type: 'wall', a: { x: q.x, y: q.y }, start: { x: q.x, y: q.y }, typed: '' };
        break;
      }
      case 'duct': {
        let q = snap(p);
        if (draft && draft.type === 'duct') {
          if (orthoOn(e)) q = ortho(draft.a, q);
          if (dist(q, draft.a) < 1) break;
          const dk = DUCT_KINDS[pui.ductKind] || DUCT_KINDS.impulsion;
          pushUndo();
          els().push({ id: uid(), type: 'duct', kind: pui.ductKind, route: pui.ductRoute || dk.route || 'techo', installVis: pui.ductVis || 'empotrado', x1: r1(draft.a.x), y1: r1(draft.a.y), x2: r1(q.x), y2: r1(q.y), width: pui.ductWidth || dk.w, height: pui.ductHeight ?? dk.h, note: '' });
          Store.save(); syncUndo();
          draft.a = { x: q.x, y: q.y };
        } else draft = { type: 'duct', a: { x: q.x, y: q.y } };
        break;
      }
      case 'room': case 'wallrect': { const q = snap(p); draft = { type: tool, a: q, b: q }; drag = { mode: 'rect' }; break; }
      case 'poly': {
        let q = snap(p);
        if (!draft || draft.type !== 'poly') { draft = { type: 'poly', pts: [{ x: q.x, y: q.y }] }; break; }
        const last = draft.pts[draft.pts.length - 1];
        if (orthoOn(e) && !q.snapped) q = ortho(last, q);
        if (draft.pts.length >= 3 && dist(q, draft.pts[0]) < 0.5) { closePoly(); break; }
        if (dist(q, last) < 1) break;
        draft.pts.push({ x: q.x, y: q.y });
        break;
      }
      case 'door': case 'window': {
        const h = findWallNear(p);
        if (!h) { toast('Acerca el cursor a un muro para colocar la ' + (tool === 'door' ? 'puerta' : 'ventana'), 'warn'); break; }
        const o = Object.assign({ id: uid() }, newOpening(h));
        pushUndo(); els().push(o); sel = o.id; commit();
        break;
      }
      case 'dim': {
        let q = snap(p);
        if (!draft || draft.type !== 'dim') { draft = { type: 'dim', a: q, b: null }; break; }
        if (!draft.b) { if (orthoOn(e)) q = ortho(draft.a, q); if (dist(q, draft.a) < 1) break; draft.b = { x: q.x, y: q.y }; break; }
        pushUndo();
        els().push({ id: uid(), type: 'dim', x1: draft.a.x, y1: draft.a.y, x2: draft.b.x, y2: draft.b.y, offset: dimOffset(draft.a, draft.b, p), text: '' });
        draft = null; commit();
        break;
      }
      case 'text': {
        const q = snap(p);
        pushUndo();
        const t = { id: uid(), type: 'text', x: q.x, y: q.y, text: 'Texto', size: 20, color: '' };
        els().push(t); sel = t.id; setTool('select', true); commit();
        setTimeout(() => { const i = panel.querySelector('[data-p="text"]'); if (i) { i.focus(); i.select(); } }, 30);
        break;
      }
      case 'pin': {
        const q = snap(p);
        pushUndo();
        const linkedDiary = pendingDiaryPinId ? (S().diary || []).find((x) => x.id === pendingDiaryPinId) : null;
        const pn = {
          id: uid(), type: 'pin', x: q.x, y: q.y,
          taskId: '',
          diaryId: linkedDiary ? linkedDiary.id : '',
          photo: linkedDiary ? (linkedDiary.photo || '') : '',
          camAngle: 0,
          showCone: !!linkedDiary,
          label: linkedDiary ? (linkedDiary.title || 'Foto rozas') : 'Incidencia',
          color: linkedDiary ? '#0284c7' : '#ef4444',
          note: linkedDiary ? (linkedDiary.notes || '') : '',
        };
        pendingDiaryPinId = null;
        els().push(pn); sel = pn.id; setTool('select', true); commit();
        if (linkedDiary) toast(`Chincheta de foto «${esc(linkedDiary.title)}» colocada en el plano`, 'success');
        if (window.innerWidth <= 900) setMobilePanel(true);
        break;
      }
      case 'measure': { const q = snap(p); draft = { type: 'measure', a: q, b: q }; drag = { mode: 'measure' }; break; }
      case 'sketch': {
        const pr = e.pointerType === 'pen' && e.pressure > 0 ? clamp(0.6 + e.pressure * 1.1, 0.5, 1.8) : 1;
        draft = { type: 'sketch', pts: [[r1(p.x), r1(p.y)]], size: r1((pui.sketchSize || 4) * pr) };
        drag = { mode: 'sketch' };
        break;
      }
      case 'furn': case 'sym': {
        if (!placing) { toast('Elige primero un elemento en el panel de la derecha', 'warn'); break; }
        pushUndo();
        if (placing.t === 'furn') {
          const q = snap(p), d = placing.def;
          let ang = placing.angle || 0;
          if (!placing.angle && ['tvPared', 'alistonado', 'cabecero', 'espejoLed', 'armario', 'armarioCorredera', 'armarioVitrina', 'aparador', 'muebleTvBajo'].includes(d.kind)) {
            const wf = wallFaceSnap(p);
            if (wf) ang = ((Math.round((wf.angle - 90) / 90) * 90) % 360 + 360) % 360;
          }
          const item = {
            id: uid(), type: 'furn', kind: d.kind, name: d.name,
            w: d.w, h: d.h, h3d: d.h3d || 0, z0: d.z0 || 0,
            x: q.x, y: q.y, angle: ang,
            frontColor: d.frontColor || '',
            doorType: d.doorType, doorFinish: d.doorFinish, innerLed: d.innerLed,
            tvInches: d.tvInches, tvScreen: d.tvScreen, ambilight: d.ambilight,
            lightTemp: d.lightTemp, autoOnTop: d.autoOnTop,
            note: '',
          };
          if (d.sections) { item.sections = clone(d.sections).map((s) => Object.assign(s, { id: uid() })); item.plinth = d.plinth ?? 10; item.handleType = d.handleType || 'gola'; item.frontColor = d.frontColor || '#f1ede6'; }
          if (!['lamparaColgante', 'lamparaGlobo', 'lamparaArana', 'ventiladorTecho', 'carrilMagnetico'].includes(item.kind)) {
            resolveWallCollision(item);
          }
          autoPlaceOnSurface(item);
          els().push(item);
        } else {
          const q = symPlacement(p);
          const sk = placing.kind;
          const isSw = ['interruptor', 'conmutador', 'persiana'].includes(sk);
          const isSock = ['enchufe', 'enchufe2', 'enchufeEnc', 'enchufeUsb', 'tv', 'red'].includes(sk);
          els().push({
            id: uid(), type: 'sym', kind: sk, x: q.x, y: q.y, angle: q.angle, height: SYMBOLS[sk].h,
            mechColor: pui.mechColor || 'blanco',
            mechMode: isSw ? (pui.mechMode || 'tecla1') : undefined,
            gangs: isSock ? (sk === 'enchufe2' ? Math.max(2, pui.socketGangs || 2) : (pui.socketGangs || 1)) : 1,
            socketType: isSock ? (sk === 'enchufeUsb' ? 'usb' : (pui.socketType || 'schuko')) : undefined,
            show3dWall: true,
            note: '',
          });
        }
        Store.save(); syncUndo(); requestRender();
        break;
      }
    }
    updateSelBar();
    requestRender();
  }

  function startPan(e) { drag = { mode: 'pan', sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y }; svg.classList.add('panning'); }

  function selectDown(e, p) {
    const hEl = e.target.closest('[data-handle]');
    const snapshot = JSON.stringify(els());
    if (hEl && sel) {
      const el = byId(sel);
      if (el && el.locked) { toast('Elemento bloqueado (desbloquéalo en el panel)', 'warn'); return; }
      drag = { mode: 'handle', handle: hEl.dataset.handle, id: sel, start: p, orig: clone(el), snapshot, pushed: false, links: [] };
      if (el.type === 'wall' && !e.altKey) { const end = drag.handle === 'p1' ? 1 : 2; drag.links = linksAt({ x: el['x' + end], y: el['y' + end] }, el.id); }
      if (el.type === 'room' && drag.handle[0] === 'm') {
        pushUndo(snapshot);
        const i = +drag.handle.slice(1), a = el.points[i], b = el.points[(i + 1) % el.points.length];
        el.points.splice(i + 1, 0, [r1((a[0] + b[0]) / 2), r1((a[1] + b[1]) / 2)]);
        drag.handle = 'v' + (i + 1); drag.pushed = true;
      }
      return;
    }
    const t = e.target.closest('[data-id]');
    if (t && linkSwitchId) {
      const sw = byId(linkSwitchId);
      const tg = byId(t.dataset.id);
      if (sw && tg && ((tg.type === 'sym' && ['luz', 'foco', 'tiraLed', 'aplique'].includes(tg.kind)) || (tg.type === 'furn' && LIGHT_FURN_SET.has(tg.kind)))) {
        pushUndo();
        if (!Array.isArray(sw.switchTargets)) sw.switchTargets = [];
        const ix = sw.switchTargets.indexOf(tg.id);
        if (ix >= 0) {
          sw.switchTargets.splice(ix, 1);
          toast('Luz desvinculada del interruptor', 'info');
        } else {
          sw.switchTargets.push(tg.id);
          toast(`Vinculada a ${SYMBOLS[sw.kind]?.label || 'interruptor'} (${sw.switchTargets.length})`, 'success');
        }
        commit();
        updateSelBar();
        return;
      }
    }
    if (t) {
      let id = t.dataset.id, el = byId(id);
      if (!el) return;
      // Selección inteligente cuando varios muebles se superponen (ej. silla metida debajo de una mesa, lámpara sobre mesita o sofá sobre alfombra)
      if (el.type === 'furn' && !multiMode && !e.shiftKey) {
        const stackHits = els().filter((x) => x.type === 'furn' && layerOn(x, pui.layers) && pointInFurn(p, x, 2))
          .sort((a, b) => (a.w * a.h) - (b.w * b.h));
        if (stackHits.length > 1) {
          if (e.altKey && sel && stackHits.some((x) => x.id === sel)) {
            const curIdx = stackHits.findIndex((x) => x.id === sel);
            el = stackHits[(curIdx + 1) % stackHits.length];
            id = el.id;
          } else if (sel && stackHits.some((x) => x.id === sel)) {
            // Si ya teníamos seleccionado uno de los muebles en este punto (ej. la silla o la mesa), conservarlo para arrastrarlo con comodidad
            el = byId(sel);
            id = el.id;
          } else {
            // Al primer clic, priorizar el mueble más específico/pequeño bajo el puntero (la silla bajo la mesa, la lámpara sobre la mesita) frente a alfombras/mesas grandes
            el = stackHits[0];
            id = el.id;
          }
        }
      }
      if (e.shiftKey || multiMode) {
        if (multiSel.size === 0 && sel && sel !== id) multiSel.add(sel);
        if (multiSel.has(id)) multiSel.delete(id); else multiSel.add(id);
        sel = multiSel.size === 1 ? [...multiSel][0] : (multiSel.size > 1 ? id : null);
        renderPanel(); updateSelBar(); requestRender();
        return;
      }
      if (multiSel.size > 1 && multiSel.has(id)) {
        const movable = [...multiSel].map(byId).filter((x) => x && !x.locked);
        if (!movable.length) { toast('Todos los elementos seleccionados están bloqueados', 'warn'); return; }
        drag = { mode: 'multiMove', start: p, snapshot, pushed: false, items: movable.map((x) => ({ id: x.id, orig: clone(x) })) };
        return;
      }
      multiSel.clear();
      const wasSel = sel === id;
      if (!wasSel) { sel = id; renderPanel(); }
      if (el.locked) { startPan(e); drag.selectOnly = true; return; }
      if (el.type === 'room' && !wasSel) { startPan(e); drag.selectOnly = true; return; }
      drag = { mode: 'move', id, start: p, orig: clone(el), snapshot, pushed: false, links: [] };
      if (el.type === 'wall' && !e.altKey) drag.links = [...linksAt({ x: el.x1, y: el.y1 }, id), ...linksAt({ x: el.x2, y: el.y2 }, id)];
      return;
    }
    if (e.shiftKey || multiMode) {
      drag = { mode: 'marquee', start: p, cur: p };
      return;
    }
    if (sel || multiSel.size) { sel = null; multiSel.clear(); renderPanel(); }
    startPan(e);
  }

  function onMove(e) {
    if (pointers.has(e.pointerId)) {
      const prev = pointers.get(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
      if (tapGesture && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) > 8) tapGesture.moved = true;
    }
    if (pinch && pointers.size >= 2) {
      const [a, b] = [...pointers.values()], r = svg.getBoundingClientRect();
      const ns = clamp(pinch.view.s * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.d), MIN_S, MAX_S);
      const wx = (pinch.mx - r.left - pinch.view.x) / pinch.view.s, wy = (pinch.my - r.top - pinch.view.y) / pinch.view.s;
      view.s = ns; view.x = (a.x + b.x) / 2 - r.left - wx * ns; view.y = (a.y + b.y) / 2 - r.top - wy * ns;
      requestRender(); return;
    }
    lastShift = e.shiftKey;
    const p = toWorld(e); cursor = p;
    $('#psCoords').textContent = `X ${fmtLen(p.x)} · Y ${fmtLen(p.y)} ${S().settings.units === 'm' ? 'm' : S().settings.units}`;
    if (drag) { dragMove(e, p); requestRender(); return; }
    if (alignFloor.active && alignFloor.twoPt) { requestRender(); return; }
    snapInd = null; hoverOpen = null;
    if (['wall', 'wallrect', 'room', 'poly', 'dim', 'measure', 'text', 'furn'].includes(tool)) { const q = snap(p); if (q.snapped) snapInd = q; }
    if (tool === 'door' || tool === 'window') hoverOpen = findWallNear(p);
    if (tool !== 'select' && tool !== 'pan') requestRender();
  }

  function dragMove(e, p) {
    if (drag.mode === 'pan') { view.x = drag.vx + e.clientX - drag.sx; view.y = drag.vy + e.clientY - drag.sy; return; }
    if (drag.mode === 'marquee') { drag.cur = p; return; }
    if (drag.mode === 'alignFloor') {
      let dx = p.x - drag.start.x, dy = p.y - drag.start.y;
      if (!drag.pushed) {
        if (Math.hypot(dx, dy) * view.s < 2.5) return;
        pushUndo(drag.snapshot);
        drag.pushed = true;
      }
      alignFloor.snapMatch = null;
      if (pui.snap && !e.shiftKey && drag.refAnchors.length && drag.curAnchors.length) {
        const hit = findBestFloorSnap(dx, dy, drag.curAnchors, drag.refAnchors);
        if (hit) {
          dx = hit.dx;
          dy = hit.dy;
          alignFloor.snapMatch = hit.match;
        } else if (pui.grid) {
          dx = Math.round(dx / pui.grid) * pui.grid;
          dy = Math.round(dy / pui.grid) * pui.grid;
        }
      } else if (pui.snap && pui.grid && !e.shiftKey) {
        dx = Math.round(dx / pui.grid) * pui.grid;
        dy = Math.round(dy / pui.grid) * pui.grid;
      }
      applyWholePlanOffset(els(), drag.origEls, dx, dy, drag.origBg);
      return;
    }
    if (drag.mode === 'multiMove') {
      const g = pui.snap ? pui.grid : 0;
      let dx = p.x - drag.start.x, dy = p.y - drag.start.y;
      if (!drag.pushed) { if (Math.hypot(dx, dy) * view.s < 3) return; pushUndo(drag.snapshot); drag.pushed = true; }
      if (g) { dx = Math.round(dx / g) * g; dy = Math.round(dy / g) * g; }
      drag.items.forEach(({ id, orig: o }) => {
        const it = byId(id); if (!it) return;
        if (it.type === 'wall' || it.type === 'dim' || it.type === 'duct') { it.x1 = o.x1 + dx; it.y1 = o.y1 + dy; it.x2 = o.x2 + dx; it.y2 = o.y2 + dy; }
        else if (it.type === 'room' || it.type === 'sketch') it.points = o.points.map(([x, y]) => [x + dx, y + dy]);
        else if (it.type !== 'door' && it.type !== 'window') { it.x = o.x + dx; it.y = o.y + dy; }
      });
      return;
    }
    if (drag.mode === 'rect') { draft.b = snap(p); const q = draft.b; snapInd = q.snapped ? q : null; return; }
    if (drag.mode === 'measure') { let q = snap(p); if (orthoOn(e)) q = ortho(draft.a, q); draft.b = q; return; }
    if (drag.mode === 'sketch') {
      const last = draft.pts[draft.pts.length - 1];
      if (!last || Math.hypot(p.x - last[0], p.y - last[1]) > 2 / view.s) draft.pts.push([r1(p.x), r1(p.y)]);
      return;
    }
    const el = byId(drag.id); if (!el) return;
    const o = drag.orig, g = pui.snap ? pui.grid : 0;
    let dx = p.x - drag.start.x, dy = p.y - drag.start.y;
    if (!drag.pushed) {
      if (Math.hypot(dx, dy) * view.s < 3) return;
      pushUndo(drag.snapshot); drag.pushed = true;
    }
    if (g) { dx = Math.round(dx / g) * g; dy = Math.round(dy / g) * g; }
    snapInd = null;
    if (drag.mode === 'move') {
      switch (el.type) {
        case 'wall': {
          // Con Orto activo (salvo Alt), un muro se desliza solo en perpendicular a su eje para no descuadrar los muros conectados a 90°
          let mdx = dx, mdy = dy;
          if (orthoOn(e) && !e.altKey) {
            const Lw = Math.hypot(o.x2 - o.x1, o.y2 - o.y1) || 1;
            const nx = -(o.y2 - o.y1) / Lw, ny = (o.x2 - o.x1) / Lw;
            const proj = dx * nx + dy * ny;
            mdx = r1(nx * proj);
            mdy = r1(ny * proj);
          }
          el.x1 = r1(o.x1 + mdx); el.y1 = r1(o.y1 + mdy); el.x2 = r1(o.x2 + mdx); el.y2 = r1(o.y2 + mdy);
          drag.links.forEach((l) => { const w = byId(l.id); if (w) { w['x' + l.end] = r1(l.ox + mdx); w['y' + l.end] = r1(l.oy + mdy); } });
          break;
        }
        case 'room': case 'sketch': el.points = o.points.map(([x, y]) => [x + dx, y + dy]); break;
        case 'door': case 'window': {
          const w = byId(el.wallId); if (!w) break;
          const a = { x: w.x1, y: w.y1 }, b = { x: w.x2, y: w.y2 }, L = wlen(w);
          let along = o.t * L + (projT(p, a, b) - projT(drag.start, a, b)) * L;
          if (g) along = Math.round(along / g) * g;
          el.t = clamp(along, el.width / 2, L - el.width / 2) / L;
          break;
        }
        case 'dim': case 'duct': el.x1 = o.x1 + dx; el.y1 = o.y1 + dy; el.x2 = o.x2 + dx; el.y2 = o.y2 + dy; break;
        case 'sym': {
          const q = { x: o.x + (p.x - drag.start.x), y: o.y + (p.y - drag.start.y) };
          const d = SYMBOLS[el.kind] || {};
          const f = d.wall && !e.altKey ? wallFaceSnap(q) : null;
          if (f) { el.x = f.x; el.y = f.y; el.angle = f.angle; } else { el.x = o.x + dx; el.y = o.y + dy; }
          break;
        }
        case 'furn': {
          const prevPt = { x: el.x, y: el.y };
          el.x = o.x + dx; el.y = o.y + dy;
          if (!e.altKey && !['lamparaColgante', 'lamparaGlobo', 'lamparaArana', 'ventiladorTecho', 'carrilMagnetico'].includes(el.kind)) {
            resolveWallCollision(el, prevPt);
          }
          autoPlaceOnSurface(el);
          break;
        }
        default: el.x = o.x + dx; el.y = o.y + dy;
      }
      return;
    }
    // Tiradores
    const h = drag.handle;
    switch (el.type) {
      case 'wall': {
        const end = h === 'p1' ? 1 : 2, other = end === 1 ? { x: o.x2, y: o.y2 } : { x: o.x1, y: o.y1 };
        let q = snap(p, { exclude: el.id });
        const keepO = orthoOn(e) && !e.altKey && !el.freeAngle;
        if (keepO) {
          // Mantener estrictamente el eje ortogonal del muro aunque el imán enganche un punto desplazado
          const odx = Math.abs(o.x2 - o.x1), ody = Math.abs(o.y2 - o.y1);
          if (odx > 2 || ody > 2) q = odx >= ody ? { x: q.x, y: other.y, snapped: q.snapped, kind: q.kind } : { x: other.x, y: q.y, snapped: q.snapped, kind: q.kind };
          else q = ortho(other, q);
        }
        if (!e.altKey && keepO) {
          // Restaurar desde instantánea inicial del arrastre y aplicar propagación rígida 90° sin descuadrar otros muros
          plan().elements = JSON.parse(drag.snapshot);
          const curEl = byId(el.id);
          if (curEl) moveWallEnd(curEl, end, q.x, q.y, { keepOrtho: true });
        } else {
          el['x' + end] = q.x; el['y' + end] = q.y;
          drag.links.forEach((l) => { const w = byId(l.id); if (w) { w['x' + l.end] = q.x; w['y' + l.end] = q.y; } });
        }
        snapInd = q.snapped ? q : null;
        break;
      }
      case 'room': if (h[0] === 'v') { const i = +h.slice(1), q = snap(p, { exclude: el.id }); el.points[i] = [q.x, q.y]; snapInd = q.snapped ? q : null; } break;
      case 'dim': case 'duct':
        if (h === 'p1' || h === 'p2') { const q = snap(p); el['x' + h[1]] = q.x; el['y' + h[1]] = q.y; }
        else if (h === 'off') el.offset = dimOffset({ x: el.x1, y: el.y1 }, { x: el.x2, y: el.y2 }, p);
        break;
      case 'furn':
        if (h === 'rot') { let a = deg(Math.atan2(p.y - el.y, p.x - el.x)) + 90; if (!e.shiftKey) a = Math.round(a / 15) * 15; el.angle = ((a % 360) + 360) % 360; }
        else if (h === 'rs') {
          const l = rotPt(p.x - el.x, p.y - el.y, -(el.angle || 0));
          let w = Math.abs(l.x) * 2, hh = Math.abs(l.y) * 2;
          if (g) { w = Math.round(w / g) * g; hh = Math.round(hh / g) * g; }
          el.w = Math.max(5, r1(w)); el.h = Math.max(5, r1(hh));
        }
        break;
    }
  }

  function onUp(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (pointers.size === 0 && tapGesture) {
      const tg = tapGesture; tapGesture = null;
      if (!tg.moved && Date.now() - tg.t0 < 340) {
        if (tg.max === 2) { doUndo(); toast('Deshecho (2 dedos)', 'info'); return; }
        if (tg.max >= 3) { doRedo(); toast('Rehecho (3 dedos)', 'info'); return; }
      }
    }
    if (!drag) return;
    const d = drag; drag = null;
    svg.classList.remove('panning');
    if (d.mode === 'sketch') {
      if (draft && draft.pts.length >= 2) {
        pushUndo();
        els().push({ id: uid(), type: 'sketch', points: draft.pts, color: pui.sketchColor || '#ef4444', size: draft.size || pui.sketchSize || 4, note: '' });
        draft = null; commit(); return;
      }
      draft = null; requestRender(); return;
    }
    if (d.mode === 'marquee') {
      const x1 = Math.min(d.start.x, d.cur.x), y1 = Math.min(d.start.y, d.cur.y), x2 = Math.max(d.start.x, d.cur.x), y2 = Math.max(d.start.y, d.cur.y);
      if (x2 - x1 > 5 || y2 - y1 > 5) {
        multiSel.clear();
        els().forEach((el) => {
          if (el.locked || !layerOn(el, pui.layers)) return;
          const eb = bbox([el]);
          if (eb && eb.x1 >= x1 && eb.x2 <= x2 && eb.y1 >= y1 && eb.y2 <= y2) multiSel.add(el.id);
        });
        sel = multiSel.size === 1 ? [...multiSel][0] : (multiSel.size > 1 ? [...multiSel][0] : null);
        renderPanel(); updateSelBar();
      }
      requestRender(); return;
    }
    if (d.mode === 'alignFloor') {
      alignFloor.snapMatch = null;
      if (d.pushed) commit();
      else requestRender();
      return;
    }
    if (d.mode === 'multiMove' && d.pushed) { commit(); return; }
    if (d.mode === 'rect') finishRect(draft ? draft.type : tool);
    else if ((d.mode === 'move' || d.mode === 'handle') && d.pushed) {
      const el = byId(d.id);
      if (el && el.type === 'room') el.points = el.points.map((p) => p.map(r1));
      if (el && el.type === 'wall') ['x1', 'y1', 'x2', 'y2'].forEach((k) => { el[k] = r1(el[k]); });
      snapInd = null; commit(); return;
    }
    requestRender();
  }

  /* ---------- Acciones sobre la selección (simple y multiselección) ---------- */
  function selectedList() {
    if (multiSel.size > 0) return [...multiSel].map(byId).filter(Boolean);
    const el = sel && byId(sel);
    return el ? [el] : [];
  }
  function toggleLockSel(forceState) {
    const list = selectedList(); if (!list.length) return;
    pushUndo();
    const target = forceState !== undefined ? forceState : !list.every((x) => x.locked);
    list.forEach((x) => { x.locked = target; });
    commit();
    toast(target ? (list.length === 1 ? 'Elemento bloqueado' : `${list.length} elementos bloqueados`) : (list.length === 1 ? 'Elemento desbloqueado' : `${list.length} elementos desbloqueados`), 'info');
  }
  function deleteSel() {
    const list = selectedList(); if (!list.length) return;
    const removable = list.filter((x) => !x.locked);
    if (!removable.length) { toast('Los elementos seleccionados están bloqueados (desbloquéalos primero)', 'warn'); return; }
    const remIds = new Set(removable.map((x) => x.id));
    const wallIds = new Set(removable.filter((x) => x.type === 'wall').map((x) => x.id));
    pushUndo();
    plan().elements = els().filter((x) => !remIds.has(x.id) && !(x.wallId && wallIds.has(x.wallId)));
    sel = null; multiSel.clear(); commit();
    if (removable.length < list.length) toast(`Eliminados ${removable.length} (${list.length - removable.length} bloqueados conservados)`, 'info');
  }
  function duplicateSel() {
    const list = selectedList(); if (!list.length) return;
    pushUndo();
    const d = 30, newIds = [];
    list.forEach((el) => {
      const c = clone(el); c.id = uid(); c.locked = false;
      switch (c.type) {
        case 'wall': case 'dim': case 'duct': c.x1 += d; c.y1 += d; c.x2 += d; c.y2 += d; break;
        case 'room': case 'sketch': c.points = (c.points || []).map(([x, y]) => [x + d, y + d]); if (c.name) c.name += ' (copia)'; break;
        case 'door': case 'window': { const w = byId(c.wallId); if (w) { const L = wlen(w); c.t = clamp(c.t * L + c.width + 20, c.width / 2, L - c.width / 2) / L; } break; }
        default: c.x += d; c.y += d;
      }
      els().push(c); newIds.push(c.id);
    });
    if (newIds.length > 1) { multiSel = new Set(newIds); sel = newIds[0]; }
    else { multiSel.clear(); sel = newIds[0]; }
    commit();
  }
  function rotateSel() {
    const list = selectedList().filter((x) => !x.locked); if (!list.length) return;
    pushUndo();
    let changed = false;
    list.forEach((el) => {
      if (el.type === 'furn' || el.type === 'sym') { el.angle = (((el.angle || 0) + 90) % 360); changed = true; }
      else if (el.type === 'door') {
        const seq = [['left', 1], ['right', 1], ['right', -1], ['left', -1]];
        const i = seq.findIndex(([h, s]) => h === el.hinge && s === (el.side || 1));
        [el.hinge, el.side] = seq[(i + 1) % 4]; changed = true;
      }
    });
    if (!changed) { undoStack.pop(); return; }
    commit();
  }
  function nudge(dx, dy) {
    const list = selectedList().filter((x) => !x.locked); if (!list.length) return;
    pushUndo();
    list.forEach((el) => {
      switch (el.type) {
        case 'wall': case 'dim': case 'duct': el.x1 += dx; el.y1 += dy; el.x2 += dx; el.y2 += dy; break;
        case 'room': case 'sketch': el.points = (el.points || []).map(([x, y]) => [x + dx, y + dy]); break;
        case 'door': case 'window': { const w = byId(el.wallId); if (w) { const L = wlen(w); const step = (dx || dy); el.t = clamp(el.t * L + step, el.width / 2, L - el.width / 2) / L; } break; }
        default: el.x += dx; el.y += dy;
      }
    });
    commit();
  }
  function splitWall(w) {
    pushUndo();
    const mx = r1((w.x1 + w.x2) / 2), my = r1((w.y1 + w.y2) / 2);
    const w2 = Object.assign(clone(w), { id: uid(), x1: mx, y1: my });
    w.x2 = mx; w.y2 = my;
    els().push(w2);
    els().forEach((o) => {
      if ((o.type === 'door' || o.type === 'window') && o.wallId === w.id) {
        if (o.t > 0.5) { o.wallId = w2.id; o.t = (o.t - 0.5) * 2; } else o.t = o.t * 2;
      }
    });
    commit(); toast('Muro dividido en dos', 'success');
  }
  /* ---------- Propagación rígida a 90°: editar una pared respeta todas las demás medidas ---------- */
  function buildWallMovePlan(w, end, wux, wuy) {
    const ox = w['x' + end], oy = w['y' + end];
    const fixedEnd = end === 1 ? 2 : 1;
    const fx = w['x' + fixedEnd], fy = w['y' + fixedEnd];
    const walls = els().filter((e) => e.type === 'wall' && e.id !== w.id && e.status !== 'demoler');
    const ptTouchesWall = (px, py, m) => {
      const Lm = wlen(m); if (Lm < 1) return false;
      const t = clamp(projT({ x: px, y: py }, { x: m.x1, y: m.y1 }, { x: m.x2, y: m.y2 }), 0, 1);
      const qx = m.x1 + (m.x2 - m.x1) * t, qy = m.y1 + (m.y2 - m.y1) * t;
      return Math.hypot(px - qx, py - qy) <= (m.thick || 15) / 2 + 2;
    };

    // 1. ¿Es una rama abierta (sin volver a conectar con el extremo fijo de w)? Si es abierta, trasladar toda la rama en bloque = 0 muros alterados
    const compWalls = new Set();
    const compPts = [[ox, oy]];
    const qOpen = [[ox, oy]];
    let touchesFixed = false, touchesLocked = false;
    while (qOpen.length) {
      const [px, py] = qOpen.shift();
      if (Math.hypot(px - fx, py - fy) <= 2.5) { touchesFixed = true; break; }
      for (const m of walls) {
        if (compWalls.has(m.id)) continue;
        if (!ptTouchesWall(px, py, m)) continue;
        if (m.locked) touchesLocked = true;
        if (ptTouchesWall(fx, fy, m)) touchesFixed = true;
        compWalls.add(m.id);
        for (const [mx, my] of [[m.x1, m.y1], [m.x2, m.y2]]) {
          if (!compPts.some(([cx, cy]) => Math.hypot(cx - mx, cy - my) <= 1.5)) {
            compPts.push([mx, my]);
            qOpen.push([mx, my]);
          }
        }
      }
    }
    if (!touchesFixed && !touchesLocked) {
      return {
        valid: true, kind: 'open', cost: compWalls.size * 0.01,
        fullWalls: compWalls, movePts: compPts,
      };
    }

    // 2. Si pertenece a un perímetro cerrado, propagar rígidamente por todos los muros NO paralelos a w (solo absorben el cambio muros paralelos a w)
    const movePts = [[ox, oy]];
    const rigidWalls = new Set();
    const qOrtho = [[ox, oy]];
    const addPt = (nx0, ny0) => {
      if (!movePts.some(([cx, cy]) => Math.hypot(cx - nx0, cy - ny0) <= 1.5)) {
        movePts.push([nx0, ny0]);
        qOrtho.push([nx0, ny0]);
      }
    };
    while (qOrtho.length) {
      const [px, py] = qOrtho.shift();
      for (const m of walls) {
        const Lm = wlen(m); if (Lm < 1) continue;
        const d1 = Math.hypot(px - m.x1, py - m.y1), d2 = Math.hypot(px - m.x2, py - m.y2);
        const touchesEnd = d1 <= 2.5 || d2 <= 2.5;
        const touchesBody = ptTouchesWall(px, py, m);
        if (!touchesEnd && !touchesBody) continue;
        const mux = (m.x2 - m.x1) / Lm, muy = (m.y2 - m.y1) / Lm;
        const isParallel = Math.abs(wux * mux + wuy * muy) > 0.92;
        if (!isParallel) {
          // Muro perpendicular/angulado: mover entero en bloque para no inclinarlo ni cambiar su medida
          if (!rigidWalls.has(m.id)) {
            rigidWalls.add(m.id);
            addPt(m.x1, m.y1);
            addPt(m.x2, m.y2);
            // Incluir cualquier encuentro en T que apoye sobre este muro rígido
            for (const m2 of walls) {
              if (m2.id === m.id) continue;
              if (ptTouchesWall(m2.x1, m2.y1, m)) addPt(m2.x1, m2.y1);
              if (ptTouchesWall(m2.x2, m2.y2, m)) addPt(m2.x2, m2.y2);
            }
          }
        }
      }
    }
    const hitsFixed = movePts.some(([px, py]) => Math.hypot(px - fx, py - fy) <= 2.5);
    let hitsLocked = [...rigidWalls].some((id) => byId(id)?.locked);
    let absorbers = 0, rigidLen = 0;
    rigidWalls.forEach((id) => { const rw = byId(id); if (rw) rigidLen += wlen(rw); });
    for (const m of walls) {
      if (rigidWalls.has(m.id)) continue;
      const m1 = movePts.some(([px, py]) => Math.hypot(px - m.x1, py - m.y1) <= 2.5);
      const m2 = movePts.some(([px, py]) => Math.hypot(px - m.x2, py - m.y2) <= 2.5);
      if (m1 !== m2) {
        absorbers++;
        if (m.locked) hitsLocked = true;
      }
    }
    if (hitsFixed || hitsLocked) return { valid: false, cost: Infinity };
    return {
      valid: true, kind: 'ortho', cost: 100 + absorbers * 25 + rigidLen * 0.02,
      fullWalls: rigidWalls, movePts,
    };
  }

  function moveWallEnd(w, end, nx, ny, opts = {}) {
    const ox = w['x' + end], oy = w['y' + end];
    const fixedEnd = end === 1 ? 2 : 1;
    const fx = w['x' + fixedEnd], fy = w['y' + fixedEnd];
    const tx = r1(nx), ty = r1(ny);
    const dx = tx - ox, dy = ty - oy;
    if (Math.hypot(dx, dy) < 0.01) return;

    if (!opts.keepOrtho) {
      const links = linksAt({ x: ox, y: oy }, w.id);
      w['x' + end] = tx; w['y' + end] = ty;
      links.forEach((l) => { const o = byId(l.id); if (o && !o.locked) { o['x' + l.end] = tx; o['y' + l.end] = ty; } });
      return;
    }

    const dL = Math.hypot(tx - fx, ty - fy) || 1;
    const wux = (tx - fx) / dL, wuy = (ty - fy) / dL;
    const planMove = opts.plan || buildWallMovePlan(w, end, wux, wuy);

    w['x' + end] = tx; w['y' + end] = ty;
    if (!planMove || !planMove.valid) {
      const links = linksAt({ x: ox, y: oy }, w.id);
      links.forEach((l) => { const o = byId(l.id); if (o && !o.locked) { o['x' + l.end] = tx; o['y' + l.end] = ty; } });
      return;
    }

    const movedWallSet = planMove.fullWalls || new Set();
    const pts = planMove.movePts || [[ox, oy]];
    const nearMovedPt = (px, py, tol = 2.5) => pts.some(([mx, my]) => Math.hypot(px - mx, py - my) <= tol);

    els().forEach((e) => {
      if (e.id === w.id || e.locked) return;
      if (e.type === 'wall') {
        if (movedWallSet.has(e.id)) {
          e.x1 = r1(e.x1 + dx); e.y1 = r1(e.y1 + dy);
          e.x2 = r1(e.x2 + dx); e.y2 = r1(e.y2 + dy);
        } else {
          if (nearMovedPt(e.x1, e.y1) && Math.hypot(e.x1 - fx, e.y1 - fy) > 2.5) { e.x1 = r1(e.x1 + dx); e.y1 = r1(e.y1 + dy); }
          if (nearMovedPt(e.x2, e.y2) && Math.hypot(e.x2 - fx, e.y2 - fy) > 2.5) { e.x2 = r1(e.x2 + dx); e.y2 = r1(e.y2 + dy); }
        }
      } else if (e.type === 'room' && Array.isArray(e.points)) {
        const tol = (w.thick || 15) + 5;
        e.points.forEach((pt) => {
          if (nearMovedPt(pt[0], pt[1], tol) && Math.hypot(pt[0] - fx, pt[1] - fy) > tol * 0.6) {
            pt[0] = r1(pt[0] + dx); pt[1] = r1(pt[1] + dy);
          }
        });
      } else if (planMove.kind === 'open' && (e.type === 'sym' || e.type === 'pin' || e.type === 'text')) {
        if (nearMovedPt(e.x, e.y, 28)) { e.x = r1(e.x + dx); e.y = r1(e.y + dy); }
      }
    });
  }

  function snapWallAxisOrtho(w) {
    if (w.freeAngle) return { ux: (w.x2 - w.x1) / (wlen(w) || 1), uy: (w.y2 - w.y1) / (wlen(w) || 1) };
    const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L = Math.hypot(dx, dy) || 1;
    if (Math.abs(dy) <= Math.max(8, L * 0.14)) return { ux: dx >= 0 ? 1 : -1, uy: 0 };
    if (Math.abs(dx) <= Math.max(8, L * 0.14)) return { ux: 0, uy: dy >= 0 ? 1 : -1 };
    return { ux: dx / L, uy: dy / L };
  }

  function resizeWallAxis(w, newAxis, anchor = 'auto', keepOrtho = true) {
    const { ux, uy } = keepOrtho ? snapWallAxisOrtho(w) : { ux: (w.x2 - w.x1) / (wlen(w) || 1), uy: (w.y2 - w.y1) / (wlen(w) || 1) };
    let mode = anchor, chosenPlan = null;
    if (mode === 'auto' && keepOrtho) {
      const p2 = buildWallMovePlan(w, 2, ux, uy);
      const p1 = buildWallMovePlan(w, 1, -ux, -uy);
      if (p1.cost < p2.cost) { mode = 'end'; chosenPlan = p1; }
      else { mode = 'start'; chosenPlan = p2; }
    }
    if (mode === 'end') {
      if (keepOrtho && !w.freeAngle) { if (uy === 0) w.y1 = w.y2; else if (ux === 0) w.x1 = w.x2; }
      moveWallEnd(w, 1, w.x2 - ux * newAxis, w.y2 - uy * newAxis, { keepOrtho, plan: chosenPlan });
    } else if (mode === 'both') {
      const mx = (w.x1 + w.x2) / 2, my = (w.y1 + w.y2) / 2;
      moveWallEnd(w, 1, mx - ux * (newAxis / 2), my - uy * (newAxis / 2), { keepOrtho });
      moveWallEnd(w, 2, mx + ux * (newAxis / 2), my + uy * (newAxis / 2), { keepOrtho });
    } else {
      if (keepOrtho && !w.freeAngle) { if (uy === 0) w.y2 = w.y1; else if (ux === 0) w.x2 = w.x1; }
      moveWallEnd(w, 2, w.x1 + ux * newAxis, w.y1 + uy * newAxis, { keepOrtho, plan: chosenPlan });
    }
  }

  function resizeWallInterior(w, targetInt, anchor = 'auto', keepOrtho = true) {
    const wm = wallMetrics(w, els());
    const newAxis = Math.max(2, targetInt - wm.intDelta);
    resizeWallAxis(w, newAxis, anchor, keepOrtho);
  }

  function squarePlanWalls() {
    const walls = els().filter((e) => e.type === 'wall' && e.status !== 'demoler' && !e.locked && !e.freeAngle);
    if (!walls.length) { toast('No hay muros que escuadrar en este plano', 'info'); return; }
    pushUndo();
    // 1. Unificar vértices muy próximos (<= 8 cm) para reparar esquinas casi cerradas
    const nodes = [];
    const findNode = (x, y) => {
      let n = nodes.find((nd) => Math.hypot(nd.x - x, nd.y - y) <= 8);
      if (!n) { n = { x, y, refs: [] }; nodes.push(n); }
      return n;
    };
    walls.forEach((w) => {
      const n1 = findNode(w.x1, w.y1); n1.refs.push({ w, end: 1 });
      const n2 = findNode(w.x2, w.y2); n2.refs.push({ w, end: 2 });
    });

    // 2. Clasificar muros en horizontales y verticales (dentro de 15° de tolerancia) y agrupar ejes X e Y conectados
    const hGroups = [], vGroups = [];
    const ufMake = (n) => Array.from({ length: n }, (_, i) => i);
    const ufFind = (p, i) => { while (p[i] !== i) { p[i] = p[p[i]]; i = p[i]; } return i; };
    const ufUnion = (p, a, b) => { const ra = ufFind(p, a), rb = ufFind(p, b); if (ra !== rb) p[rb] = ra; };
    const pX = ufMake(nodes.length), pY = ufMake(nodes.length);
    const wX = new Array(nodes.length).fill(1), wY = new Array(nodes.length).fill(1);
    let fixedCount = 0;

    walls.forEach((w) => {
      const i1 = nodes.findIndex((nd) => nd.refs.some((r) => r.w === w && r.end === 1));
      const i2 = nodes.findIndex((nd) => nd.refs.some((r) => r.w === w && r.end === 2));
      if (i1 < 0 || i2 < 0 || i1 === i2) return;
      const dx = Math.abs(w.x2 - w.x1), dy = Math.abs(w.y2 - w.y1), L = Math.hypot(dx, dy) || 1;
      if (dx >= dy && dy / L < 0.26) {
        if (dy > 0.05) fixedCount++;
        ufUnion(pY, i1, i2);
        wY[i1] += L; wY[i2] += L;
      } else if (dy > dx && dx / L < 0.26) {
        if (dx > 0.05) fixedCount++;
        ufUnion(pX, i1, i2);
        wX[i1] += L; wX[i2] += L;
      }
    });

    const byRootX = new Map(), byRootY = new Map();
    nodes.forEach((nd, i) => {
      const rx = ufFind(pX, i), ry = ufFind(pY, i);
      if (!byRootX.has(rx)) byRootX.set(rx, []);
      if (!byRootY.has(ry)) byRootY.set(ry, []);
      byRootX.get(rx).push(i);
      byRootY.get(ry).push(i);
    });
    byRootX.forEach((idxs) => {
      if (idxs.length < 2) return;
      let sum = 0, wt = 0;
      idxs.forEach((i) => { sum += nodes[i].x * wX[i]; wt += wX[i]; });
      const avgX = r1(sum / wt);
      idxs.forEach((i) => { nodes[i].newX = avgX; });
    });
    byRootY.forEach((idxs) => {
      if (idxs.length < 2) return;
      let sum = 0, wt = 0;
      idxs.forEach((i) => { sum += nodes[i].y * wY[i]; wt += wY[i]; });
      const avgY = r1(sum / wt);
      idxs.forEach((i) => { nodes[i].newY = avgY; });
    });
    void hGroups; void vGroups;

    nodes.forEach((nd) => {
      const nx = nd.newX !== undefined ? nd.newX : r1(nd.x);
      const ny = nd.newY !== undefined ? nd.newY : r1(nd.y);
      const dx = nx - nd.x, dy = ny - nd.y;
      nd.refs.forEach(({ w, end }) => { w['x' + end] = nx; w['y' + end] = ny; });
      if (Math.hypot(dx, dy) > 0.05) {
        els().forEach((r) => {
          if (r.type !== 'room' || !Array.isArray(r.points)) return;
          r.points.forEach((pt) => {
            if (Math.hypot(pt[0] - nd.x, pt[1] - nd.y) <= 20) { pt[0] = r1(pt[0] + dx); pt[1] = r1(pt[1] + dy); }
          });
        });
      }
    });
    commit();
    toast(fixedCount ? `Plano escuadrado: ${fixedCount} muros alineados a 90° exactos` : 'Todos los muros ya están a 90° exactos', 'success');
  }

  function setProp(el, k, v) {
    const n = num(v, NaN);
    switch (k) {
      case 'lengthInt': if (el.type === 'wall' && n > 0) resizeWallInterior(el, n, 'auto', true); return;
      case 'lengthExt': if (el.type === 'wall' && n > 0) { const wm = wallMetrics(el, els()); resizeWallAxis(el, Math.max(2, n - wm.extDelta), 'auto', true); } return;
      case 'length': if (el.type === 'wall' && n > 0) resizeWallAxis(el, n, 'auto', true); return;
      case 'wangle': if (el.type === 'wall' && Number.isFinite(n)) { const L = wlen(el), a = (-n * Math.PI) / 180; el.freeAngle = (Math.abs(n % 90) > 0.2); moveWallEnd(el, 2, el.x1 + Math.cos(a) * L, el.y1 + Math.sin(a) * L, { keepOrtho: false }); } return;
      case 'pos': { const w = byId(el.wallId); if (w && Number.isFinite(n)) { const L = wlen(w); el.t = clamp(n + el.width / 2, el.width / 2, L - el.width / 2) / L; } return; }
      case 'width': if (n > 0) { el.width = n; const w = byId(el.wallId); if (w) { const L = wlen(w); el.width = Math.min(n, L); el.t = clamp(el.t * L, el.width / 2, L - el.width / 2) / L; } } return;
      case 'angle': if (Number.isFinite(n)) el.angle = ((n % 360) + 360) % 360; return;
      case 'thick': case 'height': case 'sill': case 'w': case 'h': case 'h3d': case 'z0': case 'plinth': case 'watts': case 'size': case 'ceiling':
        if (Number.isFinite(n) && n >= 0) {
          el[k] = k === 'w' && el.type === 'furn' ? clamp(n, 10, 600) : n;
          if (k === 'z0') el.z0Manual = true;
        }
        return;
      case 'doorCount': el.doorCount = Number.isFinite(n) && n > 0 ? clamp(Math.round(n), 1, 8) : 0; return;
      case 'tvInches': el.tvInches = Number.isFinite(n) ? clamp(Math.round(n), 0, 110) : 65; return;
      case 'gangs': el.gangs = Number.isFinite(n) && n >= 1 ? clamp(Math.round(n), 1, 5) : 1; return;
      case 'innerLed': case 'ambilight': case 'show3dWall': el[k] = v === true || v === 'true'; return;
      case 'mechColor': el.mechColor = v; el.mechCustomHex = ''; return;
      case 'x': case 'y': case 'offset': case 'camAngle': if (Number.isFinite(n)) el[k] = n; return;
      case 'showCone': el.showCone = v === true || v === 'true'; return;
      case 'diaryId': {
        el.diaryId = v;
        const dIt = v ? (S().diary || []).find((x) => x.id === v) : null;
        if (dIt) {
          if (dIt.photo) el.photo = dIt.photo;
          if (!el.label || el.label === 'Incidencia') el.label = dIt.title || 'Foto rozas';
          el.showCone = true;
        }
        return;
      }
      case 'kind':
        el.kind = v;
        if (el.type === 'sym' && SYMBOLS[v]) el.height = SYMBOLS[v].h;
        if (el.type === 'duct' && DUCT_KINDS[v]) {
          el.width = DUCT_KINDS[v].w;
          el.route = DUCT_KINDS[v].route || 'techo';
          el.height = DUCT_KINDS[v].h;
        }
        return;
      case 'route':
        el.route = v;
        if (DUCT_ROUTES[v]) el.height = DUCT_ROUTES[v].z;
        return;
      default: el[k] = v;
    }
  }

  /* ---------- Panel derecho ---------- */
  const F = {
    num: (label, p, v, suf = 'cm', step = 1) => `<label class="pf"><span>${label}</span><div class="inp-suf"><input type="number" data-p="${p}" value="${Number.isFinite(v) ? r1(v) : ''}" step="${step}"><em>${suf}</em></div></label>`,
    text: (label, p, v, ph = '') => `<label class="pf full"><span>${label}</span><input type="text" data-p="${p}" value="${esc(v || '')}" placeholder="${esc(ph)}"></label>`,
    area: (label, p, v, ph = '') => `<label class="pf full"><span>${label}</span><textarea data-p="${p}" rows="3" placeholder="${esc(ph)}">${esc(v || '')}</textarea></label>`,
    sel: (label, p, v, o, full) => `<label class="pf ${full ? 'full' : ''}"><span>${label}</span><select data-p="${p}">${Object.entries(o).map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`,
    info: (label, val) => `<div class="pinfo"><span>${label}</span><b>${val}</b></div>`,
  };
  const actions = (...btns) => `<div class="pactions">${btns.join('')}</div>`;
  const B = {
    dup: `<button class="btn sm" data-a="dup" title="Ctrl+D">${icon('copy', 14)} Duplicar</button>`,
    rot: `<button class="btn sm" data-a="rotate" title="R">${icon('rotate', 14)} Girar</button>`,
    del: `<button class="btn sm danger" data-a="del" title="Supr">${icon('trash', 14)} Eliminar</button>`,
  };

  function renderPanel() {
    if (!panel) return;
    const el = sel && byId(sel);
    let h = `<div class="panel-mobile-head"><span>${alignFloor.active ? 'Alinear planta' : multiSel.size > 1 ? `Multiselección (${multiSel.size})` : el ? 'Propiedades' : tool === 'quick' ? 'Construcción rápida' : tool === 'furn' ? 'Mobiliario y cocina' : tool === 'sym' ? 'Instalaciones' : 'Resumen del plano'}</span><button class="icon-btn sm" data-a="closePanel" title="Cerrar panel">${icon('x', 18)}</button></div>`;
    if (alignFloor.active) h += alignFloorPanel();
    else if (multiSel.size > 1) h += multiProps();
    else if (el) h += propsFor(el);
    else if (tool === 'quick') h += quickToolOpts() + summary();
    else if (tool === 'furn') h += furnLibrary();
    else if (tool === 'sym') h += symLibrary();
    else if (tool === 'duct') h += ductToolOpts() + summary();
    else if (tool === 'sketch') h += sketchToolOpts() + summary();
    else if (tool === 'door' || tool === 'window') h += doorToolOpts() + summary();
    else if (tool === 'wall' || tool === 'wallrect') h += wallToolOpts() + summary();
    else h += summary();
    panel.innerHTML = h;
    if (typeof PhotoStore !== 'undefined') PhotoStore.hydrate(panel);
    syncTop();
  }
  function renderPanelKeepFocus() {
    const a = document.activeElement, key = a && a.dataset ? a.dataset.p : null;
    renderPanel();
    if (key) { const n = panel.querySelector(`[data-p="${key}"]`); if (n) n.focus(); }
  }

  function sketchToolOpts() {
    const cols = ['#ef4444', '#f97316', '#eab308', '#10b981', '#0ea5e9', '#8b5cf6', '#1e293b'];
    return `<div class="psec"><h4>${icon('edit', 16)} Boceto libre (Apple Pencil)</h4>
      <div class="swatches">${cols.map((c) => `<button class="sw ${pui.sketchColor === c ? 'on' : ''}" style="--c:${c}" data-a="pickSketchCol" data-c="${c}"></button>`).join('')}</div>
      <div class="chips">${[2, 4, 7, 12].map((sz) => `<button class="chip ${pui.sketchSize === sz ? 'on' : ''}" data-a="pickSketchSz" data-v="${sz}">${sz} px</button>`).join('')}</div>
      <p class="phint">${icon('hint', 14)} En iPad con <b>Modo Pencil</b> activo: el Apple Pencil dibuja, 1 dedo mueve el plano, 2 dedos tocan para Deshacer y 3 dedos para Rehacer.</p>
    </div>`;
  }

  function ductToolOpts() {
    const rt = pui.ductRoute || 'techo', vis = pui.ductVis || 'empotrado';
    return `<div class="psec"><h4>${icon('trend', 16)} Trazar conductos, tuberías y cables</h4>
      <div class="sym-list">${Object.entries(DUCT_KINDS).map(([k, d]) => `
        <button class="sym-item ${pui.ductKind === k ? 'active' : ''}" data-a="pickDuct" data-k="${k}">
          <span style="width:18px;height:6px;border-radius:3px;background:${d.color};display:block"></span>
          <span>${d.label}</span><small>${DUCT_ROUTES[d.route || 'techo'].short}</small>
        </button>`).join('')}</div>
      <div class="pgrid">
        <label class="pf full"><span>Por dónde discurre</span><select data-do="ductRoute">${Object.entries(DUCT_ROUTES).map(([k, r]) => `<option value="${k}" ${rt === k ? 'selected' : ''}>${r.label}</option>`).join('')}</select></label>
        <label class="pf full"><span>Visibilidad en obra / 3D</span><select data-do="ductVis"><option value="empotrado" ${vis === 'empotrado' ? 'selected' : ''}>Empotrado / oculto (falso techo o suelo)</option><option value="visto" ${vis === 'visto' ? 'selected' : ''}>Visto / en superficie (visible en 3D)</option></select></label>
        <label class="pf"><span>Ancho / Ø</span><div class="inp-suf"><input type="number" data-do="ductWidth" value="${pui.ductWidth}" min="2"><em>cm</em></div></label>
        <label class="pf"><span>Altura (Z)</span><div class="inp-suf"><input type="number" data-do="ductHeight" value="${pui.ductHeight}" min="0"><em>cm</em></div></label>
      </div>
      <p class="phint">${icon('hint', 14)} Toca inicio y cada esquina del recorrido (se imanta a bajantes, arquetas y otros tubos). Si unes un tramo de suelo con uno de techo en el mismo punto, se crea la subida vertical en 3D automáticamente.</p>
    </div>
    <div class="psec"><h4>${icon('drop', 16)} Bajantes, montantes y arquetas</h4>
      <div class="sym-list">${['bajanteFecal', 'bajantePluv', 'montanteAgua', 'arqueta', 'montanteElec', 'montanteClima'].map((k) => {
        const d = SYMBOLS[k];
        return `<button class="sym-item" data-a="pickRiserTool" data-k="${k}">
          <span style="width:18px;height:18px;border-radius:50%;border:2px solid ${SYM_GROUPS[d.group].color};display:grid;place-items:center;font-size:8px;font-weight:800;color:${SYM_GROUPS[d.group].color}">${d.g}</span>
          <span>${d.label}</span></button>`;
      }).join('')}</div>
    </div>`;
  }

  function quickToolOpts() {
    const chainN = (quickState.chainIds || []).map(byId).filter(Boolean).length;
    const qp = quickState.pt || { x: 100, y: 100 };
    return `<div class="psec"><h4>${icon('quickwall', 16)} Construcción rápida por medidas</h4>
      <p class="phint">${icon('hint', 14)} Introduce las <b>medidas reales interiores</b> (láser / cinta por dentro de la habitación). El grosor de las esquinas se compensa solo.</p>
      <div class="chips">${[7, 10, 12, 15, 20, 25, 30].map((t) => `<button class="chip ${pui.wallThick === t ? 'on' : ''}" data-a="wthick" data-v="${t}">${t} cm</button>`).join('')}</div>
      <div class="pgrid">
        <label class="pf"><span>Grosor muro</span><div class="inp-suf"><input type="number" data-wo="wallThick" value="${pui.wallThick}" min="1"><em>cm</em></div></label>
        <label class="pf"><span>Estado</span><select data-wo="wallStatus">${Object.entries(WALL_STATUS).map(([k, l]) => `<option value="${k}" ${k === pui.wallStatus ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      </div>
      <label class="pf full pf-highlight"><span>Medida interior del tramo</span><div class="inp-suf"><input type="number" data-qo="len" inputmode="decimal" value="${r1(num(quickState.len, 350))}" min="5"><em>cm</em></div></label>
      <div class="qb-compass">
        <button type="button" class="btn sm" data-a="qdir" data-dx="0" data-dy="-1">${icon('arrowU', 15)} Arriba</button>
        <button type="button" class="btn sm" data-a="qdir" data-dx="-1" data-dy="0">${icon('arrowL', 15)} Izq.</button>
        <button type="button" class="btn sm" data-a="qdir" data-dx="1" data-dy="0">${icon('arrowR', 15)} Der.</button>
        <button type="button" class="btn sm" data-a="qdir" data-dx="0" data-dy="1">${icon('arrowD', 15)} Abajo</button>
      </div>
      <div class="pactions">
        <button type="button" class="btn sm ${chainN >= 2 ? 'primary' : ''}" data-a="qCloseRoom" ${chainN >= 2 ? '' : 'disabled'}>${icon('check', 14)} Cerrar estancia (${chainN})</button>
        <button type="button" class="btn sm" data-a="qResetOrigin">${icon('pin', 14)} Nuevo inicio</button>
        <button type="button" class="btn sm" data-a="squareWalls" title="Enderezar cualquier muro ligeramente inclinado a 90° exactos">${icon('ortho', 14)} Escuadrar 90°</button>
      </div>
      <div class="pinfos">${F.info('Punto activo', `X ${fmtLen(qp.x)} · Y ${fmtLen(qp.y)}`)}</div>
    </div>
    <div class="psec"><h4>${icon('wallrect', 16)} Estancia rectangular de una vez</h4>
      <label class="pf full"><span>Nombre de la estancia</span><input type="text" data-qo="roomName" value="${esc(quickState.roomName || '')}" placeholder="Ej. Salón, Dormitorio 1, Baño…"></label>
      <div class="pgrid">
        <label class="pf pf-highlight"><span>Ancho interior</span><div class="inp-suf"><input type="number" data-qo="roomW" inputmode="decimal" value="${r1(num(quickState.roomW, 360))}" min="30"><em>cm</em></div></label>
        <label class="pf pf-highlight"><span>Largo interior</span><div class="inp-suf"><input type="number" data-qo="roomH" inputmode="decimal" value="${r1(num(quickState.roomH, 300))}" min="30"><em>cm</em></div></label>
      </div>
      <button type="button" class="btn primary" data-a="qCreateRoom">${icon('plus', 15)} Crear estancia con 4 muros</button>
      <p class="phint">${icon('ruler', 14)} También puedes tocar directamente <b>cualquier medida de pared</b> en el plano para editar su luz interior sin cambiar al selector.</p>
    </div>`;
  }

  function doorToolOpts() {
    const isDoor = tool === 'door';
    return `<div class="psec"><h4>${icon(isDoor ? 'door' : 'window', 16)} ${isDoor ? 'Acabado por defecto de puertas' : 'Acabado de carpintería'}</h4>
      <div class="pf full"><span>Color al colocar</span>
        <div class="swatches">
          ${DOOR_COLORS.map((c) => `<button type="button" class="sw ${pui.doorColor === c.id ? 'on' : ''}" style="--c:${c.id}" title="${esc(c.label)}" data-a="pickDefDoorCol" data-c="${c.id}"></button>`).join('')}
        </div>
      </div>
      ${isDoor ? `<label class="pf full"><span>Diseño de hoja</span><select data-wo="doorStyle">${Object.entries(DOOR_STYLES).map(([k, l]) => `<option value="${k}" ${(pui.doorStyle || 'lisa') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
      <p class="phint">${icon('hint', 14)} Toca cualquier muro para insertar la ${isDoor ? 'puerta' : 'ventana'}. Una vez colocada puedes personalizar marco, manilla, cristal o aplicar el color a toda la planta.</p>
    </div>`;
  }

  function wallToolOpts() {
    return `<div class="psec"><h4>${icon('wall', 16)} Opciones de muro</h4>
      <div class="chips">${[7, 10, 12, 15, 20, 25, 30].map((t) => `<button class="chip ${pui.wallThick === t ? 'on' : ''}" data-a="wthick" data-v="${t}">${t} cm</button>`).join('')}</div>
      <div class="pgrid">
        <label class="pf"><span>Grosor</span><div class="inp-suf"><input type="number" data-wo="wallThick" value="${pui.wallThick}" min="1"><em>cm</em></div></label>
        <label class="pf"><span>Estado</span><select data-wo="wallStatus">${Object.entries(WALL_STATUS).map(([k, l]) => `<option value="${k}" ${k === pui.wallStatus ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      </div>
      <button type="button" class="btn sm primary" data-a="goQuickTool">${icon('quickwall', 15)} Abrir Construcción rápida (pared + medida)</button>
      <button type="button" class="btn sm" data-a="squareWalls">${icon('ortho', 15)} Enderezar y escuadrar muros a 90°</button>
      <p class="phint">${icon('hint', 14)} Mientras dibujas, teclea la <b>medida interior</b> (en cm) y pulsa <kbd>Enter</kbd>, o toca cualquier cota en el plano para editarla.</p>
    </div>`;
  }

  function furnLibrary() {
    const th = T();
    const isExt = plan().scope === 'exterior';
    const q = furnQuery.trim().toLowerCase();
    const renderItems = (items) => `<div class="lib">${items.map(({ f, i }) => {
      const m = Math.max(f.w, f.h) * 1.15, s = 54 / m;
      return `<button class="lib-item ${placing && placing.t === 'furn' && placing.i === i ? 'active' : ''}" data-a="pickFurn" data-i="${i}">
        <svg viewBox="${-m / 2} ${-m / 2} ${m} ${m}" width="54" height="54">${furnShape(f, s, Object.assign({}, th, { furnFill: 'transparent' }), { noLabel: true })}</svg>
        <span>${esc(f.name)}</span><small>${f.w}×${f.h}</small></button>`;
    }).join('')}</div>`;
    const allItems = FURN.map((f, i) => ({ f, i })).filter(({ f }) => !q || f.name.toLowerCase().includes(q) || (f.cat || '').includes(q));
    const orderedCats = isExt
      ? ['exterior', 'iluminacion', 'salon', 'cocina', 'bano', 'dormitorio', 'estructura']
      : ['salon', 'iluminacion', 'dormitorio', 'cocina', 'bano', 'estructura', 'exterior'];
    const catMap = Object.fromEntries(FURN_CATS.map((c) => [c.id, c]));
    let body = '';
    if (furnCat !== 'all') {
      const list = allItems.filter((x) => x.f.cat === furnCat);
      const c = catMap[furnCat] || { label: 'Mobiliario', ic: 'sofa' };
      body = `<div class="psec"><h4>${icon(c.ic, 16)} ${c.label} (${list.length})</h4>${list.length ? renderItems(list) : '<p class="phint">Sin resultados con ese filtro.</p>'}</div>`;
    } else {
      body = orderedCats.map((cid) => {
        const list = allItems.filter((x) => x.f.cat === cid);
        if (!list.length) return '';
        const c = catMap[cid];
        const openAttr = q || cid === (isExt ? 'exterior' : 'cocina') || cid === 'bano' ? 'open' : '';
        return `<details class="furn-group" ${openAttr}><summary><span class="fg-l">${icon(c.ic, 15)} ${c.label}</span><em>${list.length}</em></summary>${renderItems(list)}</details>`;
      }).join('') || '<div class="psec"><p class="phint">No hay muebles que coincidan con tu búsqueda.</p></div>';
    }
    return `<div class="psec"><h4>${icon('sofa', 16)} Catálogo de mobiliario</h4>
      <div class="furn-filter-bar">
        <input type="search" id="furnSearch" value="${esc(furnQuery)}" placeholder="Buscar mueble (ej. mampara, sofá, horno)…">
        <div class="furn-cats">${FURN_CATS.map((c) => `<button type="button" class="chip ${furnCat === c.id ? 'on' : ''}" data-a="setFurnCat" data-cat="${c.id}">${c.label}</button>`).join('')}</div>
      </div></div>` + body;
  }

  function symLibrary() {
    const th = T();
    return `<div class="psec">
        <h4>${icon('bolt', 16)} Instalaciones y mecanismos 3D</h4>
        <div class="pf full" style="margin-bottom:6px"><span>Serie / Color al colocar (interruptores y enchufes)</span>
          <div class="swatches">
            ${Object.entries(MECH_COLORS).map(([k, m]) => `<button type="button" class="sw ${(pui.mechColor || 'blanco') === k ? 'on' : ''}" style="--c:${m.hex}" title="${esc(m.label)}" data-a="pickDefMechCol" data-c="${k}"></button>`).join('')}
          </div>
        </div>
        <div class="pgrid">
          <label class="pf"><span>Modo interruptor</span><select data-wo="mechMode">${Object.entries(SWITCH_MODES).map(([k, l]) => `<option value="${k}" ${(pui.mechMode || 'tecla1') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="pf"><span>Marco enchufes</span><select data-wo="socketGangs">${Object.entries(GANG_OPTS).map(([k, l]) => `<option value="${k}" ${String(pui.socketGangs || 1) === String(k) ? 'selected' : ''}>${k} elem.</option>`).join('')}</select></label>
        </div>
        <p class="phint">Los mecanismos de pared se pegan al muro automáticamente y se ven con su color, teclas y marcos reales en el plano 3D.</p>
      </div>
      ${Object.entries(SYM_GROUPS).map(([gk, g]) => `<div class="psec"><h5 style="--c:${g.color}"><i class="dot"></i>${g.label}</h5>
        <div class="sym-list">${Object.entries(SYMBOLS).filter(([, d]) => d.group === gk).map(([k, d]) => `
          <button class="sym-item ${placing && placing.kind === k ? 'active' : ''}" data-a="pickSym" data-k="${k}">
            <svg viewBox="-12 -12 24 24" width="26" height="26">${symShape({ kind: k, angle: 0, height: d.h, mechColor: pui.mechColor, mechMode: pui.mechMode, gangs: pui.socketGangs }, 1, th).replace(/<line[^>]*\/>/, '')}</svg>
            <span>${d.label}</span><small>${d.h ? 'h ' + d.h : ''}</small></button>`).join('')}</div></div>`).join('')}`;
  }

  function multiProps() {
    const list = selectedList();
    const lockedN = list.filter((x) => x.locked).length;
    return `<div class="psec phead"><div class="phead-ic">${icon('checksq', 18)}</div><div><h4>${list.length} elementos</h4><small>Arrastra cualquiera para mover en grupo</small></div><button class="icon-btn sm" data-a="deselect">${icon('x', 16)}</button></div>
      <div class="psec">
        <div class="btn-col">
          <button class="btn sm" data-a="dup">${icon('copy', 14)} Duplicar todos</button>
          <button class="btn sm" data-a="rotate">${icon('rotate', 14)} Girar muebles / puertas 90°</button>
          <button class="btn sm" data-a="lockAll">${icon('lock', 14)} Bloquear todos</button>
          ${lockedN ? `<button class="btn sm" data-a="unlockAllSel">${icon('unlock', 14)} Desbloquear seleccionados (${lockedN})</button>` : ''}
          <button class="btn sm danger" data-a="del">${icon('trash', 14)} Eliminar no bloqueados</button>
        </div>
      </div>`;
  }

  function propsFor(el) {
    const head = (ic, title, sub = '') => `<div class="psec phead"><div class="phead-ic">${icon(ic, 18)}</div><div><h4>${title}</h4>${sub ? `<small>${sub}</small>` : ''}</div>
      <button class="icon-btn sm ${el.locked ? 'active-lock' : ''}" data-a="toggleLock" title="${el.locked ? 'Desbloquear elemento' : 'Bloquear elemento para no moverlo por accidente'}">${icon(el.locked ? 'lock' : 'unlock', 15)}</button>
      <button class="icon-btn sm" data-a="deselect" title="Cerrar (Esc)">${icon('x', 16)}</button></div>`;
    switch (el.type) {
      case 'wall': {
        const wm = wallMetrics(el, els()), L = wm.axis, H = el.height || 250;
        const ops = els().filter((o) => o.wallId === el.id);
        const huecos = ops.reduce((s, o) => s + (o.width * (o.height || 0)) / 10000, 0);
        const surfInt = Math.max(0, (wm.int * H) / 10000 - huecos);
        const surfExt = Math.max(0, (wm.ext * H) / 10000 - huecos);
        return head('wall', 'Muro', `${WALL_STATUS[el.status || 'existente']} · Int ${fmtLenU(wm.int)}`) + `<div class="psec"><div class="pgrid">
          <label class="pf pf-highlight"><span>${wm.isPartition ? 'Cara interior (A)' : 'Medida interior real'}</span><div class="inp-suf"><input type="number" data-p="lengthInt" value="${r1(wm.int)}" step="0.5"><em>cm</em></div></label>
          <label class="pf"><span>${wm.isPartition ? 'Cara opuesta (B)' : 'Cara exterior'}</span><div class="inp-suf"><input type="number" data-p="lengthExt" value="${r1(wm.ext)}" step="0.5"><em>cm</em></div></label>
          ${F.num('Longitud a ejes', 'length', L)}${F.num('Grosor', 'thick', el.thick)}
          ${F.num('Ángulo', 'wangle', Math.round((((-deg(Math.atan2(el.y2 - el.y1, el.x2 - el.x1))) % 360) + 360) % 360 * 10) / 10, '°')}${F.num('Altura', 'height', H)}
          ${F.sel('Estado', 'status', el.status || 'existente', WALL_STATUS, true)}
          <label class="pf"><span>Color / pintura</span><input type="color" data-p="wallColor" value="${el.wallColor || '#e2e8f0'}"></label>
          ${F.sel('Textura / revestimiento', 'wallTexture', el.wallTexture || 'liso', TEXTURES, true)}
        </div>
        <div class="pinfos">
          ${F.info('Medida cara interior / exterior', `${fmtLenU(wm.int)} / ${fmtLenU(wm.ext)}`)}
          ${F.info('Superficie neta cara interior', fmtNum(surfInt) + ' m²')}
          ${F.info('Superficie neta cara exterior', fmtNum(surfExt) + ' m²')}
          ${F.info('Huecos en el muro', ops.length + (huecos ? ` (${fmtNum(huecos)} m²)` : ''))}
        </div>
        <div class="pactions"><button class="btn sm" data-a="flipWallSide" title="Intercambiar qué lado del muro se considera cara interior">${icon('flip', 14)} Invertir cara int./ext.</button></div>
        ${F.area('Notas', 'note', el.note, 'Material, refuerzos, rozas…')}</div>
        ${actions(`<button class="btn sm" data-a="split">${icon('split', 14)} Dividir</button>`, B.dup, B.del)}`;
      }
      case 'room': {
        const rm = roomNetMetrics(el, els()), a = rm.area, pm = rm.perim, c = rm.ceiling;
        const linked = S().tasks.filter((t) => t.zone && el.name && t.zone.toLowerCase() === el.name.toLowerCase());
        return head('roomrect', esc(el.name || 'Habitación'), fmtNum(a) + ' m²') + `<div class="psec">
          ${F.text('Nombre', 'name', el.name, 'Ej. Cocina')}
          <div class="pf full"><span>Color</span><div class="swatches">${ROOM_COLORS.map((col) => `<button class="sw ${col === el.color ? 'on' : ''}" style="--c:${col}" data-a="color" data-c="${col}"></button>`).join('')}</div></div>
          <div class="pgrid">${F.num('Altura de techo', 'ceiling', c)}${F.sel('Textura suelo', 'floorTexture', el.floorTexture || 'liso', TEXTURES, true)}</div>
          ${F.text('Suelo / pavimento', 'floor', el.floor, 'Ej. Porcelánico 60x60')}
          ${F.text('Paredes / acabado', 'wallsFinish', el.wallsFinish, 'Ej. Pintura plástica blanca')}
          <div class="pinfos">
            ${F.info('Superficie útil', fmtNum(a) + ' m²')}
            ${F.info('Suelo + 10% merma', fmtNum(a * 1.1) + ' m²')}
            ${F.info('Rodapié neto (sin puertas)', `${fmtNum(rm.skirtingNet)} m (+10%: ${fmtNum(rm.skirtingNet * 1.1)} m)`)}
            ${F.info('Paredes netas (sin huecos)', fmtNum(rm.wallsNet) + ' m²')}
            ${F.info('Huecos descontados', `${rm.doorsCount} pta · ${rm.windowsCount} vent (${fmtNum(rm.openingsArea)} m²)`)}
          </div>
          ${F.area('Notas', 'note', el.note, 'Ideas, medidas especiales…')}
        </div>
        <div class="psec"><h4>${icon('tasks', 16)} Tareas de esta estancia</h4>
          ${linked.length ? `<div class="plinks">${linked.map((t) => `<button class="plink ${t.status === 'hecho' ? 'done' : ''}" data-a="openTask" data-t="${t.id}"><i style="--c:${Tasks.statusOf(t.status).color}"></i>${esc(t.title)}</button>`).join('')}</div>` : '<p class="phint">No hay tareas con la zona «' + esc(el.name || '') + '».</p>'}
          <button class="btn sm" data-a="addTask">${icon('plus', 14)} Añadir tarea para esta estancia</button>
        </div>
        ${actions(B.dup, B.del)}`;
      }
      case 'door': case 'window': {
        const w = byId(el.wallId), L = w ? wlen(w) : 0, pos = el.t * L - el.width / 2;
        const isDoor = el.type === 'door';
        const curDoorCol = el.doorColor || (el.kind === 'blindada' ? '#7c2d12' : '#c49060');
        const curFrameCol = el.frameColor || (isDoor ? curDoorCol : '#334155');
        return head(isDoor ? 'door' : 'window', isDoor ? 'Puerta' : 'Ventana', (isDoor ? DOOR_KINDS : WIN_KINDS)[el.kind] || '') + `<div class="psec">
          <div class="pgrid">
            ${F.sel('Tipo', 'kind', el.kind, isDoor ? DOOR_KINDS : WIN_KINDS, true)}
            ${isDoor ? F.sel('Diseño de hoja', 'doorStyle', el.doorStyle || 'lisa', DOOR_STYLES, true) : F.sel('Persiana', 'shutter', el.shutter || 'none', SHUTTER_KINDS, true)}
            ${F.num('Ancho', 'width', el.width)}${F.num('Alto', 'height', el.height)}
            ${isDoor ? '' : F.num('Antepecho (desde suelo)', 'sill', el.sill || 0)}
            ${F.num('Distancia al inicio', 'pos', pos)}
          </div>
          <div class="pf full" style="margin-top:8px"><span>${isDoor ? 'Color de puerta' : 'Color de carpintería (PVC / Aluminio)'}</span>
            <div class="swatches">
              ${DOOR_COLORS.map((c) => `<button type="button" class="sw ${(isDoor ? curDoorCol : curFrameCol).toLowerCase() === c.id.toLowerCase() ? 'on' : ''}" style="--c:${c.id}" title="${esc(c.label)}" data-a="pickDoorSwatch" data-c="${c.id}"></button>`).join('')}
            </div>
          </div>
          <div class="pgrid" style="margin-top:6px">
            <label class="pf"><span>${isDoor ? 'Color hoja libre' : 'Color perfil libre'}</span><input type="color" data-p="${isDoor ? 'doorColor' : 'frameColor'}" value="${isDoor ? curDoorCol : curFrameCol}"></label>
            ${isDoor
              ? `<label class="pf"><span>Color marco / tapajuntas</span><input type="color" data-p="frameColor" value="${curFrameCol}"></label>
                 ${F.sel('Acabado manilla / herraje', 'handleColor', el.handleColor || '#18181b', HANDLE_FINISHES, true)}`
              : ''}
          </div>
          <button type="button" class="btn sm" style="margin-top:6px" data-a="applyDoorStyleAll">${icon('copy', 14)} Aplicar acabado a todas las ${isDoor ? 'puertas' : 'ventanas'} de la planta</button>
          <div class="pinfos" style="margin-top:8px">${F.info('Distancia al final del muro', fmtLenU(L - pos - el.width))}${F.info('Longitud del muro', fmtLenU(L))}${isDoor ? '' : F.info('Altura del dintel', fmtLenU((el.sill || 0) + (el.height || 0)))}${F.info('Superficie del hueco', fmtNum((el.width * (el.height || 0)) / 10000) + ' m²')}</div>
          ${isDoor ? `<div class="pactions"><button class="btn sm" data-a="hinge">${icon('flip', 14)} Cambiar bisagra</button><button class="btn sm" data-a="flip">${icon('rotate', 14)} Abrir hacia el otro lado</button></div>`
            : `<div class="pactions"><button class="btn sm" data-a="flip">${icon('rotate', 14)} Invertir lado apertura / persiana</button></div>`}
          ${F.area('Notas', 'note', el.note, 'Modelo, lacado RAL, manilla, persiana…')}</div>
          ${actions(B.dup, B.del)}`;
      }
      case 'furn': {
        const st3d = furn3DStyle(el.kind);
        const cirOpts = { '': 'Automático / Ninguno' };
        (S().electrical?.circuits || []).forEach((c) => { cirOpts[c.id] = `${c.code} · ${c.name} (${c.amps}A)`; });
        const isMod = MODULAR_KITCHEN.has(el.kind);
        const isWardrobe = WARDROBE_SET.has(el.kind);
        const isTv = TV_SET.has(el.kind);
        const isLightF = LIGHT_FURN_SET.has(el.kind);
        const overlaps = furnOverlapsOf(el, els());

        const stackHTML = `<div class="psec">
          <h4>${icon('layers', 16)} Posición en capas (debajo / encima)</h4>
          <div class="pgrid">
            ${F.sel('Orden respecto a otros muebles', 'stackOrder', el.stackOrder ?? 'auto', STACK_LAYERS, true)}
          </div>
          <div class="pactions" style="margin-top:6px">
            <button type="button" class="btn sm" data-a="stackUnder" title="Queda debajo de mesas o encimeras (ej. silla bajo mesa)">↓ Enviar debajo</button>
            <button type="button" class="btn sm" data-a="stackOver" title="Queda encima de otros muebles (ej. lámpara o TV sobre mueble)">↑ Poner encima</button>
            <button type="button" class="btn sm" data-a="snapOnTop" title="Ajusta automáticamente la altura Z a la tapa del mueble inferior">Apoyar sobre mueble</button>
          </div>
          ${overlaps.length ? `<div style="margin-top:8px">
            <span class="muted small" style="display:block;margin-bottom:4px">Superpuestos en este punto (toca para cambiar selección):</span>
            <div class="chips">${overlaps.map((ov) => `<button type="button" class="chip" data-a="selectEl" data-id="${esc(ov.id)}">${esc(ov.name || ov.kind)}</button>`).join('')}</div>
          </div>` : ''}
        </div>`;

        const wardrobeHTML = isWardrobe ? `<div class="psec">
          <h4>${icon('door', 16)} Configuración de puertas de armario</h4>
          <div class="pgrid">
            ${F.sel('Tipo de puertas', 'doorType', el.doorType || (el.kind === 'armarioCorredera' ? 'corredera' : el.kind === 'vestidor' ? 'abierto' : 'abatible'), WARDROBE_DOORS, true)}
            ${F.sel('Acabado de puertas', 'doorFinish', el.doorFinish || 'liso', WARDROBE_FINISHES, true)}
            ${F.sel('Nº de puertas', 'doorCount', String(el.doorCount || 0), { 0: 'Automático según ancho', 1: '1 puerta', 2: '2 puertas', 3: '3 puertas', 4: '4 puertas', 5: '5 puertas', 6: '6 puertas' })}
            ${F.sel('Tirador / herraje', 'handleColor', el.handleColor || '#18181b', HANDLE_FINISHES)}
          </div>
          <label class="chk small" style="margin-top:6px"><input type="checkbox" data-p="innerLed" ${el.innerLed ? 'checked' : ''}> Tira LED interior en barra y estantes (modo noche 3D)</label>
        </div>` : '';

        const tvHTML = isTv ? `<div class="psec">
          <h4>${icon('image', 16)} Televisor / Pantalla 3D</h4>
          <div class="pgrid">
            ${F.sel('Modo pantalla en 3D', 'tvScreen', el.tvScreen || 'ambiente', TV_SCREENS, true)}
            ${el.kind === 'tv' ? F.sel('Tamaño de TV sobre el mueble', 'tvInches', String(el.tvInches ?? 65), { 0: 'Sin TV encima (solo mueble)', 43: '43 pulgadas', 55: '55 pulgadas', 65: '65 pulgadas', 75: '75 pulgadas', 85: '85 pulgadas' }, true) : ''}
          </div>
          <label class="chk small" style="margin-top:6px"><input type="checkbox" data-p="ambilight" ${el.ambilight ? 'checked' : ''}> Luz LED trasera Ambilight en pared (modo noche)</label>
        </div>` : '';

        const lightFurnHTML = isLightF ? `<div class="psec">
          <h4>${icon('hint', 16)} Luz en 3D y temperatura</h4>
          <div class="pgrid">
            ${F.sel('Temperatura de luz', 'lightTemp', el.lightTemp || '2700', Object.fromEntries(Object.entries(LIGHT_TEMPS).map(([k, v]) => [k, v.label])), true)}
          </div>
          <p class="phint">Puedes vincular esta lámpara a cualquier interruptor o conmutador de pared y encenderla en el modo Noche 3D.</p>
        </div>` : '';

        const secs = Array.isArray(el.sections) ? el.sections : [];
        const modH = el.h3d || st3d.h, plinth = el.plinth ?? (el.z0 > 0 ? 0 : 10), usedH = secs.reduce((a, s) => a + num(s.h, 0), 0);
        const modHTML = isMod ? `<div class="psec">
          <h4>${icon('layers', 16)} Módulo configurable (10–300 cm)</h4>
          <div class="pgrid">
            ${F.sel('Tipo apertura / tirador', 'handleType', el.handleType || 'gola', HANDLE_KINDS, true)}
            ${F.num('Zócalo', 'plinth', plinth)}
          </div>
          <div class="pinfo" style="margin-top:4px"><span>Altura útil / ocupada</span><b class="${usedH > (modH - plinth) ? 'danger-txt' : ''}">${r1(usedH)} / ${r1(modH - plinth)} cm</b></div>
          <div class="mod-secs">${secs.map((s, idx) => `<div class="mod-sec" data-sidx="${idx}">
            <div class="ms-top">
              <select data-sf="kind">${Object.entries(SECTION_KINDS).map(([k, l]) => `<option value="${k}" ${k === s.kind ? 'selected' : ''}>${l}</option>`).join('')}</select>
              <div class="inp-suf ms-h"><input type="number" data-sf="h" value="${s.h}" min="5" max="240"><em>cm</em></div>
              <button class="icon-btn sm" data-a="delSec" data-sidx="${idx}" title="Quitar">${icon('x', 13)}</button>
            </div>
            <div class="ms-opts">
              <label class="chk small"><input type="checkbox" data-sf="anim" ${s.anim !== false ? 'checked' : ''}> Animar</label>
              <label class="chk small"><input type="checkbox" data-sf="cutlery" ${s.cutlery || s.kind === 'cubertero' ? 'checked' : ''}> Cubertero</label>
            </div>
          </div>`).join('') || '<p class="phint">Módulo hueco: añade cajones, puertas o estantes abajo.</p>'}</div>
          <button class="btn sm" data-a="addSec">${icon('plus', 14)} Añadir cajón / puerta / hueco</button>
        </div>` : '';
        return head('sofa', esc(el.name || 'Mueble'), `${r1(el.w)} × ${r1(el.h)} cm`) + `<div class="psec">
          ${F.text('Nombre', 'name', el.name)}
          <div class="pgrid">
            ${F.num('Ancho (10-600)', 'w', el.w)}${F.num('Fondo', 'h', el.h)}
            ${F.num('Altura 3D', 'h3d', el.h3d || st3d.h)}${F.num('Elevación suelo (Z)', 'z0', el.z0 ?? st3d.z0 ?? 0)}
            <label class="pf"><span>Color / acabado</span><input type="color" data-p="frontColor" value="${el.frontColor || st3d.c || '#f1ede6'}"></label>
            ${F.sel('Textura / material', 'texture', el.texture || 'liso', TEXTURES, true)}
            ${F.num('Ángulo', 'angle', el.angle || 0, '°', 15)}${F.num('Consumo (si elec.)', 'watts', el.watts ?? (Obra.DEFAULT_WATTS[el.kind] || 0), 'W')}
            ${F.sel('Circuito eléctrico', 'circuitId', el.circuitId || '', cirOpts, true)}
          </div>
          ${F.area('Notas', 'note', el.note, 'Modelo, medidas a medida, acabado…')}</div>
          ${wardrobeHTML}${tvHTML}${lightFurnHTML}${stackHTML}${modHTML}
          ${actions(B.rot, B.dup, B.del)}`;
      }
      case 'sym': {
        const d = SYMBOLS[el.kind] || SYMBOLS.enchufe;
        const opts = {}; Object.entries(SYMBOLS).forEach(([k, v]) => { opts[k] = `${SYM_GROUPS[v.group].label.split(' ')[0]} · ${v.label}`; });
        const cirOpts = { '': 'Automático según tipo' };
        (S().electrical?.circuits || []).forEach((c) => { cirOpts[c.id] = `${c.code} · ${c.name} (${c.amps}A)`; });
        const defW = Obra.DEFAULT_WATTS[el.kind] || 0;
        const live = Obra.isElementLive(el, els());
        const symRt = el.route || ((el.height ?? d.h ?? 110) >= 195 ? 'techo' : (el.height ?? d.h ?? 110) <= 35 ? 'suelo' : 'pared');
        const routeOpts = {}; Object.entries(DUCT_ROUTES).forEach(([k, r]) => { routeOpts[k] = r.label; });
        const isSw = ['interruptor', 'conmutador', 'sensorPres', 'persiana'].includes(el.kind);
        const isWallMech = ['interruptor', 'conmutador', 'persiana', 'enchufe', 'enchufe2', 'enchufeEnc', 'enchufeUsb', 'tv', 'red', 'timbre', 'termostato', 'termostatoZona', 'videoportero'].includes(el.kind);
        const isSock = ['enchufe', 'enchufe2', 'enchufeEnc', 'enchufeUsb', 'tv', 'red'].includes(el.kind);
        const isLightSym = ['luz', 'foco', 'tiraLed', 'aplique'].includes(el.kind);
        const curMechKey = el.mechColor || 'blanco';
        const curMechHex = el.mechCustomHex || MECH_COLORS[curMechKey]?.hex || '#f8fafc';
        const swTargets = isSw && Array.isArray(el.switchTargets) ? el.switchTargets.map(byId).filter(Boolean) : [];
        const swDoorWarn = isSw ? findDoorBlockedSwitches(els()).find((x) => x.switchId === el.id) : null;

        const mechCustomHTML = isWallMech ? `<div class="psec">
          <h4>${icon('sliders', 16)} Diseño del mecanismo en 3D</h4>
          <div class="pf full"><span>Color / Serie (se ve en el plano 3D)</span>
            <div class="swatches">
              ${Object.entries(MECH_COLORS).map(([k, m]) => `<button type="button" class="sw ${!el.mechCustomHex && curMechKey === k ? 'on' : ''}" style="--c:${m.hex}" title="${esc(m.label)}" data-a="pickElMechCol" data-c="${k}"></button>`).join('')}
            </div>
          </div>
          <div class="pgrid" style="margin-top:6px">
            <label class="pf"><span>Color personalizado</span><input type="color" data-p="mechCustomHex" value="${curMechHex}"></label>
            ${F.sel('Marcos unidos', 'gangs', String(el.gangs || (el.kind === 'enchufe2' ? 2 : 1)), GANG_OPTS)}
            ${['interruptor', 'conmutador', 'persiana'].includes(el.kind) ? F.sel('Modo / Teclas', 'mechMode', el.mechMode || 'tecla1', SWITCH_MODES, true) : ''}
            ${isSock ? F.sel('Modelo de enchufe / toma', 'socketType', el.socketType || (el.kind === 'enchufeUsb' ? 'usb' : (el.kind === 'tv' || el.kind === 'red') ? 'multimedia' : 'schuko'), SOCKET_TYPES, true) : ''}
          </div>
          <button type="button" class="btn sm" style="margin-top:6px" data-a="applyMechStyleAll">${icon('copy', 14)} Aplicar esta serie/color a toda la planta</button>
        </div>` : '';

        const lightCustomHTML = isLightSym ? `<div class="psec">
          <h4>${icon('hint', 16)} Diseño de luminaria y tono LED 3D</h4>
          <div class="pf full"><span>Color de aro / carcasa</span>
            <div class="swatches">
              ${Object.entries(MECH_COLORS).map(([k, m]) => `<button type="button" class="sw ${curMechKey === k ? 'on' : ''}" style="--c:${m.hex}" title="${esc(m.label)}" data-a="pickElMechCol" data-c="${k}"></button>`).join('')}
            </div>
          </div>
          <div class="pgrid" style="margin-top:6px">
            ${F.sel('Modelo de luminaria 3D', 'lightStyle', el.lightStyle || 'auto', LIGHT_FIXTURE_STYLES, true)}
            ${F.sel('Temperatura de color', 'lightTemp', el.lightTemp || '3000', Object.fromEntries(Object.entries(LIGHT_TEMPS).map(([k, v]) => [k, v.label])), true)}
          </div>
        </div>` : '';

        return head(d.group === 'fonta' ? 'drop' : 'bolt', d.label, SYM_GROUPS[d.group].label) + `<div class="psec">
          ${F.sel('Tipo', 'kind', el.kind, opts, true)}
          <div class="pgrid">
            ${F.sel('Ubicación (techo / suelo / pared)', 'route', symRt, routeOpts, true)}
            ${F.sel('Visibilidad', 'installVis', el.installVis || 'visto', DUCT_VIS, true)}
            ${F.num('Altura desde suelo', 'height', el.height ?? d.h ?? 0)}${F.num('Potencia', 'watts', el.watts ?? defW, 'W')}
            ${F.sel('Circuito (Cuadro CGE)', 'circuitId', el.circuitId || '', cirOpts, true)}
            ${F.num('Ángulo', 'angle', el.angle || 0, '°', 90)}
          </div>
          ${swDoorWarn ? `<div class="callout" style="margin:6px 0;padding:8px 10px">${icon('alert', 15)}<div class="small"><b>Atención:</b> queda detrás del barrido de una puerta al abrir. Conviene pasarlo al lado del picaporte.</div></div>` : ''}
          ${isSw ? `<div class="psec" style="padding:8px 0 2px;border-top:1px solid var(--border)">
            <h5 style="margin:0 0 6px">${icon('link', 14)} Encendido de luces (${swTargets.length})</h5>
            <div class="pactions">
              <button class="btn sm ${linkSwitchId === el.id ? 'primary' : ''}" data-a="startLinkSwitch">${icon('link', 14)} ${linkSwitchId === el.id ? 'Terminar vínculo' : 'Vincular luces / lámparas…'}</button>
              <button class="btn sm" data-a="toggleSwitchOn">${icon('bolt', 14)} Llave: ${el.switchOn === false ? 'OFF' : 'ON'}</button>
            </div>
            ${swTargets.length ? `<div class="pinfos" style="margin-top:6px">${swTargets.map((tg) => `<div class="pinfo"><span>${esc(tg.name || SYMBOLS[tg.kind]?.label || 'Luz')}</span><button class="link-btn" data-a="unlinkLight" data-tid="${tg.id}">Quitar</button></div>`).join('')}</div>` : '<p class="phint">Pulsa «Vincular luces» y toca cada punto de luz, lámpara o espejo LED que encienda esta llave.</p>'}
          </div>` : ''}
          <div class="pinfos">${F.info('Estado eléctrico actual', live ? '<span class="ok-txt">● Con tensión (ON)</span>' : '<span class="danger-txt">● Apagado (OFF)</span>')}</div>
          <button class="btn sm" data-a="openCge">${icon('bolt', 14)} Abrir Cuadro Eléctrico</button>
          ${F.area('Notas', 'note', el.note, 'Circuito, potencia, mecanismo…')}</div>
          ${mechCustomHTML}${lightCustomHTML}
          ${actions(B.rot, B.dup, B.del)}`;
      }
      case 'duct': {
        const dk = DUCT_KINDS[el.kind] || DUCT_KINDS.impulsion, L = wlen(el);
        const opts = {}; Object.entries(DUCT_KINDS).forEach(([k, v]) => { opts[k] = v.label; });
        const routeOpts = {}; Object.entries(DUCT_ROUTES).forEach(([k, r]) => { routeOpts[k] = r.label; });
        const curRoute = inferDuctRoute(el);
        return head('trend', dk.label, `${DUCT_ROUTES[curRoute].short} · ${fmtLenU(L)}`) + `<div class="psec"><div class="pgrid">
          ${F.sel('Tipo de tubo / cable / conducto', 'kind', el.kind || 'impulsion', opts, true)}
          ${F.sel('Por dónde va (techo / suelo / pared)', 'route', curRoute, routeOpts, true)}
          ${F.sel('Visibilidad', 'installVis', el.installVis || 'empotrado', DUCT_VIS, true)}
          ${F.num('Ancho / diámetro', 'width', el.width || dk.w)}${F.num('Altura desde suelo (Z)', 'height', el.height ?? dk.h)}
        </div>
        <div class="pinfos">${F.info('Longitud tramo', fmtLenU(L))}${F.info('Trazado', DUCT_ROUTES[curRoute].label)}</div>
        <button class="btn sm" data-a="addRiserAtEnd">${icon('drop', 14)} Añadir bajante / montante vertical en extremo</button>
        ${F.area('Notas', 'note', el.note, 'Sección, aislamiento, circuito…')}</div>
        ${actions(B.dup, B.del)}`;
      }
      case 'dim': {
        const L = dist({ x: el.x1, y: el.y1 }, { x: el.x2, y: el.y2 });
        return head('dim', 'Cota', fmtLenU(L)) + `<div class="psec">
          <div class="pinfos">${F.info('Distancia medida', fmtLenU(L))}</div>
          <div class="pgrid">${F.num('Separación', 'offset', el.offset || 0)}</div>
          ${F.text('Texto personalizado', 'text', el.text, 'Vacío = medida automática')}</div>
          ${actions(B.dup, B.del)}`;
      }
      case 'text':
        return head('text', 'Texto') + `<div class="psec">${F.text('Texto', 'text', el.text)}
          <div class="pgrid">${F.num('Tamaño', 'size', el.size || 20)}<label class="pf"><span>Color</span><input type="color" data-p="color" value="${el.color || '#1f2937'}"></label></div></div>
          ${actions(B.dup, B.del)}`;
      case 'sketch':
        return head('edit', 'Trazo / Boceto') + `<div class="psec">
          <div class="pgrid">${F.num('Grosor', 'size', el.size || 4, 'px')}<label class="pf"><span>Color</span><input type="color" data-p="color" value="${el.color || '#ef4444'}"></label></div>
          ${F.area('Nota', 'note', el.note, 'Anotación opcional…')}</div>
          ${actions(B.dup, B.del)}`;
      case 'pin': {
        const taskOpts = { '': '— Sin vincular a tarea —' };
        S().tasks.forEach((t) => { taskOpts[t.id] = `${t.title} (${Tasks.statusOf(t.status).label})`; });
        const diaryOpts = { '': '— Sin vincular a foto del Diario —' };
        (S().diary || []).forEach((d) => { diaryOpts[d.id] = `${d.date || ''} · ${d.title || 'Foto de obra'}`; });
        const linked = el.taskId && S().tasks.find((t) => t.id === el.taskId);
        const linkedDiary = el.diaryId && (S().diary || []).find((d) => d.id === el.diaryId);
        const photoRef = el.photo || (linkedDiary ? linkedDiary.photo : '');
        return head(photoRef ? 'camera' : 'pin', photoRef ? 'Chincheta de foto / rozas' : 'Pin de tarea / incidencia', linked ? Tasks.statusOf(linked.status).label : (photoRef ? 'Con foto de obra' : 'Libre')) + `<div class="psec">
          ${F.text('Etiqueta en el plano', 'label', el.label, 'Ej. Rozas pared baño, tubo desagüe…')}
          <div class="pf full"><span>Foto de rozas / pared antes de tapar</span>
            <input type="file" id="pinPhotoInp" accept="image/*" hidden>
            <div class="pactions" style="margin-top:4px">
              <button type="button" class="btn sm primary" data-a="pickPinPhoto">${icon('camera', 14)} ${photoRef ? 'Cambiar foto' : 'Hacer / subir foto'}</button>
              ${photoRef ? `<button type="button" class="btn sm" data-a="viewPinPhoto">${icon('eye', 14)} Ver grande</button><button type="button" class="btn sm danger" data-a="clearPinPhoto">${icon('trash', 13)}</button>` : ''}
            </div>
            ${photoRef ? `<img data-photo-ref="${esc(photoRef)}" src="${photoRef.startsWith('data:') ? photoRef : ''}" data-a="viewPinPhoto" style="margin-top:8px;width:100%;max-height:150px;object-fit:cover;border-radius:8px;cursor:pointer;display:block">` : ''}
          </div>
          ${photoRef ? `<div class="pgrid">
            ${F.num('Dirección cámara', 'camAngle', el.camAngle || 0, '°', 15)}
            <label class="pf"><span>Cono visual</span><select data-p="showCone"><option value="true" ${el.showCone !== false ? 'selected' : ''}>Mostrar</option><option value="false" ${el.showCone === false ? 'selected' : ''}>Ocultar</option></select></label>
          </div>` : ''}
          ${F.sel('Entrada del Diario vinculada', 'diaryId', el.diaryId || '', diaryOpts, true)}
          ${F.sel('Tarea vinculada', 'taskId', el.taskId || '', taskOpts, true)}
          ${linked ? `<button class="btn sm" data-a="openTask" data-t="${linked.id}">${icon('tasks', 14)} Abrir tarea vinculada</button>` : (!photoRef ? `<label class="pf"><span>Color del pin</span><input type="color" data-p="color" value="${el.color || '#ef4444'}"></label>` : '')}
          ${F.area('Notas', 'note', el.note, 'Altura exacta de rozas, medidas de tubos…')}</div>
          ${actions(B.dup, B.del)}`;
      }
    }
    return '';
  }

  function summary() {
    const st = stats(plan());
    const symGroups = Object.entries(SYM_GROUPS).map(([gk, g]) => {
      const rows = Object.entries(st.syms).filter(([k]) => (SYMBOLS[k] || {}).group === gk);
      if (!rows.length) return '';
      return `<h5 style="--c:${g.color}"><i class="dot"></i>${g.label}</h5>` + rows.map(([k, n]) => F.info(SYMBOLS[k].label, n)).join('');
    }).join('');
    return `<div class="psec">
        <h4>${icon('plan', 16)} Plano actual</h4>
        <label class="pf full"><span>Nombre</span><input type="text" data-pl="name" value="${esc(plan().name)}"></label>
        <div class="pgrid">
          <label class="pf"><span>Tipo</span><select data-pl="scope"><option value="interior" ${plan().scope !== 'exterior' ? 'selected' : ''}>Interior</option><option value="exterior" ${plan().scope === 'exterior' ? 'selected' : ''}>Exterior</option></select></label>
          <label class="pf"><span>Planta / zona</span><input type="text" data-pl="level" list="planLevelList" value="${esc(plan().level || '')}" placeholder="Ej. Planta 1"><datalist id="planLevelList">${PLAN_LEVELS.map((l) => `<option value="${esc(l)}">`).join('')}</datalist></label>
        </div>
        <div class="pstats"><div><b>${fmtNum(st.area)} m²</b><span>Superficie útil</span></div><div><b>${st.rooms.length}</b><span>Estancias</span></div></div>
        ${(() => { const n = els().filter((x) => x.locked).length; return n ? `<div class="pinfos" style="margin-top:4px"><div class="pinfo"><span>${icon('lock', 13)} Elementos bloqueados</span><button class="link-btn" data-a="unlockAll">Desbloquear todos (${n})</button></div></div>` : ''; })()}
      </div>
      <div class="psec"><h4>${icon('roomrect', 16)} Estancias</h4>
        <button class="btn sm" data-a="autoRooms" style="width:100%;margin-bottom:8px">${icon('wand', 14)} Detectar estancias desde muros</button>
        ${st.rooms.length ? `<div class="rooms">${st.rooms.map((r) => `<button class="room-row" data-a="selectEl" data-id="${r.id}"><i style="--c:${r.color}"></i><span>${esc(r.name || 'Sin nombre')}</span><b>${fmtNum(r.area)} m²</b><small>${fmtNum(r.skirtingNet)} m rod.</small></button>`).join('')}</div>` : '<p class="phint">Pulsa «Detectar estancias desde muros» tras cerrar las paredes.</p>'}
      </div>
      <div class="psec"><h4>${icon('wall', 16)} Muros</h4>
        ${Object.keys(st.walls).length ? Object.entries(st.walls).map(([k, v]) => F.info(WALL_STATUS[k] || k, `${fmtNum(v.len)} m · ${fmtNum(v.area)} m²`)).join('') : '<p class="phint">Sin muros todavía.</p>'}
      </div>
      <div class="psec"><h4>${icon('door', 16)} Carpintería</h4>${F.info('Puertas', st.doors)}${F.info('Ventanas', st.windows)}${F.info('Muebles', st.furn)}</div>
      <div class="psec"><h4>${icon('bolt', 16)} Instalaciones</h4>${symGroups || '<p class="phint">Añade enchufes, puntos de luz, tomas de agua… con la herramienta <kbd>E</kbd> o traza tubos/cables con <kbd>K</kbd>.</p>'}
        ${(() => { const hN = els().filter((x) => x.installVis === 'oculto').length; return hN ? `<div class="pinfos" style="margin-top:6px"><div class="pinfo"><span>${icon('eye', 13)} Tramos ocultos (${hN})</span><button class="link-btn" data-a="unhideInstall">Mostrar todos</button></div></div>` : ''; })()}
      </div>
      ${(() => {
        const warns = planAudit(plan());
        return `<div class="psec"><h4>${icon('checksq', 16)} Revisión técnica rápida</h4>
          ${warns.length ? `<div class="pinfos">${warns.map((w) => `<div class="pinfo"><span style="color:var(--warning)">• ${esc(w)}</span></div>`).join('')}</div>`
            : `<p class="phint">${icon('check', 13)} Sin avisos pendientes en estancias ni instalaciones.</p>`}
        </div>`;
      })()}
      <details class="psec shortcuts"><summary>${icon('info', 16)} Atajos de teclado</summary>
        <div class="kbd-list">
          ${TOOLS.filter((t) => !t.sep).map((t) => `<div><kbd>${t.key}</kbd><span>${t.label}</span></div>`).join('')}
          <div><kbd>Supr</kbd><span>Eliminar selección</span></div><div><kbd>Ctrl Z / Y</kbd><span>Deshacer / rehacer</span></div>
          <div><kbd>Ctrl D</kbd><span>Duplicar</span></div><div><kbd>R</kbd><span>Girar / cambiar apertura</span></div>
          <div><kbd>Flechas</kbd><span>Mover (Shift ×10)</span></div><div><kbd>Espacio</kbd><span>Mantener para desplazar</span></div>
          <div><kbd>+ / − / 0</kbd><span>Zoom / encuadrar</span></div><div><kbd>Shift</kbd><span>Alternar ortogonal</span></div>
          <div><kbd>Esc</kbd><span>Cancelar / soltar herramienta</span></div>
        </div>
      </details>`;
  }

  /* ---------- Exportación ---------- */
  function exportPlan(fmt) {
    const list = els(), b = bbox(list);
    if (!b) { toast('El plano está vacío', 'warn'); return; }
    const th = T(), bw = b.x2 - b.x1, bh = b.y2 - b.y1;
    const s = clamp((fmt === 'png' ? 2400 : 1400) / Math.max(bw, bh), 0.3, 6);
    const pad = 70, head = 80, W = Math.ceil(bw * s + pad * 2), H = Math.ceil(bh * s + pad * 2 + head);
    const st = stats(plan());
    const inner = renderElements(list, s, th, pui.layers, pui.autoDims).replace(/ data-id="[^"]*"/g, '').replace(/ data-wall-dim="[^"]*"/g, '');
    const cands = [50, 100, 200, 500, 1000], sbl = cands.find((c) => c * s >= 120) || 1000;
    const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Inter, Segoe UI, Helvetica, Arial, sans-serif">
      <rect width="${W}" height="${H}" fill="${th.bg}"/>
      <text x="${pad}" y="44" font-size="24" font-weight="800" fill="${th.text}">${esc(S().project.name)} — ${esc(plan().name)}</text>
      <text x="${pad}" y="68" font-size="14" fill="${th.text}" opacity=".7">Superficie útil ${fmtNum(st.area)} m² · ${st.rooms.length} estancias · ${new Date().toLocaleDateString('es-ES')}</text>
      <g transform="translate(${W - pad - sbl * s} 40)"><rect width="${sbl * s}" height="8" fill="${th.text}"/><rect width="${(sbl * s) / 2}" height="8" fill="${th.bg}" stroke="${th.text}"/><text x="${(sbl * s) / 2}" y="28" font-size="13" text-anchor="middle" fill="${th.text}">${sbl / 100} m</text></g>
      <g transform="translate(${pad - b.x1 * s} ${pad + head - b.y1 * s}) scale(${s})">${inner}</g></svg>`;
    const fname = `${(S().project.name + '-' + plan().name).replace(/[^\w\-áéíóúñ ]+/gi, '').replace(/\s+/g, '_')}`;
    if (fmt === 'svg') { download(fname + '.svg', svgStr, 'image/svg+xml'); return; }
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
      c.toBlob((blob) => { download(fname + '.png', blob); toast('Imagen exportada', 'success'); }, 'image/png');
    };
    img.onerror = () => toast('No se pudo generar la imagen', 'error');
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
  }

  function thumb(p, W, H) {
    const b = bbox(p.elements), th = T();
    if (!b) return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%"><rect width="${W}" height="${H}" fill="${th.bg}"/><text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-size="13" fill="${th.text}" opacity=".5">Plano vacío</text></svg>`;
    const bw = b.x2 - b.x1, bh = b.y2 - b.y1, pad = 16;
    const s = Math.min((W - pad * 2) / bw, (H - pad * 2) / bh);
    const tx = (W - bw * s) / 2 - b.x1 * s, ty = (H - bh * s) / 2 - b.y1 * s;
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" font-family="Inter, sans-serif"><rect width="${W}" height="${H}" fill="${th.bg}"/><g transform="translate(${tx} ${ty}) scale(${s})">${renderElements(p.elements, s, th, DEF_LAYERS, false).replace(/ data-id="[^"]*"/g, '').replace(/ data-wall-dim="[^"]*"/g, '')}</g></svg>`;
  }

  /* ---------- Enlaces de eventos ---------- */
  function bind() {
    svg.addEventListener('pointerdown', onDown);
    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerup', onUp);
    svg.addEventListener('pointercancel', onUp);
    svg.addEventListener('pointerleave', () => { if (!drag) { cursor = null; snapInd = null; hoverOpen = null; requestRender(); } });
    svg.addEventListener('contextmenu', (e) => e.preventDefault());
    svg.addEventListener('dblclick', (e) => {
      if (draft && draft.type === 'wall') { draft = null; requestRender(); }
      else if (draft && draft.type === 'poly') closePoly();
      else if (tool === 'select') {
        const t = e.target.closest('[data-id]');
        if (t) {
          const hitEl = byId(t.dataset.id);
          if (hitEl && hitEl.type === 'pin' && (hitEl.photo || hitEl.diaryId)) { openPinPhotoModal(hitEl); return; }
          if (hitEl && hitEl.type === 'sym' && ['interruptor', 'conmutador', 'sensorPres'].includes(hitEl.kind)) { toggleSwitchLive(hitEl, els()); return; }
          setTimeout(() => { const i = panel.querySelector('[data-p="name"], [data-p="text"], [data-p="lengthInt"], [data-p="length"]'); if (i) { i.focus(); i.select && i.select(); } }, 20);
        }
      }
    });
    svg.addEventListener('wheel', (e) => {
      e.preventDefault();
      const r = svg.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
    }, { passive: false });
    window.addEventListener('resize', () => requestRender());

    $('#pTools').addEventListener('click', (e) => { const b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool); });

    root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-pt]');
      if (t && t.tagName !== 'SUMMARY') { pui[t.dataset.pt] = !pui[t.dataset.pt]; savePui(); syncTop(); requestRender(); return; }
      const a = e.target.closest('[data-pa]'); if (!a) return;
      const dd = a.closest('details'); if (dd) dd.open = false;
      switch (a.dataset.pa) {
        case 'undo': doUndo(); break;
        case 'redo': doRedo(); break;
        case 'zoomIn': zoomBy(1.25); break;
        case 'zoomOut': zoomBy(0.8); break;
        case 'zoom100': { const r = svg.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, 1 / view.s); break; }
        case 'fit': fit(); break;
        case 'exportPng': exportPlan('png'); break;
        case 'exportSvg': exportPlan('svg'); break;
        case 'exportTradePdf': openReportModal('trades'); break;
        case 'exportPdf': openReportModal('full'); break;
        case 'addPlan': openPlanModal(false); break;
        case 'dupPlan': openPlanModal(true); break;
        case 'bgModal': openBgModal(); break;
        case 'copyRefsModal': openCopyRefsModal(); break;
        case 'autoRooms': autoDetectRooms(); break;
        case 'squareWalls': squarePlanWalls(); break;
        case 'ghHistory': GitHubSync.openHistoryModal(); break;
        case 'compareModal': openCompareModal(); break;
        case 'edit3d': toggleInline3D(); break;
        case 'walk3d': openRender3DModal(false, { startWalk: true }); break;
        case 'render3d': openRender3DModal(false); break;
        case 'stopLinkSwitch': linkSwitchId = null; updateSelBar(); renderPanel(); requestRender(); break;
        case 'startAlignFloor': if (alignFloor.active) stopAlignFloor(); else startAlignFloor(); break;
        case 'stopAlignFloor': stopAlignFloor(); break;
        case 'alignTwoPt':
          alignFloor.twoPt = !alignFloor.twoPt;
          alignFloor.ptA = null;
          updateSelBar(); renderPanel(); requestRender();
          if (alignFloor.twoPt) toast('Paso 1/2: Toca una esquina, escalera o bajante de ESTA planta', 'info');
          break;
        case 'alignSnapCorner': alignSnapBbox('corner'); break;
        case 'alignSnapCenter': alignSnapBbox('center'); break;
        case 'alignRot90': rotateWholePlan90(); break;
        case 'alignNudgeL': translateWholePlan(-(alignFloor.step || 1), 0); break;
        case 'alignNudgeR': translateWholePlan(alignFloor.step || 1, 0); break;
        case 'alignNudgeU': translateWholePlan(0, -(alignFloor.step || 1)); break;
        case 'alignNudgeD': translateWholePlan(0, alignFloor.step || 1); break;
        case 'delPlan': {
          if (!confirm(`¿Eliminar el plano «${plan().name}» y todo su contenido?`)) break;
          Store._explicitPlanWipe = true;
          if (S().plans.length === 1) { pushUndo(); plan().elements = []; commit(); break; }
          S().plans = S().plans.filter((p) => p.id !== plan().id); switchPlan(S().plans[0].id, true); break;
        }
        case 'togglePanel': setMobilePanel(!root.classList.contains('panel-open')); break;
        case 'openPanel': setMobilePanel(true); break;
        case 'toggleDeskPanel': pui.panelHidden = !pui.panelHidden; savePui(); syncTop(); requestRender(); break;
        case 'wallLenPrompt': {
          if (!draft || draft.type !== 'wall') break;
          const v = num(prompt('Medida interior exacta del muro en centímetros (ej. 350 para 3,50 m):', '300'), 0);
          if (v > 0) {
            draft.typed = String(v);
            const q = typedEnd();
            addWall(draft.a, q);
            draft.a = q; draft.typed = '';
            requestRender();
          }
          break;
        }
        case 'finishDraft': if (draft && draft.type === 'poly') closePoly(); else { draft = null; updateSelBar(); requestRender(); } break;
        case 'cancelDraft': draft = null; placing = null; updateSelBar(); renderPanel(); requestRender(); break;
        case 'rotPlacing': if (placing && placing.t === 'furn') { placing.angle = ((placing.angle || 0) + 90) % 360; requestRender(); } break;
        case 'rotSel': rotateSel(); break;
        case 'dupSel': duplicateSel(); break;
        case 'delSel': deleteSel(); break;
        case 'lockSel': toggleLockSel(); break;
        case 'clearSel': sel = null; multiSel.clear(); renderPanel(); requestRender(); break;
        case 'toggleMulti': multiMode = !multiMode; if (multiMode) setTool('select', true); syncTop(); toast(multiMode ? 'Multiselección activa: toca varios elementos o arrastra un recuadro' : 'Multiselección desactivada', 'info'); break;
        case 'sim2dDoors': case 'sim2dWindows': case 'sim2dShutters': case 'sim2dKitchen': {
          const map = { sim2dDoors: 'doors', sim2dWindows: 'windows', sim2dShutters: 'shutters', sim2dKitchen: 'kitchen' };
          const key = map[a.dataset.pa];
          const from = sim2d[key] || 0, to = from > 0.5 ? 0 : 1, t0 = performance.now();
          const step = (now) => {
            const p = Math.min(1, (now - t0) / 420);
            const e2 = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
            sim2d[key] = from + (to - from) * e2;
            requestRender();
            if (p < 1) requestAnimationFrame(step);
            else syncTop();
          };
          requestAnimationFrame(step);
          break;
        }
        case 'zUp': case 'zDown': {
          const el = sel && byId(sel);
          if (el && el.type === 'furn' && !el.locked) {
            pushUndo();
            el.z0 = Math.max(0, (el.z0 ?? furn3DStyle(el.kind).z0 ?? 0) + (a.dataset.pa === 'zUp' ? 10 : -10));
            commit();
          }
          break;
        }
        case 'sim2dLights':
          sim2d.lights = !sim2d.lights;
          inline3d.nightMode = sim2d.lights;
          syncTop();
          syncInline3DHud();
          requestRender();
          toast(sim2d.lights ? 'Luces encendidas (según Cuadro Eléctrico)' : 'Luces apagadas', 'info');
          break;
      }
    });
    root.addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'pPlanSel') switchPlan(t.value);
      else if (t.id === 'pViewPreset') {
        const pr = VIEW_PRESETS[t.value];
        pui.viewPreset = t.value;
        if (pr) Object.assign(pui.layers, pr.layers);
        savePui(); syncTop(); requestRender();
      }
      else if (t.id === 'pGrid') { pui.grid = +t.value; savePui(); }
      else if (t.id === 'pTheme') { S().settings.planTheme = t.value; Store.save(); renderPanel(); requestRender(); }
      else if (t.dataset.layer) { pui.layers[t.dataset.layer] = t.checked; pui.viewPreset = 'custom'; savePui(); syncTop(); requestRender(); }
      else if (t.id === 'pOnionChk') { pui.onionOn = t.checked; savePui(); syncTop(); requestRender(); }
      else if (t.id === 'pOnionSel') { pui.onionPlanId = t.value; pui.onionOn = true; savePui(); syncTop(); requestRender(); }
      else if (t.id === 'pOnionSnapChk') { pui.onionSnap = t.checked; savePui(); }
    });
    root.addEventListener('input', (e) => {
      if (e.target.id === 'pOnionOp') { pui.onionOpacity = num(e.target.value, 0.34); savePui(); requestRender(); }
    });
    // Controles del editor 3D integrado con Raycasting GPU exacto (Plan3D.pick + Plan3D.screenToFloor)
    const c3d = $('#plan3dCanvas', root), dpad3d = $('#p3dDpad', root);
    if (c3d) {
      let d3 = false, lx3 = 0, ly3 = 0, mv3 = false, dragEl3 = null, dragPushed3 = false, grabOff = { x: 0, y: 0 };
      c3d.addEventListener('pointerdown', (e) => {
        d3 = true; mv3 = false; dragPushed3 = false; lx3 = e.clientX; ly3 = e.clientY;
        const hit = window.Plan3D ? Plan3D.pick(c3d, e.clientX, e.clientY) : null;
        const curSel = sel && byId(sel);
        if (hit && curSel && hit.id === curSel.id && curSel.type === 'furn' && !curSel.locked) {
          dragEl3 = curSel;
          const fp = Plan3D.screenToFloor(c3d, e.clientX, e.clientY, curSel.z0 || 0);
          grabOff = fp ? { x: curSel.x - fp.x, y: curSel.y - fp.y } : { x: 0, y: 0 };
        } else dragEl3 = null;
        c3d.setPointerCapture(e.pointerId);
      });
      c3d.addEventListener('pointermove', (e) => {
        if (!d3 || !inline3d.active) return;
        const dx = e.clientX - lx3, dy = e.clientY - ly3;
        if (Math.hypot(dx, dy) > 4) mv3 = true;
        if (dragEl3 && mv3) {
          if (!dragPushed3) { pushUndo(); dragPushed3 = true; }
          const prevPt = { x: dragEl3.x, y: dragEl3.y };
          const fp = window.Plan3D ? Plan3D.screenToFloor(c3d, e.clientX, e.clientY, dragEl3.z0 || 0) : null;
          if (fp) {
            const g = pui.snap ? pui.grid : 0;
            let nx = fp.x + grabOff.x, ny = fp.y + grabOff.y;
            if (g) { nx = Math.round(nx / g) * g; ny = Math.round(ny / g) * g; }
            dragEl3.x = r1(nx); dragEl3.y = r1(ny);
          }
          resolveWallCollision(dragEl3, prevPt);
          lx3 = e.clientX; ly3 = e.clientY; drawInline3D();
          return;
        }
        if (inline3d.camMode === 'fp') {
          inline3d.fpYaw -= dx * 0.32;
          inline3d.fpPitch = clamp(inline3d.fpPitch - dy * 0.24, -48, 48);
        } else {
          inline3d.yaw += dx * 0.5;
          inline3d.pitch = clamp(inline3d.pitch + dy * 0.38, 14, 86);
        }
        lx3 = e.clientX; ly3 = e.clientY; drawInline3D();
      });
      c3d.addEventListener('pointerup', (e) => {
        d3 = false;
        if (dragEl3 && dragPushed3) { dragEl3 = null; commit(); return; }
        dragEl3 = null;
        if (!mv3 && inline3d.active) {
          const hit = window.Plan3D ? Plan3D.pick(c3d, e.clientX, e.clientY) : null;
          const hitEl = hit ? byId(hit.id) : null;
          if (hitEl && hitEl.type === 'pin' && (hitEl.photo || hitEl.diaryId)) {
            openPinPhotoModal(hitEl);
            return;
          }
          if (hitEl && hitEl.type === 'sym' && ['interruptor', 'conmutador', 'sensorPres'].includes(hitEl.kind) && (inline3d.camMode === 'fp' || inline3d.nightMode)) {
            toggleSwitchLive(hitEl, els());
            drawInline3D();
            return;
          }
          sel = hit ? hit.id : null;
          multiSel.clear();
          renderPanel(); updateSelBar(); drawInline3D();
        }
      });
      c3d.addEventListener('pointercancel', () => { d3 = false; dragEl3 = null; });
      c3d.addEventListener('wheel', (e) => {
        if (!inline3d.active) return;
        e.preventDefault();
        inline3d.zoom = clamp((inline3d.zoom || 1) * (e.deltaY > 0 ? 0.92 : 1.08), 0.5, 2.4);
        drawInline3D();
      }, { passive: false });
    }
    $('#p3dCamToggle', root)?.addEventListener('click', () => {
      inline3d.camMode = inline3d.camMode === 'fp' ? 'orbit' : 'fp';
      syncInline3DHud(); drawInline3D();
    });
    $('#p3dNightBtn', root)?.addEventListener('click', () => {
      inline3d.nightMode = !inline3d.nightMode;
      sim2d.lights = inline3d.nightMode;
      syncTop(); syncInline3DHud(); drawInline3D();
    });
    if (dpad3d) {
      const walkStep = (dir, speed = 10) => {
        const yr = (inline3d.fpYaw * Math.PI) / 180;
        const fx = Math.cos(yr), fy = Math.sin(yr), rx = -fy, ry = fx;
        const ox = inline3d.fpX, oy = inline3d.fpY;
        let nx = ox, ny = oy;
        if (dir === 'fwd') { nx += fx * speed; ny += fy * speed; }
        else if (dir === 'back') { nx -= fx * speed; ny -= fy * speed; }
        else if (dir === 'right') { nx += rx * speed; ny += ry * speed; }
        else if (dir === 'left') { nx -= rx * speed; ny -= ry * speed; }
        const safe = resolveWalkCollision(nx, ny, ox, oy);
        inline3d.fpX = safe.x; inline3d.fpY = safe.y;
        drawInline3D();
      };
      let hDir = null, hRaf = 0;
      const hLoop = () => { if (!hDir || !inline3d.active) { hRaf = 0; return; } walkStep(hDir, 9); hRaf = requestAnimationFrame(hLoop); };
      dpad3d.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-move]'); if (!b) return; e.preventDefault(); hDir = b.dataset.move; if (!hRaf) hLoop(); });
      window.addEventListener('pointerup', () => { hDir = null; });
      window.addEventListener('pointercancel', () => { hDir = null; });
      window.addEventListener('keydown', (e) => {
        if (!inline3d.active || inline3d.camMode !== 'fp' || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
        const k = e.key.toLowerCase();
        if (k === 'w' || k === 'arrowup') { e.preventDefault(); walkStep('fwd', 22); }
        else if (k === 's' || k === 'arrowdown') { e.preventDefault(); walkStep('back', 22); }
        else if (k === 'a' || k === 'arrowleft') { e.preventDefault(); walkStep('left', 22); }
        else if (k === 'd' || k === 'arrowright') { e.preventDefault(); walkStep('right', 22); }
      });
    }
    document.addEventListener('click', (e) => { $$('details.dropdown[open]').forEach((d) => { if (!d.contains(e.target)) d.open = false; }); });

    const qPad = $('#pQuickPad', root);
    if (qPad) {
      qPad.addEventListener('input', (e) => {
        if (e.target.id === 'qpLenInp') {
          quickState.len = Math.max(5, num(e.target.value, 350));
          const sm = $('#qpLenMeters', qPad);
          if (sm) sm.textContent = `= ${fmtNum(quickState.len / 100, 2)} m útiles`;
          const pInp = panel && panel.querySelector('[data-qo="len"]');
          if (pInp && pInp !== e.target) pInp.value = quickState.len;
        }
      });
      qPad.addEventListener('keydown', (e) => {
        if (e.target.id !== 'qpLenInp') return;
        if (e.key === 'ArrowRight') { e.preventDefault(); quickAddSeg(1, 0, e.target.value); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); quickAddSeg(-1, 0, e.target.value); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); quickAddSeg(0, -1, e.target.value); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); quickAddSeg(0, 1, e.target.value); }
      });
      qPad.addEventListener('click', (e) => {
        const b = e.target.closest('[data-qa]'); if (!b) return;
        if (b.dataset.qa === 'thick') { pui.wallThick = +b.dataset.v; savePui(); syncQuickPad(); renderPanel(); requestRender(); }
        else if (b.dataset.qa === 'dir') {
          const inp = $('#qpLenInp', qPad);
          quickAddSeg(+b.dataset.dx, +b.dataset.dy, inp ? inp.value : quickState.len);
        } else if (b.dataset.qa === 'closeRoom') quickCloseRoom();
        else if (b.dataset.qa === 'square') squarePlanWalls();
        else if (b.dataset.qa === 'newChain') {
          quickState.chainIds = []; quickState.turnSign = 0;
          syncQuickPad(); renderPanel(); requestRender();
          toast('Toca en el plano donde quieras empezar el nuevo tramo', 'info');
        }
      });
    }

    // Panel
    let panelSnap = null;
    panel.addEventListener('focusin', (e) => { if (e.target.dataset.p) panelSnap = JSON.stringify(els()); });
    panel.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset.qo) {
        if (t.dataset.qo === 'roomName') quickState.roomName = t.value;
        else quickState[t.dataset.qo] = Math.max(5, num(t.value, 300));
        if (t.dataset.qo === 'len') syncQuickPad();
        return;
      }
      if (t.id === 'furnSearch') {
        furnQuery = t.value;
        const pos = t.selectionStart;
        renderPanel();
        const inp = $('#furnSearch', panel);
        if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (_) {} }
        return;
      }
      if (t.dataset.pl && t.tagName !== 'SELECT') { plan()[t.dataset.pl] = t.value; Store.save(); syncTop(); return; }
      if (!t.dataset.p || t.type === 'number' || t.tagName === 'SELECT') return;
      const el = sel && byId(sel); if (!el) return;
      if (panelSnap) { pushUndo(panelSnap); panelSnap = null; }
      setProp(el, t.dataset.p, t.value); Store.save(); requestRender();
    });
    panel.addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'afRefSel') { pui.onionPlanId = t.value; pui.onionOn = true; savePui(); syncTop(); renderPanel(); fitBothPlans(); return; }
      if (t.id === 'afMoveBg') { alignFloor.moveBg = t.checked; return; }
      if (t.dataset.pl) { plan()[t.dataset.pl] = t.value; Store.save(); syncTop(); renderPanel(); return; }
      if (t.dataset.wo) {
        if (t.dataset.wo === 'wallThick') pui.wallThick = Math.max(1, num(t.value, 15));
        else if (t.dataset.wo === 'socketGangs') pui.socketGangs = clamp(Math.round(num(t.value, 1)), 1, 4);
        else pui[t.dataset.wo] = t.value;
        savePui(); requestRender(); setTimeout(renderPanelKeepFocus, 0); return;
      }
      if (t.type === 'checkbox' && t.dataset.p) {
        const el = sel && byId(sel); if (!el) return;
        pushUndo();
        setProp(el, t.dataset.p, t.checked);
        commit(); return;
      }
      if (t.dataset.do) {
        if (t.dataset.do === 'ductRoute') {
          pui.ductRoute = t.value;
          if (DUCT_ROUTES[t.value]) pui.ductHeight = DUCT_ROUTES[t.value].z;
          savePui(); renderPanel(); requestRender(); return;
        }
        if (t.dataset.do === 'ductVis') { pui.ductVis = t.value; savePui(); requestRender(); return; }
        pui[t.dataset.do] = Math.max(0, num(t.value, 20)); savePui(); requestRender(); return;
      }
      if (t.dataset.sf) {
        const el = sel && byId(sel); if (!el || !Array.isArray(el.sections)) return;
        const idx = +t.closest('[data-sidx]').dataset.sidx;
        const s = el.sections[idx]; if (!s) return;
        pushUndo();
        if (t.type === 'checkbox') s[t.dataset.sf] = t.checked;
        else if (t.dataset.sf === 'h') s.h = Math.max(5, num(t.value, 20));
        else { s.kind = t.value; if (t.value === 'cubertero') s.cutlery = true; }
        commit(); return;
      }
      if (!t.dataset.p) return;
      const el = sel && byId(sel); if (!el) return;
      if (t.type === 'number' || t.tagName === 'SELECT') {
        if (panelSnap) { pushUndo(panelSnap); panelSnap = null; } else pushUndo();
        setProp(el, t.dataset.p, t.value);
      }
      Store.save(); requestRender(); setTimeout(renderPanelKeepFocus, 0);
      panelSnap = JSON.stringify(els());
    });
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const el = sel && byId(sel);
      switch (b.dataset.a) {
        case 'closePanel': setMobilePanel(false); break;
        case 'del': deleteSel(); setMobilePanel(false); break;
        case 'dup': duplicateSel(); break;
        case 'rotate': rotateSel(); break;
        case 'deselect': sel = null; multiSel.clear(); setMobilePanel(false); renderPanel(); requestRender(); break;
        case 'toggleLock': toggleLockSel(); break;
        case 'lockAll': toggleLockSel(true); break;
        case 'unlockAllSel': toggleLockSel(false); break;
        case 'unlockAll': pushUndo(); els().forEach((x) => { x.locked = false; }); commit(); toast('Todos los elementos desbloqueados', 'success'); break;
        case 'split': if (el) splitWall(el); break;
        case 'flipWallSide': if (el && el.type === 'wall') { pushUndo(); const wm = wallMetrics(el, els()); el.intSide = -(wm.intSide || 1); el.intSideManual = true; commit(); } break;
        case 'goQuickTool': setTool('quick'); break;
        case 'autoRooms': autoDetectRooms(); break;
        case 'startAlignFloor': startAlignFloor(); break;
        case 'stopAlignFloor': stopAlignFloor(); break;
        case 'alignStep': alignFloor.step = num(b.dataset.v, 1); updateSelBar(); renderPanel(); break;
        case 'alignTwoPt':
          alignFloor.twoPt = !alignFloor.twoPt;
          alignFloor.ptA = null;
          updateSelBar(); renderPanel(); requestRender();
          if (alignFloor.twoPt) toast('Paso 1/2: Toca una esquina, escalera o bajante de ESTA planta', 'info');
          break;
        case 'alignSnapCorner': alignSnapBbox('corner'); break;
        case 'alignSnapCenter': alignSnapBbox('center'); break;
        case 'alignRot90': rotateWholePlan90(); break;
        case 'alignNudge': translateWholePlan(num(b.dataset.dx, 0) * (alignFloor.step || 1), num(b.dataset.dy, 0) * (alignFloor.step || 1)); break;
        case 'squareWalls': squarePlanWalls(); break;
        case 'startLinkSwitch':
          if (el && el.type === 'sym') {
            linkSwitchId = linkSwitchId === el.id ? null : el.id;
            updateSelBar(); renderPanel(); requestRender();
            if (linkSwitchId) toast('Ahora toca cada punto de luz o espejo LED en el plano para vincularlo a esta llave', 'info');
          }
          break;
        case 'toggleSwitchOn':
          if (el && el.type === 'sym') toggleSwitchLive(el, els());
          break;
        case 'unlinkLight':
          if (el && Array.isArray(el.switchTargets)) {
            pushUndo();
            el.switchTargets = el.switchTargets.filter((id) => id !== b.dataset.tid);
            commit();
          }
          break;
        case 'viewPinPhoto':
          if (el && el.type === 'pin') openPinPhotoModal(el);
          break;
        case 'pickPinPhoto': {
          if (!el || el.type !== 'pin') break;
          const inp = $('#pinPhotoInp', panel);
          if (!inp) break;
          inp.onchange = async () => {
            const f = inp.files[0]; if (!f) return;
            try {
              const dataUrl = await Obra.compressImage(f, 1280, 0.74);
              const ref = await PhotoStore.savePhoto(dataUrl, 'p_' + el.id);
              pushUndo();
              el.photo = ref;
              el.showCone = el.showCone !== false;
              if (!el.label || el.label === 'Incidencia') el.label = 'Rozas ' + plan().name;
              if (!el.diaryId) {
                const dEntry = {
                  id: uid(),
                  date: localISO(),
                  phase: 'Durante / Rozas',
                  zone: plan().name,
                  title: el.label,
                  notes: el.note || `Chincheta anclada en plano «${plan().name}» (X ${fmtLen(el.x)}, Y ${fmtLen(el.y)})`,
                  photo: ref,
                  created: Date.now(),
                };
                S().diary.unshift(dEntry);
                el.diaryId = dEntry.id;
              } else {
                const dEx = S().diary.find((x) => x.id === el.diaryId);
                if (dEx) dEx.photo = ref;
              }
              commit();
              toast('Foto de rozas guardada en data/fotos/ y vinculada al Diario', 'success');
            } catch (err) { toast('Error al procesar la foto', 'error'); }
          };
          inp.click();
          break;
        }
        case 'clearPinPhoto':
          if (el && el.type === 'pin') { pushUndo(); el.photo = ''; el.diaryId = ''; commit(); }
          break;
        case 'qdir': quickAddSeg(+b.dataset.dx, +b.dataset.dy, quickState.len); break;
        case 'qCloseRoom': quickCloseRoom(); break;
        case 'qResetOrigin': quickState.chainIds = []; quickState.turnSign = 0; syncQuickPad(); renderPanel(); requestRender(); toast('Toca el plano para elegir el nuevo punto inicial', 'info'); break;
        case 'qCreateRoom': quickCreateRoomBox(quickState.roomName, quickState.roomW, quickState.roomH); break;
        case 'hinge': if (el) { pushUndo(); el.hinge = el.hinge === 'right' ? 'left' : 'right'; commit(); } break;
        case 'flip': if (el) { pushUndo(); el.side = -(el.side || 1); commit(); } break;
        case 'color': if (el) { pushUndo(); el.color = b.dataset.c; commit(); } break;
        case 'pickDefDoorCol': pui.doorColor = pui.doorColor === b.dataset.c ? '' : b.dataset.c; savePui(); renderPanel(); requestRender(); break;
        case 'pickDoorSwatch':
          if (el && (el.type === 'door' || el.type === 'window')) {
            pushUndo();
            if (el.type === 'door') { el.doorColor = b.dataset.c; el.frameColor = b.dataset.c; }
            else el.frameColor = b.dataset.c;
            commit();
          }
          break;
        case 'applyDoorStyleAll':
          if (el && (el.type === 'door' || el.type === 'window')) {
            pushUndo();
            let cnt = 0;
            els().forEach((x) => {
              if (x.type === el.type && !x.locked) {
                if (el.type === 'door') {
                  x.doorColor = el.doorColor || '';
                  x.frameColor = el.frameColor || el.doorColor || '';
                  x.doorStyle = el.doorStyle || 'lisa';
                  x.handleColor = el.handleColor || '#18181b';
                } else {
                  x.frameColor = el.frameColor || '';
                }
                cnt++;
              }
            });
            commit();
            toast(`Acabado aplicado a ${cnt} ${el.type === 'door' ? 'puertas' : 'ventanas'} de esta planta`, 'success');
          }
          break;
        case 'pickDefMechCol': pui.mechColor = b.dataset.c; savePui(); renderPanel(); requestRender(); break;
        case 'pickElMechCol':
          if (el && el.type === 'sym') { pushUndo(); el.mechColor = b.dataset.c; el.mechCustomHex = ''; commit(); }
          break;
        case 'applyMechStyleAll':
          if (el && el.type === 'sym') {
            pushUndo();
            let cnt = 0;
            els().forEach((x) => {
              if (x.type === 'sym' && !x.locked && ['interruptor', 'conmutador', 'persiana', 'enchufe', 'enchufe2', 'enchufeEnc', 'enchufeUsb', 'tv', 'red', 'timbre', 'termostato', 'termostatoZona'].includes(x.kind)) {
                x.mechColor = el.mechColor || 'blanco';
                x.mechCustomHex = el.mechCustomHex || '';
                cnt++;
              }
            });
            commit();
            toast(`Serie y color aplicados a ${cnt} mecanismos de esta planta`, 'success');
          }
          break;
        case 'stackUnder':
          if (el && el.type === 'furn') { pushUndo(); el.stackOrder = '-1'; commit(); toast('Mueble colocado en capa inferior (ej. debajo de mesa)', 'info'); }
          break;
        case 'stackOver':
          if (el && el.type === 'furn') { pushUndo(); el.stackOrder = '1'; commit(); toast('Mueble colocado en capa superior', 'info'); }
          break;
        case 'snapOnTop':
          if (el && el.type === 'furn') {
            const below = els().filter((o) => o.type === 'furn' && o.id !== el.id && furnBoxesOverlap(el, o))
              .sort((a, b) => ((b.z0 || 0) + (b.h3d || furn3DStyle(b.kind).h)) - ((a.z0 || 0) + (a.h3d || furn3DStyle(a.kind).h)));
            if (!below.length) { toast('Mueve primero el objeto sobre una mesa, mesita o mueble', 'warn'); break; }
            pushUndo();
            const surf = below[0];
            el.z0 = r1((surf.z0 || 0) + (surf.h3d || furn3DStyle(surf.kind).h));
            el.z0Manual = true;
            el.stackOrder = '1';
            commit();
            toast(`Apoyado sobre «${esc(surf.name || surf.kind)}» a Z = ${el.z0} cm`, 'success');
          }
          break;
        case 'selectEl': sel = b.dataset.id; setTool('select', true); renderPanel(); requestRender(); if (inline3d.active) drawInline3D(); break;
        case 'wthick': pui.wallThick = +b.dataset.v; savePui(); renderPanel(); break;
        case 'pickSketchCol': pui.sketchColor = b.dataset.c; savePui(); renderPanel(); break;
        case 'pickSketchSz': pui.sketchSize = +b.dataset.v; savePui(); renderPanel(); break;
        case 'setFurnCat': furnCat = b.dataset.cat || 'all'; renderPanel(); break;
        case 'pickFurn': {
          const i = +b.dataset.i, d = FURN[i];
          if (inline3d.active && d) {
            pushUndo();
            let px0, py0, refPt = null;
            if (inline3d.camMode === 'fp') {
              const yr = (inline3d.fpYaw * Math.PI) / 180;
              refPt = { x: inline3d.fpX, y: inline3d.fpY };
              px0 = r1(inline3d.fpX + Math.cos(yr) * 145);
              py0 = r1(inline3d.fpY + Math.sin(yr) * 145);
            } else {
              const bb = bbox(els()) || { x1: 0, y1: 0, x2: 600, y2: 400 };
              px0 = r1((bb.x1 + bb.x2) / 2); py0 = r1((bb.y1 + bb.y2) / 2);
              refPt = { x: px0, y: py0 };
            }
            const item = {
              id: uid(), type: 'furn', kind: d.kind, name: d.name,
              w: d.w, h: d.h, h3d: d.h3d, z0: d.z0, plinth: d.plinth,
              handleType: d.handleType, frontColor: d.frontColor,
              doorType: d.doorType, doorFinish: d.doorFinish, innerLed: d.innerLed,
              tvInches: d.tvInches, tvScreen: d.tvScreen, ambilight: d.ambilight,
              lightTemp: d.lightTemp, autoOnTop: d.autoOnTop,
              sections: d.sections ? clone(d.sections) : undefined, x: px0, y: py0, angle: 0,
            };
            if (!['lamparaColgante', 'lamparaGlobo', 'lamparaArana', 'ventiladorTecho', 'carrilMagnetico'].includes(item.kind)) {
              resolveWallCollision(item, refPt, { alignToWall: true });
            }
            autoPlaceOnSurface(item);
            els().push(item);
            sel = item.id; multiSel.clear();
            commit(); updateSelBar(); drawInline3D();
            if (window.innerWidth <= 900) setMobilePanel(false);
            toast(`${d.name} añadido en 3D — arrástralo para moverlo`, 'success');
            break;
          }
          placing = { t: 'furn', i, def: d, angle: placing && placing.t === 'furn' ? placing.angle : 0 };
          renderPanel(); if (window.innerWidth <= 900) setMobilePanel(false);
          break;
        }
        case 'pickSym': placing = { t: 'sym', kind: b.dataset.k }; renderPanel(); if (window.innerWidth <= 900) setMobilePanel(false); break;
        case 'pickRiserTool':
          setTool('sym', true);
          placing = { t: 'sym', kind: b.dataset.k };
          renderPanel();
          if (window.innerWidth <= 900) setMobilePanel(false);
          break;
        case 'addRiserAtEnd':
          if (el && el.type === 'duct') {
            const g = (DUCT_KINDS[el.kind] || DUCT_KINDS.impulsion).group;
            const rk = g === 'elec' || g === 'domo' ? 'montanteElec' : g === 'clima' ? 'montanteClima' : el.kind === 'desague' ? 'bajanteFecal' : 'montanteAgua';
            pushUndo();
            const rItem = { id: uid(), type: 'sym', kind: rk, route: 'techo', installVis: el.installVis === 'visto' ? 'visto' : 'empotrado', x: el.x2, y: el.y2, angle: 0, height: 250, note: '' };
            els().push(rItem);
            sel = rItem.id;
            commit();
            toast(`${SYMBOLS[rk].label} colocada y unida al extremo`, 'success');
          }
          break;
        case 'unhideInstall':
          pushUndo();
          els().forEach((x) => { if (x.installVis === 'oculto') x.installVis = x.type === 'duct' ? 'empotrado' : 'visto'; });
          commit();
          toast('Tramos e instalaciones ocultos mostrados de nuevo', 'success');
          break;
        case 'pickDuct': {
          const dk = DUCT_KINDS[b.dataset.k] || DUCT_KINDS.impulsion;
          pui.ductKind = b.dataset.k; pui.ductWidth = dk.w; pui.ductRoute = dk.route || 'techo'; pui.ductHeight = dk.h;
          pui.layers[dk.group] = true;
          savePui(); renderPanel(); if (window.innerWidth <= 900) setMobilePanel(false); break;
        }
        case 'openTask': App.openTask(b.dataset.t); break;
        case 'openCge': Obra.openTab('electric'); break;
        case 'addSec': {
          if (!el) break;
          pushUndo();
          if (!Array.isArray(el.sections)) el.sections = [];
          el.sections.push({ id: uid(), kind: 'cajon', h: 20, anim: true, cutlery: false });
          commit(); break;
        }
        case 'delSec': {
          if (!el || !Array.isArray(el.sections)) break;
          pushUndo();
          el.sections.splice(+b.dataset.sidx, 1);
          commit(); break;
        }
        case 'addTask': {
          if (!el) break;
          const title = (prompt(`Nueva tarea para «${el.name}»:`) || '').trim(); if (!title) break;
          const cat = Store.state.categories.find((c) => c.toLowerCase() === String(el.name).toLowerCase());
          Tasks.create(Object.assign({ title, zone: el.name }, cat ? { category: cat } : {}));
          renderPanel(); toast('Tarea creada', 'success'); break;
        }
      }
    });

    // Teclado
    document.addEventListener('keydown', (e) => {
      if (App.current !== 'plano' || $('#drawer').classList.contains('open')) return;
      const tg = e.target, typing = /INPUT|TEXTAREA|SELECT/.test(tg.tagName) || tg.isContentEditable;
      if (typing) { if (e.key === 'Escape') tg.blur(); return; }
      const k = e.key, mod = e.ctrlKey || e.metaKey;
      if (mod && k.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); return; }
      if (mod && k.toLowerCase() === 'y') { e.preventDefault(); doRedo(); return; }
      if (mod && k.toLowerCase() === 'd') { e.preventDefault(); duplicateSel(); return; }
      if (mod || e.altKey) return;
      if (draft && draft.type === 'wall') {
        if (/^[0-9.,]$/.test(k)) { draft.typed += k; requestRender(); e.preventDefault(); return; }
        if (k === 'Backspace' && draft.typed) { draft.typed = draft.typed.slice(0, -1); requestRender(); e.preventDefault(); return; }
        if (k === 'Enter' && draft.typed) { const q = typedEnd(); if (dist(q, draft.a) >= 1) { addWall(draft.a, q); draft.a = q; } draft.typed = ''; requestRender(); return; }
      }
      if (k === 'Enter' && draft && draft.type === 'poly') { closePoly(); return; }
      if (k === 'Escape') {
        if (alignFloor.active) {
          if (alignFloor.twoPt) { alignFloor.twoPt = false; alignFloor.ptA = null; updateSelBar(); renderPanel(); requestRender(); return; }
          stopAlignFloor();
          return;
        }
        if (draft) draft = null;
        else if (placing) { placing = null; renderPanel(); }
        else if (sel) { sel = null; renderPanel(); }
        else if (tool !== 'select') setTool('select');
        requestRender(); return;
      }
      if (k === 'Delete' || k === 'Backspace') { if (sel && !alignFloor.active) { e.preventDefault(); deleteSel(); } return; }
      if (k === ' ') { spaceDown = true; svg.classList.add('space'); e.preventDefault(); return; }
      if (k.startsWith('Arrow') && alignFloor.active) {
        e.preventDefault();
        const st = e.altKey ? 0.5 : e.shiftKey ? 10 : (alignFloor.step || 1);
        translateWholePlan(k === 'ArrowLeft' ? -st : k === 'ArrowRight' ? st : 0, k === 'ArrowUp' ? -st : k === 'ArrowDown' ? st : 0);
        return;
      }
      if (k.startsWith('Arrow') && sel) {
        e.preventDefault();
        const st = (pui.grid || 1) * (e.shiftKey ? 10 : 1);
        nudge(k === 'ArrowLeft' ? -st : k === 'ArrowRight' ? st : 0, k === 'ArrowUp' ? -st : k === 'ArrowDown' ? st : 0);
        return;
      }
      if (k === 'r' || k === 'R') { if (placing && placing.t === 'furn') { placing.angle = ((placing.angle || 0) + 90) % 360; requestRender(); } else rotateSel(); return; }
      if (k === '+' || k === '=') { zoomBy(1.25); return; }
      if (k === '-') { zoomBy(0.8); return; }
      if (k === '0') { fit(); return; }
      const tl = TOOLS.find((x) => x.key && x.key.toLowerCase() === k.toLowerCase());
      if (tl) setTool(tl.id);
    });
    document.addEventListener('keyup', (e) => { if (e.key === ' ') { spaceDown = false; svg.classList.remove('space'); } });
  }

  /* ---------- Vista 3D interactiva + Render fotorrealista con IA ---------- */
  function furn3DStyle(kind) {
    switch (kind) {
      case 'armario': case 'armarioCorredera': case 'armarioVitrina': case 'vestidor': return { h: 235, z0: 0, c: '#f1ede6' };
      case 'nevera': case 'horno': case 'microondas': case 'despensa': case 'trastero': return { h: 210, z0: 0, c: '#d6cfc4' };
      case 'zapatero': return { h: 95, z0: 0, c: '#f1ede6' };
      case 'aparador': return { h: 82, z0: 0, c: '#c8a97e' };
      case 'muebleTvBajo': return { h: 42, z0: 15, c: '#c8a97e' };
      case 'tvPared': return { h: 83, z0: 105, c: '#0f172a' };
      case 'tvPeana': return { h: 76, z0: 50, c: '#0f172a' };
      case 'proyectorPantalla': return { h: 125, z0: 95, c: '#f8fafc' };
      case 'alistonado': return { h: 250, z0: 0, c: '#b98b56' };
      case 'cabecero': return { h: 115, z0: 0, c: '#d6cfc4' };
      case 'lamparaColgante': return { h: 75, z0: 172, c: '#18181b' };
      case 'lamparaGlobo': return { h: 78, z0: 170, c: '#d4af37' };
      case 'lamparaArana': return { h: 42, z0: 205, c: '#18181b' };
      case 'ventiladorTecho': return { h: 34, z0: 214, c: '#c8a97e' };
      case 'carrilMagnetico': return { h: 7, z0: 243, c: '#18181b' };
      case 'lamparaPie': return { h: 165, z0: 0, c: '#18181b' };
      case 'lamparaArco': return { h: 195, z0: 0, c: '#cbd5e1' };
      case 'lamparaSobremesa': return { h: 42, z0: 52, c: '#f8fafc' };
      case 'balizaSuelo': return { h: 65, z0: 0, c: '#1e293b' };
      case 'muebleAlto': return { h: 70, z0: 145, c: '#ebe5dc' };
      case 'campana': return { h: 45, z0: 155, c: '#94a3b8' };
      case 'muebleBajo': case 'muebleCajon': case 'muebleRincon': case 'vinoteca': case 'peninsula': case 'moduloCocina': return { h: 85, z0: 0, c: '#e5dfd6' };
      case 'estanteria': return { h: 190, c: '#c8b8a2' };
      case 'pilar': return { h: 250, c: '#94a3b8' };
      case 'encimera': case 'fregadero': case 'placa': case 'isla': case 'lavadora': case 'secadora': case 'lavavajillas': case 'barbacoa': return { h: 90, c: '#e2ddd5' };
      case 'mesa': case 'mesaRedonda': case 'escritorio': case 'comoda': case 'tocador': return { h: 76, c: '#c9a67d' };
      case 'sofa': case 'sofaL': case 'sillonRelax': return { h: 80, c: '#94a3b8' };
      case 'puff': return { h: 42, c: '#cbd5e1' };
      case 'cama': return { h: 56, c: '#cbd5e1' };
      case 'cuna': return { h: 85, c: '#e2e8f0' };
      case 'silla': return { h: 82, c: '#b8a898' };
      case 'sillaOficina': return { h: 92, c: '#334155' };
      case 'taburete': return { h: 65, c: '#b8a898' };
      case 'mesita': case 'tv': return { h: 50, c: '#b8a898' };
      case 'mesaCentro': case 'tumbona': return { h: 40, c: '#c9a67d' };
      case 'inodoro': case 'lavabo': case 'lavabo2': case 'bide': return { h: 75, c: '#f1f5f9' };
      case 'muebleBano': return { h: 82, z0: 0, c: '#e7dfd5' };
      case 'mampara': case 'mamparaCorredera': case 'mamparaAbatible': return { h: 200, z0: 0, c: '#38bdf8', glass: true };
      case 'columnaDucha': return { h: 215, z0: 0, c: '#cbd5e1' };
      case 'espejoLed': return { h: 80, z0: 120, c: '#e0f2fe' };
      case 'hornacina': return { h: 35, z0: 115, c: '#94a3b8' };
      case 'ducha': case 'duchaExt': case 'banera': case 'baneraExenta': return { h: 48, c: '#bae6fd' };
      case 'piscina': return { h: 6, c: '#38bdf8' };
      case 'alfombra': return { h: 2, c: '#e2d9c8' };
      case 'pergola': return { h: 235, c: '#a67c52' };
      case 'coche': return { h: 145, c: '#64748b' };
      case 'moto': case 'bici': return { h: 105, c: '#475569' };
      case 'arbol': return { h: 250, c: '#4ade80' };
      case 'huerto': return { h: 45, c: '#86efac' };
      case 'escalera': return { h: 140, c: '#cbd5e1' };
      default: return { h: 75, c: '#cbd5e1' };
    }
  }

  function shadeHex(hex, f) {
    const m = String(hex || '#cccccc').replace('#', '');
    if (m.length !== 6) return hex;
    const r = clamp(Math.round(parseInt(m.slice(0, 2), 16) * f), 0, 255);
    const g = clamp(Math.round(parseInt(m.slice(2, 4), 16) * f), 0, 255);
    const b = clamp(Math.round(parseInt(m.slice(4, 6), 16) * f), 0, 255);
    return `rgb(${r},${g},${b})`;
  }

  function render3DCanvas(canvas, state3d, targetPlan = null) {
    if (window.Plan3D) {
      Plan3D.render(canvas, state3d, targetPlan || plan(), {
        wlen, clamp, polyArea, bbox, centroid, furn3DStyle, num,
        SYMBOLS, SYM_GROUPS, DUCT_KINDS, MECH_COLORS, LIGHT_TEMPS, LIGHT_FURN_SET, Obra, S,
      });
    }
  }

  function buildRenderPrompt(style, viewMode, roomName) {
    const p = plan(), st = stats(p);
    const roomsDesc = st.rooms.map((r) => `${r.name} (${fmtNum(r.area, 1)} m²${r.floor ? ', suelo: ' + r.floor : ''})`).join('; ');
    const furnNames = [...new Set(els().filter((e) => e.type === 'furn' && e.name).map((e) => e.name))].slice(0, 20).join(', ');
    const winElec = els().filter((e) => e.type === 'window' && e.shutter === 'electric').length;
    const garaje = els().some((e) => e.type === 'door' && e.kind === 'garaje');
    const isExt = p.scope === 'exterior';
    const baseView = viewMode === 'interior' && roomName
      ? `Fotografía arquitectónica fotorrealista a altura de ojos dentro de la estancia "${roomName}"`
      : (isExt ? 'Render arquitectónico 3D fotorrealista aéreo de la parcela exterior y jardín' : 'Render arquitectónico 3D fotorrealista en perspectiva axonométrica cenital (tipo maqueta abierta sin techo)');
    return `${baseView}, basado fielmente en la distribución exacta de la imagen adjunta del plano "${p.name}".
Estilo de decoración: ${style}. Iluminación natural cálida, sombras realistas, materiales de alta calidad, fotografía de revista de arquitectura.
Estancias y superficies: ${roomsDesc || 'vivienda reformada'}.
Elementos y mobiliario presentes: ${furnNames || 'mobiliario acorde a cada estancia'}${winElec ? `. ${winElec} ventanas con persianas eléctricas empotradas` : ''}${garaje ? '. Puerta de garaje seccional eléctrica moderna' : ''}.
Respeta exactamente la posición de muros, puertas, ventanas y muebles del plano adjunto. Sin texto ni cotas sobre la imagen final.`;
  }

  function getSaved3DLayers() {
    return Object.assign({
      showFurn: pui.layers.furn !== false,
      showClima: pui.viewPreset === 'clima' || (!!pui.layers.clima && pui.viewPreset !== 'distribucion'),
      showElec: pui.viewPreset === 'elec',
      showFonta: pui.viewPreset === 'fonta',
      showDomo: pui.viewPreset === 'domo',
      showTecho: pui.layers.instTecho !== false,
      showSuelo: pui.layers.instSuelo !== false,
      showEmpotrado: true,
      showLegend: true,
      showNotes: true,
    }, pui.layers3d || {});
  }

  function openRender3DModal(editable = false, extraOpts = {}) {
    const savedL = getSaved3DLayers();
    const list0 = plan().elements;
    const b0 = bbox(list0) || { x1: 0, y1: 0, x2: 800, y2: 600 };
    const roomsList = list0.filter((e) => e.type === 'room' && e.points.length >= 3);
    const startPt = roomsList.length ? centroid(roomsList[0].points) : { x: (b0.x1 + b0.x2) / 2, y: (b0.y1 + b0.y2) / 2 };
    const startFP = !!(editable || extraOpts.startWalk);
    const interiorPlansCount = (S().plans || []).filter((p) => p.scope !== 'exterior' && (p.elements || []).length > 0).length;
    const state3d = Object.assign({
      editable: !!editable,
      sel3dId: null,
      camMode: startFP ? 'fp' : 'orbit',
      multiFloor: 'single',
      yaw: -35, pitch: 42, zoom: 1, wallCut: 0.78, hideDemo: true,
      fpX: startPt.x, fpY: startPt.y, fpYaw: 0, fpPitch: -3, eyeZ: 170,
      animDoors: 0, animGarage: 0, animWindows: 0, animShutters: 0, animKitchen: 0, nightMode: false,
    }, savedL);
    const GEM_KEY = 'mi-reforma:gemini:key';
    const st = stats(plan());
    Modal.open({
      title: editable ? `Editar en 3D · ${esc(plan().name)}` : `Render 3D · ${esc(plan().name)}`,
      wide: true,
      body: `
        ${editable ? '' : `<div class="seg" id="r3dSeg" style="margin-bottom:14px">
          <button class="active" data-rt="v3d">${icon('box', 15)}<span>Render 3D interactivo</span></button>
          <button data-rt="ai">${icon('image', 15)}<span>Render fotorrealista IA</span></button>
        </div>`}
        <div id="r3dPane">
          <div class="r3d-cam-bar">
            <div class="seg sm" id="r3dCamSeg">
              <button class="${state3d.camMode === 'fp' ? 'active' : ''}" data-cam="fp">${icon('walk', 14)}<span>Pasear (1,70 m)</span></button>
              <button class="${state3d.camMode === 'orbit' ? 'active' : ''}" data-cam="orbit">${icon('box', 14)}<span>Maqueta 3D</span></button>
            </div>
            <div id="r3dMultiWrap" style="display:${state3d.camMode === 'orbit' && interiorPlansCount > 1 ? 'flex' : 'none'};align-items:center;gap:6px">
              <label class="field inline-f"><span>${icon('building', 14)} Vista:</span><select id="r3dMultiSel">
                <option value="single">Solo ${esc(plan().name)}</option>
                <option value="stacked">Edificio apilado (${interiorPlansCount} plantas)</option>
                <option value="exploded">Plantas desplegadas (${interiorPlansCount} plantas)</option>
              </select></label>
            </div>
            <div id="r3dFpJumpWrap" style="display:${state3d.camMode === 'fp' ? 'flex' : 'none'};align-items:center;gap:8px;flex-wrap:wrap">
              ${roomsList.length ? `<label class="field inline-f"><span>Ir a:</span><select id="r3dFpRoom">${roomsList.map((r, i) => `<option value="${i}">${esc(r.name || 'Estancia ' + (i + 1))}</option>`).join('')}</select></label>` : ''}
              <label class="field inline-f"><span>Altura ojos</span><input type="range" id="r3dEyeZ" min="100" max="200" step="5" value="170" style="width:90px"><em id="r3dEyeLbl" class="small muted">170 cm</em></label>
            </div>
          </div>
          <div class="r3d-canvas-wrap">
            <canvas id="r3dCanvas" width="960" height="560"></canvas>
            <div class="r3d-dpad" id="r3dDpad" style="display:${state3d.camMode === 'fp' ? 'grid' : 'none'}" aria-label="Controles de desplazamiento">
              <button type="button" class="dp-btn dp-up" data-move="fwd" title="Avanzar (W / Flecha arriba)">▲</button>
              <button type="button" class="dp-btn dp-left" data-move="left" title="Izquierda (A / Flecha izquierda)">◀</button>
              <button type="button" class="dp-btn dp-down" data-move="back" title="Retroceder (S / Flecha abajo)">▼</button>
              <button type="button" class="dp-btn dp-right" data-move="right" title="Derecha (D / Flecha derecha)">▶</button>
            </div>
            <div class="r3d-hint" id="r3dHint">${editable
              ? 'Toca cualquier mueble para editarlo · Arrastra para mirar · Flechas o WASD para caminar'
              : 'Arrastra para rotar 360° e inclinar · Solo visualización'}</div>
          </div>
          <div class="r3d-anim-bar">
            <button class="chip" data-anim="animDoors">${icon('door', 13)} Puertas</button>
            <button class="chip" data-anim="animGarage">${icon('home', 13)} Garaje</button>
            <button class="chip" data-anim="animWindows">${icon('window', 13)} Ventanas</button>
            <button class="chip" data-anim="animShutters">${icon('sliders', 13)} Persianas</button>
            <button class="chip" data-anim="animKitchen">${icon('layers', 13)} Cocina</button>
            <button class="chip" id="r3dNightBtn">${icon('moon', 13)} Noche / Luces</button>
            <button class="btn sm ghost" id="r3dOpenCge">${icon('bolt', 13)} Cuadro Eléctrico</button>
          </div>
          ${editable ? `<div id="r3dEditBar" class="r3d-edit-bar"></div>` : ''}
          <div class="r3d-controls" id="r3dOrbitCtrls" style="display:${state3d.camMode === 'fp' ? 'none' : ''}">
            <label class="field"><span>Altura de muros</span><input type="range" id="r3dCut" min="0.2" max="1" step="0.05" value="0.78"></label>
            <label class="field"><span>Zoom</span><input type="range" id="r3dZoom" min="0.6" max="1.8" step="0.05" value="1"></label>
            <label class="chk"><input type="checkbox" id="r3dHideDemo" checked> Ocultar demoler</label>
          </div>
          <div class="r3d-layers">
            <label class="chk"><input type="checkbox" data-3dl="showFurn" ${state3d.showFurn ? 'checked' : ''}> Mobiliario</label>
            <label class="chk"><input type="checkbox" data-3dl="showClima" ${state3d.showClima ? 'checked' : ''}> AA / Conductos</label>
            <label class="chk"><input type="checkbox" data-3dl="showElec" ${state3d.showElec ? 'checked' : ''}> Electricidad</label>
            <label class="chk"><input type="checkbox" data-3dl="showFonta" ${state3d.showFonta ? 'checked' : ''}> Fontanería</label>
            <label class="chk"><input type="checkbox" data-3dl="showDomo" ${state3d.showDomo ? 'checked' : ''}> Domótica</label>
            <label class="chk"><input type="checkbox" data-3dl="showTecho" ${state3d.showTecho !== false ? 'checked' : ''}> Por techo</label>
            <label class="chk"><input type="checkbox" data-3dl="showSuelo" ${state3d.showSuelo !== false ? 'checked' : ''}> Por suelo / pared</label>
            <label class="chk"><input type="checkbox" data-3dl="showEmpotrado" ${state3d.showEmpotrado !== false ? 'checked' : ''}> Ver empotradas</label>
            <label class="chk"><input type="checkbox" data-3dl="showLegend" ${state3d.showLegend ? 'checked' : ''}> Leyenda</label>
            <label class="chk"><input type="checkbox" data-3dl="showNotes" ${state3d.showNotes ? 'checked' : ''}> Anotaciones</label>
          </div>
          <div class="r3d-actions">
            <button class="btn sm" id="r3dReset">${icon('rotate', 14)} Reiniciar cámara</button>
            ${editable ? '' : `
            <button class="btn sm" id="r3dSaveDiary">${icon('camera', 14)} Guardar en Diario</button>
            <button class="btn sm" id="r3dPdf">${icon('receipt', 14)} Memoria Técnica (PDF)</button>
            <button class="btn sm primary" id="r3dDownload">${icon('download', 14)} Descargar PNG</button>`}
          </div>
        </div>
        ${editable ? '' : `<div id="rAiPane" style="display:none">
          <div class="grid2" style="margin-bottom:12px">
            <label class="field"><span>Estilo visual</span><select id="aiStyle">
              <option>Moderno cálido (madera clara, tonos neutros, luz natural)</option>
              <option>Nórdico minimalista (blanco roto, roble natural, líneas limpias)</option>
              <option>Mediterráneo luminoso (cal, lino, piedra natural, madera)</option>
              <option>Industrial elegante (microcemento, hierro negro, madera cálida)</option>
              <option>Contemporáneo de lujo (mármol suave, iluminación indirecta LED)</option>
            </select></label>
            <label class="field"><span>Tipo de encuadre</span><select id="aiView">
              <option value="aerial">Vista 3D completa de toda la planta</option>
              <option value="interior">Foto interior de una estancia</option>
            </select></label>
            <label class="field span2" id="aiRoomWrap" style="display:none"><span>Estancia a fotografiar</span><select id="aiRoom">${st.rooms.map((r) => `<option value="${esc(r.name)}">${esc(r.name)}</option>`).join('') || '<option value="">General</option>'}</select></label>
            <label class="field span2"><span>Prompt generado automáticamente (puedes editarlo)</span><textarea id="aiPrompt" rows="4"></textarea></label>
          </div>
          <div class="callout" style="margin-bottom:12px">${icon('hint', 18)}
            <div><b>Opción gratis sin configurar nada:</b> pulsa <i>Descargar vista 3D + Copiar prompt</i> y pégalo directamente en Gemini o ChatGPT.<br>
            <b>Opción automática aquí mismo:</b> pega tu API Key gratuita de <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio (Gemini)</a> y genera el render directamente.</div>
          </div>
          <div class="r3d-actions" style="margin-bottom:14px">
            <button class="btn primary" id="aiCopyPack">${icon('copy', 15)} Descargar vista 3D + Copiar prompt</button>
          </div>
          <div class="ai-key-box">
            <label class="field" style="flex:1"><span>API Key de Google Gemini (opcional, solo se guarda en tu navegador)</span><input type="password" id="aiKey" value="${esc(localStorage.getItem(GEM_KEY) || '')}" placeholder="AIza…"></label>
            <button class="btn" id="aiGenBtn">${icon('image', 15)} Generar render aquí</button>
          </div>
          <div id="aiResult" class="ai-result"></div>
        </div>`}`,
      foot: `<button class="btn" data-modal-close>Cerrar</button>`,
      onOpen(card) {
        const canvas = $('#r3dCanvas', card);
        const draw = () => render3DCanvas(canvas, state3d);
        draw();

        // Barra de edición 3D (solo activa en el modo "Editar 3D")
        const editBar = $('#r3dEditBar', card);
        const renderEdit3dBar = () => {
          if (!editable || !editBar) return;
          const el = state3d.sel3dId ? byId(state3d.sel3dId) : null;
          if (!el) {
            editBar.innerHTML = `<span class="muted small">Toca cualquier mueble o módulo en el 3D para seleccionarlo y editar su posición, altura Z, medidas o color.</span>`;
            return;
          }
          const stf = furn3DStyle(el.kind);
          editBar.innerHTML = `<div class="r3de-head"><b>${esc(el.name || 'Mueble')}</b>${el.locked ? `<span class="muted small">${icon('lock', 12)} Bloqueado</span>` : ''}
              <div class="r3de-presets">
                <button class="chip" data-e3z="0">Suelo (0)</button>
                <button class="chip" data-e3z="90">Encimera (90)</button>
                <button class="chip" data-e3z="145">Colgado (145)</button>
                <button class="chip" data-e3rot="1">${icon('rotate', 12)} 90°</button>
                ${!el.locked ? `<button class="chip danger-txt" data-e3del="1">${icon('trash', 12)} Borrar</button>` : ''}
              </div>
            </div>
            <div class="r3de-grid">
              <label class="pf"><span>X (cm)</span><input type="number" step="5" data-e3f="x" value="${Math.round(el.x)}"></label>
              <label class="pf"><span>Y (cm)</span><input type="number" step="5" data-e3f="y" value="${Math.round(el.y)}"></label>
              <label class="pf"><span>Altura Z</span><input type="number" step="5" data-e3f="z0" value="${Math.round(el.z0 ?? stf.z0 ?? 0)}"></label>
              <label class="pf"><span>Ancho</span><input type="number" step="5" data-e3f="w" value="${Math.round(el.w)}"></label>
              <label class="pf"><span>Fondo</span><input type="number" step="5" data-e3f="h" value="${Math.round(el.h)}"></label>
              <label class="pf"><span>Alto 3D</span><input type="number" step="5" data-e3f="h3d" value="${Math.round(el.h3d || stf.h)}"></label>
              <label class="pf"><span>Color</span><input type="color" data-e3f="frontColor" value="${el.frontColor || stf.c || '#f1ede6'}"></label>
            </div>`;
        };
        if (editable && editBar) {
          renderEdit3dBar();
          editBar.addEventListener('input', (e) => {
            const k = e.target.dataset.e3f; if (!k || !state3d.sel3dId) return;
            const el = byId(state3d.sel3dId); if (!el || el.locked) return;
            el[k] = k === 'frontColor' ? e.target.value : num(e.target.value, el[k] || 0);
            Store.save(); draw(); requestRender();
          });
          editBar.addEventListener('click', (e) => {
            const el = state3d.sel3dId ? byId(state3d.sel3dId) : null; if (!el || el.locked) return;
            const zb = e.target.closest('[data-e3z]');
            if (zb) { el.z0 = +zb.dataset.e3z; Store.save(); renderEdit3dBar(); draw(); requestRender(); return; }
            if (e.target.closest('[data-e3rot]')) { el.angle = ((el.angle || 0) + 90) % 360; Store.save(); draw(); requestRender(); return; }
            if (e.target.closest('[data-e3del]')) {
              pushUndo();
              plan().elements = els().filter((x) => x.id !== el.id);
              state3d.sel3dId = null;
              Store.save(); renderEdit3dBar(); draw(); requestRender();
              toast('Elemento eliminado', 'info');
            }
          });
        }

        // Cambio entre Primera persona y Maqueta 3D (Órbita)
        const dpad = $('#r3dDpad', card);
        const fpJump = $('#r3dFpJumpWrap', card);
        const multiWrap = $('#r3dMultiWrap', card);
        const orbitCtrls = $('#r3dOrbitCtrls', card);
        const hintEl = $('#r3dHint', card);
        const syncCamUI = () => {
          const isFP = state3d.camMode === 'fp';
          dpad.style.display = isFP ? 'grid' : 'none';
          fpJump.style.display = isFP ? 'flex' : 'none';
          if (multiWrap) multiWrap.style.display = !isFP && interiorPlansCount > 1 ? 'flex' : 'none';
          orbitCtrls.style.display = isFP ? 'none' : '';
          hintEl.textContent = isFP
            ? 'Arrastra para mirar · Cruceta o WASD para caminar · Toca interruptores o chinchetas de fotos en la pared'
            : (editable ? 'Toca un mueble para editarlo · Arrastra para rotar 360° e inclinar' : 'Arrastra para rotar 360° · Toca interruptores o chinchetas de fotos');
          draw();
        };
        $('#r3dMultiSel', card)?.addEventListener('change', (e) => {
          state3d.multiFloor = e.target.value;
          draw();
        });
        $('#r3dCamSeg', card).addEventListener('click', (e) => {
          const b = e.target.closest('[data-cam]'); if (!b) return;
          $$('#r3dCamSeg button', card).forEach((x) => x.classList.toggle('active', x === b));
          state3d.camMode = b.dataset.cam;
          syncCamUI();
        });
        const fpRoomSel = $('#r3dFpRoom', card);
        if (fpRoomSel) fpRoomSel.addEventListener('change', (e) => {
          const r = roomsList[+e.target.value];
          if (r) { const c = centroid(r.points); state3d.fpX = c.x; state3d.fpY = c.y; draw(); }
        });
        $('#r3dEyeZ', card).addEventListener('input', (e) => {
          state3d.eyeZ = +e.target.value;
          $('#r3dEyeLbl', card).textContent = `${state3d.eyeZ} cm`;
          draw();
        });

        // Desplazamiento fluido en 1ª persona (mantener pulsado en iPad/táctil o teclas WASD / flechas)
        const moveStep = (dir, speed = 14) => {
          const yr = (state3d.fpYaw * Math.PI) / 180;
          const fx = Math.cos(yr), fy = Math.sin(yr), rx = -fy, ry = fx;
          const ox = state3d.fpX, oy = state3d.fpY;
          let nx = ox, ny = oy;
          if (dir === 'fwd') { nx += fx * speed; ny += fy * speed; }
          else if (dir === 'back') { nx -= fx * speed; ny -= fy * speed; }
          else if (dir === 'right') { nx += rx * speed; ny += ry * speed; }
          else if (dir === 'left') { nx -= rx * speed; ny -= ry * speed; }
          const safe = resolveWalkCollision(nx, ny, ox, oy);
          state3d.fpX = safe.x; state3d.fpY = safe.y;
          draw();
        };
        let holdDir = null, holdRaf = 0;
        const holdLoop = () => {
          if (!holdDir || !card.isConnected) { holdRaf = 0; return; }
          moveStep(holdDir, 8);
          holdRaf = requestAnimationFrame(holdLoop);
        };
        dpad.addEventListener('pointerdown', (e) => {
          const b = e.target.closest('[data-move]'); if (!b) return;
          e.preventDefault();
          holdDir = b.dataset.move;
          if (!holdRaf) holdLoop();
        });
        const stopHold = () => { holdDir = null; };
        window.addEventListener('pointerup', stopHold);
        window.addEventListener('pointercancel', stopHold);
        const onKeyWalk = (e) => {
          if (!card.isConnected) { window.removeEventListener('keydown', onKeyWalk); window.removeEventListener('pointerup', stopHold); window.removeEventListener('pointercancel', stopHold); return; }
          if (state3d.camMode !== 'fp' || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
          const k = e.key.toLowerCase();
          if (k === 'w' || k === 'arrowup') { e.preventDefault(); moveStep('fwd', 22); }
          else if (k === 's' || k === 'arrowdown') { e.preventDefault(); moveStep('back', 22); }
          else if (k === 'a' || k === 'arrowleft') { e.preventDefault(); moveStep('left', 22); }
          else if (k === 'd' || k === 'arrowright') { e.preventDefault(); moveStep('right', 22); }
        };
        window.addEventListener('keydown', onKeyWalk);

        // Rotación táctil / ratón (+ toque para seleccionar mueble solo en modo Editar 3D)
        let dragging = false, lx = 0, ly = 0, moved = false;
        canvas.addEventListener('pointerdown', (e) => { dragging = true; moved = false; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
        canvas.addEventListener('pointermove', (e) => {
          if (!dragging) return;
          const dx = e.clientX - lx, dy = e.clientY - ly;
          if (Math.hypot(dx, dy) > 3) moved = true;
          if (state3d.camMode === 'fp') {
            state3d.fpYaw -= dx * 0.35;
            state3d.fpPitch = clamp(state3d.fpPitch - dy * 0.25, -45, 45);
          } else {
            state3d.yaw += dx * 0.55;
            state3d.pitch = clamp(state3d.pitch + dy * 0.4, 15, 85);
          }
          lx = e.clientX; ly = e.clientY; draw();
        });
        canvas.addEventListener('pointerup', (e) => {
          dragging = false;
          if (!moved) {
            const hit = window.Plan3D ? Plan3D.pick(canvas, e.clientX, e.clientY) : null;
            const hitEl = hit ? byId(hit.id) : null;
            if (hitEl && hitEl.type === 'pin' && (hitEl.photo || hitEl.diaryId)) {
              openPinPhotoModal(hitEl);
              return;
            }
            if (hitEl && hitEl.type === 'sym' && ['interruptor', 'conmutador', 'sensorPres'].includes(hitEl.kind)) {
              toggleSwitchLive(hitEl, els());
              state3d.nightMode = true;
              $('#r3dNightBtn', card)?.classList.add('on');
              draw();
              return;
            }
            if (editable) {
              state3d.sel3dId = hit ? hit.id : null;
              renderEdit3dBar(); draw();
            }
          }
        });
        canvas.addEventListener('pointercancel', () => { dragging = false; });

        $('#r3dCut', card).addEventListener('input', (e) => { state3d.wallCut = num(e.target.value, 0.78); draw(); });
        $('#r3dZoom', card).addEventListener('input', (e) => { state3d.zoom = num(e.target.value, 1); draw(); });
        $('#r3dHideDemo', card).addEventListener('change', (e) => { state3d.hideDemo = e.target.checked; draw(); });
        $$('[data-3dl]', card).forEach((chk) => chk.addEventListener('change', () => {
          const k = chk.dataset['3dl'];
          state3d[k] = chk.checked;
          pui.layers3d = Object.assign(getSaved3DLayers(), { [k]: chk.checked });
          savePui();
          draw();
        }));
        // Animaciones suaves para puertas, garaje, ventanas, persianas y cocina
        const animateProp = (key, target) => {
          const startVal = state3d[key] || 0, t0 = performance.now(), dur = 420;
          const step = (now) => {
            const u = clamp((now - t0) / dur, 0, 1);
            const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
            state3d[key] = startVal + (target - startVal) * ease;
            draw();
            if (u < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        };
        $$('[data-anim]', card).forEach((btn) => btn.addEventListener('click', () => {
          const k = btn.dataset.anim;
          const next = (state3d[k] || 0) < 0.5 ? 1 : 0;
          btn.classList.toggle('on', next === 1);
          animateProp(k, next);
        }));
        $('#r3dNightBtn', card).addEventListener('click', (e) => {
          state3d.nightMode = !state3d.nightMode;
          e.currentTarget.classList.toggle('on', state3d.nightMode);
          draw();
        });
        $('#r3dOpenCge', card).addEventListener('click', () => { Modal.close(); Obra.openTab('electric'); });
        $('#r3dReset', card).addEventListener('click', () => {
          Object.assign(state3d, { yaw: -35, pitch: 42, zoom: 1, wallCut: 0.78, fpX: startPt.x, fpY: startPt.y, fpYaw: 0, fpPitch: -3, eyeZ: 170 });
          $('#r3dCut', card).value = 0.78; $('#r3dZoom', card).value = 1; $('#r3dEyeZ', card).value = 170; $('#r3dEyeLbl', card).textContent = '170 cm';
          draw();
        });
        if (!editable) {
          $('#r3dDownload', card).addEventListener('click', () => {
            canvas.toBlob((blob) => { download(`render-3d-${plan().name.replace(/\s+/g, '_')}.png`, blob); toast('Render 3D descargado', 'success'); }, 'image/png');
          });
          $('#r3dSaveDiary', card).addEventListener('click', async () => {
            const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
            const entryId = uid();
            const ref = typeof PhotoStore !== 'undefined' ? await PhotoStore.savePhoto(dataUrl, 'd_' + entryId) : dataUrl;
            S().diary.unshift({ id: entryId, date: localISO(), phase: 'Render 3D', zone: plan().name, title: `Render 3D · ${plan().name}`, notes: 'Captura 3D generada desde el editor de planos.', photo: ref, created: Date.now() });
            Store.save(); toast('Guardada en Obra → Diario y fotos', 'success');
          });
          $('#r3dPdf', card).addEventListener('click', () => { Modal.close(); openReportModal('trades'); });
        }
        if (editable) return;

        // Tabs 3D / IA
        const refreshPrompt = () => {
          const v = $('#aiView', card).value;
          $('#aiRoomWrap', card).style.display = v === 'interior' ? '' : 'none';
          $('#aiPrompt', card).value = buildRenderPrompt($('#aiStyle', card).value, v, $('#aiRoom', card).value);
        };
        refreshPrompt();
        $('#aiStyle', card).addEventListener('change', refreshPrompt);
        $('#aiView', card).addEventListener('change', refreshPrompt);
        $('#aiRoom', card).addEventListener('change', refreshPrompt);

        $('#r3dSeg', card).addEventListener('click', (e) => {
          const b = e.target.closest('button[data-rt]'); if (!b) return;
          $$('#r3dSeg button', card).forEach((x) => x.classList.toggle('active', x === b));
          $('#r3dPane', card).style.display = b.dataset.rt === 'v3d' ? '' : 'none';
          $('#rAiPane', card).style.display = b.dataset.rt === 'ai' ? '' : 'none';
        });

        $('#aiCopyPack', card).addEventListener('click', async () => {
          draw();
          canvas.toBlob((blob) => download(`plano-3d-${plan().name.replace(/\s+/g, '_')}.png`, blob), 'image/png');
          try { await navigator.clipboard.writeText($('#aiPrompt', card).value); toast('Vista 3D descargada y prompt copiado al portapapeles', 'success'); }
          catch (err) { toast('Vista 3D descargada (copia el prompt del cuadro de texto)', 'info'); }
        });

        $('#aiKey', card).addEventListener('input', (e) => localStorage.setItem(GEM_KEY, e.target.value.trim()));
        $('#aiGenBtn', card).addEventListener('click', async () => {
          const key = ($('#aiKey', card).value || '').trim();
          if (!key) { toast('Introduce primero tu API Key de Google Gemini (o usa el botón de copiar prompt)', 'warn'); return; }
          const btn = $('#aiGenBtn', card), resBox = $('#aiResult', card);
          btn.disabled = true;
          resBox.innerHTML = `<div class="muted small" style="padding:14px 0">Generando render fotorrealista con Gemini… (puede tardar 10–20 segundos)</div>`;
          try {
            draw();
            const b64 = canvas.toDataURL('image/png').split(',')[1];
            const promptTxt = $('#aiPrompt', card).value;
            const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent?key=${encodeURIComponent(key)}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts: [{ text: promptTxt }, { inlineData: { mimeType: 'image/png', data: b64 } }] }],
                generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
              }),
            });
            const data = await resp.json();
            if (!resp.ok) throw new Error(data.error?.message || `HTTP ${resp.status}`);
            const imgPart = (data.candidates?.[0]?.content?.parts || []).find((pt) => pt.inlineData?.data);
            if (!imgPart) throw new Error('El modelo no devolvió imagen. Prueba a usar el botón de descargar vista 3D + copiar prompt.');
            const src = `data:${imgPart.inlineData.mimeType || 'image/png'};base64,${imgPart.inlineData.data}`;
            resBox.innerHTML = `<img src="${src}" alt="Render IA" style="width:100%;border-radius:12px;margin-top:10px;display:block">
              <div class="r3d-actions" style="margin-top:10px">
                <a class="btn sm primary" href="${src}" download="render-ia-${esc(plan().name)}.png">${icon('download', 14)} Descargar render</a>
                <button class="btn sm" id="aiSaveDiary">${icon('camera', 14)} Guardar en Diario de Obra</button>
              </div>`;
            $('#aiSaveDiary', card).addEventListener('click', () => {
              S().diary.unshift({ id: uid(), date: localISO(), phase: 'Render IA', zone: plan().name, title: `Render IA · ${plan().name}`, notes: promptTxt, photo: src, created: Date.now() });
              Store.save(); toast('Render guardado en Obra → Diario y fotos', 'success');
            });
          } catch (err) {
            resBox.innerHTML = `<div class="danger-txt small" style="padding:10px 0">No se pudo generar el render: ${esc(err.message)}</div>`;
          } finally { btn.disabled = false; }
        });
      },
    });
  }

  function openBgModal() {
    const bgi = plan().bgImage;
    Modal.open({
      title: 'Imagen de fondo para calcar',
      body: `<div class="callout" style="margin-bottom:14px">${icon('image', 18)}
          <div>Sube una foto o captura de tu plano real. Luego pulsa <b>Calibrar con 2 puntos</b>, marca los dos extremos de una pared cuya medida conozcas y el plano se ajustará a escala real automáticamente.</div>
        </div>
        <div class="imp-drop" style="margin-bottom:14px">
          <input type="file" id="bgFile" accept="image/*" hidden>
          <button class="btn primary" id="bgPick">${icon('upload', 16)} ${bgi ? 'Cambiar imagen' : 'Subir foto / plano'}</button>
          ${bgi ? `<button class="btn" id="bgCalib">${icon('ruler', 16)} Calibrar con 2 puntos</button><button class="btn danger" id="bgRemove">${icon('trash', 15)} Quitar</button>` : ''}
        </div>
        ${bgi ? `<div class="grid2">
          <label class="field span2"><span>Opacidad (${Math.round((bgi.opacity ?? 0.45) * 100)}%)</span><input type="range" id="bgOp" min="0.05" max="1" step="0.05" value="${bgi.opacity ?? 0.45}"></label>
          <label class="field"><span>Ancho en el plano (cm)</span><input type="number" id="bgW" value="${Math.round(bgi.w || 1000)}"></label>
          <label class="field"><span>Alto en el plano (cm)</span><input type="number" id="bgH" value="${Math.round(bgi.h || 800)}"></label>
          <label class="field"><span>Posición X (cm)</span><input type="number" id="bgX" value="${Math.round(bgi.x || 0)}"></label>
          <label class="field"><span>Posición Y (cm)</span><input type="number" id="bgY" value="${Math.round(bgi.y || 0)}"></label>
        </div>` : '<p class="muted small">No hay ninguna imagen de fondo cargada en este plano.</p>'}`,
      foot: `<button class="btn" data-modal-close>Cerrar</button>`,
      onOpen(card) {
        const fileInp = $('#bgFile', card);
        $('#bgPick', card).addEventListener('click', () => fileInp.click());
        fileInp.addEventListener('change', () => {
          const f = fileInp.files[0]; if (!f) return;
          const img = new Image();
          const url = URL.createObjectURL(f);
          img.onload = () => {
            const maxDim = 1600;
            const sc = Math.min(1, maxDim / Math.max(img.width, img.height));
            const c = document.createElement('canvas');
            c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            URL.revokeObjectURL(url);
            const ratio = c.height / c.width;
            plan().bgImage = { src: c.toDataURL('image/jpeg', 0.78), x: 0, y: 0, w: 1000, h: Math.round(1000 * ratio), opacity: 0.45 };
            Store.save(); syncTop(); requestRender(); fit();
            Modal.close(); openBgModal();
            toast('Imagen cargada. Ahora puedes calibrarla con 2 puntos.', 'success');
          };
          img.src = url;
        });
        const calBtn = $('#bgCalib', card);
        if (calBtn) calBtn.addEventListener('click', () => {
          calib = { a: null };
          Modal.close();
          toast('Haz clic en el primer punto de una pared con medida conocida', 'info');
        });
        const remBtn = $('#bgRemove', card);
        if (remBtn) remBtn.addEventListener('click', () => {
          plan().bgImage = null; Store.save(); syncTop(); requestRender(); Modal.close(); toast('Imagen de fondo eliminada');
        });
        const upd = () => {
          if (!plan().bgImage) return;
          plan().bgImage.opacity = num($('#bgOp', card).value, 0.45);
          plan().bgImage.w = Math.max(50, num($('#bgW', card).value, 1000));
          plan().bgImage.h = Math.max(50, num($('#bgH', card).value, 800));
          plan().bgImage.x = num($('#bgX', card).value, 0);
          plan().bgImage.y = num($('#bgY', card).value, 0);
          Store.save(); requestRender();
        };
        ['bgOp', 'bgW', 'bgH', 'bgX', 'bgY'].forEach((id) => { const el = $('#' + id, card); if (el) el.addEventListener('input', upd); });
      },
    });
  }

  function openCompareModal() {
    const others = S().plans.filter((p) => p.id !== plan().id);
    Modal.open({
      title: 'Comparar Antes / Después',
      body: others.length ? `
        <p class="muted" style="margin-top:0">Superpone otro plano en semitransparencia debajo del plano actual para ver qué muros y distribuciones cambian.</p>
        <div class="grid2">
          <label class="field span2"><span>Plano de referencia</span><select id="cmpSel">
            <option value="">— Sin comparar (desactivado) —</option>
            ${others.map((p) => `<option value="${p.id}" ${p.id === compareId ? 'selected' : ''}>${esc((p.level ? p.level + ' · ' : '') + p.name)}</option>`).join('')}
          </select></label>
          <label class="field span2"><span>Opacidad del plano de referencia</span><input type="range" id="cmpOp" min="0.1" max="0.9" step="0.05" value="${compareOpacity}"></label>
        </div>`
        : '<p class="muted">Necesitas al menos 2 planos (p. ej. duplica el actual para crear <i>Estado actual</i> y <i>Propuesta</i>).</p>',
      foot: `<button class="btn primary" data-modal-close>Listo</button>`,
      onOpen(card) {
        const s = $('#cmpSel', card), op = $('#cmpOp', card);
        if (s) s.addEventListener('change', () => { compareId = s.value || null; syncTop(); requestRender(); });
        if (op) op.addEventListener('input', () => { compareOpacity = num(op.value, 0.35); requestRender(); });
      },
    });
  }

  /* ---------- Memoria Técnica / Informe de Planos en PDF ---------- */
  function buildPlanSVGForReport(p, layerPreset, autoDims = true) {
    const list = p.elements || [], b = bbox(list);
    const th = THEMES.paper;
    if (!b) return `<div style="padding:40px;text-align:center;color:#64748b">Plano sin elementos</div>`;
    const bw = Math.max(b.x2 - b.x1, 100), bh = Math.max(b.y2 - b.y1, 100);
    const s = clamp(1200 / Math.max(bw, bh), 0.35, 4);
    const pad = 45, W = Math.ceil(bw * s + pad * 2), H = Math.ceil(bh * s + pad * 2);
    const L = Object.assign({}, DEF_LAYERS, layerPreset || {});
    const inner = renderElements(list, s, th, L, autoDims).replace(/ data-id="[^"]*"/g, '');
    const cands = [50, 100, 200, 500, 1000], sbl = cands.find((c) => c * s >= 100) || 500;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="width:100%;height:100%;max-height:100%;display:block" font-family="Inter, Segoe UI, Arial, sans-serif">
      <rect width="${W}" height="${H}" fill="#ffffff"/>
      <g transform="translate(${pad - b.x1 * s} ${pad - b.y1 * s}) scale(${s})">${inner}</g>
      <g transform="translate(${W - pad - sbl * s} ${H - 24})"><rect width="${sbl * s}" height="6" fill="#1e293b"/><rect width="${(sbl * s) / 2}" height="6" fill="#fff" stroke="#1e293b"/><text x="${(sbl * s) / 2}" y="18" font-size="11" font-weight="700" text-anchor="middle" fill="#1e293b">Escala: ${sbl / 100} m</text></g>
    </svg>`;
  }

  function buildLegendForPlan(p, layers) {
    const items = [];
    const list = p.elements || [];
    if (layers.walls) {
      if (list.some((e) => e.type === 'wall' && (!e.status || e.status === 'existente'))) items.push(['#555c68', 'Muro existente']);
      if (list.some((e) => e.type === 'wall' && e.status === 'nuevo')) items.push(['#e8590c', 'Muro nuevo']);
      if (list.some((e) => e.type === 'wall' && e.status === 'demoler')) items.push(['#d4a000', 'Muro a demoler']);
    }
    const usedDucts = new Set(list.filter((e) => e.type === 'duct' && layerOn(e, layers)).map((e) => e.kind));
    usedDucts.forEach((k) => { const dk = DUCT_KINDS[k]; if (dk) items.push([dk.color, dk.label]); });
    const usedSyms = new Set(list.filter((e) => e.type === 'sym' && layerOn(e, layers)).map((e) => e.kind));
    usedSyms.forEach((k) => { const d = SYMBOLS[k]; if (d) items.push([SYM_GROUPS[d.group].color, `${d.g || '•'} · ${d.label}`]); });
    if (!items.length) return '';
    return `<div class="rep-legend">${items.map(([c, l]) => `<span><i style="background:${c}"></i>${esc(l)}</span>`).join('')}</div>`;
  }

  function buildTradeNotesForPlan(p, tradeKey) {
    const list = p.elements || [];
    if (tradeKey === 'alba') {
      const st = stats(p);
      const wallTxt = Object.entries(st.walls).map(([k, v]) => `<b>${esc(WALL_STATUS[k] || k)}:</b> ${fmtNum(v.len)} m (${fmtNum(v.area)} m²)`).join(' · ') || 'Sin muros';
      return `<div class="rep-trade-bar"><span><b>REPLANTEO Y ALBAÑILERÍA:</b> Cotas expresadas en medida interior útil (luz libre).</span><span>${wallTxt}</span><span>Carpintería: <b>${st.doors}</b> pta · <b>${st.windows}</b> vent</span></div>`;
    }
    if (tradeKey === 'elec') {
      const heights = [];
      const seen = new Set();
      list.filter((e) => e.type === 'sym' && (SYMBOLS[e.kind]?.group === 'elec')).forEach((y) => {
        const key = `${y.kind}:${Math.round(y.height ?? SYMBOLS[y.kind].h ?? 0)}`;
        if (seen.has(key)) return;
        seen.add(key);
        heights.push(`${esc(SYMBOLS[y.kind].label)}: <b>h=${Math.round(y.height ?? SYMBOLS[y.kind].h ?? 0)} cm</b>`);
      });
      const cirCount = {};
      list.filter((e) => e.type === 'sym' || e.type === 'furn').forEach((e) => {
        const cid = Obra.inferCircuitId(e);
        if (cid) cirCount[cid] = (cirCount[cid] || 0) + 1;
      });
      const cirStr = Object.entries(cirCount).map(([cid, n]) => {
        const c = (S().electrical?.circuits || []).find((x) => x.id === cid);
        return `<b>${esc(c ? c.code : cid.toUpperCase())}</b> (${n} ptos)`;
      }).join(' · ');
      return `<div class="rep-trade-bar"><span><b>ALTURAS MECANISMOS:</b> ${heights.slice(0, 6).join(' · ') || 'Estándar'}</span>${cirStr ? `<span><b>CIRCUITOS CGE:</b> ${cirStr}</span>` : ''}</div>`;
    }
    if (tradeKey === 'fonta') {
      const items = [];
      const seen = new Set();
      list.filter((e) => e.type === 'sym' && SYMBOLS[e.kind]?.group === 'fonta').forEach((y) => {
        const key = `${y.kind}:${Math.round(y.height ?? SYMBOLS[y.kind].h ?? 0)}`;
        if (seen.has(key)) return;
        seen.add(key);
        items.push(`${esc(SYMBOLS[y.kind].label)}: <b>h=${Math.round(y.height ?? SYMBOLS[y.kind].h ?? 0)} cm</b>`);
      });
      return `<div class="rep-trade-bar"><span><b>FONTANERÍA Y SANEAMIENTO:</b> ${items.join(' · ') || 'Respetar pendientes mínimas ≥ 1,5% hacia bajantes'}</span></div>`;
    }
    if (tradeKey === 'clima') {
      return `<div class="rep-trade-bar"><span><b>CLIMATIZACIÓN Y DOMÓTICA:</b> Conductos por falso techo registrable · Retorno libre e impulsión aislada</span></div>`;
    }
    return '';
  }

  function openReportModal(presetMode = 'trades') {
    const plans = S().plans || [];
    const isTrade = presetMode === 'trades';
    Modal.open({
      title: 'Exportar Pack de Planos PDF por Gremios / Memoria Técnica',
      wide: true,
      body: `<div class="callout" style="margin-bottom:12px">${icon('hammer', 18)}
          <div>Elige un <b>Pack rápido por gremio</b> en un clic para entregar a cada profesional solo su plano limpio con cajetín, escala, leyenda y cuadro de alturas/mediciones:</div>
        </div>
        <div class="chips" id="repQuickPresets" style="margin-bottom:14px">
          <button type="button" class="chip ${isTrade ? 'on' : ''}" data-rpreset="all_trades">${icon('layers', 13)} Pack Obra por Gremios (4 láminas)</button>
          <button type="button" class="chip" data-rpreset="alba">${icon('wall', 13)} Solo Albañilería y Cotas</button>
          <button type="button" class="chip" data-rpreset="elec">${icon('bolt', 13)} Solo Electricidad y Luces</button>
          <button type="button" class="chip" data-rpreset="fonta_clima">${icon('drop', 13)} Solo Fontanería y Clima</button>
          <button type="button" class="chip ${!isTrade ? 'on' : ''}" data-rpreset="full">${icon('file', 13)} Memoria completa + 3D</button>
        </div>
        <div class="grid2" style="margin-bottom:14px">
          <label class="field"><span>Formato de página</span><select id="repSize">
            <option value="A4 landscape">A4 Horizontal (recomendado para planos)</option>
            <option value="A3 landscape">A3 Horizontal (plano grande de obra)</option>
            <option value="A4 portrait">A4 Vertical (formato memoria)</option>
          </select></label>
          <label class="field"><span>Título del documento</span><input id="repTitle" value="${esc((isTrade ? 'Planos de Obra por Gremios · ' : 'Memoria Técnica · ') + (S().project.name || 'Mi Reforma'))}"></label>
        </div>
        <div class="rep-sec">
          <b>Plantas a incluir</b>
          <div class="rep-chks">${plans.map((p) => `<label class="chk"><input type="checkbox" data-rp="${p.id}" ${(p.elements || []).length > 0 || p.id === plan().id ? 'checked' : ''}> ${esc((p.level ? p.level + ' · ' : '') + p.name)} <small class="muted">(${(p.elements || []).length} elem.)</small></label>`).join('')}</div>
        </div>
        <div class="rep-sec">
          <b>Láminas separadas por especialidad</b>
          <div class="rep-chks">
            <label class="chk"><input type="checkbox" id="rvAlba" checked> <b>1. Albañilería, Demoliciones y Replanteo Acotado</b> (sin muebles)</label>
            <label class="chk"><input type="checkbox" id="rv2d" ${!isTrade ? 'checked' : ''}> Distribución amueblada acotada (2D)</label>
            <label class="chk"><input type="checkbox" id="rvElec" checked> <b>2. Electricidad, Iluminación y Encendidos</b> (con curvas de llaves y CGE)</label>
            <label class="chk"><input type="checkbox" id="rvFonta" checked> <b>3. Fontanería, Agua AF/AC y Saneamiento</b></label>
            <label class="chk"><input type="checkbox" id="rvClima" checked> <b>4. Climatización, Conductos y Domótica</b></label>
            <label class="chk"><input type="checkbox" id="rv3d" ${!isTrade ? 'checked' : ''}> Vista 3D isométrica de apoyo</label>
          </div>
        </div>
        <div class="rep-sec">
          <b>Detalles y anexos técnicos</b>
          <div class="rep-chks">
            <label class="chk"><input type="checkbox" id="raCover" checked> Portada e índice de láminas</label>
            <label class="chk"><input type="checkbox" id="raLegend" checked> Leyenda técnica y barra de alturas por gremio</label>
            <label class="chk"><input type="checkbox" id="raMeasures" checked> Cuadro de superficies útiles, rodapié neto y m² netos de paredes</label>
            <label class="chk"><input type="checkbox" id="raForceEmpty"> Generar lámina aunque la planta aún no tenga símbolos de ese gremio</label>
          </div>
        </div>`,
      foot: `<button class="btn" data-modal-close>Cancelar</button><button class="btn primary" id="repGenBtn">${icon('download', 16)} Generar PDF por Gremios / Imprimir</button>`,
      onOpen(card) {
        $('#repQuickPresets', card).addEventListener('click', (e) => {
          const b = e.target.closest('[data-rpreset]'); if (!b) return;
          $$('#repQuickPresets .chip', card).forEach((x) => x.classList.toggle('active', x === b));
          $$('#repQuickPresets .chip', card).forEach((x) => x.classList.toggle('on', x === b));
          const pr = b.dataset.rpreset;
          const setC = (id, v) => { const el = $('#' + id, card); if (el) el.checked = v; };
          const pname = S().project.name || 'Mi Reforma';
          if (pr === 'all_trades') {
            setC('rvAlba', true); setC('rv2d', false); setC('rvElec', true); setC('rvFonta', true); setC('rvClima', true); setC('rv3d', false); setC('raMeasures', true);
            $('#repTitle', card).value = `Pack de Planos por Gremios · ${pname}`;
          } else if (pr === 'alba') {
            setC('rvAlba', true); setC('rv2d', true); setC('rvElec', false); setC('rvFonta', false); setC('rvClima', false); setC('rv3d', false); setC('raMeasures', true);
            $('#repTitle', card).value = `Plano de Albañilería y Replanteo · ${pname}`;
          } else if (pr === 'elec') {
            setC('rvAlba', false); setC('rv2d', false); setC('rvElec', true); setC('rvFonta', false); setC('rvClima', false); setC('rv3d', false); setC('raForceEmpty', true);
            $('#repTitle', card).value = `Plano de Electricidad e Iluminación · ${pname}`;
          } else if (pr === 'fonta_clima') {
            setC('rvAlba', false); setC('rv2d', false); setC('rvElec', false); setC('rvFonta', true); setC('rvClima', true); setC('rv3d', false); setC('raForceEmpty', true);
            $('#repTitle', card).value = `Planos de Fontanería y Climatización · ${pname}`;
          } else {
            setC('rvAlba', true); setC('rv2d', true); setC('rvElec', true); setC('rvFonta', true); setC('rvClima', true); setC('rv3d', true); setC('raMeasures', true);
            $('#repTitle', card).value = `Memoria Técnica Completa · ${pname}`;
          }
        });
        $('#repGenBtn', card).addEventListener('click', () => {
          const selIds = $$('[data-rp]:checked', card).map((c) => c.dataset.rp);
          if (!selIds.length) { toast('Selecciona al menos una planta', 'warn'); return; }
          const opts = {
            pageSize: $('#repSize', card).value,
            title: $('#repTitle', card).value.trim() || 'Planos de Obra',
            planIds: selIds,
            vAlba: $('#rvAlba', card).checked,
            v2d: $('#rv2d', card).checked,
            v3d: $('#rv3d', card).checked,
            vClima: $('#rvClima', card).checked,
            vElec: $('#rvElec', card).checked,
            vFonta: $('#rvFonta', card).checked,
            vDomo: $('#rvClima', card).checked,
            forceEmpty: $('#raForceEmpty', card).checked,
            cover: $('#raCover', card).checked,
            legend: $('#raLegend', card).checked,
            measures: $('#raMeasures', card).checked,
            notes3d: true,
          };
          Modal.close();
          generateTechnicalReport(opts);
        });
      },
    });
  }

  function generateTechnicalReport(opts) {
    const P = S().project;
    const selPlans = S().plans.filter((p) => opts.planIds.includes(p.id));
    const sheets = [];
    const hasGroup = (p, g) => p.elements.some((e) => (e.type === 'sym' && (SYMBOLS[e.kind] || {}).group === g) || (e.type === 'duct' && (DUCT_KINDS[e.kind] || {}).group === g));

    selPlans.forEach((p) => {
      const st = stats(p);
      if (opts.vAlba) {
        const albaLayers = Object.assign({}, DEF_LAYERS, { grid: false, rooms: true, walls: true, openings: true, furn: false, elec: false, fonta: false, clima: false, domo: false, dims: true, text: true, pins: false, sketch: false });
        sheets.push({
          plan: p, st,
          spec: '01 · Albañilería, Demoliciones y Cotas Interiores',
          content: buildPlanSVGForReport(p, albaLayers, true),
          legend: opts.legend ? (buildTradeNotesForPlan(p, 'alba') + buildLegendForPlan(p, albaLayers)) : '',
        });
      }
      if (opts.v2d) {
        const layers = Object.assign({}, DEF_LAYERS, VIEW_PRESETS.distribucion.layers, { grid: false });
        sheets.push({ plan: p, st, spec: 'Distribución y Mobiliario (2D acotado)', content: buildPlanSVGForReport(p, layers, true), legend: opts.legend ? buildLegendForPlan(p, layers) : '' });
      }
      if (opts.vElec && (opts.forceEmpty || hasGroup(p, 'elec'))) {
        const layers = Object.assign({}, DEF_LAYERS, VIEW_PRESETS.elec.layers, { grid: false });
        sheets.push({
          plan: p, st,
          spec: '02 · Electricidad, Encendidos y Cuadro CGE',
          content: buildPlanSVGForReport(p, layers, true),
          legend: opts.legend ? (buildTradeNotesForPlan(p, 'elec') + buildLegendForPlan(p, layers)) : '',
        });
      }
      if (opts.vFonta && (opts.forceEmpty || hasGroup(p, 'fonta'))) {
        const layers = Object.assign({}, DEF_LAYERS, VIEW_PRESETS.fonta.layers, { grid: false });
        sheets.push({
          plan: p, st,
          spec: '03 · Fontanería, Agua AF/AC y Saneamiento',
          content: buildPlanSVGForReport(p, layers, true),
          legend: opts.legend ? (buildTradeNotesForPlan(p, 'fonta') + buildLegendForPlan(p, layers)) : '',
        });
      }
      if (opts.vClima && (opts.forceEmpty || hasGroup(p, 'clima') || hasGroup(p, 'domo'))) {
        const layers = Object.assign({}, DEF_LAYERS, VIEW_PRESETS.clima.layers, { domo: true, grid: false });
        sheets.push({
          plan: p, st,
          spec: '04 · Climatización, Conductos y Domótica',
          content: buildPlanSVGForReport(p, layers, true),
          legend: opts.legend ? (buildTradeNotesForPlan(p, 'clima') + buildLegendForPlan(p, layers)) : '',
        });
      }
      if (opts.v3d) {
        const c = document.createElement('canvas'); c.width = 1400; c.height = 820;
        const savedL = getSaved3DLayers();
        render3DCanvas(c, Object.assign({ yaw: -35, pitch: 42, zoom: 1, wallCut: 0.78, hideDemo: true }, savedL, { showLegend: opts.legend, showNotes: opts.notes3d }), p);
        sheets.push({ plan: p, st, spec: 'Perspectiva 3D Isométrica', content: `<img src="${c.toDataURL('image/png')}" style="width:100%;height:100%;object-fit:contain;display:block">`, legend: '' });
      }
    });

    const totalArea = selPlans.reduce((a, p) => a + stats(p).area, 0);
    const todayStr = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

    const coverHTML = opts.cover ? `<section class="page cover">
      <div class="cov-bar"></div>
      <div class="cov-top"><span>DOCUMENTACIÓN TÉCNICA DE OBRA POR GREMIOS</span><span>${todayStr}</span></div>
      <h1>${esc(opts.title)}</h1>
      <p class="cov-sub">${esc(P.address || 'Planos acotados por especialidad y cuadro neto de mediciones')}</p>
      <div class="cov-kpis">
        <div><span>Superficie útil total</span><b>${fmtNum(totalArea)} m²</b></div>
        <div><span>Plantas incluidas</span><b>${selPlans.length}</b></div>
        <div><span>Total láminas</span><b>${sheets.length}</b></div>
        <div><span>Presupuesto</span><b>${P.budget ? fmtMoney(P.budget) : '—'}</b></div>
      </div>
      <h3>Índice de láminas por gremio</h3>
      <table class="rep-tbl"><thead><tr><th>Nº</th><th>Planta / Plano</th><th>Tipo</th><th>Gremio / Especialidad</th><th class="num">Sup. útil</th></tr></thead><tbody>
        ${sheets.map((sh, i) => `<tr><td><b>${String(i + 1).padStart(2, '0')}</b></td><td>${esc((sh.plan.level ? sh.plan.level + ' · ' : '') + sh.plan.name)}</td><td>${sh.plan.scope === 'exterior' ? 'Exterior' : 'Interior'}</td><td>${esc(sh.spec)}</td><td class="num">${fmtNum(sh.st.area)} m²</td></tr>`).join('')}
      </tbody></table>
    </section>` : '';

    const sheetsHTML = sheets.map((sh, i) => `<section class="page sheet">
      <div class="sheet-body">${sh.content}</div>
      ${sh.legend}
      <footer class="cajetin">
        <div><span>PROYECTO</span><b>${esc(P.name || 'Mi Reforma')}</b></div>
        <div><span>PLANO / PLANTA</span><b>${esc((sh.plan.level ? sh.plan.level + ' · ' : '') + sh.plan.name)}</b></div>
        <div><span>GREMIO / LÁMINA</span><b>${esc(sh.spec)}</b></div>
        <div><span>SUPERFICIE</span><b>${fmtNum(sh.st.area)} m²</b></div>
        <div><span>FECHA</span><b>${new Date().toLocaleDateString('es-ES')}</b></div>
        <div class="num-box"><span>HOJA</span><b>${String(i + 1).padStart(2, '0')} / ${String(sheets.length).padStart(2, '0')}</b></div>
      </footer>
    </section>`).join('');

    const measuresHTML = opts.measures ? `<section class="page measures">
      <h2>Anexo · Cuadro neto de superficies, rodapiés, paramentos e instalaciones</h2>
      ${selPlans.map((p) => {
        const st = stats(p);
        const ducts = {};
        p.elements.filter((e) => e.type === 'duct').forEach((d) => { const k = d.kind || 'impulsion'; ducts[k] = (ducts[k] || 0) + wlen(d) / 100; });
        return `<div class="mblock">
          <h3>${esc((p.level ? p.level + ' · ' : '') + p.name)} <small>(${p.scope === 'exterior' ? 'Exterior' : 'Interior'} · ${fmtNum(st.area)} m² útiles)</small></h3>
          ${st.rooms.length ? `<table class="rep-tbl"><thead><tr><th>Estancia</th><th class="num">Útil (m²)</th><th class="num">Suelo +10%</th><th class="num">Rodapié neto (m)</th><th class="num">Paredes netas (m²)</th><th>Acabado suelo</th></tr></thead><tbody>
            ${st.rooms.map((r) => `<tr><td><b>${esc(r.name)}</b></td><td class="num">${fmtNum(r.area)}</td><td class="num">${fmtNum(r.area * 1.1)}</td><td class="num">${fmtNum(r.skirtingNet ?? r.perim)}</td><td class="num">${fmtNum(r.wallsNet ?? (r.perim * (r.ceiling / 100)))}</td><td>${esc(r.floor || '—')}</td></tr>`).join('')}
          </tbody></table>` : ''}
          <div class="m-mini">
            <div><b>Albañilería (muros):</b> ${Object.entries(st.walls).map(([k, v]) => `${WALL_STATUS[k] || k}: ${fmtNum(v.len)} m (${fmtNum(v.area)} m²)`).join(' · ') || '—'}</div>
            <div><b>Carpintería:</b> ${st.doors} puertas · ${st.windows} ventanas · ${st.furn} muebles/elementos</div>
            ${Object.keys(st.syms).length ? `<div><b>Mecanismos y tomas:</b> ${Object.entries(st.syms).map(([k, n]) => `${(SYMBOLS[k] || { label: k }).label}: ${n}`).join(' · ')}</div>` : ''}
            ${Object.keys(ducts).length ? `<div><b>Conductos / Tuberías (+0% neto):</b> ${Object.entries(ducts).map(([k, m]) => `${(DUCT_KINDS[k] || { label: k }).label}: ${fmtNum(m)} m`).join(' · ')}</div>` : ''}
          </div>
        </div>`;
      }).join('')}
    </section>` : '';

    const docHTML = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(opts.title)}</title>
      <style>
        @page { size: ${opts.pageSize}; margin: 10mm; }
        * { box-sizing: border-box; }
        body { margin: 0; font-family: Inter, Segoe UI, Arial, sans-serif; color: #0f172a; font-size: 12px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .page { page-break-after: always; break-after: page; display: flex; flex-direction: column; min-height: 94vh; }
        .page:last-child { page-break-after: auto; break-after: auto; }
        .cover { padding: 14mm 10mm; }
        .cov-bar { height: 6px; width: 90px; background: #f97316; border-radius: 3px; margin-bottom: 18px; }
        .cov-top { display: flex; justify-content: space-between; font-size: 11px; font-weight: 700; letter-spacing: .08em; color: #64748b; margin-bottom: 10px; }
        .cover h1 { font-size: 32px; margin: 0 0 8px; letter-spacing: -.02em; }
        .cov-sub { font-size: 15px; color: #475569; margin: 0 0 24px; }
        .cov-kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
        .cov-kpis div { padding: 12px 14px; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; }
        .cov-kpis span { display: block; font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700; }
        .cov-kpis b { font-size: 18px; }
        .sheet { border: 1.5px solid #1e293b; padding: 6mm; height: 95vh; }
        .sheet-body { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; overflow: hidden; }
        .rep-trade-bar { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 16px; padding: 5px 8px; border-top: 1px solid #cbd5e1; background: #f8fafc; font-size: 10px; color: #0f172a; }
        .rep-legend { display: flex; flex-wrap: wrap; gap: 6px 14px; padding: 6px 8px; border-top: 1px solid #cbd5e1; font-size: 10.5px; color: #334155; }
        .rep-legend span { display: inline-flex; align-items: center; gap: 5px; }
        .rep-legend i { width: 10px; height: 10px; border-radius: 2px; display: inline-block; }
        .cajetin { display: grid; grid-template-columns: 1.3fr 1.5fr 1.4fr .8fr .8fr .7fr; border: 1.5px solid #1e293b; margin-top: 4px; background: #f8fafc; }
        .cajetin div { padding: 5px 8px; border-right: 1px solid #cbd5e1; }
        .cajetin div:last-child { border-right: 0; }
        .cajetin span { display: block; font-size: 8.5px; font-weight: 700; color: #64748b; letter-spacing: .04em; }
        .cajetin b { font-size: 11px; }
        .cajetin .num-box { background: #0f172a; color: #fff; text-align: center; }
        .cajetin .num-box span { color: #94a3b8; }
        .measures { padding: 4mm 2mm; }
        .measures h2 { margin: 0 0 12px; font-size: 18px; border-bottom: 2px solid #f97316; padding-bottom: 6px; }
        .mblock { margin-bottom: 16px; break-inside: avoid; }
        .mblock h3 { margin: 0 0 6px; font-size: 14px; }
        .mblock h3 small { color: #64748b; font-weight: 500; }
        .rep-tbl { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 8px; }
        .rep-tbl th, .rep-tbl td { padding: 6px 8px; border: 1px solid #cbd5e1; text-align: left; }
        .rep-tbl th { background: #f1f5f9; font-size: 10px; text-transform: uppercase; color: #475569; }
        .rep-tbl .num { text-align: right; font-variant-numeric: tabular-nums; }
        .m-mini { display: flex; flex-direction: column; gap: 4px; font-size: 11px; color: #334155; padding: 8px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; }
        .noprint { position: fixed; top: 10px; right: 10px; z-index: 99; display: flex; gap: 8px; }
        .noprint button { padding: 8px 14px; border-radius: 8px; border: 0; background: #f97316; color: #fff; font-weight: 700; cursor: pointer; }
        @media print { .noprint { display: none !important; } }
      </style></head><body>
      <div class="noprint"><button onclick="window.print()">Guardar PDF / Imprimir</button></div>
      ${coverHTML}${sheetsHTML}${measuresHTML}
      <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 350); };<\/script>
      </body></html>`;

    const win = window.open('', '_blank');
    if (win) {
      win.document.open(); win.document.write(docHTML); win.document.close();
    } else {
      // Fallback si el navegador móvil bloquea popups: descarga como HTML imprimible
      download(`memoria-tecnica-${localISO()}.html`, docHTML, 'text/html;charset=utf-8');
      toast('Popup bloqueado: se descargó el informe HTML (ábrelo e imprime como PDF)', 'info');
    }
  }

  function openPlanModal(duplicate) {
    const cur = plan();
    const defName = duplicate ? cur.name + ' (copia)' : 'Planta ' + (S().plans.length + 1);
    const defScope = duplicate ? (cur.scope || 'interior') : 'interior';
    const defLevel = duplicate ? (cur.level || 'Planta baja') : 'Planta 1';
    Modal.open({
      title: duplicate ? 'Duplicar plano' : 'Nuevo plano',
      body: `<form id="planForm" class="grid2">
        <label class="field span2"><span>Nombre del plano</span><input name="name" value="${esc(defName)}" placeholder="Ej. Planta 1 – Propuesta, Fachada, Jardín…" required></label>
        <label class="field"><span>Tipo de plano</span><select name="scope">
          <option value="interior" ${defScope !== 'exterior' ? 'selected' : ''}>Interior</option>
          <option value="exterior" ${defScope === 'exterior' ? 'selected' : ''}>Exterior</option>
        </select></label>
        <label class="field"><span>Planta / zona</span><input name="level" list="modalLevelList" value="${esc(defLevel)}" placeholder="Ej. Planta baja, Parcela…"><datalist id="modalLevelList">${PLAN_LEVELS.map((l) => `<option value="${esc(l)}">`).join('')}</datalist></label>
      </form>`,
      foot: `<button class="btn" data-modal-close>Cancelar</button><button class="btn primary" id="planCreateBtn">${icon('check', 16)} ${duplicate ? 'Duplicar' : 'Crear plano'}</button>`,
      onOpen(card) {
        const form = $('#planForm', card);
        const scopeSel = form.querySelector('[name="scope"]');
        const levelInp = form.querySelector('[name="level"]');
        scopeSel.addEventListener('change', () => {
          if (scopeSel.value === 'exterior' && /^Planta\b/i.test(levelInp.value)) levelInp.value = 'Parcela / Exterior';
          else if (scopeSel.value === 'interior' && /exterior|parcela/i.test(levelInp.value)) levelInp.value = 'Planta baja';
        });
        const submit = () => {
          if (!form.reportValidity()) return;
          const fd = new FormData(form);
          const p = {
            id: uid(),
            name: String(fd.get('name') || '').trim() || 'Plano',
            scope: String(fd.get('scope') || 'interior'),
            level: String(fd.get('level') || '').trim() || (fd.get('scope') === 'exterior' ? 'Parcela / Exterior' : 'Planta baja'),
            elements: duplicate ? clone(els()) : [],
          };
          S().plans.push(p);
          Modal.close();
          switchPlan(p.id, true);
          toast(duplicate ? 'Plano duplicado' : 'Plano creado', 'success');
        };
        $('#planCreateBtn', card).addEventListener('click', submit);
        form.addEventListener('submit', (ev) => { ev.preventDefault(); submit(); });
      },
    });
  }

  function getPlanAnchors(list = []) {
    const pts = [];
    const add = (x, y) => {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      if (!pts.some((p) => Math.hypot(p.x - x, p.y - y) < 0.6)) pts.push({ x: r1(x), y: r1(y) });
    };
    // Priorizar bajantes, pilares y escaleras primero (elementos estructurales verticales entre plantas)
    list.forEach((e) => {
      if (e.type === 'sym' && (SYMBOLS[e.kind]?.riser || SYMBOLS[e.kind]?.manhole)) add(e.x, e.y);
      else if (e.type === 'furn' && (e.kind === 'bajante' || e.kind === 'pilar' || e.kind === 'escalera')) {
        add(e.x, e.y);
        const hw = (e.w || 40) / 2, hh = (e.h || 40) / 2, a = e.angle || 0;
        [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].forEach(([lx, ly]) => {
          const rp = rotPt(lx, ly, a);
          add(e.x + rp.x, e.y + rp.y);
        });
      }
    });
    list.forEach((e) => {
      if (pts.length >= 260) return;
      if (e.type === 'wall' && e.status !== 'demoler') { add(e.x1, e.y1); add(e.x2, e.y2); }
    });
    return pts;
  }

  function snapToPlanAnchors(pt, list = []) {
    const anchors = getPlanAnchors(list);
    let best = null, bd = 26 / view.s;
    anchors.forEach((a) => {
      const d = Math.hypot(pt.x - a.x, pt.y - a.y);
      if (d < bd) { bd = d; best = { x: a.x, y: a.y }; }
    });
    return best || { x: r1(pt.x), y: r1(pt.y) };
  }

  function findBestFloorSnap(dxRaw, dyRaw, curAnchors, refAnchors) {
    let best = null, bd = 15 / view.s;
    for (let i = 0; i < curAnchors.length; i++) {
      const a = curAnchors[i];
      const tx = a.x + dxRaw, ty = a.y + dyRaw;
      for (let j = 0; j < refAnchors.length; j++) {
        const b = refAnchors[j];
        const d = Math.hypot(tx - b.x, ty - b.y);
        if (d < bd) {
          bd = d;
          best = { dx: r1(b.x - a.x), dy: r1(b.y - a.y), match: { x: b.x, y: b.y } };
        }
      }
    }
    return best;
  }

  function applyWholePlanOffset(targetList, origList, dx, dy, origBg = null) {
    const mapOrig = new Map(origList.map((x) => [x.id, x]));
    targetList.forEach((el) => {
      const o = mapOrig.get(el.id);
      if (!o) return;
      if (el.type === 'wall' || el.type === 'dim' || el.type === 'duct') {
        el.x1 = r1(o.x1 + dx); el.y1 = r1(o.y1 + dy);
        el.x2 = r1(o.x2 + dx); el.y2 = r1(o.y2 + dy);
      } else if (el.type === 'room' || el.type === 'sketch') {
        el.points = (o.points || []).map(([x, y]) => [r1(x + dx), r1(y + dy)]);
      } else if (el.type !== 'door' && el.type !== 'window' && o.x !== undefined && o.y !== undefined) {
        el.x = r1(o.x + dx);
        el.y = r1(o.y + dy);
      }
    });
    if (alignFloor.moveBg && plan().bgImage && origBg) {
      plan().bgImage.x = r1((origBg.x || 0) + dx);
      plan().bgImage.y = r1((origBg.y || 0) + dy);
    }
  }

  function translateWholePlan(dx, dy) {
    if (!els().length && !plan().bgImage) return;
    if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return;
    pushUndo();
    const origEls = clone(els());
    const origBg = plan().bgImage ? clone(plan().bgImage) : null;
    applyWholePlanOffset(els(), origEls, dx, dy, origBg);
    commit();
  }

  function rotateWholePlan90() {
    const b = bbox(els());
    if (!b) return;
    pushUndo();
    const cx = r1((b.x1 + b.x2) / 2), cy = r1((b.y1 + b.y2) / 2);
    const rotXY = (x, y) => [r1(cx - (y - cy)), r1(cy + (x - cx))];
    els().forEach((el) => {
      if (el.type === 'wall' || el.type === 'dim' || el.type === 'duct') {
        [el.x1, el.y1] = rotXY(el.x1, el.y1);
        [el.x2, el.y2] = rotXY(el.x2, el.y2);
      } else if (el.type === 'room' || el.type === 'sketch') {
        el.points = (el.points || []).map(([x, y]) => rotXY(x, y));
      } else if (el.type !== 'door' && el.type !== 'window' && el.x !== undefined && el.y !== undefined) {
        [el.x, el.y] = rotXY(el.x, el.y);
        if (el.type === 'furn' || el.type === 'sym') el.angle = (((el.angle || 0) + 90) % 360);
        if (el.type === 'pin' && el.camAngle !== undefined) el.camAngle = (((el.camAngle || 0) + 90) % 360);
      }
    });
    commit();
    toast('Planta completa girada 90° (incluidos elementos bloqueados)', 'success');
  }

  function alignSnapBbox(mode = 'corner') {
    const refP = getOnionPlan();
    if (!refP || !(refP.elements || []).length) { toast('Selecciona primero una planta con elementos en Papel cebolla', 'warn'); return; }
    const wallsCur = els().filter((e) => e.type === 'wall' && e.status !== 'demoler');
    const wallsRef = refP.elements.filter((e) => e.type === 'wall' && e.status !== 'demoler');
    const bCur = bbox(wallsCur.length ? wallsCur : els());
    const bRef = bbox(wallsRef.length ? wallsRef : refP.elements);
    if (!bCur || !bRef) { toast('Esta planta aún no tiene elementos que alinear', 'warn'); return; }
    const dx = mode === 'center'
      ? r1(((bRef.x1 + bRef.x2) / 2) - ((bCur.x1 + bCur.x2) / 2))
      : r1(bRef.x1 - bCur.x1);
    const dy = mode === 'center'
      ? r1(((bRef.y1 + bRef.y2) / 2) - ((bCur.y1 + bCur.y2) / 2))
      : r1(bRef.y1 - bCur.y1);
    translateWholePlan(dx, dy);
    fitBothPlans();
    toast(mode === 'center' ? `Centros superpuestos con «${esc(refP.name)}»` : `Esquina superior-izquierda alineada con «${esc(refP.name)}»`, 'success');
  }

  function fitBothPlans() {
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const refP = getOnionPlan();
    const combined = [...els(), ...(refP ? refP.elements || [] : [])];
    const b = bbox(combined);
    if (!b) return;
    const pad = 75, bw = Math.max(b.x2 - b.x1, 80), bh = Math.max(b.y2 - b.y1, 80);
    view.s = clamp(Math.min((r.width - pad * 2) / bw, (r.height - pad * 2) / bh), MIN_S, MAX_S);
    view.x = r.width / 2 - (b.x1 + bw / 2) * view.s;
    view.y = r.height / 2 - (b.y1 + bh / 2) * view.s;
    requestRender();
  }

  function startAlignFloor() {
    const others = S().plans.filter((p) => p.id !== plan().id);
    if (!others.length) { toast('Crea al menos otra planta para poder alinearlas entre sí', 'warn'); return; }
    if (inline3d.active) toggleInline3D();
    pui.onionOn = true;
    savePui();
    sel = null; multiSel.clear(); draft = null; placing = null; linkSwitchId = null;
    setTool('select', true);
    alignFloor.active = true;
    alignFloor.twoPt = false;
    alignFloor.ptA = null;
    alignFloor.snapMatch = null;
    syncTop();
    renderPanel();
    updateSelBar();
    fitBothPlans();
    const refP = getOnionPlan();
    toast(`Modo Alinear activo: arrastra toda «${esc(plan().name)}» sobre «${esc(refP ? refP.name : 'planta base')}» (se mueven también los bloqueados)`, 'info');
  }

  function stopAlignFloor() {
    alignFloor.active = false;
    alignFloor.twoPt = false;
    alignFloor.ptA = null;
    alignFloor.snapMatch = null;
    syncTop();
    renderPanel();
    updateSelBar();
    requestRender();
    toast('Posición de la planta fijada', 'success');
  }

  function alignFloorPanel() {
    const cur = plan();
    const others = S().plans.filter((p) => p.id !== cur.id);
    const refP = getOnionPlan(cur);
    return `<div class="psec">
      <h4>${icon('move', 16)} Alinear planta completa</h4>
      <p class="phint">${icon('hint', 14)} En este modo se mueve <b>toda la planta «${esc(cur.name)}» en bloque</b> (incluidos muros, escaleras o pilares bloqueados) sin alterar ninguna medida interior.</p>
      <label class="pf full"><span>Planta cebolla de referencia (fija abajo)</span>
        <select id="afRefSel">
          <option value="auto" ${(!pui.onionPlanId || pui.onionPlanId === 'auto') ? 'selected' : ''}>Automática (${esc(refP ? refP.name : '')})</option>
          ${others.map((p) => `<option value="${p.id}" ${pui.onionPlanId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
        </select>
      </label>
      <div class="btn-col" style="margin-top:8px">
        <button type="button" class="btn sm ${alignFloor.twoPt ? 'primary' : ''}" data-a="alignTwoPt">${icon('pin', 14)} ${alignFloor.twoPt ? 'Cancelar encaje 2 puntos' : 'Encajar esquina con esquina (2 toques)'}</button>
        <button type="button" class="btn sm" data-a="alignSnapCorner">${icon('fit', 14)} Traer encima (esquina sup-izq.)</button>
        <button type="button" class="btn sm" data-a="alignSnapCenter">${icon('layers', 14)} Superponer centros de ambas plantas</button>
        <button type="button" class="btn sm" data-a="alignRot90">${icon('rotate', 14)} Girar toda la planta 90°</button>
      </div>
    </div>
    <div class="psec">
      <h4>${icon('ruler', 16)} Ajuste fino milimétrico</h4>
      <div class="chips">${[0.5, 1, 5, 10, 50].map((st) => `<button type="button" class="chip ${(alignFloor.step || 1) === st ? 'on' : ''}" data-a="alignStep" data-v="${st}">${st} cm</button>`).join('')}</div>
      <div class="qb-compass" style="margin-top:8px">
        <button type="button" class="btn sm" data-a="alignNudge" data-dx="0" data-dy="-1">${icon('arrowU', 15)} Arriba</button>
        <button type="button" class="btn sm" data-a="alignNudge" data-dx="-1" data-dy="0">${icon('arrowL', 15)} Izq.</button>
        <button type="button" class="btn sm" data-a="alignNudge" data-dx="1" data-dy="0">${icon('arrowR', 15)} Der.</button>
        <button type="button" class="btn sm" data-a="alignNudge" data-dx="0" data-dy="1">${icon('arrowD', 15)} Abajo</button>
      </div>
      ${cur.bgImage ? `<label class="chk" style="margin-top:8px"><input type="checkbox" id="afMoveBg" ${alignFloor.moveBg !== false ? 'checked' : ''}> Mover también imagen de calco de fondo</label>` : ''}
      <button type="button" class="btn primary" data-a="stopAlignFloor" style="width:100%;margin-top:10px">${icon('check', 15)} Terminar y fijar alineación</button>
    </div>`;
  }

  function switchPlan(id, persistRemote = false) {
    alignFloor.active = false; alignFloor.twoPt = false; alignFloor.ptA = null; alignFloor.snapMatch = null;
    S().activePlan = id; sel = null; draft = null; undoStack = []; redoStack = [];
    // Cambiar de planta al consultar en móvil/iPad solo guarda preferencia local sin machacar GitHub
    if (persistRemote) Store.save(); else Store.saveLocalOnly();
    syncTop(); renderPanel();
    requestAnimationFrame(fit);
  }

  function show() {
    syncTop(); renderPanel();
    requestAnimationFrame(() => { if (!fitted) { fit(); fitted = true; } else requestRender(); });
  }

  function roomNames() {
    const set = new Set();
    S().plans.forEach((p) => p.elements.forEach((e) => { if (e.type === 'room' && e.name) set.add(e.name); }));
    return [...set].sort((a, b) => a.localeCompare(b));
  }

  function pointInPoly(x, y, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi)) inside = !inside;
    }
    return inside;
  }

  function findDoorBlockedSwitches(list = els()) {
    const walls = new Map(list.filter((e) => e.type === 'wall').map((w) => [w.id, w]));
    const switches = list.filter((e) => e.type === 'sym' && ['interruptor', 'conmutador', 'termostato', 'termostatoZona', 'videoportero'].includes(e.kind));
    if (!switches.length) return [];
    const res = [];
    list.filter((e) => e.type === 'door' && !['corredera', 'correderaDoble', 'garaje', 'hueco'].includes(e.kind)).forEach((d) => {
      const w = walls.get(d.wallId);
      if (!w) return;
      const L = wlen(w); if (L < 20) return;
      const ux = (w.x2 - w.x1) / L, uy = (w.y2 - w.y1) / L;
      const nx = -uy, ny = ux;
      const sd = d.side || 1;
      const cx = w.x1 + (w.x2 - w.x1) * d.t, cy = w.y1 + (w.y2 - w.y1) * d.t;
      const leaves = (d.kind === 'doble' || d.kind === 'balconera')
        ? [{ hx: cx - ux * (d.width / 2), hy: cy - uy * (d.width / 2), dir: 1, rad: d.width / 2 }, { hx: cx + ux * (d.width / 2), hy: cy + uy * (d.width / 2), dir: -1, rad: d.width / 2 }]
        : [{
          hx: cx + ux * (d.hinge === 'right' ? d.width / 2 : -d.width / 2),
          hy: cy + uy * (d.hinge === 'right' ? d.width / 2 : -d.width / 2),
          dir: d.hinge === 'right' ? -1 : 1,
          rad: d.width || 80,
        }];
      leaves.forEach((lf) => {
        switches.forEach((sw) => {
          const vx = sw.x - lf.hx, vy = sw.y - lf.hy;
          const along = vx * ux * lf.dir + vy * uy * lf.dir;
          const perp = vx * nx * sd + vy * ny * sd;
          const distH = Math.hypot(vx, vy);
          // Si está en el cuadrante barrido por la hoja (entre eje de muro y hoja abierta 90°) y a menos del ancho de hoja + 10 cm
          if (distH <= lf.rad + 10 && distH >= 12 && along >= -12 && perp >= -((w.thick || 15) / 2 + 4) && !(along > lf.rad * 0.88 && perp < 16)) {
            if (!res.some((r) => r.switchId === sw.id)) {
              res.push({ switchId: sw.id, doorId: d.id, label: SYMBOLS[sw.kind]?.label || 'Interruptor' });
            }
          }
        });
      });
    });
    return res;
  }

  function toggleSwitchLive(sw, list = els()) {
    if (!sw) return false;
    const next = sw.switchOn === false;
    sw.switchOn = next;
    // Sincronizar conmutadores que gobiernen la misma luz
    if (Array.isArray(sw.switchTargets) && sw.switchTargets.length) {
      list.forEach((other) => {
        if (other !== sw && other.type === 'sym' && other.kind === 'conmutador' && Array.isArray(other.switchTargets)) {
          if (other.switchTargets.some((tid) => sw.switchTargets.includes(tid))) other.switchOn = next;
        }
      });
    } else {
      // Si el interruptor aún no tiene luces vinculadas manualmente, conmutar las luces de la misma estancia
      const rooms = list.filter((e) => e.type === 'room' && e.points?.length >= 3);
      const room = rooms.find((r) => pointInPoly(sw.x, sw.y, r.points)) || rooms.find((r) => r.points.some((pt) => Math.hypot(pt[0] - sw.x, pt[1] - sw.y) < 35));
      if (room) {
        list.forEach((l) => {
          if (((l.type === 'sym' && ['luz', 'foco', 'tiraLed', 'aplique'].includes(l.kind)) || (l.type === 'furn' && l.kind === 'espejoLed')) && pointInPoly(l.x, l.y, room.points)) {
            l.switchOn = next;
          }
        });
      }
    }
    sim2d.lights = true;
    inline3d.nightMode = true;
    Store.save();
    syncTop();
    syncInline3DHud();
    renderPanel();
    requestRender();
    toast(`${SYMBOLS[sw.kind]?.label || 'Interruptor'}: <b>${next ? 'ENCENDIDO' : 'APAGADO'}</b>`, 'info');
    return next;
  }

  function openPinPhotoModal(pinEl) {
    if (!pinEl) return;
    const dIt = pinEl.diaryId ? (S().diary || []).find((x) => x.id === pinEl.diaryId) : null;
    const photoRef = pinEl.photo || (dIt ? dIt.photo : '');
    if (!photoRef) { toast('Este pin no tiene foto asociada todavía', 'info'); return; }
    const title = pinEl.label || (dIt ? dIt.title : 'Foto de rozas / obra');
    const notes = pinEl.note || (dIt ? dIt.notes : '');
    Modal.open({
      title: esc(title),
      wide: true,
      body: `<img data-photo-ref="${esc(photoRef)}" src="${photoRef.startsWith('data:') ? photoRef : ''}" alt="${esc(title)}" style="width:100%;max-height:72vh;object-fit:contain;border-radius:10px;display:block;background:#0f172a">
        <p class="muted small" style="margin:10px 0 0">${dIt ? fmtDate(dIt.date, true) + ' · ' + esc(dIt.phase || '') + ' · ' : ''}Posición en plano: X ${fmtLen(pinEl.x)}, Y ${fmtLen(pinEl.y)}</p>
        ${notes ? `<p style="margin:6px 0 0">${esc(notes).replace(/\n/g, '<br>')}</p>` : ''}`,
      foot: `<button class="btn primary" data-modal-close>Cerrar</button>`,
      onOpen(card) {
        if (typeof PhotoStore !== 'undefined') PhotoStore.hydrate(card);
      },
    });
  }

  function startPinForDiary(diaryId) {
    const dIt = (S().diary || []).find((x) => x.id === diaryId);
    if (!dIt) return;
    pendingDiaryPinId = diaryId;
    if (dIt.zone) {
      const targetP = S().plans.find((p) => p.name.toLowerCase() === dIt.zone.toLowerCase() || p.elements.some((e) => e.type === 'room' && (e.name || '').toLowerCase() === dIt.zone.toLowerCase()));
      if (targetP && targetP.id !== S().activePlan) switchPlan(targetP.id, false);
    }
    location.hash = '#plano';
    setTimeout(() => {
      setTool('pin');
      toast(`Toca en el plano la pared o punto exacto de «${esc(dIt.title || 'Foto de obra')}»`, 'info');
    }, 60);
  }

  function planAudit(p) {
    const list = p.elements || [], warns = [];
    const rooms = list.filter((e) => e.type === 'room' && e.points.length >= 3);
    const lights = list.filter((e) => (e.type === 'sym' && ['luz', 'foco', 'tiraLed', 'aplique'].includes(e.kind)) || (e.type === 'furn' && e.kind === 'espejoLed'));
    const drains = list.filter((e) => (e.type === 'sym' && ['desague', 'bajanteFecal', 'arqueta'].includes(e.kind)) || (e.type === 'furn' && e.kind === 'bajante') || (e.type === 'duct' && e.kind === 'desague'));
    findDoorBlockedSwitches(list).forEach((b) => {
      warns.push(`${b.label} queda tapado detrás de la hoja de una puerta al abrir`);
    });
    if (lights.length > 0) {
      rooms.forEach((r) => {
        if (!lights.some((l) => pointInPoly(l.x, l.y, r.points))) warns.push(`«${r.name || 'Estancia'}» no tiene ningún punto de luz dentro`);
      });
    }
    rooms.forEach((r) => {
      const nm = (r.name || '').toLowerCase();
      if ((nm.includes('baño') || nm.includes('aseo') || nm.includes('cocina')) && drains.length > 0) {
        const hasDrain = drains.some((d) => d.type === 'duct' ? (pointInPoly(d.x1, d.y1, r.points) || pointInPoly(d.x2, d.y2, r.points)) : pointInPoly(d.x, d.y, r.points));
        if (!hasDrain) warns.push(`«${r.name}» aún no tiene desagüe, arqueta o bajante`);
      }
    });
    return warns.slice(0, 6);
  }

  function openCopyRefsModal() {
    const cur = plan();
    const others = S().plans.filter((p) => p.id !== cur.id);
    if (!others.length) { toast('Crea primero otra planta para copiar sus referencias verticales', 'info'); return; }
    const defRef = getOnionPlan(cur) || others[0];
    Modal.open({
      title: `Clonar estructura y bajantes a «${esc(cur.name)}»`,
      body: `<p class="muted" style="margin-top:0">Copia en las <b>mismas coordenadas X, Y exactas</b> el perímetro, hueco de escalera, pilares y bajantes de otra planta para que todas las plantas encajen al milímetro:</p>
        <label class="field" style="margin-bottom:12px"><span>Planta de origen</span>
          <select id="refSrcPlan">${others.map((p) => `<option value="${p.id}" ${p.id === defRef.id ? 'selected' : ''}>${esc((p.level ? p.level + ' · ' : '') + p.name)} (${(p.elements || []).length} elem.)</option>`).join('')}</select>
        </label>
        <div style="display:flex;flex-direction:column;gap:8px">
          <label class="chk"><input type="checkbox" id="refCopyRisers" checked> Bajantes, montantes verticales y arquetas (BF, BP, MA, MV, PA)</label>
          <label class="chk"><input type="checkbox" id="refCopyStruct" checked> Pilares y hueco de escalera</label>
          <label class="chk"><input type="checkbox" id="refCopyPerim"> Muros existentes / perimetrales de esa planta</label>
          <label class="chk"><input type="checkbox" id="refLockCopied" checked> Bloquear elementos copiados para no moverlos por accidente</label>
        </div>`,
      foot: `<button class="btn" data-modal-close>Cancelar</button><button class="btn primary" id="refDoCopy">${icon('copy', 15)} Clonar en esta planta</button>`,
      onOpen(card) {
        $('#refDoCopy', card).addEventListener('click', () => {
          const src = S().plans.find((p) => p.id === $('#refSrcPlan', card).value);
          if (!src) return;
          const cRisers = $('#refCopyRisers', card).checked;
          const cStruct = $('#refCopyStruct', card).checked;
          const cWalls = $('#refCopyPerim', card).checked;
          const lockIt = $('#refLockCopied', card).checked;
          const toCopy = src.elements.filter((e) => {
            if (cRisers && e.type === 'sym' && (SYMBOLS[e.kind]?.riser || SYMBOLS[e.kind]?.manhole)) {
              return !els().some((x) => x.type === 'sym' && x.kind === e.kind && Math.hypot(x.x - e.x, x.y - e.y) < 8);
            }
            if (cRisers && e.type === 'furn' && e.kind === 'bajante') {
              return !els().some((x) => x.type === 'furn' && x.kind === 'bajante' && Math.hypot(x.x - e.x, x.y - e.y) < 8);
            }
            if (cStruct && e.type === 'furn' && (e.kind === 'pilar' || e.kind === 'escalera')) {
              return !els().some((x) => x.type === 'furn' && x.kind === e.kind && Math.hypot(x.x - e.x, x.y - e.y) < 12);
            }
            if (cWalls && e.type === 'wall' && (!e.status || e.status === 'existente')) return true;
            return false;
          });
          if (!toCopy.length) { toast('No hay elementos nuevos que clonar (o ya existen en esas coordenadas)', 'warn'); return; }
          pushUndo();
          toCopy.forEach((e) => {
            const c = clone(e);
            c.id = uid();
            c.locked = lockIt;
            els().push(c);
          });
          commit();
          Modal.close();
          toast(`Clonados ${toCopy.length} elementos desde «${src.name}»`, 'success');
        });
      },
    });
  }

  function installationsTakeoff() {
    const res = [];
    S().plans.forEach((p) => {
      const byDuct = {}, bySym = {};
      p.elements.forEach((e) => {
        if (e.type === 'duct') {
          const k = e.kind || 'impulsion';
          byDuct[k] = (byDuct[k] || 0) + wlen(e) / 100;
        } else if (e.type === 'sym') {
          bySym[e.kind] = (bySym[e.kind] || 0) + 1;
        }
      });
      Object.entries(byDuct).forEach(([k, m]) => {
        const dk = DUCT_KINDS[k] || { label: k };
        res.push({ planName: p.name, name: `${dk.label} (${p.name})`, zone: p.name, qty: r1(m * 1.1), unit: 'm', notes: `Trazado en plano (${fmtNum(m, 1)} m + 10% merma)` });
      });
      Object.entries(bySym).forEach(([k, n]) => {
        const sd = SYMBOLS[k] || { label: k };
        res.push({ planName: p.name, name: `${sd.label} (${p.name})`, zone: p.name, qty: n, unit: 'ud', notes: 'Conteo automático desde el plano' });
      });
    });
    return res;
  }

  return { init, show, switchPlan, openReportModal, startPinForDiary, toggleSwitch: toggleSwitchLive, thumb, stats, roomNames, fmtLen, SYMBOLS, SYM_GROUPS, DUCT_KINDS, installationsTakeoff, refresh: () => { if (svg) { syncTop(); renderPanel(); requestRender(); } } };
})();
