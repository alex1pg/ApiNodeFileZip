import Fastify, { type FastifyServerOptions } from 'fastify';

const buildApp = async (options: FastifyServerOptions & { swagger?: boolean }) => {
    const app = Fastify(options);

    app.get('/', async(request,reply) => {
        await reply.send({ hello: 'world' });
    }); 
    return app;
};

export default buildApp;