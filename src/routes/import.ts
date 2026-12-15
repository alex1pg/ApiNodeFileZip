import type { FastifyPluginAsync } from 'fastify';
import { readJsonFromZip, ZipError } from '../services/zip.ts';
import { validateImport } from '../validate.ts';
import { Services } from '../service.ts';

const importRoutes: FastifyPluginAsync = async (app) => {
    const orderService = Services();

    app.post('/orders/import', async (request, reply) => {
        // 1. Upload: un solo file multipart (limite 5 MB configurato in app.ts)
        const upload = await request.file();
        if (!upload) {
            throw new ZipError('Nessun file caricato: invia un file ZIP in multipart/form-data');
        }
        const buffer = await upload.toBuffer(); // lancia 413 se supera il limite

        // 2. Lettura ZIP (controlli anti zip-bomb / path traversal in zip.ts)
        const files = readJsonFromZip(buffer);

        // 3. Validazione di TUTTI i dati prima di toccare il DB
        const { orders, errors } = validateImport(files);
        if (errors.length > 0) {
            return reply.code(422).send({
                error: 'Validazione fallita: nessun ordine è stato importato',
                details: errors,
            });
        }

        // 4. Import transazionale: crea i nuovi, aggiorna gli esistenti
        try {
            const { created, updated } = await orderService.ImportOrders(orders);
            return {
                created,
                updated,
                orders: orders.map((o) => ({ id: o.Id, nome: o.nome, status: o.status })),
            };
        } catch (error) {
            request.log.error(error, 'Importazione ordini fallita');
            return reply.code(500).send({
                error: "Errore durante l'importazione: nessun ordine è stato salvato",
            });
        }
    });
};

export default importRoutes;