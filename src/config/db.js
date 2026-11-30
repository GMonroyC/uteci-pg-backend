// ==============================================
// CONFIGURACIÓN DE POSTGRESQL (Aiven / Local)
// SELECCION DINAMICA DE LA BASE DE DATOS
// ==============================================
// ==============================================
// CONFIGURACIÓN DE POSTGRESQL (Aiven / Local / Render)
// ==============================================
import pkg from 'pg';
import dotenv from 'dotenv';

dotenv.config();
const { Pool } = pkg;

// 1. Revisamos si el usuario pasó "--db=aiven" o "--db=local" en la consola
const argDb = process.argv
  .find((arg) => arg.startsWith('--db='))
  ?.split('=')[1];

const explicitTarget = (argDb || process.env.DB_TARGET || '').toLowerCase();

let connectionString;
let sslConfig;
let etiquetaLog;

if (explicitTarget) {
  // Modo explícito: el usuario pidió "local" o "aiven"
  if (!['local', 'aiven'].includes(explicitTarget)) {
    throw new Error(
      `Valor inválido para --db: "${explicitTarget}". Usa "--db=local" o "--db=aiven".`
    );
  }

  const isAiven = explicitTarget === 'aiven';
  connectionString = isAiven
    ? process.env.DB_URL_AIVEN
    : process.env.DB_URL_LOCAL;
  sslConfig = isAiven ? { rejectUnauthorized: false } : false;
  etiquetaLog = explicitTarget.toUpperCase();

  if (!connectionString) {
    throw new Error(
      `Falta definir ${isAiven ? 'DB_URL_AIVEN' : 'DB_URL_LOCAL'} en el entorno`
    );
  }
} else if (process.env.DATABASE_URL) {
  // 2. Respaldo (por ejemplo, en Render): usa DATABASE_URL directamente
  connectionString = process.env.DATABASE_URL;
  // Si es localhost, no forzamos SSL; si es remota (como Aiven/Render), habilitamos SSL
  const esLocal =
    connectionString.includes('localhost') ||
    connectionString.includes('127.0.0.1');
  sslConfig = esLocal ? false : { rejectUnauthorized: false };
  etiquetaLog = 'DATABASE_URL';
} else {
  // 3. Si no hay argumento ni DATABASE_URL, usamos LOCAL por defecto
  connectionString = process.env.DB_URL_LOCAL;
  sslConfig = false;
  etiquetaLog = 'LOCAL (por defecto)';

  if (!connectionString) {
    throw new Error(
      'No se encontró DB_URL_LOCAL ni DATABASE_URL en las variables de entorno'
    );
  }
}

const pool = new Pool({
  connectionString,
  ssl: sslConfig,
});

console.log(`🗄️  Conectando a PostgreSQL (${etiquetaLog})`);

export default pool;
