// ===== DATOS DE LA TIENDA =====
// Cambia aquí precios, fotos, tallas, envíos y feriados. Guarda y vuelve a subir este archivo.
// No escribas aquí costos ni nombres de proveedores: cualquier visitante puede leerlo.
const TIENDA = {
  marca: 'Montaro',
  whatsapp: '51973012326',
  muestra: true,            // Pon false cuando las fotos, los precios y las tarifas sean reales
  razonSocial: 'Por definir',
  ruc: 'Por definir',
  libroReclamaciones: '',   // Pega aquí el enlace de tu Libro de Reclamaciones virtual
  adelanto: 0.60,
  descuentoConjunto: 0.12,
  iniciales: 15,
  regalo: 10,
  envioGratisDesde: 249,    // Solo Huancayo, El Tambo y Chilca
  corte: { dia: 3, hora: 20 }, // miércoles 8:00 p. m.
  feriados: ['2026-12-25','2027-01-01','2027-03-25','2027-03-26','2027-05-01','2027-06-07','2027-06-29','2027-07-23','2027-07-28','2027-07-29','2027-08-06','2027-08-30','2027-10-08','2027-11-01','2027-12-08','2027-12-09','2027-12-25']
};
// dias: días extra de viaje [mínimo, máximo]
const ENVIOS = [
  { id:'recojo', nombre:'Recojo coordinado en Huancayo', precio:0, dias:[0,0], pide:'', nota:'Acordamos punto y hora por WhatsApp.' },
  { id:'local', nombre:'Entrega en Huancayo, El Tambo o Chilca', precio:8, dias:[0,0], pide:'Distrito', nota:'La dirección exacta la pedimos por el chat.' },
  { id:'junin', nombre:'Agencia a otra ciudad de Junín', precio:12, dias:[1,3], pide:'Ciudad', nota:'Recoges en la agencia con tu DNI.' },
  { id:'peru', nombre:'Agencia al resto del Perú', precio:18, dias:[2,5], pide:'Ciudad y región', nota:'Recoges en la agencia con tu DNI.' }
];
const TALLAS = {
  'Mujer': { 'Abrigos y blazers':['XS','S','M','L'], 'Chompas':['XS','S','M','L'], 'Camisas y blusas':['XS','S','M','L'], 'Vestidos':['XS','S','M','L'], 'Faldas':['XS','S','M','L'], 'Pantalones':['26','28','30','32'], 'Calzado':['35','36','37','38','39'], 'Accesorios':['Única'] },
  'Hombre': { 'Abrigos y blazers':['S','M','L','XL'], 'Chompas':['S','M','L','XL'], 'Camisas y blusas':['S','M','L','XL'], 'Pantalones':['28','30','32','34','36'], 'Calzado':['39','40','41','42','43'], 'Accesorios':['Única'] }
};
// id = nombre de la foto en la carpeta img (id.webp)
const PRODUCTOS = [
  ['tweed','Chaqueta de tweed','Mujer','Abrigos y blazers',199,'Marfil','Corte recto y corto, con cuatro bolsillos y borde oscuro que marca la silueta.'],
  ['arena','Abrigo corto arena','Mujer','Abrigos y blazers',229,'Beige','Línea limpia de botones ocultos. Va encima de todo sin hacer bulto.'],
  ['cruzado','Chaquetón cruzado','Mujer','Abrigos y blazers',239,'Negro','Doble fila de botones y solapa ancha, para las noches frías.'],
  ['cafe','Casaca entallada café','Mujer','Abrigos y blazers',189,'Marrón','Cierre al centro y cintura marcada. Se lleva abierta o cerrada.'],
  ['cardigan','Cárdigan trenzado','Mujer','Chompas',119,'Marfil','Tejido en trenzas y cuello en V. Ligero para capas.'],
  ['fino','Cárdigan fino','Mujer','Chompas',89,'Marfil','Punto delgado con botones pequeños, para usar solo o abierto.'],
  ['tabaco','Chompa cuello alto tabaco','Mujer','Chompas',99,'Marrón','Cuello alto doblado y puños largos, en un tono que combina con todo.'],
  ['marfil','Blusa marfil','Mujer','Camisas y blusas',99,'Marfil','Caída suelta y botones ocultos. Cambia un jean en un segundo.'],
  ['blanca','Camisa blanca entallada','Mujer','Camisas y blusas',95,'Blanco','La básica que siempre hace falta, con pinzas suaves en la cintura.'],
  ['satin','Blusa satinada azul','Mujer','Camisas y blusas',109,'Azul','Brillo suave y puños anchos, para una cena o una reunión.'],
  ['pmarfil','Pantalón recto marfil','Mujer','Pantalones',119,'Marfil','Tiro medio y pierna recta que termina en el tobillo.'],
  ['pgallo','Pantalón pata de gallo','Mujer','Pantalones',125,'Marrón','Estampado clásico pequeño y raya marcada.'],
  ['pbotella','Pantalón verde botella','Mujer','Pantalones',119,'Verde','Corte recto con basta doblada y raya al centro.'],
  ['pnoche','Pantalón ancho noche','Mujer','Pantalones',119,'Azul','Pierna amplia y cintura cómoda, con caída elegante.'],
  ['foliva','Falda de pliegues oliva','Mujer','Faldas',109,'Verde','Pliegues que nacen de la cintura y dan movimiento.'],
  ['ftabaco','Falda midi tabaco','Mujer','Faldas',115,'Marrón','Línea A por debajo de la rodilla, perfecta con botas.'],
  ['ftartan','Falda escocesa','Mujer','Faldas',105,'Rojo','Cuadros rojos y corte lápiz hasta la rodilla.'],
  ['fmostaza','Falda plisada mostaza','Mujer','Faldas',109,'Amarillo','Plisado fino que se abre al caminar.'],
  ['fazul','Falda de tablas azul','Mujer','Faldas',99,'Azul','Tablas anchas y cintura firme.'],
  ['vnegro','Vestido negro recto','Mujer','Vestidos',159,'Negro','Manga corta y cintura definida. Sirve de día y de noche.'],
  ['vfloral','Vestido floral vintage','Mujer','Vestidos',165,'Marrón','Flores pequeñas, manga tres cuartos y falda amplia.'],
  ['vrosa','Vestido camisero rosa','Mujer','Vestidos',149,'Rosado','Caída suelta, manga larga y bajo curvo.'],
  ['vmarfil','Vestido marfil sin mangas','Mujer','Vestidos',159,'Marfil','Escote barco y pinzas en la cintura.'],
  ['vlargo','Vestido de volantes','Mujer','Vestidos',169,'Azul','Largo, fresco y con volantes en capas.'],
  ['mercedita','Merceditas de gamuza','Mujer','Calzado',149,'Marrón','Correa elástica y suela plana para todo el día.'],
  ['salon','Tacones negros','Mujer','Calzado',149,'Negro','Punta fina y taco medio.'],
  ['botinante','Botines de taco ancho','Mujer','Calzado',189,'Marrón','Cierre lateral y taco estable.'],
  ['blazer','Blazer azul noche','Hombre','Abrigos y blazers',229,'Azul','Solapa clásica y dos bolsillos. Con jean o pantalón de vestir.'],
  ['cuero','Casaca clásica oscura','Hombre','Abrigos y blazers',249,'Negro','Cuello camisero, cierre central y corte cómodo.'],
  ['bomber','Bomber oliva','Hombre','Abrigos y blazers',179,'Verde','Puños y cintura elásticos, con cierre a la vista.'],
  ['trenza','Chompa trenzada gris','Hombre','Chompas',99,'Gris','Trenzas suaves y cuello redondo que deja ver la camisa.'],
  ['alto','Chompa cuello alto negra','Hombre','Chompas',105,'Negro','Punto fino para llevar bajo un blazer.'],
  ['azul','Chompa azul cielo','Hombre','Chompas',99,'Azul','Cuello redondo y punto liso, el toque de color.'],
  ['oxford','Camisa celeste','Hombre','Camisas y blusas',109,'Azul','Cuello firme y corte regular. Va sola o bajo una chompa.'],
  ['gris','Camisa gris azulada','Hombre','Camisas y blusas',99,'Gris','Trama discreta, fácil de combinar.'],
  ['vichy','Camisa de cuadros','Hombre','Camisas y blusas',105,'Azul','Cuadros pequeños en azul y blanco.'],
  ['chino','Pantalón chino caqui','Hombre','Pantalones',109,'Beige','Pierna recta y tono neutro para todos los días.'],
  ['indigo','Jean índigo recto','Hombre','Pantalones',119,'Azul','Azul profundo y pierna recta.'],
  ['negro','Jean negro','Hombre','Pantalones',119,'Negro','Corte ajustado sin exagerar.'],
  ['derby','Derby negros','Hombre','Calzado',199,'Negro','Punta redonda y cordones finos.'],
  ['derbyvino','Derby vino','Hombre','Calzado',199,'Rojo','Color profundo y costura decorada.'],
  ['botin','Botines negros','Hombre','Calzado',209,'Negro','Caña media con elástico lateral.'],
  ['chukka','Chukka negras','Hombre','Calzado',199,'Negro','Bota baja de cordones, entre formal y casual.'],
  ['polo-arena','Polo piqué blanco','Hombre','Camisas y blusas',99,'Blanco','Cuello estructurado y manga corta. El polo que se ve cuidado sin esfuerzo.'],
  ['polo-tabaco','Polo de punto tabaco','Hombre','Camisas y blusas',109,'Marrón','Punto fino en tono tabaco, con botones nacarados y caída recta.'],
  ['polo-oliva','Polo piqué oliva','Hombre','Camisas y blusas',99,'Verde','Verde apagado que combina con chino arena y con jean.'],
  ['polo-marino','Polo marino','Hombre','Camisas y blusas',99,'Azul','Azul profundo con bolsillo discreto. Formal de día, relajado de noche.'],
  ['camisa-nieve','Camisa Oxford blanca','Hombre','Camisas y blusas',119,'Blanco','Algodón firme y cuello que mantiene la forma. La base de todo.'],
  ['camisa-cielo','Camisa Oxford celeste','Hombre','Camisas y blusas',119,'Azul','Celeste suave, entallada lo justo para ir suelta o bajo chompa.'],
  ['cuello-carbon','Cuello alto carbón','Hombre','Chompas',119,'Gris','Punto fino que abriga sin volumen. Perfecto bajo un blazer.'],
  ['chompa-v','Chompa cuello V negra','Hombre','Chompas',109,'Negro','Escote en V para dejar ver la camisa. Sobria y fácil de combinar.'],
  ['chino-arena','Chino arena','Hombre','Pantalones',119,'Beige','Pierna recta y tono arena. Se lleva con mocasín o con derby.'],
  ['chino-gris','Pantalón de vestir gris','Hombre','Pantalones',129,'Gris','Caída limpia y raya discreta. Formal sin sentirse rígido.'],
  ['jean-crema','Jean crema recto','Hombre','Pantalones',129,'Marfil','Crudo lavado y pierna recta. Menos informal que un jean clásico.'],
  ['blazer-lino','Blazer de lino marrón','Hombre','Abrigos y blazers',219,'Marrón','Hombro suave y dos botones. Se arremanga para el fin de semana.'],
  ['derby-cuero','Derby de cuero marrón','Hombre','Calzado',199,'Marrón','Cuero mate y punta redonda. El zapato que combina con todo.'],
  ['mocasin-arena','Mocasín arena','Hombre','Calzado',189,'Beige','Sin cordones y muy cómodo. Para el club, la oficina y la cena.'],
  ['mocasin-cuero','Mocasín de cuero','Hombre','Calzado',189,'Marrón','Cuero oscuro con detalle tejido. Se gasta mejor con los años.'],
  ['cinturon-cuero','Cinturón de cuero','Hombre','Accesorios',79,'Marrón','Hebilla simple y cuero grueso. El detalle que ordena el look.'],
  ['corbata-burdeos','Corbata burdeos','Hombre','Accesorios',59,'Rojo','Ancho clásico en tono vino. Con camisa blanca, siempre.'],
  ['reloj-clasico','Reloj clásico','Hombre','Accesorios',249,'Marrón','Esfera clara y correa de cuero. Sin complicaciones a la vista.'],
  ['vestido-crema','Vestido crema','Mujer','Vestidos',159,'Marfil','Corte suave y caída fluida. Se ve bien con bailarinas o botín.'],
  ['vestido-negro','Vestido negro sin mangas','Mujer','Vestidos',169,'Negro','Silueta limpia y cintura marcada. El negro que nunca falla.'],
  ['blusa-cielo','Blusa celeste','Mujer','Camisas y blusas',99,'Azul','Cuello abierto y manga larga. Fresca con pantalón claro.'],
  ['blusa-arena','Top de punto arena','Mujer','Camisas y blusas',95,'Beige','Punto suave y escote redondo. Para usar solo o bajo un blazer.'],
  ['falda-negra','Falda negra','Mujer','Faldas',109,'Negro','Corte fluido y cintura cómoda. De día con sandalia, de noche con tacón.'],
  ['falda-crema','Falda crema','Mujer','Faldas',109,'Marfil','Tono marfil y vuelo suave. Combina con todo tu clóset claro.'],
  ['cardigan-negro','Cárdigan negro','Mujer','Chompas',119,'Negro','Tejido medio y botones al centro. La capa que siempre sirve.'],
  ['trench-crema','Trench crema','Mujer','Abrigos y blazers',239,'Marfil','Cinturón ancho y solapa clásica. Abrigo de entretiempo elegante.'],
  ['blazer-mujer','Blazer negro entallado','Mujer','Abrigos y blazers',199,'Negro','Hombro firme y cintura ajustada. Formal con falda o jean.'],
  ['bolso-arena','Bolso tote arena','Mujer','Accesorios',149,'Beige','Estructurado y amplio. Entra laptop, agenda y lo que haga falta.'],
  ['bolso-cuero','Bolso de cuero marrón','Mujer','Accesorios',179,'Marrón','Cuero suave y asas cortas. Se ve mejor mientras se usa.'],
  ['bolso-noche','Bolso estructurado marrón','Mujer','Accesorios',169,'Marrón','Forma firme y tamaño justo. Para la oficina o una cena.'],
  ['tacon-clasico','Tacón clásico negro','Mujer','Calzado',159,'Negro','Punta suave y taco medio. El zapato de vestir que no cansa.'],
  ['panuelo-oliva','Pañuelo oliva','Mujer','Accesorios',59,'Verde','Estampado discreto en tonos bosque. Al cuello o en el bolso.']
].map(([id,nombre,para,cat,precio,color,desc]) => ({ id,nombre,para,cat,precio,color,desc }));
// prendas = ids de arriba; foto = nombre en la carpeta img
const CONJUNTOS = [
  { id:'c-tweed', nombre:'Reunión en marfil', para:'Mujer', foto:'tweed3', prendas:['tweed','marfil','pmarfil'], calzado:'salon', desc:'Tres tonos claros que se llevan juntos o por separado.' },
  { id:'c-oxford', nombre:'Clásico de lunes', para:'Hombre', foto:'oxford3', prendas:['trenza','oxford','chino'], calzado:'derbyvino', desc:'Chompa, camisa y chino: listo para la oficina y para después.' },
  { id:'c-tabaco', nombre:'Tarde de otoño', para:'Mujer', foto:'tabaco3', prendas:['tabaco','foliva','mercedita'], calzado:'', desc:'Tabaco y oliva con merceditas incluidas.' },
  { id:'c-noche', nombre:'Azul noche', para:'Hombre', foto:'noche3', prendas:['blazer','alto','negro'], calzado:'botin', desc:'Blazer sobre cuello alto, para una cena o un evento.' },
  { id:'c-domingo', nombre:'Domingo escocés', para:'Mujer', foto:'domingo3', prendas:['cardigan','blanca','ftartan'], calzado:'botinante', desc:'El cárdigan suaviza los cuadros y la camisa los ordena.' },
  { id:'c-finde', nombre:'Fin de semana', para:'Hombre', foto:'finde3', prendas:['bomber','gris','indigo'], calzado:'chukka', desc:'Bomber, camisa y jean para salir sin pensarlo mucho.' }
];

// Colecciones curadas: se muestran en la portada y abren su propio listado.
const COLECCIONES = [
  { id:'old-money', nombre:'Old Money', ids:['tweed','marfil','pmarfil','trenza','oxford','derby','cardigan','ftabaco','polo-tabaco','chino-arena','mocasin-cuero','trench-crema'] },
  { id:'oficina', nombre:'Oficina', ids:['blazer','oxford','chino','alto','derby','blanca','pbotella','salon','camisa-cielo','chino-gris','bolso-noche','reloj-clasico','blazer-mujer'] },
  { id:'fin-de-semana', nombre:'Fin de semana', ids:['bomber','indigo','azul','chukka','vfloral','ftartan','mercedita','vichy','jean-crema','mocasin-arena','polo-arena','falda-crema','panuelo-oliva'] },
  { id:'noche', nombre:'Noche', ids:['cruzado','vnegro','salon','alto','negro','botin','vestido-negro','tacon-clasico','bolso-cuero','corbata-burdeos'] },
  { id:'basicos', nombre:'Básicos', ids:['blanca','oxford','chino','fino','marfil','vichy','camisa-nieve','polo-arena','cuello-carbon','blusa-cielo','falda-negra'] }
];

// Prendas con etiqueta de novedad en el catálogo.
const NUEVOS = ['tweed','pmarfil','blazer','vfloral','polo-tabaco','camisa-nieve','trench-crema','bolso-arena','blazer-lino'];

// Fotos de menor resolución: la ficha las muestra en tamaño contenido.
const FOTOS_BAJAS = ['polo-arena','polo-tabaco','polo-oliva','polo-marino','camisa-nieve','camisa-cielo','cuello-carbon','chompa-v','chino-arena','chino-gris','jean-crema','blazer-lino','derby-cuero','mocasin-arena','mocasin-cuero','cinturon-cuero','corbata-burdeos','reloj-clasico','vestido-crema','vestido-negro','blusa-cielo','blusa-arena','falda-negra','falda-crema','cardigan-negro','trench-crema','blazer-mujer','bolso-arena','bolso-cuero','bolso-noche','tacon-clasico','panuelo-oliva'];
