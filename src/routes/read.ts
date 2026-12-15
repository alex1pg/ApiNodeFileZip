import type { FastifyPluginAsync } from 'fastify';
import { readJsonFromZip, ZipError } from '../services/zip.ts';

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
};

export default readRoutes;