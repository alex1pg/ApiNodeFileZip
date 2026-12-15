import type { FastifyPluginAsync } from 'fastify';
import { readJsonFromZip, ZipError } from '../services/zip.ts';
import { validateImport } from '../validate.ts';
import { Services } from '../service.ts';

const importRoutes: FastifyPluginAsync = async (app) => {
    const orderService = Services();

    app.post('/orders/import', async (request, reply) => {
        const upload = await request.file();
        if (!upload) {
            throw new ZipError('Nessun file caricato: invia un file ZIP in multipart/form-data');
        }
        const buffer = await upload.toBuffer();

        const files = readJsonFromZip(buffer);

        const { orders, errors } = validateImport(files);
        if (errors.length > 0) {
            return reply.code(422).send({
                error: 'Validazione fallita: nessun ordine è stato importato',
                details: errors,
            });
        }

        try {
            const { created, updated } = await orderService.ImportOrders(orders);
            return {
                created,
                updated,
                orders: orders.map((o) => ({ id: o.Id, nome: o.Nome, status: o.Status })),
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