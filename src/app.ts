import Fastify, { type FastifyServerOptions } from 'fastify';
import { importazione, esportazione } from './controller.ts';

const buildApp = async (options: FastifyServerOptions & { swagger?: boolean }) => {
    const app = Fastify(options);

    app.get('/', async(request,reply) => {
        await reply.send({ hello: 'world' });
    }); 

    app.post<{Body: /* TODO: definete tipo*/any}>('/upload',async(request,reply) => {

    });

    app.get<{limit: number, offset: number}>('/download',async(request,reply) => {

    })
    return app;
};

export default buildApp;