import Fastify, { type FastifyServerOptions } from 'fastify';
import multipart from '@fastify/multipart';
import AdmZip from 'adm-zip';
import { importazione, esportazione } from './controller.ts';
import type {Order} from './tipi.ts';
import { posix as path } from 'node:path'

const perCartella = new Map<string, { fileName: string; orders: Order[] }[]>()

const isOrder = (value: unknown): value is Order => {
  if (typeof value !== 'object' || value === null) return false
  const o = value as Record<string, unknown>
  return (
    typeof o.Id === 'string' &&
    typeof o.nome === 'string' &&
    typeof o.status === 'string'
  )
}

const buildApp = async (options: FastifyServerOptions & { swagger?: boolean }) => {
    const app = Fastify(options);

    await app.register(multipart);

    app.get('/', async(request,reply) => {
        await reply.send({ hello: 'world' });
    });

    app.post('/orders/import', async (request, reply) => {
        // 1. Prendo il file caricato
        const upload = await request.file();
        if (!upload) {
            return reply.status(400).send({ error: 'Nessun file caricato' });
        }
        const buffer = await upload.toBuffer();

        // 2. Apro lo ZIP
        let zip: AdmZip;
        try {
            zip = new AdmZip(buffer);
        } catch {
            return reply.status(400).send({ error: 'Archivio ZIP non valido' });
        }

        // 3. Leggo e deserializzo ogni file JSON
        const files: { fileName: string; data: unknown }[] = [];
        for (const entry of zip.getEntries()) {
            if (entry.isDirectory || !entry.entryName.toLowerCase().endsWith('.json')) continue
            if (entry.entryName.startsWith('__MACOSX/')) continue

            let parsed: unknown
            try {
                parsed = JSON.parse(entry.getData().toString('utf-8'))
            } catch {
                return reply.status(400).send({ error: `JSON non valido: ${entry.entryName}` })
            }

            const items = Array.isArray(parsed) ? parsed : [parsed]
            const orders: Order[] = []

            for (const [index, item] of items.entries()) {
                if (!isOrder(item)) {
                return reply.status(400).send({
                    error: `Order non valido in ${entry.entryName} (posizione ${index})`,
                })
                }
                orders.push(item)
            }

            const cartella = path.dirname(entry.entryName) // "." se il file è nella radice
            const lista = perCartella.get(cartella) ?? []
            lista.push({ fileName: path.basename(entry.entryName), orders })
            perCartella.set(cartella, lista)
        }

        for (const [cartella, files] of perCartella) {
            for (const { fileName, orders } of files) {
                for (const order of orders) {
                
                }
            }
        }

        // 4. leggo i file JSON e invio i dati al server
        return { files };
    });

    return app;
};

export default buildApp;