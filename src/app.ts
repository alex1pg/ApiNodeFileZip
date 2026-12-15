import Fastify, { type FastifyServerOptions } from 'fastify';
import multipart from '@fastify/multipart';
import AdmZip from 'adm-zip';
import { importazione, esportazione } from './controller.ts';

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
            if (entry.isDirectory || !entry.entryName.endsWith('.json')) continue;
            try {
                const data = JSON.parse(entry.getData().toString('utf-8'));
                files.push({ fileName: entry.entryName, data });
            } catch {
                return reply.status(400).send({ error: `JSON non valido: ${entry.entryName}` });
            }
        }

        // 4. Restituisco i dati
        return { files };
    });

    return app;
};

export default buildApp;