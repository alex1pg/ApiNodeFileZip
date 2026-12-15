import Fastify, { type FastifyServerOptions } from 'fastify';
import multipart from '@fastify/multipart';
import readRoutes from './routes/read.ts';
import importRoutes from './routes/import.ts';

const buildApp = async (options: FastifyServerOptions & { swagger?: boolean }) => {
    const app = Fastify(options);

    await app.register(multipart, {
        limits: {
            fileSize: 5 * 1024 * 1024, // 5 MB per il file caricato
            files: 1,
        },
    });

    await app.register(readRoutes);
    await app.register(importRoutes);

    app.get('/', async () => ({ hello: 'world' }));

    return app;
};

export default buildApp;