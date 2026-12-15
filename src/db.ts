import sql from 'mssql'
import type { ConnectionPool } from 'mssql'

function requiredEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Imposta ${name} nel file .env`)
  return value
}

export async function connectDatabase(
  onPoolError: (error: Error) => void = console.error,
): Promise<ConnectionPool> {
  const server = requiredEnv('SQL_SERVER')
  const port = Number(process.env.SQL_PORT ?? '1433')
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('SQL_PORT deve essere una porta TCP valida')
  }

  const trustServerCertificate = process.env.SQL_TRUST_SERVER_CERTIFICATE === 'true'
  if (trustServerCertificate && !['localhost', '127.0.0.1', '::1'].includes(server)) {
    throw new Error('Il certificato autofirmato è ammesso solo sul database locale')
  }

  const pool = new sql.ConnectionPool({
    server,
    port,
    database: requiredEnv('SQL_DATABASE'),
    user: requiredEnv('SQL_USER'),
    password: requiredEnv('SQL_PASSWORD'),
    connectionTimeout: 10000,
    options: { encrypt: true, trustServerCertificate },
  })
  pool.on('error', onPoolError)
  return pool.connect()
}
