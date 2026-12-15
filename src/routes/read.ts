import type { FastifyPluginAsync } from 'fastify';
import { readJsonFromZip, ZipError } from '../services/zip.ts';
import { Services } from '../service.ts';
import AdmZip from 'adm-zip';

const PAGE_SIZE = 500          // ordini per file JSON
const MAX_ORDERS = 50_000  

const readRoutes: FastifyPluginAsync = async (app) => {
    app.post('/upload-zip', async (request, reply) => {
        const part = await request.file();
        if (!part) {
            return reply.code(400).send({ error: 'Nessun file caricato' });
        }

        // Se supera il limite, multipart lancia un errore con statusCode 413
        // e Fastify risponde da solo.
        const buffer = await part.toBuffer();

        try {
            const files = readJsonFromZip(buffer);
            return { message: 'ZIP elaborato con successo', filesCount: files.length, files };
        } catch (err) {
            if (err instanceof ZipError) {
                return reply.code(err.statusCode).send({ error: err.message });
            }
            throw err; // errore imprevisto: Fastify risponde 500 e lo logga
        }
    });

    
    app.get('/getorders', async (request, reply) => {
    const zip = new AdmZip()
    let offset = 0
    let fileIndex = 1

    try {
        while (true) {
        const orders = await Services().GetOrders(PAGE_SIZE, offset)
        if (orders.length === 0) break

        const name = `ordini-${String(fileIndex).padStart(3, '0')}.json`
        zip.addFile(name, Buffer.from(JSON.stringify(orders, null, 2), 'utf-8'))

        offset += orders.length
        fileIndex++

        if (orders.length < PAGE_SIZE) break // ultima pagina
        if (offset >= MAX_ORDERS) {
            return reply.code(413).send({
            error: `Troppi ordini da esportare (massimo ${MAX_ORDERS})`,
            })
        }
        }
    } catch (err) {
        const e = err as { code?: string; message?: string }
        console.error('ERRORE DB:', e.code, e.message)
        request.log.error(err)
        return reply.code(503).send({ error: 'Database non disponibile' })
    }

    // nessun ordine: uno ZIP con un file vuoto è meglio di uno ZIP senza file
    if (fileIndex === 1) {
        zip.addFile('ordini-001.json', Buffer.from('[]', 'utf-8'))
    }

    const fileName = `ordini-${new Date().toISOString().slice(0, 10)}.zip`

    return reply
        .header('Content-Type', 'application/zip')
        .header('Content-Disposition', `attachment; filename="${fileName}"`)
        .header('Cache-Control', 'no-store')
        .send(zip.toBuffer())
    })
};

export default readRoutes;