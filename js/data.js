(function (global) {
  'use strict';

  var META = Object.freeze({
    course: 'Comunicación en Bibliotecas',
    division: '2° U',
    institution: 'Instituto FEB',
    career: 'Tecnicatura Superior en Bibliotecología',
    city: 'La Plata',
    year: 2026,
    actDate: '3 de diciembre 2026',
    bookNumber: 'Libro 20',
    professors: Object.freeze(['Prof. Eduardo Ruiz Chaves', 'Prof. Emiliano Coria']),
    totalStudents: 36
  });

  var ARCHETYPES = Object.freeze([
    Object.freeze({
      id: 'arquitecto',
      name: 'Arquitectx de Comunidades',
      cdu: 'CDU 021.2',
      tagline: 'Construís puentes donde otros ven estantes',
      description: 'Entendés la biblioteca como plaza pública viva: diseñás vínculos duraderos y espacios donde cada persona siente que pertenece.',
      gradient: 'linear-gradient(135deg, #1ed760 0%, #00bbf9 55%, #4361ee 100%)',
      accent: '#1ed760',
      emoji: '🏛️'
    }),
    Object.freeze({
      id: 'decodificador',
      name: 'Decodificadorx de Ruido',
      cdu: 'CDU 316.77',
      tagline: '0% interferencia, 100% señal clara',
      description: 'Detectás barreras comunicacionales al instante y transformás mensajes complejos en comunicación accesible, directa y humana.',
      gradient: 'linear-gradient(135deg, #00f5d4 0%, #00bbf9 50%, #9b5de5 100%)',
      accent: '#00f5d4',
      emoji: '📡'
    }),
    Object.freeze({
      id: 'curador',
      name: 'Curadorx de Narrativas',
      cdu: 'CDU 028.5',
      tagline: 'Cada historia encuentra su lector ideal',
      description: 'Seleccionás, ordenás y contás con sensibilidad estética y criterio profesional: hacés que la información cobre sentido y emoción.',
      gradient: 'linear-gradient(135deg, #ff4d6d 0%, #ff8fab 50%, #ffe66d 100%)',
      accent: '#ff8fab',
      emoji: '📚'
    }),
    Object.freeze({
      id: 'mediador',
      name: 'Mediadorx Empáticx',
      cdu: 'CDU 025.5',
      tagline: 'La escucha activa es tu superpoder',
      description: 'Acompañás cada consulta con calidez, respeto y mirada atenta: convertís el servicio de referencia en un encuentro transformador.',
      gradient: 'linear-gradient(135deg, #ffe66d 0%, #ff9f1c 52%, #ff4d6d 100%)',
      accent: '#ffe66d',
      emoji: '🤝'
    }),
    Object.freeze({
      id: 'estratega',
      name: 'Estratega Transmedia',
      cdu: 'CDU 025.04',
      tagline: 'La biblioteca habla todos los lenguajes',
      description: 'Combinás soportes impresos, digitales y redes sociales con creatividad estratégica para que la biblioteca trascienda sus paredes.',
      gradient: 'linear-gradient(135deg, #9b5de5 0%, #f15bb5 52%, #00f5d4 100%)',
      accent: '#c77dff',
      emoji: '✨'
    }),
    Object.freeze({
      id: 'faro',
      name: 'Faro de Acceso Abierto',
      cdu: 'CDU 021.8',
      tagline: 'Conocimiento libre, inclusivo y sin fronteras',
      description: 'Defendés el derecho a la información con convicción ética: iluminás recorridos confiables frente a la sobreinformación.',
      gradient: 'linear-gradient(135deg, #d9ff70 0%, #1ed760 50%, #00f5d4 100%)',
      accent: '#d9ff70',
      emoji: '💡'
    })
  ]);

  var ARCHETYPE_IDS = ARCHETYPES.map(function (a) { return a.id; });

  // Asignación determinista balanceada (6 estudiantes por arquetipo)
  function pickDeterministicArchetype(id) {
    var idx = ((id * 5) + 1) % ARCHETYPE_IDS.length;
    return ARCHETYPE_IDS[idx];
  }

  var RAW_STUDENTS = [
    { id: 1, full: 'Bárbara Soledad Aguiar', first: 'Bárbara', label: 'Aguiar, Bárbara Soledad' },
    { id: 2, full: 'Viviana Romina Aguiar', first: 'Viviana', label: 'Aguiar, Viviana Romina' },
    { id: 3, full: 'María Eugenia Bihari', first: 'María Eugenia', label: 'Bihari, María Eugenia' },
    { id: 4, full: 'Sandra Noemí Cabaña', first: 'Sandra', label: 'Cabaña, Sandra Noemí' },
    { id: 5, full: 'Maira Yanina Cabrera', first: 'Maira', label: 'Cabrera, Maira Yanina' },
    { id: 6, full: 'Cinthya Estefanía Cardozo', first: 'Cinthya', label: 'Cardozo, Cinthya Estefanía' },
    { id: 7, full: 'María Lucrecia Castiñeira', first: 'María Lucrecia', label: 'Castiñeira, María Lucrecia' },
    { id: 8, full: 'Jorgelina Cosentino', first: 'Jorgelina', label: 'Cosentino, Jorgelina' },
    { id: 9, full: 'Sebastián Alberto Cruellas', first: 'Sebastián', label: 'Cruellas, Sebastián Alberto' },
    { id: 10, full: 'Andrea Lorena Delgadín', first: 'Andrea', label: 'Delgadín, Andrea Lorena' },
    { id: 11, full: 'Eladio Gustavo Estrella', first: 'Eladio', label: 'Estrella, Eladio Gustavo' },
    { id: 12, full: 'María Valentina Farrell', first: 'María Valentina', label: 'Farrell, María Valentina' },
    { id: 13, full: 'Gloria Fernández', first: 'Gloria', label: 'Fernández, Gloria' },
    { id: 14, full: 'Lucía Cristina Beatriz Fernández', first: 'Lucía', label: 'Fernández, Lucía Cristina Beatriz' },
    { id: 15, full: 'Elizabeth Denise Ferro', first: 'Elizabeth', label: 'Ferro, Elizabeth Denise' },
    { id: 16, full: 'Solana Gómez Reyes', first: 'Solana', label: 'Gómez Reyes, Solana' },
    { id: 17, full: 'Mariano Nicolás Ingani', first: 'Mariano', label: 'Ingani, Mariano Nicolás' },
    { id: 18, full: 'Victoria Aldana Márquez', first: 'Victoria', label: 'Márquez, Victoria Aldana' },
    { id: 19, full: 'Alba Gabriela Marseau', first: 'Alba', label: 'Marseau, Alba Gabriela' },
    { id: 20, full: 'Esteban Martínez', first: 'Esteban', label: 'Martínez, Esteban' },
    { id: 21, full: 'Marilyn Melina Martínez', first: 'Marilyn', label: 'Martínez, Marilyn Melina' },
    { id: 22, full: 'Valeria Magalí Mato', first: 'Valeria', label: 'Mato, Valeria Magalí' },
    { id: 23, full: 'María Agustina Prado Ortes', first: 'María Agustina', label: 'Prado Ortes, María Agustina' },
    { id: 24, full: 'Esther Fabiana Ramírez', first: 'Esther', label: 'Ramírez, Esther Fabiana' },
    { id: 25, full: 'Silvana Daniela Ramírez', first: 'Silvana', label: 'Ramírez, Silvana Daniela' },
    { id: 26, full: 'Guadalupe Abigail Reinaldi', first: 'Guadalupe', label: 'Reinaldi, Guadalupe Abigail' },
    { id: 27, full: 'Sandra Analía Riquelme', first: 'Sandra', label: 'Riquelme, Sandra Analía' },
    { id: 28, full: 'Natalia María Esther Rodríguez', first: 'Natalia', label: 'Rodríguez, Natalia María Esther' },
    { id: 29, full: 'Patricia Vanesa Russo', first: 'Patricia', label: 'Russo, Patricia Vanesa' },
    { id: 30, full: 'Betsy Soley Salamandra Rivas', first: 'Betsy', label: 'Salamandra Rivas, Betsy Soley' },
    { id: 31, full: 'Carlos Germán Salas', first: 'Carlos', label: 'Salas, Carlos Germán' },
    { id: 32, full: 'Marta Santiago', first: 'Marta', label: 'Santiago, Marta' },
    { id: 33, full: 'Maia Evelyn Santos', first: 'Maia', label: 'Santos, Maia Evelyn' },
    { id: 34, full: 'Viviana Karina Velázquez Garay', first: 'Viviana', label: 'Velázquez Garay, Viviana Karina' },
    { id: 35, full: 'Vanesa Viviana Jorgelina Vilaró', first: 'Vanesa', label: 'Vilaró, Vanesa Viviana Jorgelina' },
    { id: 36, full: 'Leonela Zuvilivia', first: 'Leonela', label: 'Zuvilivia, Leonela' }
  ];

  var STUDENTS = Object.freeze(
    RAW_STUDENTS.map(function (st) {
      return Object.freeze({
        id: st.id,
        full: st.full,
        first: st.first,
        label: st.label,
        archetypeId: pickDeterministicArchetype(st.id)
      });
    })
  );

  var TOP5 = Object.freeze([
    Object.freeze({
      rank: 1,
      title: 'Escucha activa y empatía',
      subtitle: 'En bucle durante toda la cursada',
      color: '#ff4d6d'
    }),
    Object.freeze({
      rank: 2,
      title: 'Creatividad en cada propuesta',
      subtitle: 'Tendencia N° 1 en el aula',
      color: '#ff8fab'
    }),
    Object.freeze({
      rank: 3,
      title: 'Compromiso colectivo',
      subtitle: 'Sin saltarse ni un desafío',
      color: '#ffb3c6'
    }),
    Object.freeze({
      rank: 4,
      title: 'Mirada profesional de 2° año',
      subtitle: 'Crecimiento constante en cada encuentro',
      color: '#ffe66d'
    }),
    Object.freeze({
      rank: 5,
      title: 'Vocación de comunicar',
      subtitle: 'El sello distintivo de este grupo',
      color: '#1ed760'
    })
  ]);

  var VOCABULARY = Object.freeze([
    Object.freeze({
      term: 'Escucha activa',
      quote: 'Antes de responder una consulta, comprender a quién tenemos enfrente.'
    }),
    Object.freeze({
      term: 'Mediación',
      quote: 'El puente humano entre el acervo y las preguntas reales de la comunidad.'
    }),
    Object.freeze({
      term: 'Comunidad',
      quote: 'Una biblioteca no se mide por sus libros, sino por los lazos que teje.'
    }),
    Object.freeze({
      term: 'Acceso abierto',
      quote: 'Derribar barreras simbólicas, físicas y digitales para democratizar el saber.'
    }),
    Object.freeze({
      term: 'Empatía',
      quote: 'El código invisible que convierte un mostrador en un lugar de bienvenida.'
    }),
    Object.freeze({
      term: 'Curaduría',
      quote: 'Elegir con criterio y contexto en medio del ruido informacional.'
    }),
    Object.freeze({
      term: 'Retroalimentación',
      quote: 'Comunicar es un ida y vuelta vivo donde la biblioteca también aprende.'
    }),
    Object.freeze({
      term: 'Alfabetización',
      quote: 'Formar ciudadanía crítica capaz de buscar, evaluar y crear información.'
    })
  ]);

  var PHRASES = Object.freeze([
    'Estratega de la Palabra',
    '0% ruido · 100% comunicación',
    '100% desafíos superados',
    'Misión cumplida · 2° Año'
  ]);

  var CARD_THEMES = Object.freeze({
    neon: Object.freeze({
      id: 'neon',
      name: 'Neón',
      label: 'Neón',
      c1: '#0b1f14',
      c2: '#123b24',
      c3: '#0a0a10',
      accent: '#1ed760',
      accentSoft: '#8affb5',
      textPrimary: '#ffffff',
      textSecondary: 'rgba(255,255,255,0.72)',
      border: 'rgba(30,215,96,0.52)',
      swatch: '#1ed760',
      swatchText: '#09090d',
      isCatalogCard: false
    }),
    violet: Object.freeze({
      id: 'violet',
      name: 'Violeta',
      label: 'Violeta',
      c1: '#1b0f2e',
      c2: '#3d1666',
      c3: '#0e0a18',
      accent: '#c77dff',
      accentSoft: '#e0aaff',
      textPrimary: '#ffffff',
      textSecondary: 'rgba(255,255,255,0.74)',
      border: 'rgba(199,125,255,0.55)',
      swatch: '#9b5de5',
      swatchText: '#ffffff',
      isCatalogCard: false
    }),
    coral: Object.freeze({
      id: 'coral',
      name: 'Coral',
      label: 'Coral',
      c1: '#2d0d1a',
      c2: '#5c1831',
      c3: '#12090e',
      accent: '#ff4d6d',
      accentSoft: '#ffb3c6',
      textPrimary: '#ffffff',
      textSecondary: 'rgba(255,255,255,0.74)',
      border: 'rgba(255,117,143,0.55)',
      swatch: '#ff4d6d',
      swatchText: '#ffffff',
      isCatalogCard: false
    }),
    gold: Object.freeze({
      id: 'gold',
      name: 'Dorado',
      label: 'Dorado',
      c1: '#241b07',
      c2: '#4d390c',
      c3: '#120e07',
      accent: '#ffd166',
      accentSoft: '#ffe8a3',
      textPrimary: '#ffffff',
      textSecondary: 'rgba(255,255,255,0.75)',
      border: 'rgba(255,209,102,0.6)',
      swatch: '#ffd166',
      swatchText: '#09090d',
      isCatalogCard: false
    }),
    ficha: Object.freeze({
      id: 'ficha',
      name: 'Ficha CDU',
      label: 'Ficha Catalográfica Retro-Neón',
      c1: '#161412',
      c2: '#1f1c18',
      c3: '#100f0d',
      paperBg: '#f6eedb',
      paperInk: '#1d1b18',
      ruleLine: 'rgba(65, 118, 178, 0.28)',
      marginRed: '#d63b52',
      accent: '#1ed760',
      accentSoft: '#8affb5',
      stampColor: '#0f9d58',
      textPrimary: '#1d1b18',
      textSecondary: 'rgba(29,27,24,0.72)',
      border: 'rgba(30,215,96,0.75)',
      swatch: 'linear-gradient(135deg, #f6eedb 50%, #1ed760 50%)',
      swatchText: '#1d1b18',
      isCatalogCard: true
    })
  });

  function normalizeStr(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function getInitials(fullName) {
    var clean = String(fullName || '').trim();
    if (!clean) return 'CB';
    var parts = clean.split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function getStudentById(id) {
    var num = Number(id);
    if (!num) return null;
    for (var i = 0; i < STUDENTS.length; i++) {
      if (STUDENTS[i].id === num) return STUDENTS[i];
    }
    return null;
  }

  function getArchetypeById(id) {
    for (var i = 0; i < ARCHETYPES.length; i++) {
      if (ARCHETYPES[i].id === id) return ARCHETYPES[i];
    }
    return ARCHETYPES[4]; // Fallback: Estratega Transmedia
  }

  function getArchetypeForStudent(student) {
    if (student && student.archetypeId) {
      return getArchetypeById(student.archetypeId);
    }
    return ARCHETYPES[4];
  }

  global.WRAPPED_DATA = Object.freeze({
    meta: META,
    students: STUDENTS,
    archetypes: ARCHETYPES,
    top5: TOP5,
    vocabulary: VOCABULARY,
    phrases: PHRASES,
    cardThemes: CARD_THEMES,
    normalizeStr: normalizeStr,
    getInitials: getInitials,
    getStudentById: getStudentById,
    getArchetypeById: getArchetypeById,
    getArchetypeForStudent: getArchetypeForStudent
  });
})(window);
