/* ACHORADO — js/ranking-config.js: a qué Supabase le habla el Salón de la Fama (RANKING.md).
   Vacío = sin ranking en línea: el perfil y el puntaje funcionan igual, solo que se quedan en este equipo.
   url: Supabase ▸ Project Settings ▸ API ▸ Project URL (https://xxxx.supabase.co)
   key: la llave PÚBLICA (anon / publishable). Es pública a propósito: la tabla está cerrada y solo se entra por
        las funciones de supabase/ranking.sql. Nunca la service_role / secret. */
window.ACH = window.ACH || {};
ACH.RANKING = ACH.RANKING || {
  url: '',
  key: ''
};
