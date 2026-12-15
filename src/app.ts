import Fastify, { type FastifyServerOptions } from 'fastify';

type order = {Id:string, status: "Pending" | " Ready"}

const buildApp = async (options: FastifyServerOptions & { swagger?: boolean }) => {
    const app = Fastify(options);

    app.get('/', async(request,reply) => {
        await reply.send({ hello: 'world' });
    }); 

    app.post<{Body: /* TODO: definete tipo*/any}>('/upload',async(request,reply) => {

    });
    return app;
};

export default buildApp;