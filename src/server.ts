import { fastify } from 'fastify';
import buildApp from './app.ts';

const app = await buildApp({ logger: true, swagger: true });

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
        app.close().catch((error) => {
            app.log.error(error);
            process.exitCode = 1;
        });
    });
}

try {
    await app.listen({ host: '127.0.0.1', port: 3000 });
} catch (error) {
    app.log.error(error);
    await app.close();
    process.exitCode = 1;
}
